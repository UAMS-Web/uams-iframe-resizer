// Turns what the parent posted into the results document.
import { controlHolds, judgeRun, readingHolds, TOLERANCE } from './evaluate.mjs'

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
 * @returns {{ markdown: string, ok: boolean }} `ok` is false when the harness could not show it can fail.
 */
export function report(results, { date, system, headed }) {
  const ok = controlHolds(results.runs)
  const runs = results.runs.map((run) => {
    const { stages } = judgeRun(run)
    return [
      `\`${run.id}\``,
      stages.map((s) => `${s.name} ${s.height}/${s.needed}: ${s.verdict}`).join('; '),
      run.firstMs ?? 'no change',
      `${run.changes} (${run.moved}px)`,
      stages
        .slice(1)
        .map((s) => `${s.ms}ms${s.top === undefined ? '' : `, top ${s.topBefore} to ${s.top}`}`)
        .join('; ') || '-',
      run.states.join(' > ') || '-',
    ]
  })
  const methods = Object.keys(results.readings[0].short)
  const readings = results.readings.map((r) => [
    `\`${r.layout}\``,
    r.needed,
    ...methods.map((method) => {
      const pair = { short: r.short[method], tall: r.tall[method], needed: r.needed }
      return `${pair.short} / ${pair.tall}${readingHolds(pair) ? '' : ' (wrong)'}`
    }),
    `${r.follows.atOnce} / ${r.follows.later}`,
  ])

  const markdown = `# Harness results

Written by \`npm run harness\`. Do not edit by hand.

- Date: ${date}
- Browser: ${browserName(results)}${headed ? '' : ', headless'}
- System: ${system}
- \`CSS.supports('frame-sizing', 'content-height')\`: ${results.native}
- Not measured: Firefox and Safari.
- Control (a form that refuses framing fails the "frame sized" check): ${ok ? 'held' : '**FAILED, so no result below can be trusted**'}

## Runs

Each stage reads "height/needed: verdict", in CSS pixels, with a tolerance of ${TOLERANCE}. "First ms" is from setting the frame's address to its last change of height. "Changes" counts changes of height while loading and the pixels moved by them, which is the layout shift below the frame. Later stages give the time from the request to the last change, read every 16ms, and 0ms means no change. The multi-step runs have content above and below the frame, and each step starts with the frame's bottom at the bottom of the viewport; "top" is the frame's top relative to the viewport before and after the step.

${table(['Run', 'Stages', 'First ms', 'Changes', 'Later stages', 'Resizer states'], runs)}

## Height readings by layout

Each cell is the reading in a 150px frame and in a 2000px frame. The last column is how many pixels the content grew when only the frame was made 100px taller, at once and 300ms later.

${table(['Layout', 'Needed', ...methods, 'Follows the frame'], readings)}

## Cost

One measurement is the resizer's content walk, run from the parent on a same-origin frame (median of 9). The other columns are the time from a change in the page to the frame's new height (median of 5), with \`requestResize()\` called for native sizing.

${table(
  ['Page', 'Elements', 'One measurement, ms', 'Resizer, HTML change, ms', 'Resizer, CSS change, ms', 'Native, HTML change, ms', 'Native, CSS change, ms'],
  results.cost.map((c) => [c.size, c.elements, c.measureMs, c['core.html'], c['core.css'], c['native.html'], c['native.css']]),
)}
`
  return { markdown, ok }
}
