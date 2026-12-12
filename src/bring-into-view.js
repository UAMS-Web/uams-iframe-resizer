/**
 * Scrolls the host page so that the top of one frame can be seen, when the form inside it asks.
 *
 * The scrolling is worked out here rather than left to `scrollIntoView`, which also moves boxes the visitor
 * cannot scroll back, such as a clipped one, and the page around the host's own.
 */

/** How much of a frame that was below the screen is scrolled into it, in pixels. */
export const SHOWN = 100

/**
 * A frame is scrolled to at most once in this many milliseconds. That slows a form calling in a loop and does
 * not stop it pulling the visitor back. Short enough for one step of a form followed quickly by another.
 */
export const QUIET = 500

/** @type {WeakMap<HTMLIFrameElement, number>} */
const moved = new WeakMap()

/**
 * A computed `scroll-padding` or `scroll-margin` length: pixels, a percentage of `height`, or a `calc()`
 * that adds and takes away the two. Anything else counts as none.
 *
 * @param {string} value
 * @param {number} [height]
 */
function length(value, height = 0) {
  const terms = /^calc\((.*)\)$/.exec(value)?.[1] ?? value
  let total = 0
  let sign = 1
  for (const term of (terms || '').split(' ')) {
    if (term === '+' || term === '-') sign = term === '-' ? -1 : 1
    else if (term.endsWith('px')) total += sign * parseFloat(term)
    else if (term.endsWith('%')) total += sign * (parseFloat(term) / 100) * height
    else return 0
  }
  return total
}

/**
 * The element around this one as the page is drawn, through slots and shadow roots.
 *
 * @param {Element} element
 * @returns {Element | null}
 */
function around(element) {
  return element.assignedSlot ?? element.parentElement ?? /** @type {ShadowRoot} */ (element.getRootNode()).host ?? null
}

/** Whether an element holds the absolute and fixed elements inside it, whatever its `position`. */
const holds = (/** @type {CSSStyleDeclaration} */ style) =>
  [style.transform, style.perspective, style.filter].some((value) => !!value && value !== 'none')

/** A box the visitor can scroll up and down. */
const scrollable = (/** @type {string} */ overflow) => overflow === 'auto' || overflow === 'scroll'

/**
 * What has to be scrolled, and how far, for the frame's top to be seen. Empty when it already is.
 *
 * @param {HTMLIFrameElement} frame
 * @param {Window} view
 * @returns {[Element | Window, number][]}
 */
function moves(frame, view) {
  const doc = frame.ownerDocument
  const root = doc.documentElement
  const own = view.getComputedStyle(frame)
  const rect = frame.getBoundingClientRect()
  const margin = length(own.scrollMarginTop)
  /** Where the frame's top will be, in the window, after the scrolling found so far. */
  let edge = rect.top
  /** @type {[Element | Window, number][]} */
  const found = []

  /**
   * How far to scroll for the top to be between these two, or 0 where it is. A pixel is left for rounding.
   *
   * @param {number} top
   * @param {number} bottom
   */
  function needed(top, bottom) {
    // Under the margin, such as the height of a fixed header, is out of sight.
    if (edge - margin < top - 1) return edge - margin - top
    // From below, far enough for some of the frame to show rather than its edge alone.
    if (edge >= bottom) return edge - bottom + Math.min(rect.height, SHOWN, bottom - top - margin)
    return 0
  }

  const rootStyle = view.getComputedStyle(root)
  // The window takes the root's overflow, or the body's where the root has none of its own in either direction.
  const rootHasOwn = [rootStyle.overflowX, rootStyle.overflowY].some((value) => !!value && value !== 'visible')
  let position = own.position
  for (let box = around(frame); box && box !== root; box = around(box)) {
    const style = view.getComputedStyle(box)
    // A fixed or absolute element stays put when a box that does not contain it scrolls.
    if (position === 'fixed' && !holds(style)) continue
    if (position === 'absolute' && !holds(style) && (!style.position || style.position === 'static')) continue
    position = style.position
    if ((box === doc.body && !rootHasOwn) || !scrollable(style.overflowY)) continue
    const element = /** @type {HTMLElement} */ (box)
    const rectangle = box.getBoundingClientRect()
    // A zoomed or scaled box is measured in the window's pixels and scrolls in its own.
    let scale = element.offsetHeight ? rectangle.height / element.offsetHeight : 1
    if (!(Math.abs(scale - 1) > 0.01)) scale = 1
    const top = rectangle.top + box.clientTop * scale
    const distance = needed(
      top + length(style.scrollPaddingTop, box.clientHeight) * scale,
      top + box.clientHeight * scale,
    )
    if (!distance) continue
    // A reversed column counts its scroll position up from 0 at the bottom, so it is never above 0.
    const room = box.scrollHeight - box.clientHeight
    const least = style.flexDirection === 'column-reverse' ? -room : 0
    const target = Math.max(least, Math.min(box.scrollTop + distance / scale, least + room))
    edge -= (target - box.scrollTop) * scale
    found.push([box, distance / scale])
  }
  if (position === 'fixed') return found

  const overflow = rootHasOwn || !doc.body ? rootStyle.overflowY : view.getComputedStyle(doc.body).overflowY
  // A host that has stopped the page scrolling, as behind a dialog, keeps it stopped.
  if (overflow === 'hidden' || overflow === 'clip') return found
  // Without a doctype the root is as tall as the page, and the body as the window.
  const height = (doc.compatMode === 'BackCompat' ? doc.body : root).clientHeight
  const distance = needed(length(rootStyle.scrollPaddingTop, height), height)
  if (distance) found.push([view, distance])
  return found
}

