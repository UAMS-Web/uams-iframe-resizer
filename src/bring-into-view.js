/**
 * Scrolls the host page so that the top of one frame can be seen, when the form inside it asks.
 *
 * The scrolling is worked out here rather than left to `scrollIntoView`, which also moves boxes the visitor
 * cannot scroll back, such as a clipped one, and the page around the host's own.
 */

/** How much of a frame that was below the screen is scrolled into it, in pixels. */
export const SHOWN = 100

/**
 * A frame is scrolled to at most once in this many milliseconds, so that a form calling in a loop leaves the
 * visitor able to scroll away. Short enough for one step of a form followed quickly by another.
 */
export const QUIET = 500

/** @type {WeakMap<HTMLIFrameElement, number>} */
const moved = new WeakMap()

/**
 * A computed `scroll-padding` or `scroll-margin` length. A percentage is of `height`, and anything else that
 * is not in pixels counts as none.
 *
 * @param {string} value
 * @param {number} [height]
 */
function length(value, height = 0) {
  if (value?.endsWith('px')) return parseFloat(value)
  if (value?.endsWith('%')) return (parseFloat(value) / 100) * height
  return 0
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
  // The window takes the root's overflow, or the body's where the root has none of its own.
  const rootHasOwn = !!rootStyle.overflowY && rootStyle.overflowY !== 'visible'
  let position = own.position
  for (let box = around(frame); box && box !== root; box = around(box)) {
    // Nothing around a fixed element moves it.
    if (position === 'fixed') return found
    const style = view.getComputedStyle(box)
    // An absolute element stays put when a box that does not contain it scrolls.
    if (position === 'absolute' && (!style.position || style.position === 'static')) continue
    position = style.position
    if ((box === doc.body && !rootHasOwn) || !scrollable(style.overflowY)) continue
    const top = box.getBoundingClientRect().top + box.clientTop
    const distance = needed(top + length(style.scrollPaddingTop, box.clientHeight), top + box.clientHeight)
    if (!distance) continue
    const most = box.scrollHeight - box.clientHeight - box.scrollTop
    edge -= Math.max(-box.scrollTop, Math.min(distance, most))
    found.push([box, distance])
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
