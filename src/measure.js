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
 * The normal flow of one box: where its last content ends, with the margin below it, and how low its floats
 * reach. It is kept to place what is stuck to the bottom.
 *
 * @typedef {{ before: { bottom: number, margin: number } | null, left: number, right: number }} Flow
 */

/** @returns {Flow} */
const emptyFlow = () => ({ before: null, left: -Infinity, right: -Infinity })

/**
 * Whether a box's height comes from its content, so that a margin below its last child passes out of it. A
 * box with a set height keeps that margin inside. Firefox gives no way to tell, and there it is kept.
 *
 * @param {any} element
 */
function sizedByContent(element) {
  const values = element.computedStyleMap?.()
  return !!values && String(values.get('height')) === 'auto' && /^(auto|0px)$/.test(String(values.get('min-height')))
}

/** Adjoining vertical margins in block layout become one. @param {...number} margins */
const collapse = (...margins) => Math.max(0, ...margins) + Math.min(0, ...margins)

/**
 * Where the next sibling starts in a box that stacks its children, or null in one that does not.
 *
 * @param {CSSStyleDeclaration} style The box's.
 * @returns {{ gap: number, collapses: boolean } | null}
 */
function stacking(style) {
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
 * @param {CSSStyleDeclaration} box The containing box's style.
 * @param {CSSStyleDeclaration} style The stuck element's.
 * @param {DOMRect} rect The stuck element's.
 * @param {Flow} flow
 * @returns {number} Or `-Infinity` when the element is where it belongs.
 */
function atItsPlace(box, style, rect, flow) {
  const stack = stacking(box)
  // An inline box shares its line with what is before it.
  if (!flow.before || !stack || /^inline/.test(style.display)) return -Infinity
  const top = parseFloat(style.marginTop) || 0
  const margins = stack.collapses ? collapse(top, flow.before.margin) : top + flow.before.margin
  let start = flow.before.bottom + margins + stack.gap
  if (/^(both|left|inline-start)$/.test(style.clear)) start = Math.max(start, flow.left)
  if (/^(both|right|inline-end)$/.test(style.clear)) start = Math.max(start, flow.right)
  if (rect.top >= start - 1) return -Infinity
  return start + rect.height + (parseFloat(style.marginBottom) || 0)
}

/**
 * The lowest edge, in viewport coordinates, reached by the content of `parent`.
 *
 * @param {Window} win
 * @param {Element} parent
 * @param {CSSStyleDeclaration} box The style of the box that lays the content out: the parent's, or its
 *   ancestor's when the parent is `display: contents`.
 * @param {Flow} flow
 * @param {Seen} seen
 * @returns {number}
 */
function lowestContent(win, parent, box, flow, seen) {
  let lowest = -Infinity
  for (const node of shownChildren(parent, win.getComputedStyle(parent))) {
    if (node.nodeType === 3) {
      if (!node.textContent || !node.textContent.trim()) continue
      const range = parent.ownerDocument.createRange()
      range.selectNodeContents(node)
      // A range has no box where no layout engine runs, such as in a test DOM.
      const rect = range.getBoundingClientRect?.()
      if (rect && rect.height) {
        lowest = Math.max(lowest, rect.bottom)
        seen.bottom = Math.max(seen.bottom, rect.bottom)
        flow.before = { bottom: rect.bottom, margin: 0 }
      }
      continue
    }
    if (node.nodeType !== 1) continue
    const element = /** @type {Element} */ (node)
    const style = win.getComputedStyle(element)
    // A fixed element is placed against the frame, so its position follows the frame's height.
    if (style.display === 'none' || style.position === 'fixed') continue
    if (style.display === 'contents') {
      lowest = Math.max(lowest, lowestContent(win, element, box, flow, seen))
      continue
    }
    const rect = element.getBoundingClientRect()
    const margin = parseFloat(style.marginBottom) || 0
    const floated = !!style.cssFloat && style.cssFloat !== 'none'
    const inFlow = !floated && style.position !== 'absolute'
    let placed = false
    if (rect.width || rect.height) {
      let bottom = rect.bottom
      lowest = Math.max(lowest, bottom + margin)
      if (style.position === 'sticky' && style.bottom === '0px') {
        const own = atItsPlace(box, style, rect, flow)
        if (own > -Infinity) {
          lowest = Math.max(lowest, own)
          bottom = own - margin
        }
      }
      // A relative offset moves the box and not what follows it.
      if (style.position === 'relative') bottom -= parseFloat(style.top) || 0
      if (floated) {
        const side = /right|inline-end/.test(style.cssFloat) ? 'right' : 'left'
        flow[side] = Math.max(flow[side], bottom + margin)
      } else if (inFlow && !rect.height && stacking(box)?.collapses) {
        // An empty block's margins join the ones around it, and its own are already above it.
        if (flow.before) flow.before.margin = collapse(flow.before.margin, parseFloat(style.marginTop) || 0, margin)
        else flow.before = { bottom, margin: 0 }
      } else if (inFlow) {
        flow.before = { bottom, margin }
        placed = true
      }
    }
    // Whether anything inside this box was counted, without which the box is itself the content.
    let holds = false
    // Content inside a clipping or scrolling box does not add to the page's height.
    if (!style.overflowY || style.overflowY === 'visible') {
      const inner = emptyFlow()
      const inside = lowestContent(win, element, style, inner, seen)
      holds = inside > -Infinity
      lowest = Math.max(lowest, inside)
      // The last child's bottom margin passes through a block with nothing below the child.
      if (
        placed &&
        flow.before &&
        inner.before &&
        /^(block|list-item|)$/.test(style.display) &&
        sizedByContent(element) &&
        !parseFloat(style.paddingBottom) &&
        !parseFloat(style.borderBottomWidth) &&
        Math.abs(inner.before.bottom - rect.bottom) < 1
      ) {
        flow.before = { bottom: flow.before.bottom, margin: collapse(margin, inner.before.margin) }
      }
    }
    if (!holds && (rect.width || rect.height)) seen.bottom = Math.max(seen.bottom, rect.bottom)
  }
  return lowest
}

/**
 * How low the content itself reaches, leaving out the boxes around it: the text, and the boxes with nothing
 * in them. A wrapper as tall as its frame hides from the height that what is inside it has shrunk, and this
 * shows it.
 *
 * @typedef {{ bottom: number }} Seen
 */

/**
 * @param {Document} doc
 * @param {Seen} [seen] Given the lowest content's bottom edge.
 * @returns {number} The content height in CSS pixels, or 0 when the document has nothing to measure.
 */
export function measureHeight(doc, seen = { bottom: -Infinity }) {
  const win = doc.defaultView
  const root = doc.documentElement
  const body = doc.body
  if (!win || !root || !body) return 0

  seen.bottom = -Infinity
  const content = lowestContent(win, body, win.getComputedStyle(body), emptyFlow(), seen)
  seen.bottom += win.scrollY || 0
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
