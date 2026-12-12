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
