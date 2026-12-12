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

/** How many like steps in a row mark a page as growing with its frame. */
export const GROWTH_LIMIT = 3

/** Steps further apart than this many milliseconds are not counted together. */
export const GROWTH_WINDOW = 1000

/** A reader who does one of these may well be adding to the page. */
const INPUT = ['click', 'input', 'keydown', 'pointerdown']

/**
 * Reports a page's content height now and after each change.
 *
 * A page sized from the viewport, such as a `height: 100%` wrapper inside a body with a margin, gets taller
 * every time its frame does, without end. Its mark is growth after growth that reaches the same distance past
 * the frame, close together and with no input from the reader, whether the page reacts to the resize at once
 * or later. Such a page is not reported taller again until it is replaced; it may still shrink. A page whose
 * steps keep differing in size is not recognized, which is what the frame's `maxHeight` is for.
 *
 * @param {Document} doc The page to measure.
 * @param {Window} scheduler The window whose animation frames pace the measurements.
 * @param {(height: number) => void} report
 * @returns {() => void} Stops following.
 */
export function followHeight(doc, scheduler, report) {
  let height = 0
  let past = 0
  let grownAt = 0
  let steps = 0
  let ceiling = Infinity

  function measure() {
    const next = measureHeight(doc)
    if (height && next > height) {
      const reach = next - doc.documentElement.clientHeight
      const now = Date.now()
      const alike = reach > 0 && Math.abs(reach - past) <= 1 && now - grownAt <= GROWTH_WINDOW
      steps = alike ? steps + 1 : 0
      past = reach
      grownAt = now
      if (steps >= GROWTH_LIMIT) ceiling = Math.min(ceiling, height)
    } else if (next < height) {
      steps = 0
    }
    height = Math.min(next, ceiling)
    report(height)
  }

  function onInput() {
    steps = 0
    past = 0
  }

  for (const type of INPUT) doc.addEventListener(type, onInput, true)
  const stop = watchSize(doc, scheduler, measure)
  measure()

  return function unfollow() {
    stop()
    for (const type of INPUT) doc.removeEventListener(type, onInput, true)
  }
}
