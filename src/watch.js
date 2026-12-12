import { measureHeight } from './measure.js'

/**
 * Calls back when something happens that can change a page's height, at most once per animation frame.
 *
 * @param {Document} doc The page to watch.
 * @param {Window} scheduler The window whose animation frames pace the callbacks.
 * @param {(contentChanged: boolean) => void} changed `contentChanged` is false when only sizes moved, which
 *   includes the frame being resized.
 * @returns {() => void} Stops watching.
 */
export function watchSize(doc, scheduler, changed) {
  const win = /** @type {Window & typeof globalThis} */ (doc.defaultView)
  let stopped = false
  /** @type {number | undefined} */
  let queued
  let contentChanged = false

  function schedule() {
    if (stopped || queued !== undefined) return
    queued = scheduler.requestAnimationFrame(() => {
      queued = undefined
      const content = contentChanged
      contentChanged = false
      if (!stopped) changed(content)
    })
  }

  function scheduleContent() {
    contentChanged = true
    schedule()
  }

  const resizeObserver = win.ResizeObserver ? new win.ResizeObserver(schedule) : null
  if (doc.documentElement) resizeObserver?.observe(doc.documentElement)
  if (doc.body) resizeObserver?.observe(doc.body)

  const mutationObserver = new win.MutationObserver(scheduleContent)
  mutationObserver.observe(doc.documentElement, {
    attributes: true,
    characterData: true,
    childList: true,
    subtree: true,
  })

  // `load` does not bubble, so late images and frames are caught in the capture phase.
  const events = ['load', 'transitionend', 'animationend', 'change', 'toggle']
  for (const type of events) doc.addEventListener(type, scheduleContent, true)
  win.addEventListener('resize', schedule)
  doc.fonts?.addEventListener?.('loadingdone', scheduleContent)

  return function stop() {
    stopped = true
    if (queued !== undefined) scheduler.cancelAnimationFrame(queued)
    resizeObserver?.disconnect()
    mutationObserver.disconnect()
    for (const type of events) doc.removeEventListener(type, scheduleContent, true)
    win.removeEventListener('resize', schedule)
    doc.fonts?.removeEventListener?.('loadingdone', scheduleContent)
  }
}

/** How many times in a row the frame's own resizing may make the content taller before growth stops. */
export const GROWTH_LIMIT = 3

/**
 * Reports a page's content height now and after each change.
 *
 * A page sized from the viewport, such as a `height: 100%` wrapper inside a body with a margin, gets taller
 * every time its frame does, without end. Growth that follows only from the frame being resized is therefore
 * reported a few times and then ignored until the content itself changes.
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

  /** @param {boolean} contentChanged */
  function measure(contentChanged) {
    const next = measureHeight(doc)
    const nextViewport = doc.documentElement.clientHeight
    if (!contentChanged && nextViewport > viewport && next > height) growth += 1
    else if (contentChanged) growth = 0
    viewport = nextViewport
    if (growth > GROWTH_LIMIT) return
    height = next
    report(next)
  }

  const stop = watchSize(doc, scheduler, measure)
  measure(true)
  return stop
}