/**
 * Scrolls just far enough for the frame's top edge to be seen, and not at all where it already is. Only up and
 * down, only the page the frame is on, and only boxes the visitor can scroll. A host with a fixed header gives
 * the frame a `scroll-margin-top` of the header's height. The scroll is animated unless the visitor asked for
 * reduced motion.
 *
 * @param {HTMLIFrameElement} frame
 */
export function bringIntoView(frame) {
  const view = /** @type {Window} */ (frame.ownerDocument.defaultView)
  // A hidden frame has no place on the page to show.
  if (!frame.getClientRects().length || view.getComputedStyle(frame).visibility === 'hidden') return
  const found = moves(frame, view)
  const last = moved.get(frame)
  if (!found.length || (last !== undefined && Date.now() - last < QUIET)) return
  moved.set(frame, Date.now())
  const still = view.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  for (const [target, top] of found) target.scrollBy({ top, behavior: still ? 'instant' : 'smooth' })
}

/** A frame scrolled off the screen this recently, in milliseconds, still counts as on it. */
export const RECENT = 1000

/**
 * A frame that left the screen by changing height still counts as on it for this long, in milliseconds, which
 * is how long its new page may take to finish loading.
 */
export const SHRUNK = 10000

/**
 * Watches a frame for pages that load in it by the visitor's own doing, such as the next step of the form they
 * are filling in, which the form's page does nothing to announce.
 *
 * `isStep` is asked at each load, before the frame is resized for its new page. It is true where keyboard focus
 * is in the frame, the visitor has interacted with the page and the frame is on screen, or left it just now or by
 * shrinking. The
 * frame's arrival is never a step, so a form slow to arrive, or one that focuses its own field, moves nothing.
 *
 * @param {HTMLIFrameElement} frame
 * @returns {{ isStep(): boolean, stop(): void }}
 */
export function followSteps(frame) {
  const doc = frame.ownerDocument
  const view = /** @type {Window} */ (doc.defaultView)
  // A page still loading, a frame still blank and one not yet added may each have its form yet to arrive.
  let arrived = doc.readyState === 'complete' && frame.isConnected && frame.contentDocument?.URL !== 'about:blank'
  // A page does not finish loading before its frames do, a lazy one aside. So a form that loaded before this
  // call, and was never seen to, has arrived by then, and its next load is a step.
  const pageLoaded = () => {
    const waiting = frame.getAttribute('loading') === 'lazy' || frame.contentDocument?.URL === 'about:blank'
    if (!waiting && frame.isConnected) arrived = true
  }
  if (!arrived) view.addEventListener('load', pageLoaded, { once: true })

  /** @type {boolean | undefined} */
  let on
  let scrolled = -Infinity
  let shrunk = -Infinity
  let resized = -Infinity

  // Both observers report on a later turn than the change, so at a load they still say where the frame was. The
  // browser reports a change of size before what it does to the frame's place on screen.
  const browser = /** @type {Partial<typeof globalThis>} */ (/** @type {unknown} */ (view))
  const sizes =
    browser.ResizeObserver &&
    new browser.ResizeObserver(() => {
      resized = Date.now()
    })
  const places =
    browser.IntersectionObserver &&
    new browser.IntersectionObserver((entries) => {
      const now = entries[entries.length - 1].isIntersecting
      if (on && !now) {
        if (Date.now() - resized < 100) shrunk = Date.now()
        else scrolled = Date.now()
      }
      if (now) shrunk = -Infinity
      on = now
    })
  sizes?.observe(frame)
  places?.observe(frame)

  function onScreen() {
    if (Date.now() - shrunk < SHRUNK) return true
    const { top, bottom } = frame.getBoundingClientRect()
    // Read now, since a page may set it after measuring its own header.
    const header = length(view.getComputedStyle(doc.documentElement).scrollPaddingTop, view.innerHeight)
    if (bottom > 0 && bottom <= header) return false
    if (on !== undefined) return on || Date.now() - scrolled < RECENT
    return bottom > 0 && top < view.innerHeight
  }

  return {
    isStep() {
      const first = !arrived
      arrived = true
      // The root of a frame in a shadow tree has its own focused element.
      const root = /** @type {Document | ShadowRoot} */ (frame.getRootNode())
      if (first || root.activeElement !== frame) return false
      return view.navigator.userActivation?.hasBeenActive !== false && onScreen()
    },
    stop() {
      view.removeEventListener('load', pageLoaded)
      sizes?.disconnect()
      places?.disconnect()
    },
  }
}
