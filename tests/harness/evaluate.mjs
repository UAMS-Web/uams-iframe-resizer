// The harness's pass and fail decisions, kept apart from the browser so they can be tested on their own.

/** How far a frame may be from the needed height, in CSS pixels, and still count as sized. */
export const TOLERANCE = 2

/**
 * What a frame's height means against the height its content needs.
 *
 * @param {{ framed: boolean, height: number, needed: number | null, settled?: boolean }} reading `framed` is
 *   false when the browser refused to show the page in the frame, `needed` is null for a page that no
 *   height fits, and `settled` is false when the height was still changing when the run stopped waiting.
 * @returns {'sized' | 'clipped' | 'blank-space' | 'empty' | 'unsettled' | 'no-fit'}
 */
export function judge({ framed, height, needed, settled = true }) {
  if (!framed) return 'empty'
  if (!settled) return 'unsettled'
  if (needed === null) return 'no-fit'
  if (!(needed > 0) || !(height >= 0)) throw new Error(`cannot judge a height of ${height} against ${needed}`)
  if (height < needed - TOLERANCE) return 'clipped'
  if (height > needed + TOLERANCE) return 'blank-space'
  return 'sized'
}

/**
 * What the frame did between two moments, from every height it was rendered at.
 *
 * @param {{ at: number, height: number }[]} rendered Heights in order, the first being the starting one.
 * @param {number} since
 * @returns {{ changes: number, moved: number, ms: number | null }} `moved` is the total of the pixels the
 *   content below the frame was shifted, and `ms` the time from `since` to the last change.
 */
export function shift(rendered, since) {
  let changes = 0
  let moved = 0
  let last = null
  for (let i = 1; i < rendered.length; i += 1) {
    const by = Math.abs(rendered[i].height - rendered[i - 1].height)
    if (rendered[i].at < since || !by) continue
    changes += 1
    moved += by
    last = rendered[i].at
  }
  return { changes, moved: Math.round(moved), ms: last === null ? null : Math.round(last - since) }
}

/**
 * Judges every stage of one run: a run is sized only if every stage is.
 *
 * @param {{ framed: boolean, stages: { name: string, height: number, needed: number }[] }} run
 */
export function judgeRun({ framed, stages }) {
  if (!stages.length) throw new Error('a run with no stage has nothing to judge')
  const verdicts = stages.map((stage) => ({ ...stage, verdict: judge({ framed, ...stage }) }))
  return { sized: verdicts.every((stage) => stage.verdict === 'sized'), stages: verdicts }
}

/**
 * Whether the harness has shown it can tell a sized frame from an empty one: every refused control must
 * fail, and a control that is framed normally must pass.
 *
 * @param {{ id: string, framed: boolean, stages: { name: string, height: number, needed: number }[] }[]} runs
 */
export function controlHolds(runs) {
  const controls = (prefix) => runs.filter((run) => run.id.startsWith(prefix))
  const refused = controls('control/refused-')
  const allowed = controls('control/framed-')
  return (
    refused.length > 0 &&
    allowed.length > 0 &&
    refused.every((run) => !judgeRun(run).sized) &&
    allowed.every((run) => judgeRun(run).sized)
  )
}

/**
 * A measurement is right only if it matched the needed height in both a short and a tall frame: a reading
 * that follows the frame passes in one of them and fails in the other.
 *
 * @param {{ short: number, tall: number, needed: number }} reading
 */
export function readingHolds({ short, tall, needed }) {
  return [short, tall].every((height) => Math.abs(height - needed) <= TOLERANCE)
}

/** The budget for a change in a framed page to reach the parent, in milliseconds, by page size. */
export const BUDGET = { small: 50, large: 250 }

/**
 * Whether the child script did what it is required to. Pages sized from the viewport are recorded and not
 * required.
 *
 * @param {{ id: string, framed: boolean, stages: { name: string, height: number, needed: number, messages?: number }[] }[]} runs
 * @param {string[]} viewport The layouts sized from the viewport.
 * @returns {string[]} What failed, empty when nothing did.
 */
