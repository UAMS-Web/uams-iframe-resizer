import { measureHeight } from './measure.js'
import { PROBE_BY } from './probe.js'

/** Milliseconds to wait for an animation frame before going ahead without one. */
const FRAME_WAIT = 100

/** Milliseconds without a further change of size before one inside the page is measured. */
const QUIET = 100

/** How many times a probe that could not be finished is tried again for the same height. */
const PROBE_TRIES = 3

/**
 * Calls back when something happens that can change a page's height, at most once per animation frame.
 *
 * A browser holds back the animation frames of a cross-origin frame that is off the screen, so a timer runs
 * the callback when no animation frame has come. It is set by a change and never repeats.
 *
 * @param {Document} doc The page to watch.
 * @param {Window} scheduler The window whose animation frames pace the callbacks.
 * @param {() => void} changed
 * @param {() => void} [edited] Called for a change of the page's nodes or attributes, or a late load.
 * @returns {{ stop: () => void, schedule: () => void }} `schedule` asks for one more callback.
 */
export function watchSize(doc, scheduler, changed, edited) {
  const win = /** @type {Window & typeof globalThis} */ (doc.defaultView)
  let stopped = false
  /** @type {number | undefined} */
  let queued
  /** @type {number | undefined} */
  let fallback
  /** @type {number | undefined} */
  let settling

  function cancel() {
    if (queued === undefined) return
    scheduler.cancelAnimationFrame(queued)
    scheduler.clearTimeout(fallback)
    queued = undefined
  }

  function run() {
    cancel()
    if (!stopped) changed()
  }

  function schedule() {
    if (stopped || queued !== undefined) return
    queued = scheduler.requestAnimationFrame(run)
    fallback = scheduler.setTimeout(run, FRAME_WAIT)
  }

  const resizeObserver = win.ResizeObserver ? new win.ResizeObserver(schedule) : null
  if (doc.documentElement) resizeObserver?.observe(doc.documentElement)
  if (doc.body) resizeObserver?.observe(doc.body)

  // The size of every element is watched as well: under a full-height body the page's boxes keep their size
  // while something inside them grows, such as by a `:hover` rule or in a shadow root. Such a change is
  // measured once sizes have stopped changing, so that a transition is not measured, or probed, at each of
  // its steps.
  function settle() {
    scheduler.clearTimeout(settling)
    settling = scheduler.setTimeout(schedule, QUIET)
  }
  const contentObserver = win.ResizeObserver ? new win.ResizeObserver(settle) : null

  /**
   * @param {Node} node
   * @param {'observe' | 'unobserve'} method Applied to the node and to every element in it.
   */
  function sizes(node, method) {
    if (!contentObserver || node.nodeType !== 1) return
    const element = /** @type {Element} */ (node)
    contentObserver[method](element)
    for (const each of element.getElementsByTagName('*')) contentObserver[method](each)
  }
  if (doc.documentElement) sizes(doc.documentElement, 'observe')

  const mutationObserver = new win.MutationObserver((records) => {
    for (const record of records) {
      // One that was moved is still on the page.
      for (const node of record.removedNodes) if (!node.isConnected) sizes(node, 'unobserve')
      for (const node of record.addedNodes) if (node.isConnected) sizes(node, 'observe')
    }
    edited?.()
    schedule()
  })
  mutationObserver.observe(doc.documentElement, {
    attributes: true,
    characterData: true,
    childList: true,
    subtree: true,
  })

  // `load` does not bubble, so late images and frames are caught in the capture phase.
  const events = ['load', 'transitionend', 'animationend', 'change', 'toggle', 'focusin', 'focusout']
  for (const type of events) doc.addEventListener(type, schedule, true)
  const loaded = () => edited?.()
  doc.addEventListener('load', loaded, true)
  win.addEventListener('resize', schedule)
  doc.fonts?.addEventListener?.('loadingdone', schedule)

  function stop() {
    stopped = true
    cancel()
    resizeObserver?.disconnect()
    contentObserver?.disconnect()
    scheduler.clearTimeout(settling)
    mutationObserver.disconnect()
    for (const type of events) doc.removeEventListener(type, schedule, true)
    doc.removeEventListener('load', loaded, true)
    win.removeEventListener('resize', schedule)
    doc.fonts?.removeEventListener?.('loadingdone', schedule)
  }

  return { stop, schedule }
}

/**
 * The height a horizontal scrollbar takes from the frame, which the content then does not have. It is nothing
 * for a page no wider than the frame, or where scrollbars lie over the content.
 *
 * @param {Document} doc
 */
function scrollbarHeight(doc) {
  const win = doc.defaultView
  const root = doc.documentElement
  // In quirks mode the root's client height is its own and not the viewport's.
  if (!win || doc.compatMode === 'BackCompat' || !(root.scrollWidth > root.clientWidth)) return 0
  return Math.max(0, win.innerHeight - root.clientHeight)
}

/**
 * Reports a page's content height now and after each change.
 *
 * A page sized from the viewport, such as a `height: 100%` wrapper inside a body with a margin, gets taller
 * every time its frame does. It shows as content still taller than the frame once the frame has the height
 * asked for. The frame is then made taller for a moment, and where the content grows by as much, the page is
 * measured at the frame's starting height, which does not move with the heights it is given. A page that
 * answers a resize later, such as from a delayed handler, is not caught; the frame's `maxHeight` bounds it.
 *
 * @param {Document} doc The page to measure.
 * @param {Window} scheduler The window whose animation frames pace the measurements.
 * @param {(height: number) => void} report
 * @param {(to: import('./probe.js').ProbeTo) => Promise<boolean>} [probe] Changes the frame's height for a
 *   moment, resolving once this page has it. Without it nothing is probed.
 * @returns {() => void} Stops following.
 */
