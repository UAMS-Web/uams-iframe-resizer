/**
 * Measures the height a page's content needs, from inside or across a same-origin frame boundary. Written
 * from documented DOM behavior (MDN). The same method serves the child script.
 *
 * The browser's own page values are not used: `documentElement.scrollHeight` never reports less than the
 * viewport, so a page that shrinks inside a tall frame would leave the frame too tall, and the boxes of a
 * `height: 100%` page follow the frame's height rather than the content's. The content itself is walked.
 * A pseudo-element of `body` or of the root has no node to walk and is not counted.
 */

/**
 * @param {Window} win
 * @param {Element} element
 * @param {string} property
 */
function pixels(win, element, property) {
  return parseFloat(win.getComputedStyle(element).getPropertyValue(property)) || 0
}

/**
 * The child nodes of an element that are on the page. A closed `details` shows only its summary, though the
 * rest still has boxes, and `content-visibility: hidden` does the same to any element.
 *
 * @param {Element} parent
 * @param {CSSStyleDeclaration} style
 * @returns {Iterable<Node>}
 */
function shownChildren(parent, style) {
  if (style.contentVisibility === 'hidden') return []
  if (parent.tagName === 'DETAILS' && !parent.hasAttribute('open')) {
    return Array.from(parent.children)
      .filter((child) => child.tagName === 'SUMMARY')
      .slice(0, 1)
  }
  return parent.childNodes
}

/**
 * Where the next sibling starts in a parent that stacks its children, or null in one that does not.
 *
 * @param {Window} win
 * @param {Element} parent
 * @returns {{ gap: number, collapses: boolean } | null}
 */
function stacking(win, parent) {
  const style = win.getComputedStyle(parent)
  const display = style.display || 'block'
  if (/^(block|flow-root|list-item)$/.test(display)) return { gap: 0, collapses: true }
  if (/flex$/.test(display) && style.flexDirection === 'column') {
    return { gap: parseFloat(style.rowGap) || 0, collapses: false }
  }
  return null
}

/**
 * The lowest edge an element stuck to the bottom would have at its own place, after the content before it.
 * In a frame shorter than the page it is drawn higher, over that content, and its box alone would leave its
 * height out. The answer does not depend on the frame's height, as long as that content does not.
 *
 * @param {Window} win
 * @param {Element} parent
 * @param {CSSStyleDeclaration} style The stuck element's.
 * @param {DOMRect} rect The stuck element's.
 * @param {{ bottom: number, margin: number } | null} before The content before it.
 * @returns {number} Or `-Infinity` when the element is where it belongs.
 */
function atItsPlace(win, parent, style, rect, before) {
  const stack = before && stacking(win, parent)
  if (!before || !stack) return -Infinity
  const top = parseFloat(style.marginTop) || 0
  const margins = stack.collapses
    ? Math.max(0, top, before.margin) + Math.min(0, top, before.margin)
    : top + before.margin
  const start = before.bottom + margins + stack.gap
  if (rect.top >= start - 1) return -Infinity
  return start + rect.height + (parseFloat(style.marginBottom) || 0)
}

/**
 * The lowest edge, in viewport coordinates, reached by the content of `parent`.
 *
 * @param {Window} win
 * @param {Element} parent
 * @returns {number}
 */
function lowestContent(win, parent) {
  let lowest = -Infinity
  // The last content in the normal flow, for placing what is stuck after it.
  let before = null
  for (const node of shownChildren(parent, win.getComputedStyle(parent))) {
    if (node.nodeType === 3) {
      if (!node.textContent || !node.textContent.trim()) continue
      const range = parent.ownerDocument.createRange()
      range.selectNodeContents(node)
      // A range has no box where no layout engine runs, such as in a test DOM.
      const rect = range.getBoundingClientRect?.()
      if (rect && rect.height) {
        lowest = Math.max(lowest, rect.bottom)
        before = { bottom: rect.bottom, margin: 0 }
      }
      continue
    }
    if (node.nodeType !== 1) continue
    const element = /** @type {Element} */ (node)
    const style = win.getComputedStyle(element)
    // A fixed element is placed against the frame, so its position follows the frame's height.
    if (style.display === 'none' || style.position === 'fixed') continue
    const rect = element.getBoundingClientRect()
    if (rect.width || rect.height) {
      const margin = parseFloat(style.marginBottom) || 0
      let bottom = rect.bottom
      lowest = Math.max(lowest, bottom + margin)
      if (style.position === 'sticky' && style.bottom === '0px') {
        const placed = atItsPlace(win, parent, style, rect, before)
        if (placed > -Infinity) {
          lowest = Math.max(lowest, placed)
          bottom = placed - margin
        }
      }
      // A floated or absolutely positioned element takes no place in the flow.
      if (style.position !== 'absolute' && (!style.cssFloat || style.cssFloat === 'none')) {
        before = { bottom, margin }
      }
    }
    // Content inside a clipping or scrolling box does not add to the page's height.
    if (!style.overflowY || style.overflowY === 'visible') {
      lowest = Math.max(lowest, lowestContent(win, element))
    }
  }
  return lowest
}

/**
 * @param {Document} doc
 * @returns {number} The content height in CSS pixels, or 0 when the document has nothing to measure.
 */
export function measureHeight(doc) {
  const win = doc.defaultView
  const root = doc.documentElement
  const body = doc.body
  if (!win || !root || !body) return 0

  const content = lowestContent(win, body)
  if (content === -Infinity) return 0

  // Below the last content come the body's and the root's own bottom edges.
  let below = 0
  for (const element of [body, root]) {
    for (const property of ['padding-bottom', 'border-bottom-width', 'margin-bottom']) {
      below += pixels(win, element, property)
    }
  }
  return Math.ceil(content + (win.scrollY || 0) + below)
}
