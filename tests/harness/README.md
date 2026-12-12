# Harness

A parent page and a form page served from two origins (two ports on `127.0.0.1`), run in the Chrome or Edge on this machine. No vendor script is used.

```bash
npm run build
npm run harness
```

The command rewrites [`RESULTS.md`](RESULTS.md) and exits non-zero when its controls do not hold: a form that refuses framing must fail the "frame sized" check, and one that allows it must pass. `BROWSER_PATH` picks a browser and `npm run harness -- --headed` shows it. It has been run headless on Windows only, and CI does not run it; `npm test` covers its pass and fail decisions.

Each switch is crossed with the switches it can interact with, not with every other one:

| Switch | Values | Run with |
| --- | --- | --- |
| Framing | allowed, `frame-ancestors` naming the parent, `X-Frame-Options`, `frame-ancestors 'self'` | fixed height, `frame-sizing`, the resizer |
| Meta tag | none, no `content`, `allow-origins=*`, the parent's origin, another origin | same and cross origin, with and without `requestResize()`, growing and shrinking |
| Explicit height | attribute, CSS, script | `frame-sizing` |
| Layout | the fixtures in `fixtures.mjs` | `frame-sizing` cross origin, the resizer same origin |
| Multi-step | steps swapped on one page, steps that reload | both ways of sizing |
| Page size | 8 elements, about 20,000 | both ways of sizing |
| Message source | a height that is too small, or too large | `frame-sizing` |

The resizer has no child script yet (#14), so a cross-origin frame has nothing to report its height, and the `framing/*/core` runs stay at 150px.

## Answers

Measured in Google Chrome 158, headless, on Windows 11, on the date in `RESULTS.md`. Firefox and Safari are not measured.

**Does an explicit height override `frame-sizing: content-height`?** Yes. A `height` attribute, a CSS height and a height set by a script after load each held the frame at that height, through growth and shrinking.

**What size does a frame get when the form's page has not opted in?** The browser's default of 150px.

**Does native sizing work across origins without extra setup?** No, and not within one origin either. The meta tag needs `content="allow-origins=..."`. With `*` or the parent's origin the frame was sized, same origin and cross origin alike. With no `content`, or another origin, it stayed at 150px.

**Does a form that grows after load follow without `requestResize()`?** No. A page grown by 300px stayed at its first height, and a page that appended rows on a timer was held at 100px of 700px. With `requestResize()` the frame followed, with one change of height at each stage.

**How long does a change take to reach the frame, and what does it cost?** See the cost table. On the large page the resizer's measurement, including the layout it forces, took about 60ms. A change was rendered at the frame's new height after about 120 to 150ms with the resizer and about 70 to 100ms with native sizing, and on the small page both took under 15ms. These are same-origin frames, and the figures moved by up to about 30ms between runs. The cost a child script adds to the form's page is not measured, because there is no child script.

The budget for #14, set from these figures on this machine: one measurement within 100ms, and a change rendered at the parent within 250ms on the large page and 50ms on the small one.

**Which layouts defeat which simple height readings?** See the readings table, where "wrong" means a reading that was off in a 150px or a 2000px frame.

- `documentElement.scrollHeight` is never less than the frame's height, so it was wrong for every fixture.
- `body.scrollHeight` and `body.offsetHeight` missed absolutely positioned content, collapsing margins and CSS `zoom`, and followed the frame at `height: 100%`. `body.offsetHeight` also missed floated content.
- The `documentElement` rectangle missed absolutely positioned content and followed the frame at `height: 100%`.
- The resizer's content walk was wrong for pages sized from the viewport. It places a stuck `position: sticky; bottom: 0` element after the content before it, in a block or flex column parent. Grid, flex rows, `column-reverse`, `order` on the footer and other `bottom` values are not handled, and loose text before the footer can leave it short by some of its line height. A margin below the last child of a wrapper before the footer is counted only where the browser tells a set height from an automatic one, which Firefox does not.

Browser zoom is not measured; the zoom fixture uses CSS `zoom`.

**What happens when native sizing and a message source act on one frame?** The source wins. The resizer applies a message as an explicit height, which overrides `frame-sizing`: the frame stayed at the message's 250px or 900px while the page needed 400px and then 700px.

## Multi-step forms

Both kinds of two-step form were sized at each step, Next and Back, by the resizer and by native sizing, with one change of height per step. Sizing did not scroll the parent: the frame's top stayed where it was, including on the step back from the tall page, which leaves the reader where the tall step ended. Nothing was clicked or focused inside the frame, so what a reader's own click does to the scroll position is not measured.

## Pages sized from the viewport

Both kinds of sizing can climb. The resizer grew the `viewport-wrapper` and `viewport-handler` fixtures without settling within 10s. Native sizing settled the wrapper 8px short, and climbed with the handler page, which calls `requestResize()` after it changes. Making the frame 100px taller and measuring again at once showed 100px of growth for the two pages sized by CSS, none for the page sized by a resize handler, and none for any other layout fixture. The decision on detection is #19.
