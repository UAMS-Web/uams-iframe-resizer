# Harness

A parent page and a form page served from two origins (two ports on `127.0.0.1`), and for the child script also from a second site (`localhost`), run in the Chrome or Edge on this machine. No vendor script is used.

```bash
npm run build
npm run harness
```

The command rewrites [`RESULTS.md`](RESULTS.md) and exits non-zero when its controls do not hold (a form that refuses framing must fail the "frame sized" check, and one that allows it must pass), or when the child script misses a height it is required to report or its budget. `BROWSER_PATH` picks a browser and `npm run harness -- --headed` shows it. It has been run headless on Windows only, and CI does not run it; `npm test` covers its pass and fail decisions.

Each switch is crossed with the switches it can interact with, not with every other one:

| Switch | Values | Run with |
| --- | --- | --- |
| Framing | allowed, `frame-ancestors` naming the parent, `X-Frame-Options`, `frame-ancestors 'self'` | fixed height, `frame-sizing`, the resizer |
| Meta tag | none, no `content`, `allow-origins=*`, the parent's origin, another origin | same and cross origin, with and without `requestResize()`, growing and shrinking |
| Explicit height | attribute, CSS, script | `frame-sizing` |
| Layout | the fixtures in `fixtures.mjs` | `frame-sizing` cross origin, the resizer same origin, the child script with growth and shrinking |
| Multi-step | steps swapped on one page, steps that reload | the resizer same origin, native, the child script |
| The resizer's `nativeSizing` option | opted in, not opted in, with the child script, off the screen, steps | another origin, over a starting height of 250px |
| A scrollbar or a full-height body | wrapped boxes, a full-width square, and 300px added by a style rule or inside a shadow root, with and without scrollbars that take room, and with and without a full-height body | the resizer, same origin, and the child script |
| A host page of its own | a form from another site in the page's HTML, 20 times with the form asking again after load and 20 times without | the resizer's `nativeSizing` |
| Bringing into view | steps swapped and reloaded, with the form asking at each | the resizer's `bringIntoView` on, and off as the control |
| Page size | 8 elements, about 20,000 | the resizer same origin, native, the child script on the parent's site and on another |
| Message source | a height that is too small, or too large | `frame-sizing` |

The `framing/*/core` runs frame a form without the child script from another origin, so they stay at 150px. The `child` runs add it: loading before and after the parent script, with a parent it was not given, with a change of style alone, with a burst of changes, off the screen and from another site. Pages sized from the viewport are recorded and not required.

## Answers

Measured in Google Chrome 158, headless, on Windows 11, on the date in `RESULTS.md`. Firefox and Safari are not measured.

**Does an explicit height override `frame-sizing: content-height`?** Yes. A `height` attribute, a CSS height and a height set by a script after load each held the frame at that height, through growth and shrinking.

**What size does a frame get when the form's page has not opted in?** The browser's default of 150px.

**Does native sizing work across origins without extra setup?** No, and not within one origin either. The meta tag needs `content="allow-origins=..."`. With `*` or the parent's origin the frame was sized, same origin and cross origin alike. With no `content`, or another origin, it stayed at 150px.

**Does a form that grows after load follow without `requestResize()`?** No. A page grown by 300px stayed at its first height, and a page that appended rows on a timer was held at 100px of 700px. With `requestResize()` the frame followed, with one change of height at each stage.

**How long does a change take to reach the frame, and what does it cost?** See the cost table. On the large page the resizer's measurement, including the layout it forces, took about 60ms. A change was rendered at the frame's new height after about 120 to 150ms with the resizer and about 70 to 100ms with native sizing, and on the small page both took under 15ms. These are same-origin frames, and the figures moved by up to about 30ms between runs.

The budget for the child script, set from these figures on this machine before it was written: one measurement within 100ms, and a change at the parent within 250ms on the large page and 50ms on the small one.

**Does the child script meet it?** A change's height reaches the parent within the budget on both pages, and from another site the frame is also redrawn within it. A form on the parent's own site shares its process, and on the large page the frame was redrawn after about 220 to 350ms from run to run: after the parent sizes the frame the child lays out and measures again, holding back the parent's rendering. That figure is recorded and not enforced. One measurement is the same content walk as the resizer's, and was 60 to 100ms on the large page from run to run.

