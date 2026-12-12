import { measureHeight } from './measure.js'

/** Milliseconds to wait for an animation frame before going ahead without one. */
const FRAME_WAIT = 100

/**
 * Calls back when something happens that can change a page's height, at most once per animation frame.
 *
 * A browser holds back the animation frames of a cross-origin frame that is off the screen, so a timer runs
 * the callback when no animation frame has come. It is set by a change and never repeats.
 *
 * @param {Document} doc The page to watch.
 * @param {Window} scheduler The window whose animation frames pace the callbacks.
 * @param {() => void} changed
 * @returns {() => void} Stops watching.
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

  return function stop() {
    stopped = true
    cancel()
    resizeObserver?.disconnect()
    mutationObserver.disconnect()
    for (const type of events) doc.removeEventListener(type, schedule, true)
    win.removeEventListener('resize', schedule)
    doc.fonts?.removeEventListener?.('loadingdone', schedule)
  }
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
 * every time its frame does. That is not detected here (UAMS-Web/uams-iframe-resizer#19); the frame's
 * `maxHeight` is what bounds it.
 *
 * @param {Document} doc The page to measure.
 * @param {Window} scheduler The window whose animation frames pace the measurements.
 * @param {(height: number) => void} report
 * @returns {() => void} Stops following.
 */
export function followHeight(doc, scheduler, report) {
  function measure() {
    const height = measureHeight(doc)
    // Zero means nothing to measure, and stays zero.
    report(height && height + scrollbarHeight(doc))
  }
  const stop = watchSize(doc, scheduler, measure)
  measure()
  return stop
}
