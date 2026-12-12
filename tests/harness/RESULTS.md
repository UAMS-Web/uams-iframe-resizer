# Harness results

Written by `npm run harness`. Do not edit by hand.

- Date: 2026-12-11
- Browser: Google Chrome 158.0.8127.108, headless
- System: win32 10.0.26200
- `CSS.supports('frame-sizing', 'content-height')`: true
- Not measured: Firefox and Safari.
- Controls (a form that refuses framing fails the "frame sized" check, and one that allows it passes): held

## Runs

Each stage reads "height/needed: verdict", in CSS pixels, with a tolerance of 2. "unsettled" is a height still changing after 10s, and "no-fit" a page that no height fits. "Shift" is, for each stage, how many times the rendered height changed, the pixels the content below the frame moved in total, and the time from setting the address or asking for the change to the last of them. The multi-step runs have content above and below the frame, and each step starts with the frame's bottom at the bottom of the viewport; "top" is the frame's top before and after the step, which shows only whether sizing scrolled the parent, since nothing is clicked or focused inside the frame.

| Run | Stages | Shift by stage | Top by step | Resizer states |
| --- | --- | --- | --- | --- |
| `control/refused-xfo` | loaded 250/250: empty | none | - | - |
| `control/refused-csp` | loaded 250/250: empty | none | - | - |
| `control/framed-same-origin` | loaded 250/250: sized | none | - | - |
| `control/framed-cross-origin` | loaded 250/250: sized | none | - | - |
| `framing/allow/fixed` | loaded 250/400: clipped | none | - | - |
| `framing/allow/native` | loaded 400/400: sized | 1 (250px), 22ms | - | - |
| `framing/allow/core` | loaded 150/400: clipped | none | - | - |
| `framing/csp-parent/fixed` | loaded 250/400: clipped | none | - | - |
| `framing/csp-parent/native` | loaded 400/400: sized | 1 (250px), 20ms | - | - |
| `framing/csp-parent/core` | loaded 150/400: clipped | none | - | - |
| `framing/xfo/fixed` | loaded 250/400: empty | none | - | - |
| `framing/xfo/native` | loaded 150/400: empty | none | - | - |
| `framing/xfo/core` | loaded 150/400: empty | none | - | - |
| `framing/csp/fixed` | loaded 250/400: empty | none | - | - |
| `framing/csp/native` | loaded 150/400: empty | none | - | - |
| `framing/csp/core` | loaded 150/400: empty | none | - | - |
| `native/same/meta-none/request-0` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/same/meta-none/request-1` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/same/meta-bare/request-0` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/same/meta-bare/request-1` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/same/meta-star/request-0` | loaded 400/400: sized; grow 400/700: clipped; shrink 400/400: sized | 1 (250px), 25ms; none; none | - | - |
| `native/same/meta-star/request-1` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 21ms; 1 (300px), 1ms; 1 (300px), 1ms | - | - |
| `native/same/meta-parent/request-0` | loaded 400/400: sized; grow 400/700: clipped; shrink 400/400: sized | 1 (250px), 29ms; none; none | - | - |
| `native/same/meta-parent/request-1` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 31ms; 1 (300px), 1ms; 1 (300px), 1ms | - | - |
| `native/same/meta-other/request-0` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/same/meta-other/request-1` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/cross/meta-none/request-0` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/cross/meta-none/request-1` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/cross/meta-bare/request-0` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/cross/meta-bare/request-1` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/cross/meta-star/request-0` | loaded 400/400: sized; grow 400/700: clipped; shrink 400/400: sized | 1 (250px), 15ms; none; none | - | - |
| `native/cross/meta-star/request-1` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 26ms; 1 (300px), 1ms; 1 (300px), 1ms | - | - |
| `native/cross/meta-parent/request-0` | loaded 400/400: sized; grow 400/700: clipped; shrink 400/400: sized | 1 (250px), 25ms; none; none | - | - |
| `native/cross/meta-parent/request-1` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 19ms; 1 (300px), 1ms; 1 (300px), 1ms | - | - |
| `native/cross/meta-other/request-0` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/cross/meta-other/request-1` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `override/native+attr` | loaded 250/400: clipped; grow 250/700: clipped; shrink 250/400: clipped | none; none; none | - | - |
| `override/native+css` | loaded 250/400: clipped; grow 250/700: clipped; shrink 250/400: clipped | none; none; none | - | - |
| `override/native+script` | loaded 250/400: clipped; grow 250/700: clipped; shrink 250/400: clipped | 1 (100px), 21ms; none; none | - | - |
| `layout/plain/native` | loaded 400/400: sized | 1 (250px), 18ms | - | - |
| `layout/plain/core` | loaded 400/400: sized | 1 (250px), 14ms | - | answered |
| `layout/body-height-100/native` | loaded 400/400: sized | 1 (250px), 11ms | - | - |
| `layout/body-height-100/core` | loaded 400/400: sized | 1 (250px), 7ms | - | answered |
| `layout/absolute/native` | loaded 700/700: sized | 1 (550px), 38ms | - | - |
| `layout/absolute/core` | loaded 700/700: sized | 1 (550px), 13ms | - | answered |
| `layout/floated/native` | loaded 500/500: sized | 1 (350px), 13ms | - | - |
| `layout/floated/core` | loaded 500/500: sized | 1 (350px), 37ms | - | answered |
| `layout/fixed-footer/native` | loaded 400/400: sized | 1 (250px), 32ms | - | - |
| `layout/fixed-footer/core` | loaded 400/400: sized | 1 (250px), 12ms | - | answered |
| `layout/sticky-footer/native` | loaded 440/440: sized | 1 (290px), 41ms | - | - |
| `layout/sticky-footer/core` | loaded 440/440: sized | 1 (290px), 31ms | - | answered |
| `layout/sticky-footer-full-height/native` | loaded 348/356: clipped | 1 (198px), 36ms | - | - |
| `layout/sticky-footer-full-height/core` | loaded 356/356: sized | 1 (206px), 43ms | - | answered |
| `layout/collapsing-margins/native` | loaded 180/180: sized | 1 (30px), 15ms | - | - |
| `layout/collapsing-margins/core` | loaded 180/180: sized | 1 (30px), 31ms | - | answered |
| `layout/late-image/native` | loaded 500/500: sized | 2 (450px), 452ms | - | - |
| `layout/late-image/core` | loaded 500/500: sized | 1 (350px), 439ms | - | answered |
| `layout/zoomed/native` | loaded 600/600: sized | 1 (450px), 34ms | - | - |
| `layout/zoomed/core` | loaded 600/600: sized | 1 (450px), 13ms | - | answered |
| `layout/closed-details/native` | loaded 20/20: sized | 1 (130px), 15ms | - | - |
| `layout/closed-details/core` | loaded 20/20: sized | 1 (130px), 11ms | - | answered |
| `layout/viewport-min-height/native` | loaded 400/400: sized | 1 (250px), 36ms | - | - |
| `layout/viewport-min-height/core` | loaded 400/400: sized | 1 (250px), 13ms | - | answered |
| `layout/viewport-wrapper/native` | loaded 392/400: clipped | 1 (242px), 14ms | - | - |
| `layout/viewport-wrapper/core` | loaded still changing at 5536/400: unsettled | 321 (5386px), 10014ms | - | answered |
| `layout/viewport-handler/native` | loaded still changing at 1680/none: unsettled | 81 (1530px), 10005ms | - | - |
| `layout/viewport-handler/core` | loaded still changing at 1664/none: unsettled | 80 (1514px), 9917ms | - | answered |
| `steady/core` | loaded 700/700: sized | 11 (650px), 2019ms | - | answered |
| `steady/native` | loaded 100/700: clipped | 1 (50px), 32ms | - | - |
| `steps/swap/core` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 15ms; 1 (440px), 2ms; 1 (440px), 1ms | 380 to 380; -60 to -60 | answered |
| `steps/swap/native` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 33ms; 1 (440px), 1ms; 1 (440px), 0ms | 380 to 380; -60 to -60 | - |
| `steps/reload/core` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 10ms; 1 (440px), 10ms; 1 (440px), 17ms | 380 to 380; -60 to -60 | answered > pending > answered > pending > answered |
| `steps/reload/native` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 9ms; 1 (440px), 13ms; 1 (440px), 36ms | 380 to 380; -60 to -60 | - |
| `size/small/core` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 10ms; 1 (300px), 1ms; 1 (300px), 1ms | - | answered |
| `size/small/native` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 28ms; 1 (300px), 1ms; 1 (300px), 1ms | - | - |
| `size/large/core` | loaded 15000/15000: sized; grow 15300/15300: sized; shrink 15000/15000: sized | 1 (14850px), 237ms; 1 (300px), 103ms; 1 (300px), 52ms | - | answered |
| `size/large/native` | loaded 15000/15000: sized; grow 15300/15300: sized; shrink 15000/15000: sized | 1 (14850px), 162ms; 1 (300px), 76ms; 1 (300px), 4ms | - | - |
| `both/native-and-message-250` | loaded 250/400: clipped; grow 250/700: clipped; shrink 250/400: clipped | 1 (100px), 38ms; none; none | - | answered |
| `both/native-and-message-900` | loaded 900/400: blank-space; grow 900/700: blank-space; shrink 900/400: blank-space | 1 (750px), 32ms; none; none | - | answered |

## Height readings by layout

Each cell is the reading in a 150px frame and in a 2000px frame. The last column is how many pixels the content grew when only the frame was made 100px taller, at once and 300ms later.

| Layout | Needed | documentElement.scrollHeight | body.scrollHeight | body.offsetHeight | documentElement rect | content walk (#13) | Follows the frame |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `plain` | 400 | 400 / 2000 (wrong) | 400 / 400 | 400 / 400 | 400 / 400 | 400 / 400 | 0 / 0 |
| `body-height-100` | 400 | 400 / 2000 (wrong) | 400 / 2000 (wrong) | 150 / 2000 (wrong) | 150 / 2000 (wrong) | 400 / 400 | 0 / 0 |
| `absolute` | 700 | 700 / 2000 (wrong) | 100 / 100 (wrong) | 100 / 100 (wrong) | 100 / 100 (wrong) | 700 / 700 | 0 / 0 |
| `floated` | 500 | 500 / 2000 (wrong) | 500 / 500 | 0 / 0 (wrong) | 500 / 500 | 500 / 500 | 0 / 0 |
| `fixed-footer` | 400 | 400 / 2000 (wrong) | 400 / 400 | 400 / 400 | 400 / 400 | 400 / 400 | 0 / 0 |
| `sticky-footer` | 440 | 440 / 2000 (wrong) | 440 / 440 | 440 / 440 | 440 / 440 | 440 / 440 | 0 / 0 |
| `sticky-footer-full-height` | 356 | 348 / 2008 (wrong) | 340 / 2000 (wrong) | 150 / 2000 (wrong) | 150 / 2000 (wrong) | 356 / 356 | 0 / 0 |
| `collapsing-margins` | 180 | 180 / 2000 (wrong) | 100 / 100 (wrong) | 100 / 100 (wrong) | 180 / 180 | 180 / 180 | 0 / 0 |
| `late-image` | 500 | 500 / 2000 (wrong) | 500 / 500 | 500 / 500 | 500 / 500 | 500 / 500 | 0 / 0 |
| `zoomed` | 600 | 600 / 2000 (wrong) | 400 / 400 (wrong) | 400 / 400 (wrong) | 600 / 600 | 600 / 600 | 0 / 0 |
| `closed-details` | 20 | 150 / 2000 (wrong) | 20 / 20 | 20 / 20 | 20 / 20 | 20 / 20 | 0 / 0 |
| `viewport-min-height` | 400 | 400 / 2000 (wrong) | 400 / 2000 (wrong) | 400 / 2000 (wrong) | 400 / 2000 (wrong) | 400 / 2000 (wrong) | 100 / 100 |
| `viewport-wrapper` | 400 | 392 / 2008 (wrong) | 384 / 2000 (wrong) | 150 / 2000 (wrong) | 150 / 2000 (wrong) | 400 / 2016 (wrong) | 100 / 100 |
| `viewport-handler` | none | 400 / 2016 | 400 / 2016 | 400 / 2016 | 400 / 2016 | 400 / 2016 | 0 / 100 |

## Cost

All of these are same-origin frames. One measurement is the resizer's content walk after a change that needs a new layout (median of 9). The other columns are the time from a change in the page to the first rendered frame with the new height (median of 5), with `requestResize()` called for native sizing.

| Page | Elements | One measurement, ms | Resizer, HTML change, ms | Resizer, CSS change, ms | Native, HTML change, ms | Native, CSS change, ms |
| --- | --- | --- | --- | --- | --- | --- |
| small | 8 | 0.1 | 8.6 | 14 | 13.5 | 7.5 |
| large | 20007 | 92.6 | 188.3 | 213.2 | 114.8 | 126.9 |
