// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  BUDGETED,
  budgetFailures,
  childFailures,
  optionFailures,
  revealFailures,
  controlHolds,
  judge,
  judgeRun,
  readingHolds,
  shift,
} from '../harness/evaluate.mjs'
import { browserName } from '../harness/report.mjs'

const stage = (height, needed = 400, name = 'loaded') => ({ name, height, needed })

describe('the harness verdicts', () => {
  it.each([
    [400, 'sized'],
    [402, 'sized'],
    [398, 'sized'],
    [397, 'clipped'],
    [150, 'clipped'],
    [403, 'blank-space'],
  ])('reads a frame of %ipx for 400px of content as %s', (height, verdict) => {
    expect(judge({ framed: true, height, needed: 400 })).toBe(verdict)
  })

  it('calls a refused frame empty, whatever its height', () => {
    expect(judge({ framed: false, height: 400, needed: 400 })).toBe('empty')
  })

  it('refuses to judge without a height to compare', () => {
    expect(() => judge({ framed: true, height: NaN, needed: 400 })).toThrow()
    expect(() => judge({ framed: true, height: 400, needed: 0 })).toThrow()
    expect(() => judgeRun({ framed: true, stages: [] })).toThrow()
  })

  it('passes a run only when every stage is sized', () => {
    expect(judgeRun({ framed: true, stages: [stage(400), stage(700, 700, 'grow')] }).sized).toBe(true)
    expect(judgeRun({ framed: true, stages: [stage(400), stage(400, 700, 'grow')] }).sized).toBe(false)
  })

  it('does not call a height that is still changing sized', () => {
    expect(judge({ framed: true, height: 400, needed: 400, settled: false })).toBe('unsettled')
    expect(judge({ framed: true, height: 400, needed: null })).toBe('no-fit')
  })

  it('counts every rendered change from a moment on', () => {
    const rendered = [
      { at: 0, height: 150 },
      { at: 20, height: 100 },
      { at: 420, height: 500 },
    ]
    expect(shift(rendered, 0)).toEqual({ changes: 2, moved: 450, ms: 420 })
    expect(shift(rendered, 100)).toEqual({ changes: 1, moved: 400, ms: 320 })
    expect(shift(rendered, 500)).toEqual({ changes: 0, moved: 0, ms: null })
  })

  it('holds the controls only when the refused one fails and the framed one passes', () => {
    const refused = { id: 'control/refused-x', framed: false, stages: [stage(250, 250)] }
    const framed = { id: 'control/framed-x', framed: true, stages: [stage(250, 250)] }
    expect(controlHolds([refused, framed])).toBe(true)
    // A detector that sees every frame, and one that sees none, must both fail.
    expect(controlHolds([{ ...refused, framed: true }, framed])).toBe(false)
    expect(controlHolds([refused, { ...framed, framed: false }])).toBe(false)
    expect(controlHolds([refused])).toBe(false)
    expect(controlHolds([framed])).toBe(false)
    expect(controlHolds([])).toBe(false)
  })

  it('holds a reading only when it is right in a short and a tall frame', () => {
    expect(readingHolds({ short: 400, tall: 400, needed: 400 })).toBe(true)
    expect(readingHolds({ short: 400, tall: 2000, needed: 400 })).toBe(false)
  })

  it('fails the child script for a missed height, a resize it should not make, and a burst of changes', () => {
    const run = (id, ...stages) => ({ id, framed: true, stages })
    const good = [
      run('layout/plain/child', stage(400)),
      run('child/other-parent-origin', stage(150)),
      run('child/burst', stage(400), { ...stage(700, 700, 'burst'), messages: 1 }),
      run('layout/plain/native', stage(150)),
    ]
    expect(childFailures(good, [])).toEqual([])
    expect(childFailures([run('layout/plain/child', stage(150))], [])).toEqual(['layout/plain/child: not sized'])
    expect(childFailures([run('steps/swap/child', stage(150))], [])).toHaveLength(1)
    expect(childFailures([run('child/other-parent-origin', stage(400))], [])).toHaveLength(1)
    expect(childFailures([run('child/burst', { ...stage(400), messages: 30 })], [])).toHaveLength(1)
    // A page sized from the viewport is recorded and not required.
    expect(childFailures([run('layout/tall/child', stage(900))], ['tall'])).toEqual([])
    expect(childFailures([run('layout/plain/native', stage(400))], [])).toEqual(['no run used the child script'])
  })

  it('fails a cost that is over budget or was not measured', () => {
    const cost = (size, ms) => ({ size, ...Object.fromEntries(BUDGETED.map((figure) => [figure, ms])) })
    expect(budgetFailures([cost('small', 50), cost('large', 250)])).toEqual([])
    expect(budgetFailures([cost('small', 51)])).toHaveLength(BUDGETED.length)
    expect(budgetFailures([cost('large', 251)])).toHaveLength(BUDGETED.length)
    expect(budgetFailures([{ size: 'small' }])).toHaveLength(BUDGETED.length)
    expect(budgetFailures([])).toEqual(['no cost was measured'])
  })

  it('requires the frame in view after each step, and out of view with the option off', () => {
    const stage = (inView) => ({ name: 'next', height: 760, needed: 760, inView })
    const run = (id, inView) => ({ id, framed: true, stages: [{ name: 'loaded', height: 320, needed: 320 }, stage(inView)] })
    expect(revealFailures([run('reveal/steps-swap/on', true), run('reveal/steps-swap/off', false)])).toEqual([])
    expect(revealFailures([run('reveal/steps-swap/on', false)])).toHaveLength(1)
    expect(revealFailures([run('reveal/steps-swap/off', true)])).toHaveLength(1)
    expect(revealFailures([])).toEqual(['no run asked for a frame to be shown'])
  })

  it('names the browser by its own brand', () => {
    const brands = [
      { brand: 'Not_A Brand', version: '1' },
      { brand: 'Chromium', version: '158.0' },
      { brand: 'Google Chrome', version: '158.0' },
    ]
    expect(browserName({ brands, userAgent: '' })).toBe('Google Chrome 158.0')
    expect(browserName({ userAgent: 'x Chrome/158.0.0.0 y' })).toBe('Chrome/158.0.0.0')
  })
})
