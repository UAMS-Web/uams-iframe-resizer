/**
 * Sizes a frame whose origin is the page's own by reading its document, so the framed page needs no script.
 */
import { followHeight } from './watch.js'

/** @type {import('./core.js').SizingSource} */
export const sameOrigin = {
  name: 'same-origin',
  attach({ frame, origin, size, probe }) {
    const view = /** @type {Window} */ (frame.ownerDocument.defaultView)
    // Compared before the frame is touched: a cross-origin frame's document is never read.
    if (origin !== view.location.origin) return null

    let doc
    try {
      doc = frame.contentDocument
      // The empty document a frame holds before its page arrives is not the page.
      if (!doc || !doc.body || doc.location.href === 'about:blank') return null
    } catch {
      // The frame has moved to another origin, which the browser reports by refusing the read.
      return null
    }

    return { detach: followHeight(doc, view, size, async (to) => probe(to) !== null) }
  },
}