export function followHeight(doc, scheduler, report, probe) {
  const view = /** @type {Window} */ (doc.defaultView)
  let stopped = false
  let probing = false
  /** Whether the page has been seen to grow with its frame. */
  let follows = false
  /** @type {{ height: number, probed: boolean } | undefined} A height asked for that the frame has not had. */
  let asked
  /** @type {number | undefined} */
  let last
  /** @type {string | undefined} A height and frame height already accounted for. */
  let settled
  let failed = 0
  /** @type {number | undefined} How low the content reached at the measurement before this one. */
  let before
  /** The frame's height at that measurement. */
  let beforeFrame = 0
  /** Whether the content has moved up with nothing yet to show what that did to the height it needs. */
  let moved = false
  /** How high the content has been found to reach with nothing to change for it. */
  let quiet = Infinity
  /** Whether a probe has shown that the page does not grow with its frame, which holds for the document. */
  let fixed = false
  /** Whether the page has changed since a probe last measured it. */
  let edited = false
  const seen = { bottom: 0 }

  function read() {
    const height = measureHeight(doc, seen)
    // Zero means nothing to measure, and stays zero.
    return height && height + scrollbarHeight(doc)
  }

  /**
   * @param {number} height
   * @param {boolean} [probed] Whether the height came from a probe.
   */
  function send(height, probed = false) {
    if (height && height !== last && Math.abs(view.innerHeight - height) > 1) asked = { height, probed }
    last = height
    report(height)
  }

  function measure() {
    if (probing) return
    const height = read()
    if (!probe || !height) return report(height)
    const frame = view.innerHeight
    const over = height > frame + 1
    const key = `${height}:${frame}`
    // A frame that got shorter moves what hangs from its bottom, which says nothing about the content.
    if (before !== undefined && frame >= beforeFrame - 1 && seen.bottom < before - 1) moved = true
    before = seen.bottom
    beforeFrame = frame
    // A wrapper as tall as the frame hides that what is inside it has moved up, and only a probe can then tell.
    // A shorter height says what the page needs. So does a taller one, unless the page grows with its frame,
    // where a margin around the wrapper makes it taller than the frame whatever is inside.
    if (height < frame - 1 || (!follows && height > frame + 1)) {
      moved = false
      quiet = Infinity
    }
    const hidden = moved && (follows || !fixed) && seen.bottom < quiet - 1
    if (asked && Math.abs(frame - asked.height) <= 1) {
      const { probed } = asked
      asked = undefined
      if (over) {
        // A probed height holds only for the page it was measured on.
        if (probed && !edited) settled = key
        else check(height)
        return
      }
    }
    if (hidden) {
      check(height)
      return
    } else if (follows && over) {
      if (key !== settled) check(height)
      return
    } else if (follows && asked && height >= frame - 1) {
      // The height read is only the frame's own, which the one asked for has yet to replace.
      return
    }
    send(height)
  }

  /** @param {number} height The content's, which is more than the frame's. */
  async function check(height) {
    const change = /** @type {NonNullable<typeof probe>} */ (probe)
    const frame = view.innerHeight
    let result = height
    let probed = false
    /** @type {number | undefined} What a page not yet known to follow its frame read in a taller one. */
    let tallest
    probing = true
    try {
      // A page once seen to follow its frame is measured at the start from then on, which holds for any
      // page, and also works where the frame is held at a height and cannot be made taller.
      if (!follows && (await change('taller')) && view.innerHeight - frame >= PROBE_BY - 1) {
        tallest = read()
        follows = tallest - height >= PROBE_BY - 2
        fixed = !follows
      }
      if (follows) {
        probed = await change('start')
        edited = false
        result = probed ? read() : 0
      }
    } finally {
      const restored = await change('back')
      // A page that follows its frame comes down again with it. One that grew for its own reasons, just as the
      // frame was made taller, does not.
      if (restored && follows && tallest !== undefined) {
        const now = read()
        if (tallest - now < PROBE_BY - 2) {
          follows = false
          fixed = true
          probed = false
          result = now
        }
      }
      probing = false
    }
    if (stopped) return
    // The same height in the same frame is not probed again, unless the probe could not be finished.
    if (follows) {
      failed = probed ? 0 : failed + 1
      if (probed || failed >= PROBE_TRIES) {
        settled = `${height}:${frame}`
        failed = 0
        moved = false
        // Content that only moves about, as in a carousel, is not probed again until it reaches higher.
        // The height already asked for changes nothing either, as for a frame held at its tallest.
        quiet = probed && (result === last || Math.abs(result - frame) <= 1) ? (before ?? Infinity) : Infinity
      }
    } else {
      moved = false
      quiet = before ?? Infinity
    }
    if (result) send(result, probed)
    // For what changed while the frame was being probed.
    schedule()
  }

  const { stop, schedule } = watchSize(doc, scheduler, measure, () => (edited = true))
  measure()
  return () => {
    stopped = true
    stop()
  }
}
