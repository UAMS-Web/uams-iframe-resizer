// Turns what the parent posted into the results document.
import { BUDGET, budgetFailures, childFailures, controlHolds, judgeRun, optionFailures, probeFailures, readingHolds, revealFailures, TOLERANCE } from './evaluate.mjs'
import { LAYOUTS } from './fixtures.mjs'

const table = (head, rows) =>
  [`| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`, ...rows.map((row) => `| ${row.join(' | ')} |`)].join(
    '\n',
  )

/** The browser's name and version, from what it says about itself. */
export function browserName({ brands, userAgent }) {
  const brand = brands?.find(({ brand }) => !/Not.A.Brand|^Chromium$/i.test(brand))
  if (brand) return `${brand.brand} ${brand.version}`
  return userAgent.match(/(Edg|Chrome|Firefox)\/[\d.]+/)?.[0] ?? userAgent
}

/**
 * @returns {{ markdown: string, ok: boolean }} `ok` is false when the harness could not show it can fail, or
 *   the child script missed a height or its budget.
 */
export function report(results, { date, system, headed }) {
  const held = controlHolds(results.runs)
  const viewport = Object.keys(LAYOUTS).filter((layout) => LAYOUTS[layout].viewport)
  const failures = [
    ...childFailures(results.runs, viewport),
    ...budgetFailures(results.cost),
    ...optionFailures(results.runs, results.native),
    ...revealFailures(results.runs),
    ...probeFailures(results.runs),
  ]
  const ok = held && !failures.length
  const shown = (s) => {
    const height = s.verdict === 'unsettled' ? `still changing at ${s.height}` : s.height
    return `${s.name} ${height}/${s.needed ?? 'none'}: ${s.verdict}`
  }
  const shifts = (s) => (s.changes ? `${s.changes} (${s.moved}px), ${s.ms}ms` : 'none')
  const runs = results.runs.map((run) => {
    const { stages } = judgeRun(run)
    return [
      `\`${run.id}\``,
      stages.map(shown).join('; '),
      stages.map(shifts).join('; '),
      stages
        .filter((s) => s.top !== undefined)
        .map((s) => `${s.topBefore} to ${s.top}`)
        .join('; ') || '-',
      run.states.join(' > ') || '-',
    ]
  })
  const methods = Object.keys(results.readings[0].short)
  const readings = results.readings.map((r) => [
    `\`${r.layout}\``,
    r.needed ?? 'none',
    ...methods.map((method) => {
      const pair = { short: r.short[method], tall: r.tall[method], needed: r.needed }
      const wrong = r.needed !== null && !readingHolds(pair)
      return `${pair.short} / ${pair.tall}${wrong ? ' (wrong)' : ''}`
    }),
    `${r.follows.atOnce} / ${r.follows.later}`,
  ])

  const cases = results.runs
    .filter((run) => run.case)
    .flatMap((run) =>
      judgeRun(run).stages.map((s) => [
        `\`${run.id}\``,
        s.name,
        s.needed,
        // A frame that never settles would list hundreds.
        `${s.heights.slice(0, 6).join(', ') || 'no change'}${s.heights.length > 6 ? ` and ${s.heights.length - 6} more` : ''}`,
        s.height,
        s.width,
        s.verdict,
      ]),
    )
  const observing = results.cost.filter((c) => c.observing).map((c) => c.observing)

  const markdown = `# Harness results

Written by \`npm run harness\`. Do not edit by hand.

- Date: ${date}
- Browser: ${browserName(results)}${headed ? '' : ', headless'}
- System: ${system}
- \`CSS.supports('frame-sizing', 'content-height')\`: ${results.native}
- Not measured: Firefox and Safari.
- Controls (a form that refuses framing fails the "frame sized" check, and one that allows it passes): ${held ? 'held' : '**FAILED, so no result below can be trusted**'}
- Child script (every height it is required to report, and ${BUDGET.small}ms small, ${BUDGET.large}ms large for a change to reach the parent): ${failures.length ? `**FAILED**: ${failures.join('; ')}` : 'held'}

## Runs

Each stage reads "height/needed: verdict", in CSS pixels, with a tolerance of ${TOLERANCE}. "unsettled" is a height still changing after 10s, and "no-fit" a page that no height fits. "Shift" is, for each stage, how many times the rendered height changed, the pixels the content below the frame moved in total, and the time from setting the address or asking for the change to the last of them. The multi-step runs have content above and below the frame, and each step starts with the frame's bottom at the bottom of the viewport; "top" is the frame's top before and after the step, which shows only whether sizing scrolled the parent, since nothing is clicked or focused inside the frame.

${table(['Run', 'Stages', 'Shift by stage', 'Top by step', 'Resizer states'], runs)}

## Scrollbars and full-height bodies

The cases of #23, in a frame 400px wide that starts 150px tall, by the resizer on the same origin and by the child script from another. They are recorded and not required. "Rendered heights" is each new height the frame was rendered at during the stage, and "page width" the width the page had for its content at the end, which is under 400 where a scrollbar takes room. \`rule\` adds a style rule that shows 300px, and \`shadow\` adds 300px inside a shadow root; neither changes a node or attribute of the page. \`touch\` then changes an attribute.

${table(['Run', 'Stage', 'Needed', 'Rendered heights', 'Height', 'Page width', 'Verdict'], cases)}

## Cost of observing more boxes

The large page, same origin, with the resizer attached and a further \`ResizeObserver\` in the framed page over no box, each child of \`body\` or every element in it. Medians of five rounds that take the three in turn. "Start" is the time until the observer's first report. An observer that also followed added and removed elements is not measured.

${table(
  ['Observed', 'Boxes', 'Start, ms', 'HTML change, ms', 'CSS change, ms'],
  observing.flatMap((o) =>
    ['none', 'children', 'all'].map((name) => [name, o[`${name}.boxes`], o[`${name}.start`], o[`${name}.html`], o[`${name}.css`]]),
  ),
)}

## Height readings by layout

Each cell is the reading in a 150px frame and in a 2000px frame. The last column is how many pixels the content grew when only the frame was made 100px taller, at once and 300ms later.

${table(['Layout', 'Needed', ...methods, 'Follows the frame'], readings)}

## Cost

All of these are same-origin frames. One measurement is the resizer's content walk after a change that needs a new layout (median of 9). The other columns are the time from a change in the page to the first rendered frame with the new height (median of 5), with \`requestResize()\` called for native sizing.

${table(
  ['Page', 'Elements', 'One measurement, ms', 'Resizer, HTML change, ms', 'Resizer, CSS change, ms', 'Native, HTML change, ms', 'Native, CSS change, ms'],
  results.cost.map((c) => [c.size, c.elements, c.measureMs, c['core.html'], c['core.css'], c['native.html'], c['native.css']]),
)}

## Cost of the child script

Frames from another origin, timed from the message that asks the form for a change (median of 5): until the child's height arrives at the parent, and until the frame is rendered at it. "Another port" is a form on the parent's site, which this browser runs in the parent's process. "Another site" runs in a process of its own. The budget is ${BUDGET.small}ms on the small page and ${BUDGET.large}ms on the large one, for every arrival and for rendering from another site.

${table(
  ['Page', 'Form', 'HTML change, arrived, ms', 'HTML change, rendered, ms', 'CSS change, arrived, ms', 'CSS change, rendered, ms'],
  results.cost.flatMap((c) =>
    ['port', 'site'].map((name) => [
      c.size,
      name === 'port' ? 'another port' : 'another site',
      c[`${name}.html.arrived`],
      c[`${name}.html.rendered`],
      c[`${name}.css.arrived`],
      c[`${name}.css.rendered`],
    ]),
  ),
)}
`
  return { markdown, ok }
}
