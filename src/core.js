/**
 * The parent core: one frame at a time, sized by a sizing source, with its state reported to the host.
 */
import { bringIntoView, followSteps } from './bring-into-view.js'
import { createProbe } from './probe.js'
import { read } from './protocol.js'

/** @typedef {'pending' | 'answered' | 'no-answer'} FrameState */

/**
 * What a sizing source is given when it attaches to a frame.
 *
 * @typedef {object} SourceContext
 * @property {HTMLIFrameElement} frame The frame to size.
 * @property {string} origin The origin allowed for the frame.
 * @property {number} maxHeight The tallest content height the frame may be given, in CSS pixels.
 * @property {(height: number) => void} size Sets the frame's content height in CSS pixels and marks the
 *   frame answered. Calls made after the source is detached are ignored.
 * @property {() => void} answer Marks the frame answered without setting a height, for a source that leaves
 *   the sizing to the browser. A height set earlier is taken off.
 * @property {(to: import('./probe.js').ProbeTo) => number | null} probe Changes the frame's height for a moment, for
 *   a source that measures the framed page, and returns the content height the frame has now, or null once the
 *   source is detached.
 */

/**
 * A source attached to one frame's current document.
 *
 * @typedef {object} AttachedSource
 * @property {() => void} detach Removes every listener, observer and timer the source added.
 * @property {(data: unknown) => void} [message] Receives the data of a message that came from the frame's
 *   window and allowed origin. The core has already checked both.
 */

/**
 * A way to learn a frame's height. `attach` is called once the core starts on a frame, and again after every
 * `load` of the frame, which means a new document. A source that depends on a script inside the frame asks it
 * to report again from `attach`. Returning `null` means the source does not apply to this frame, and the next
 * one is tried. One source applies to a frame at a time.
 *
 * @typedef {object} SizingSource
 * @property {string} name
 * @property {(context: SourceContext) => AttachedSource | null} attach
 */

/**
 * @typedef {object} ResizeOptions
 * @property {number} [timeout] Milliseconds a frame may stay unanswered before it reports `no-answer`.
 *   Default 10000.
 * @property {number} [maxHeight] The tallest content height the frame is given, in CSS pixels. Default 20000.
 *   A page with more scrolls inside the frame.
 * @property {boolean} [nativeSizing] Let the browser size a frame whose page opted in to
 *   `frame-sizing: content-height`, where the browser supports it. Off by default.
 * @property {boolean} [bringIntoView] Scroll the host page to the frame's top when the form's page asks for
 *   it through the child script. Off by default.
 * @property {boolean} [bringIntoViewOnLoad] Scroll the host page to the frame's top when the frame loads a page
 *   while the visitor is using it, such as the next step of a form, which needs nothing from the form. Off by
 *   default.
 * @property {(state: FrameState, previous: FrameState, frame: HTMLIFrameElement) => void} [onStateChange]
 *   Called once for each change of state, which for a same-origin frame can be before `resize` returns.
 * @property {SizingSource[]} [sources] Sources to try, in order. Defaults to the built-in ones.
 */

/**
 * @typedef {object} ResizeHandle
 * @property {FrameState} state
 * @property {() => void} destroy Removes every listener and timer and restores the frame's starting height.
 */

export const DEFAULT_TIMEOUT = 10000
export const DEFAULT_MAX_HEIGHT = 20000

/** The largest delay `setTimeout` holds; a longer one fires at once. */
const MAX_TIMEOUT = 2147483647

/** @type {WeakMap<HTMLIFrameElement, ResizeHandle>} */
const handles = new WeakMap()

/**
 * What a frame's `height` holds besides its content.
 *
 * @param {HTMLIFrameElement} frame
 */
export function boxExtra(frame) {
  const style = /** @type {Window} */ (frame.ownerDocument.defaultView).getComputedStyle(frame)
  if (style.boxSizing !== 'border-box') return 0
  let extra = 0
  for (const property of ['padding-top', 'padding-bottom', 'border-top-width', 'border-bottom-width']) {
    extra += parseFloat(style.getPropertyValue(property)) || 0
  }
  return extra
}

/**
 * @param {string} origin
 * @returns {string}
 */
function normalizeOrigin(origin) {
  let url
  try {
    url = new URL(origin)
  } catch {
    throw new TypeError(`uams-iframe-resizer: "${origin}" is not an origin such as https://forms.example.org`)
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new TypeError(`uams-iframe-resizer: the origin must be http or https, not "${origin}"`)
  }
  return url.origin
}

/**
 * Starts sizing one frame. Calling it again for the same frame tears the earlier call down first.
 *
 * The script sets the frame's `height` style, and with native sizing `frame-sizing` and `max-height` too. It
 * never changes focus or any attribute such as `title`, `tabindex` or ARIA, and it scrolls the page only with
 * `bringIntoView` or `bringIntoViewOnLoad` on.
 *
 * @param {HTMLIFrameElement} frame
 * @param {string} origin The only origin whose messages may size the frame.
 * @param {ResizeOptions & { sources: SizingSource[] }} options
 * @returns {ResizeHandle}
 */
