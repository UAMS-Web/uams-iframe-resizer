/**
 * Lets the browser size a frame whose page opted in to `frame-sizing: content-height`, and hands over to the
 * child script's heights when that script speaks.
 *
 * The page cannot be asked whether it opted in. A page that did not leaves the frame at the browser's default
 * height, so the styles are kept only when they give the frame another height. The trial is made and undone in
 * one task, so nothing is painted.
 */
import { childProtocol } from './child-protocol.js'
import { boxExtra } from './core.js'

/**
 * When to try again, in milliseconds after attaching: a frame still loading, or one whose height has not yet
 * reached the parent, shows the default at first.
 */
export const RETRIES = [100, 1000]

/** @param {Window} view */
export function supportsNativeSizing(view) {
  return !!(/** @type {Window & typeof globalThis} */ (view).CSS?.supports?.('frame-sizing', 'content-height'))
}

/**
 * Sets inline styles and returns a function that puts back what was there.
 *
 * @param {HTMLElement} element
 * @param {Record<string, string>} styles
 */
function override(element, styles) {
  const hadStyle = element.hasAttribute('style')
  const saved = Object.keys(styles).map((name) => ({
    name,
    value: element.style.getPropertyValue(name),
    priority: element.style.getPropertyPriority(name),
  }))
  for (const [name, value] of Object.entries(styles)) element.style.setProperty(name, value)
  return () => {
    for (const { name, value, priority } of saved) {
      if (value) element.style.setProperty(name, value, priority)
      else element.style.removeProperty(name)
    }
    if (!hadStyle && element.getAttribute('style') === '') element.removeAttribute('style')
  }
}

/** @type {import('./core.js').SizingSource} */
export const nativeSizing = {
  name: 'native-sizing',
  attach(context) {
    const { frame, maxHeight } = context
    const view = /** @type {Window & typeof globalThis} */ (frame.ownerDocument.defaultView)
    if (!supportsNativeSizing(view)) return childProtocol.attach(context)

    let stopped = false
    /** @type {(() => void) | null} */
    let release = null
    /** The frame's height when nothing inside it has a say. */
    let unsized = 0
    /** @type {number[]} */
    const timers = []
    /** @type {ResizeObserver | null} */
    let observer = null

    function disengage() {
      release?.()
      release = null
    }

    function retry() {
      for (const timer of timers.splice(0)) view.clearTimeout(timer)
      for (const delay of RETRIES) timers.push(view.setTimeout(engage, delay))
    }

    function engage() {
      if (stopped || release) return
      let undo = override(frame, { height: 'auto' })
      unsized = frame.offsetHeight
      undo()
      undo = override(frame, { height: 'auto', 'frame-sizing': 'content-height' })
      const taken = frame.offsetHeight !== unsized
      undo()
      if (!taken) return
      // Marks the frame answered, and takes off a height set for an earlier page. The host is told here, and
      // may tear everything down.
      context.answer()
      if (stopped) return
      /** @type {Record<string, string>} */
      const styles = { height: 'auto', 'frame-sizing': 'content-height' }
      const limit = maxHeight + boxExtra(frame)
      // A lower limit of the host's own stays.
      const own = view.getComputedStyle(frame).maxHeight
      if (!(own.endsWith('px') && parseFloat(own) <= limit)) styles['max-height'] = `${Math.ceil(limit)}px`
      release = override(frame, styles)
    }

    function stop() {
      if (stopped) return
      stopped = true
      for (const timer of timers.splice(0)) view.clearTimeout(timer)
      observer?.disconnect()
      disengage()
    }

    // A frame that was hidden is tried once it takes room. One that has fallen back to the default height, as
    // when it moves to a page that did not opt in, is let go before the browser paints it that short.
    if (view.ResizeObserver) {
      observer = new view.ResizeObserver(() => {
        if (!release) engage()
        else if (frame.offsetHeight === unsized) {
          disengage()
          retry()
        }
      })
      observer.observe(frame)
    }

    const messages = childProtocol.attach({
      ...context,
      // The child script follows every change, and native sizing only those the page reports: the script wins.
      size(height) {
        stop()
        context.size(height)
      },
      answer() {
        stop()
        context.answer()
      },
    })

    engage()
    if (!stopped) retry()

    return {
      detach() {
        stop()
        messages?.detach()
      },
      message: (data) => messages?.message?.(data),
    }
  },
}
