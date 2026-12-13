/**
 * Records the scroll position of everything around a frame, and returns a function that puts back what moved.
 * A frame made shorter for a measurement can move them.
 *
 * @param {Element} frame
 */
export function holdScrolls(frame) {
  /** @type {[Element, number, number][]} */
  const found = []
  /** @type {Element | null | undefined} */
  let element = frame
  while (element) {
    element = element.parentElement ?? /** @type {ShadowRoot} */ (element.getRootNode()).host
    if (element) found.push([element, element.scrollTop, element.scrollLeft])
  }
  return function restore() {
    for (const [each, top, left] of found) {
      if (each.scrollTop !== top || each.scrollLeft !== left) each.scrollTo({ top, left, behavior: 'instant' })
    }
  }
}