export function createResizer(frame, origin, options) {
  const win = frame?.ownerDocument?.defaultView
  if (!win || frame.tagName !== 'IFRAME') {
    throw new TypeError('uams-iframe-resizer: the first argument must be an iframe element in a page')
  }
  // A constant of its own, so the functions below keep the narrowed type.
  const view = win
  const allowed = normalizeOrigin(origin)
  const { sources, onStateChange } = options
  const timeout = options.timeout === undefined ? DEFAULT_TIMEOUT : options.timeout
  if (!(typeof timeout === 'number' && timeout > 0 && timeout <= MAX_TIMEOUT)) {
    throw new TypeError(`uams-iframe-resizer: timeout must be between 1 and ${MAX_TIMEOUT} milliseconds`)
  }

  const maxHeight = options.maxHeight === undefined ? DEFAULT_MAX_HEIGHT : options.maxHeight
  if (!(typeof maxHeight === 'number' && maxHeight > 0)) {
    throw new TypeError('uams-iframe-resizer: maxHeight must be a positive number of pixels')
  }

  handles.get(frame)?.destroy()

  const startingHeight = frame.style.getPropertyValue('height')
  const startingPriority = frame.style.getPropertyPriority('height')
  const hadStyle = frame.hasAttribute('style')
  let applied = false

  const probe = createProbe(frame, { value: startingHeight, priority: startingPriority }, () => boxExtra(frame), maxHeight)

  /** @type {FrameState} */
  let state = 'pending'
  /** @type {AttachedSource | null} */
  let source = null
  /** @type {number | undefined} */
  let timer
  // Each attach gets its own number, so a detached source cannot size the frame.
  let cycle = 0
  let destroyed = false

  /** @param {FrameState} next */
  function setState(next) {
    if (next === state) return
    const previous = state
    state = next
    try {
      onStateChange?.(next, previous, frame)
    } catch (error) {
      // Thrown again on its own turn: the host still hears of it, and the resizer is left whole.
      view.setTimeout(() => {
        throw error
      })
    }
  }

  function restoreHeight() {
    probe.end()
    if (!applied) return
    applied = false
    if (startingHeight) {
      frame.style.setProperty('height', startingHeight, startingPriority)
      return
    }
    frame.style.removeProperty('height')
    if (!hadStyle && frame.getAttribute('style') === '') frame.removeAttribute('style')
  }

  /** @param {number} height */
  function applyHeight(height) {
    probe.end()
    const value = `${Math.ceil(Math.min(height, maxHeight) + boxExtra(frame))}px`
    applied = true
    if (frame.style.getPropertyValue('height') !== value) frame.style.setProperty('height', value)
  }

  function detach() {
    cycle += 1
    probe.end()
    source?.detach()
    source = null
  }

  function attach() {
    const mine = cycle
    for (const candidate of sources) {
      const attached = candidate.attach({
        frame,
        origin: allowed,
        maxHeight,
        size(height) {
          if (destroyed || mine !== cycle) return
          if (!Number.isFinite(height) || height <= 0) return
          applyHeight(height)
          view.clearTimeout(timer)
          setState('answered')
        },
        answer() {
          if (destroyed || mine !== cycle) return
          restoreHeight()
          view.clearTimeout(timer)
          setState('answered')
        },
        probe(to) {
          return destroyed || mine !== cycle ? null : probe.to(to)
        },
      })
      // A source may size the frame while attaching, and the host's callback may destroy the resizer then.
      if (destroyed || mine !== cycle) {
        attached?.detach()
        return
      }
      if (attached) {
        source = attached
        return
      }
    }
  }

  function startTimer() {
    view.clearTimeout(timer)
    timer = view.setTimeout(() => {
      if (state !== 'pending') return
      restoreHeight()
      setState('no-answer')
    }, timeout)
  }

  /**
   * A new document inside the frame: start over. A frame already reported as `no-answer` stays that way until
   * something answers, so that a page slower than the time allowed is not reported twice.
   */
  function onLoad() {
    // Asked first: what follows can change the frame's height, and with it whether the frame is on screen.
    const step = steps?.isStep()
    detach()
    if (state !== 'no-answer') {
      startTimer()
      setState('pending')
    }
    if (!destroyed) attach()
    if (!destroyed && step) bringIntoView(frame)
  }

  /** @param {MessageEvent} event */
  function onMessage(event) {
    if (event.origin !== allowed) return
    if (!frame.contentWindow || event.source !== frame.contentWindow) return
    // Handled here rather than by a source, so that it works however the frame is sized.
    if (read(event.data)?.type === 'reveal') {
      if (options.bringIntoView) bringIntoView(frame)
      return
    }
    source?.message?.(event.data)
  }

  /** @type {ResizeHandle} */
  const handle = {
    get state() {
      return state
    },
    destroy() {
      if (destroyed) return
      destroyed = true
      view.clearTimeout(timer)
      view.removeEventListener('message', onMessage)
      frame.removeEventListener('load', onLoad)
      steps?.stop()
      detach()
      restoreHeight()
      if (handles.get(frame) === handle) handles.delete(frame)
    },
  }

  const steps = options.bringIntoViewOnLoad ? followSteps(frame) : undefined
  handles.set(frame, handle)
  view.addEventListener('message', onMessage)
  frame.addEventListener('load', onLoad)
  startTimer()
  attach()

  return handle
}