export function childFailures(runs, viewport) {
  const mine = runs.filter((run) => run.id.startsWith('child/') || run.id.endsWith('/child'))
  if (!mine.length) return ['no run used the child script']
  const exempt = viewport.map((layout) => `layout/${layout}/child`)
  const failures = []
  for (const run of mine) {
    if (exempt.includes(run.id)) continue
    // A child that was not given this parent must leave the frame as it was.
    if (run.id === 'child/other-parent-origin') {
      if (run.stages.some((stage) => stage.height !== 150)) failures.push(`${run.id}: the frame was resized`)
    } else if (!judgeRun(run).sized) failures.push(`${run.id}: not sized`)
    if (run.id === 'child/burst' && run.stages.at(-1).messages !== 1) {
      failures.push(`${run.id}: a burst sent ${run.stages.at(-1).messages} heights`)
    }
  }
  return failures
}

/** The runs a page that grows with its frame, or only appears to, must be sized in. */
export const PROBE_RUNS = ['viewport-wrapper', 'viewport-min-height']
  .flatMap((layout) => [`layout/${layout}/core`, `layout/${layout}/child`])
  .concat(
    ['grow/viewport-wrapper', 'shrink/wrapper-content', 'shrink/wrapper-content-margin'].flatMap((id) =>
      ['resizer', 'child-script', 'other-site'].map((source) => `${id}/${source}`),
    ),
    // Growth that changes no node or attribute, under a full-height body (#43).
    ['rule', 'shadow'].flatMap((act) => ['resizer', 'child-script'].map((source) => `case/full-height/${act}/${source}`)),
  )

/**
 * @param {{ id: string, framed: boolean, stages: { name: string, height: number, needed: number }[] }[]} runs
 * @returns {string[]} What failed, empty when nothing did.
 */
export function probeFailures(runs) {
  return PROBE_RUNS.flatMap((id) => {
    const run = runs.find((each) => each.id === id)
    if (!run) return [`${id}: not run`]
    return judgeRun(run).sized ? [] : [`${id}: not sized`]
  })
}

/**
 * Whether the resizer's native sizing option did what it is required to: every `option/` run is sized, which
 * for a page that did not opt in means the frame kept its starting height.
 *
 * @param {Record<string, any>[]} runs
 * @param {boolean} supported Whether the browser has `frame-sizing`. Without it there is nothing to require.
 */
export function optionFailures(runs, supported) {
  if (!supported) return []
  const mine = runs.filter((run) => run.id.startsWith('option/'))
  if (!mine.length) return ['no run used the native sizing option']
  return mine.filter((run) => !judgeRun(run).sized).map((run) => `${run.id}: not sized`)
}

/**
 * Whether a form that asks to be shown is shown after each step. With the host's option off the frame's top
 * must stay out of sight, which shows that the check can fail.
 *
 * @param {Record<string, any>[]} runs
 */
export function revealFailures(runs) {
  const mine = runs.filter((run) => run.id.startsWith('reveal/'))
  if (!mine.length) return ['no run asked for a frame to be shown']
  const failures = []
  for (const run of mine) {
    const steps = run.stages.slice(1)
    const on = run.id.endsWith('/on')
    if (!judgeRun(run).sized) failures.push(`${run.id}: not sized`)
    if (!steps.length || !steps.every((stage) => stage.inView === on)) {
      failures.push(`${run.id}: the frame's top was ${on ? 'not ' : ''}in view after a step`)
    }
  }
  return failures
}

/**
 * The height must reach the parent within budget wherever the form is. It must also be rendered within budget
 * for a form on another site. One that shares the parent's process holds the parent's rendering back while
 * it lays out and measures itself again, and that figure is recorded only.
 */
export const BUDGETED = [
  'port.html.arrived',
  'port.css.arrived',
  'port.churn.arrived',
  'site.html.arrived',
  'site.css.arrived',
  'site.churn.arrived',
  'site.html.rendered',
  'site.css.rendered',
  'site.churn.rendered',
]

/**
 * @param {Record<string, any>[]} costs One entry for each page size, with the child's figures by name.
 * @returns {string[]} The figures that are over budget, or missing.
 */
export function budgetFailures(costs) {
  if (!costs.length) return ['no cost was measured']
  const failures = []
  for (const cost of costs) {
    for (const figure of BUDGETED) {
      if (!(cost[figure] <= BUDGET[cost.size])) failures.push(`${cost.size} page, ${figure}: ${cost[figure]}ms`)
    }
  }
  return failures
}
