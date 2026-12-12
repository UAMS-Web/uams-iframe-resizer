// The harness's pass and fail decisions, kept apart from the browser so they can be tested on their own.

/** How far a frame may be from the needed height, in CSS pixels, and still count as sized. */
export const TOLERANCE = 2

/**
 * What a frame's height means against the height its content needs.
 *
 * @param {{ framed: boolean, height: number, needed: number }} reading `framed` is false when the browser
 *   refused to show the page in the frame.
 * @returns {'sized' | 'clipped' | 'blank-space' | 'empty'}
 */
export function judge({ framed, height, needed }) {
  if (!framed) return 'empty'
  if (!(needed > 0) || !(height >= 0)) throw new Error(`cannot judge a height of ${height} against ${needed}`)
  if (height < needed - TOLERANCE) return 'clipped'
  if (height > needed + TOLERANCE) return 'blank-space'
  return 'sized'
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
 * Whether the harness has shown it can fail: the control, a page that refuses to be framed, must not pass.
 *
 * @param {{ id: string, framed: boolean, stages: { name: string, height: number, needed: number }[] }[]} runs
 */
export function controlHolds(runs) {
  const controls = runs.filter((run) => run.id.startsWith('control/'))
  return controls.length > 0 && controls.every((run) => !judgeRun(run).sized)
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
