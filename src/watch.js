import { measureHeight } from './measure.js'

/**
 * Calls back when something happens that can change a page's height, at most once per animation frame.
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

  function schedule() {
    if (stopped || queued !== undefined) return
    queued = scheduler.requestAnimationFrame(() => {
      queued = undefined
      if (!stopped) changed()
    })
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
  const events = ['load', 'transitionend', 'animationend', 'change', 'toggle']
  for (const type of events) doc.addEventListener(type, schedule, true)
  win.addEventListener('resize', schedule)
  doc.fonts?.addEventListener?.('loadingdone', schedule)

  return function stop() {
    stopped = true
    if (queued !== undefined) scheduler.cancelAnimationFrame(queued)
    resizeObserver?.disconnect()
    mutationObserver.disconnect()
    for (const type of events) doc.removeEventListener(type, schedule, true)
    win.removeEventListener('resize', schedule)
    doc.fonts?.removeEventListener?.('loadingdone', schedule)
  }
}

/** How many times in a row the frame's own resizing may make the content taller before growth stops. */
export const GROWTH_LIMIT = 3

/**
 * Reports a page's content height now and after each change.
 *
 * A page sized from the viewport, such as a `height: 100%` wrapper inside a body with a margin, gets taller
 * every time its frame does, without end. The sign is content that grows each time the frame has grown and
 * still reaches as far past the frame as before. After a few such steps, heights that reach that far past the
 * frame are ignored. A page's own scripts may change its attributes on every resize, so a mutation does not
 * clear this; only content that stops following the frame does. A page that grows on every animation frame,
 * as an expanding panel does, can look the same for a step and end at most that one step short.
 *
 * @param {Document} doc The page to measure.
 * @param {Window} scheduler The window whose animation frames pace the measurements.
 * @param {(height: number) => void} report
 * @returns {() => void} Stops following.
 */
export function followHeight(doc, scheduler, report) {
  let height = 0
  let viewport = 0
  let growth = 0
  /** @type {number | null} */
  let runaway = null

  function measure() {
    const next = measureHeight(doc)
    const nextViewport = doc.documentElement.clientHeight
    const excess = next - nextViewport
    if (viewport && nextViewport > viewport && next > height && excess > 0 && excess >= height - viewport - 1) {
      growth += 1
    } else if (next < height || (nextViewport !== viewport && next === height)) {
      growth = 0
    }
    viewport = nextViewport
    if (runaway !== null) {
      if (Math.abs(excess - runaway) <= 1) return
      // The content changed: follow it, and stop again at the first step that only the frame causes.
      runaway = null
      growth = GROWTH_LIMIT
    }
    height = next
    if (growth > GROWTH_LIMIT) {
      runaway = excess
      return
    }
    report(next)
  }

  const stop = watchSize(doc, scheduler, measure)
  measure()
  return stop
}
