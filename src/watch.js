import { measureHeight } from './measure.js'
import { PROBE_BY } from './probe.js'

/** Milliseconds to wait for an animation frame before going ahead without one. */
const FRAME_WAIT = 100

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
 * @returns {{ stop: () => void, schedule: () => void }} `schedule` asks for one more callback.
 */
export function watchSize(doc, scheduler, changed) {
  const win = /** @type {Window & typeof globalThis} */ (doc.defaultView)
  let stopped = false
  /** @type {number | undefined} */
  let queued
  /** @type {number | undefined} */
  let fallback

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

  const mutationObserver = new win.MutationObserver(schedule)
  mutationObserver.observe(doc.documentElement, {
    attributes: true,
    characterData: true,
    childList: true,
    subtree: true,
  })

  // `load` does not bubble, so late images and frames are caught in the capture phase.
  const events = ['load', 'transitionend', 'animationend', 'change', 'toggle', 'focusin', 'focusout']
  for (const type of events) doc.addEventListener(type, schedule, true)
  win.addEventListener('resize', schedule)
  doc.fonts?.addEventListener?.('loadingdone', schedule)

  function stop() {
    stopped = true
    cancel()
    resizeObserver?.disconnect()
    mutationObserver.disconnect()
    for (const type of events) doc.removeEventListener(type, schedule, true)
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
  /** @type {{ height: number, frame: number, content: number } | undefined} The measurement before this one. */
  let before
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
    // The content has moved up, and the height, which the frame may be holding up, has not: a wrapper as tall
    // as the frame hides that what is inside it shrank. Only a probe can tell.
    const hidden =
      !!before &&
      frame === before.frame &&
      height >= frame - 1 &&
      height >= before.height - 1 &&
      seen.bottom < before.content - 1
    before = { height, frame, content: seen.bottom }
    if (asked && Math.abs(frame - asked.height) <= 1) {
      const { probed } = asked
      asked = undefined
      if (over) {
        if (probed) settled = key
        else check(height)
        return
      }
    } else if (hidden) {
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
    probing = true
    try {
      // A page once seen to follow its frame is measured at the start from then on, which holds for any
      // page, and also works where the frame is held at a height and cannot be made taller.
      if (!follows && (await change('taller')) && view.innerHeight - frame >= PROBE_BY - 1) {
        follows = read() - height >= PROBE_BY - 2
      }
      if (follows) {
        probed = await change('start')
        result = probed ? read() : 0
      }
    } finally {
      await change('back')
      probing = false
    }
    if (stopped) return
    // The same height in the same frame is not probed again, unless the probe could not be finished.
    if (follows) {
      failed = probed ? 0 : failed + 1
      if (probed || failed >= PROBE_TRIES) {
        settled = `${height}:${frame}`
        failed = 0
      }
    }
    if (result) send(result, probed)
    // For what changed while the frame was being probed.
    schedule()
  }

  const { stop, schedule } = watchSize(doc, scheduler, measure)
  measure()
  return () => {
    stopped = true
    stop()
  }
}
