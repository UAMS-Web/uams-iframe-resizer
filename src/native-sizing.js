/**
 * Lets the browser size a frame whose page opted in to `frame-sizing: content-height`, and hands over to the
 * child script's heights when that script speaks.
 *
 * The page cannot be asked whether it opted in. A page that did not leaves the frame at the browser's default
 * height, so the styles are kept only when they give the frame another height. The trial is made and undone in
 * one task, so nothing is painted, and the host page's scroll positions, which a shorter frame can move, are
 * put back. Once kept, the styles stay until the frame's next load.
 */
import { childProtocol } from './child-protocol.js'
import { boxExtra } from './core.js'

/**
 * When to try again, in milliseconds after attaching: a frame still loading, one whose height has not yet
 * reached the parent, and one whose page renders after it loads all show the default at first.
 */
export const RETRIES = [100, 1000, 3000, 10000, 30000]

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
    /** @type {number[]} */
    const timers = []
    /** @type {ResizeObserver | null} */
    let observer = null

    function cancel() {
      for (const timer of timers.splice(0)) view.clearTimeout(timer)
    }

    /** @param {number[]} delays */
    function schedule(delays) {
      cancel()
      for (const delay of delays) timers.push(view.setTimeout(engage, delay))
    }

    function disengage() {
      release?.()
      release = null
    }

    /** The height inside the frame's padding and border, which is what its page is given. */
    function contentHeight() {
      const style = view.getComputedStyle(frame)
      return frame.clientHeight - (parseFloat(style.paddingTop) || 0) - (parseFloat(style.paddingBottom) || 0)
    }

    /** The scroll position of everything around the frame. */
    function scrolls() {
      /** @type {[Element, number, number][]} */
      const found = []
      /** @type {Element | null | undefined} */
      let element = frame
      while (element) {
        element = element.parentElement ?? /** @type {ShadowRoot} */ (element.getRootNode()).host
        if (element) found.push([element, element.scrollTop, element.scrollLeft])
      }
      return found
    }

    /**
     * The content height under these styles. The frame's style and the scroll positions are left as they were.
     * A transition or a minimum height of the host's would hide what is being read, and is set aside.
     *
     * @param {Record<string, string>} styles
     */
    function trial(styles) {
      const scrolled = scrolls()
      const hadStyle = frame.hasAttribute('style')
      // The whole text, so that shorthands holding custom properties survive.
      const saved = frame.style.cssText
      frame.style.setProperty('transition', 'none', 'important')
      frame.style.setProperty('min-height', '0px', 'important')
      for (const [name, value] of Object.entries(styles)) frame.style.setProperty(name, value)
      const height = contentHeight()
      // Settled with transitions still off, so that putting the styles back does not animate.
      frame.style.cssText = saved
      frame.style.setProperty('transition', 'none', 'important')
      void frame.clientHeight
      frame.style.cssText = saved
      if (!hadStyle) frame.removeAttribute('style')
      for (const [element, top, left] of scrolled) {
        if (element.scrollTop !== top || element.scrollLeft !== left) {
          element.scrollTo({ top, left, behavior: 'instant' })
        }
      }
      return height
    }

    /** The CSS value of `maxHeight`, which for a border box includes what is not content. */
    function limit() {
      return `${Math.ceil(maxHeight + boxExtra(frame))}px`
    }

    // A host limit that is not a length, such as a percentage, is left in charge unless it lets the page past
    // `maxHeight`.
    function cap() {
      if (!release || contentHeight() <= maxHeight) return
      const inner = release
      const undo = override(frame, { 'max-height': limit() })
      release = () => {
        undo()
        inner()
      }
    }

    function engage() {
      // A frame that takes no room has no height to read.
      if (stopped || release || !frame.offsetWidth) return
      const unsized = trial({ height: 'auto' })
      const sized = trial({ height: 'auto', 'frame-sizing': 'content-height' })
      // A page that has not been laid out reports no height at all, which is not an answer.
      if (sized <= 0 || sized === unsized) return
      // Marks the frame answered, and takes off a height set for an earlier page. The host is told here, and
      // may tear everything down.
      context.answer()
      if (stopped) return
      /** @type {Record<string, string>} */
      const styles = { height: 'auto', 'frame-sizing': 'content-height' }
      // A lower limit of the host's own stays.
      const own = view.getComputedStyle(frame).maxHeight
      if (!own || own === 'none' || (own.endsWith('px') && parseFloat(own) > parseFloat(limit()))) {
        styles['max-height'] = limit()
      }
      release = override(frame, styles)
      cap()
    }

    function stop() {
      if (stopped) return
      stopped = true
      cancel()
      observer?.disconnect()
      disengage()
    }

    // A frame that was hidden is tried once it takes room. One that was sized and comes back with a page not
    // yet laid out shows nothing, and is given its starting height until there is a height to read. Both wait
    // for their own task: an observer that resizes what it observes is reported to the page as an error.
    if (view.ResizeObserver) {
      observer = new view.ResizeObserver(() => {
        view.setTimeout(() => {
          if (stopped) return
          if (!release) engage()
          else if (frame.offsetWidth) {
            if (trial({}) > 0) cap()
            else {
              disengage()
              schedule(RETRIES)
            }
          }
        })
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

    // After the core holds what this returns: a host told of an answer may tear down or start again, and the
    // child script must then hear the goodbye before the new hello.
    view.queueMicrotask(engage)
    schedule(RETRIES)

    return {
      detach() {
        stop()
        messages?.detach()
      },
      message: (data) => messages?.message?.(data),
    }
  },
}
