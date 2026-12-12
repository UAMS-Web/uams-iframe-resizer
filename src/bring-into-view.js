/**
 * Scrolls the host page so that the top of one frame can be seen, when the form inside it asks.
 */

/** @param {string} value A computed length; anything but pixels counts as none. */
const pixels = (value) => (value.endsWith('px') ? parseFloat(value) : 0)

/**
 * The top and bottom, in the window, of the band in which something inside the frame's surroundings can be seen:
 * the window, narrowed by each scrolling or clipping box around the frame and by their `scroll-padding-top`.
 *
 * @param {HTMLIFrameElement} frame
 * @param {Window} view
 */
function band(frame, view) {
  const doc = frame.ownerDocument
  const root = doc.documentElement
  const rootStyle = view.getComputedStyle(root)
  let top = pixels(rootStyle.scrollPaddingTop)
  let bottom = root.clientHeight
  for (let box = frame.parentElement; box && box !== root; box = box.parentElement) {
    // The body's overflow is the window's own, unless the root element has one.
    if (box === doc.body && rootStyle.overflowY === 'visible') continue
    const style = view.getComputedStyle(box)
    if (!style.overflowY || style.overflowY === 'visible') continue
    const edge = box.getBoundingClientRect().top + box.clientTop
    top = Math.max(top, edge + pixels(style.scrollPaddingTop))
    bottom = Math.min(bottom, edge + box.clientHeight)
  }
  return { top, bottom }
}

/**
 * Scrolls just far enough for the frame's top edge to be seen, and not at all where it already is. A host with
 * a fixed header gives the frame a `scroll-margin-top` of the header's height, which counts as out of sight.
 * The scroll is animated unless the visitor asked for reduced motion.
 *
 * @param {HTMLIFrameElement} frame
 */
export function bringIntoView(frame) {
  const view = /** @type {Window} */ (frame.ownerDocument.defaultView)
  // A hidden frame has no place on the page.
  if (!frame.getClientRects().length) return
  const edge = frame.getBoundingClientRect().top
  const { top, bottom } = band(frame, view)
  // Where the frame would be put, which a margin moves above its edge. A pixel is left for rounding.
  const above = edge - pixels(view.getComputedStyle(frame).scrollMarginTop) < top - 1
  if (!above && edge < bottom) return
  const still = view.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  frame.scrollIntoView({
    // From below, the least that shows the top; `start` would scroll further than that.
    block: above ? 'start' : 'nearest',
    inline: 'nearest',
    behavior: still ? 'instant' : 'smooth',
  })
}