**Does the resizer's native sizing option leave a form that has not opted in alone?** Yes: the `option/` runs kept the 250px starting height with no meta tag and with one naming another origin. An opted-in form was sized, with growth and shrinking through `requestResize()`, on the screen and off it, and through both kinds of steps; with the child script the frame followed without `requestResize()`.

**Is native sizing reliable?** No. A form from another site in the HTML of a host page that is starting up can be left unsized: the `host-page/` runs record it, and are not required to pass, since the fault is the browser's. The `option/host-page/` runs, where the form asks once more a second after load, are required to be sized every time. The other runs, which add their frame to a page that has already rendered, have not shown it.

**Which layouts defeat which simple height readings?** See the readings table, where "wrong" means a reading that was off in a 150px or a 2000px frame.

- `documentElement.scrollHeight` is never less than the frame's height, so it was wrong for every fixture.
- `body.scrollHeight` and `body.offsetHeight` missed absolutely positioned content, collapsing margins and CSS `zoom`, and followed the frame at `height: 100%`. `body.offsetHeight` also missed floated content.
- The `documentElement` rectangle missed absolutely positioned content and followed the frame at `height: 100%`.
- The resizer's content walk was wrong for pages sized from the viewport, and reads the `wide` page 12px short, which is the horizontal scrollbar that is added to it when a frame is sized. It places a stuck `position: sticky; bottom: 0` element after the content before it, in a block or flex column parent. Grid, flex rows, `column-reverse`, `order` on the footer and other `bottom` values are not handled, and loose text before the footer can leave it short by some of its line height. A margin below the last child of a wrapper before the footer is counted only where the browser tells a set height from an automatic one, which Firefox does not.

Browser zoom is not measured; the zoom fixture uses CSS `zoom`.

**What happens when native sizing and a message source act on one frame?** The source wins. The resizer applies a message as an explicit height, which overrides `frame-sizing`: the frame stayed at the message's 250px or 900px while the page needed 400px and then 700px.

**What do a scrollbar and a full-height body hide?** See the `case/` table; which of these to handle is #35.

- Wrapped content in a frame still too short has a scrollbar, is measured narrower, and the frame is first given more than it needs: 1030px before 910px after a 10px addition. With scrollbars that take no room it went to 910px at once.
- A full-width square settled at 385px in a 400px frame, with an unused scrollbar. With scrollbars that take no room it reached 400px.
- Under `html, body { height: 100% }` with scrollbars that take no room, 300px shown by a style rule or added in a shadow root was not seen until an attribute changed. Without the full height it was seen. The rule stands for a `:hover` rule, which a script cannot set off.
- Observing 5008 or 20009 boxes of the large page took about 5 to 20ms to start. The time from a change to the frame's new height moved by about 30 to 50ms between the three, in an order that differed from run to run, so the added cost was not separated from the variation. Neither change resizes an observed box, so this is the cost of observing and not of reporting.

## Multi-step forms

Both kinds of two-step form were sized at each step, Next and Back, by the resizer and by native sizing, with one change of height per step. Sizing did not scroll the parent: the frame's top stayed where it was, including on the step back from the tall page, which leaves the reader where the tall step ended. Nothing was clicked or focused inside the frame, so what a reader's own click does to the scroll position is not measured.

With the child script asking at each step and `bringIntoView` on, the frame's top was back in view after Next and Back, on the same page and on a new one, from 200px above it. With the option off it stayed where it was. These are the `reveal/` runs; reduced motion is covered by the unit tests only.

## Pages sized from the viewport

Both kinds of sizing can climb. Making the frame 100px taller and measuring again at once showed 100px of growth for the two pages sized by CSS, none for the page sized by a resize handler, and none for any other layout fixture. Both scripts use that to [detect the pages that follow the frame at once](../../README.md#a-page-that-grows-with-its-frame): the `viewport-wrapper` runs are required to be sized, with content added and removed (`grow/`), from the same origin, another port and another site. The resizer and the child script still climb with the `viewport-handler` page. Native sizing settled the wrapper 8px short, and climbed with the handler page, which calls `requestResize()` after it changes.
