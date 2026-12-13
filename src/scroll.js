/**
 * Keeps the scroll position of everything around a frame while the frame's height is changed for a
 * measurement. A shorter frame can move them, and they are put back once there is room. A position that
 * something else changed in between, such as the visitor scrolling, is the one kept.
 *
 * @param {Element} frame
 */
export function holdScrolls(frame) {
  /** @type {{ element: Element, wanted: number[], left: number[] }[]} */
  const held = []
  /** @type {Element | null | undefined} */
  let element = frame
  while (element) {
    element = element.parentElement ?? /** @type {ShadowRoot} */ (element.getRootNode()).host
    if (!element) break
    const at = [element.scrollTop, element.scrollLeft]
    held.push({ element, wanted: at, left: at })
  }

  return {
    /** Call before a change, so that a position moved since the last one is kept. */
    note() {
      for (const each of held) {
        const { scrollTop, scrollLeft } = each.element
        if (scrollTop !== each.left[0] || scrollLeft !== each.left[1]) each.wanted = [scrollTop, scrollLeft]
      }
    },
    /** Call after a change. */
    restore() {
      for (const each of held) {
        const [top, left] = each.wanted
        if (each.element.scrollTop !== top || each.element.scrollLeft !== left) {
          each.element.scrollTo({ top, left, behavior: 'instant' })
        }
        each.left = [each.element.scrollTop, each.element.scrollLeft]
      }
    },
  }
}
