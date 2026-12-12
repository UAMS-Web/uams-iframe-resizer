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
  const measure = () => report(measureHeight(doc))
  const stop = watchSize(doc, scheduler, measure)
  measure()
  return stop
}
