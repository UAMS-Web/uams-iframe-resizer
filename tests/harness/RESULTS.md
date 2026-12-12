# Harness results

Written by `npm run harness`. Do not edit by hand.

- Date: 2026-12-12
- Browser: Google Chrome 158.0.8127.108, headless
- System: win32 10.0.26200
- `CSS.supports('frame-sizing', 'content-height')`: true
- Not measured: Firefox and Safari.
- Control (a form that refuses framing fails the "frame sized" check): held

## Runs

Each stage reads "height/needed: verdict", in CSS pixels, with a tolerance of 2. "First ms" is from setting the frame's address to its last change of height. "Changes" counts changes of height while loading and the pixels moved by them, which is the layout shift below the frame. Later stages give the time from the request to the last change, read every 16ms, and 0ms means no change. The multi-step runs have content above and below the frame, and each step starts with the frame's bottom at the bottom of the viewport; "top" is the frame's top relative to the viewport before and after the step.

| Run | Stages | First ms | Changes | Later stages | Resizer states |
| --- | --- | --- | --- | --- | --- |
| `control/framing-refused-xfo` | loaded 250/250: empty | no change | 0 (0px) | - | - |
| `control/framing-refused-csp` | loaded 250/250: empty | no change | 0 (0px) | - | - |
| `framing/allow/fixed` | loaded 250/400: clipped | no change | 0 (0px) | - | - |
| `framing/allow/native` | loaded 400/400: sized | 27 | 1 (250px) | - | - |
| `framing/allow/core` | loaded 150/400: clipped | no change | 0 (0px) | - | - |
| `framing/csp-parent/fixed` | loaded 250/400: clipped | no change | 0 (0px) | - | - |
| `framing/csp-parent/native` | loaded 400/400: sized | 25 | 1 (250px) | - | - |
| `framing/csp-parent/core` | loaded 150/400: clipped | no change | 0 (0px) | - | - |
| `framing/xfo/fixed` | loaded 250/400: empty | no change | 0 (0px) | - | - |
| `framing/xfo/native` | loaded 150/400: empty | no change | 0 (0px) | - | - |
| `framing/xfo/core` | loaded 150/400: empty | no change | 0 (0px) | - | - |
| `framing/csp/fixed` | loaded 250/400: empty | no change | 0 (0px) | - | - |
| `framing/csp/native` | loaded 150/400: empty | no change | 0 (0px) | - | - |
| `framing/csp/core` | loaded 150/400: empty | no change | 0 (0px) | - | - |
| `native/same/meta-none/request-0` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | no change | 0 (0px) | 0ms; 0ms | - |
| `native/same/meta-none/request-1` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | no change | 0 (0px) | 0ms; 0ms | - |
| `native/same/meta-bare/request-0` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | no change | 0 (0px) | 0ms; 0ms | - |
| `native/same/meta-bare/request-1` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | no change | 0 (0px) | 0ms; 0ms | - |
| `native/same/meta-star/request-0` | loaded 400/400: sized; grow 400/700: clipped; shrink 400/400: sized | 25 | 1 (250px) | 0ms; 0ms | - |
| `native/same/meta-star/request-1` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 26 | 1 (250px) | 17ms; 17ms | - |
| `native/same/meta-parent/request-0` | loaded 400/400: sized; grow 400/700: clipped; shrink 400/400: sized | 25 | 1 (250px) | 0ms; 0ms | - |
| `native/same/meta-parent/request-1` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 30 | 1 (250px) | 17ms; 17ms | - |
| `native/same/meta-other/request-0` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | no change | 0 (0px) | 0ms; 0ms | - |
| `native/same/meta-other/request-1` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | no change | 0 (0px) | 0ms; 0ms | - |
| `native/cross/meta-none/request-0` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | no change | 0 (0px) | 0ms; 0ms | - |
| `native/cross/meta-none/request-1` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | no change | 0 (0px) | 0ms; 0ms | - |
| `native/cross/meta-bare/request-0` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | no change | 0 (0px) | 0ms; 0ms | - |
| `native/cross/meta-bare/request-1` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | no change | 0 (0px) | 0ms; 0ms | - |
| `native/cross/meta-star/request-0` | loaded 400/400: sized; grow 400/700: clipped; shrink 400/400: sized | 25 | 1 (250px) | 0ms; 0ms | - |
| `native/cross/meta-star/request-1` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 24 | 1 (250px) | 17ms; 16ms | - |
| `native/cross/meta-parent/request-0` | loaded 400/400: sized; grow 400/700: clipped; shrink 400/400: sized | 25 | 1 (250px) | 0ms; 0ms | - |
| `native/cross/meta-parent/request-1` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 28 | 1 (250px) | 16ms; 16ms | - |
| `native/cross/meta-other/request-0` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | no change | 0 (0px) | 0ms; 0ms | - |
| `native/cross/meta-other/request-1` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | no change | 0 (0px) | 0ms; 0ms | - |
| `override/native+attr` | loaded 250/400: clipped; grow 250/700: clipped; shrink 250/400: clipped | no change | 0 (0px) | 0ms; 0ms | - |
| `override/native+css` | loaded 250/400: clipped; grow 250/700: clipped; shrink 250/400: clipped | no change | 0 (0px) | 0ms; 0ms | - |
| `override/native+script` | loaded 250/400: clipped; grow 250/700: clipped; shrink 250/400: clipped | 26 | 1 (100px) | 0ms; 0ms | - |
| `layout/plain/native` | loaded 400/400: sized | 27 | 1 (250px) | - | - |
| `layout/plain/core` | loaded 400/400: sized | 27 | 1 (250px) | - | answered |
| `layout/body-height-100/native` | loaded 400/400: sized | 25 | 1 (250px) | - | - |
| `layout/body-height-100/core` | loaded 400/400: sized | 28 | 1 (250px) | - | answered |
| `layout/absolute/native` | loaded 700/700: sized | 25 | 1 (550px) | - | - |
| `layout/absolute/core` | loaded 700/700: sized | 24 | 1 (550px) | - | answered |
| `layout/floated/native` | loaded 500/500: sized | 28 | 1 (350px) | - | - |
| `layout/floated/core` | loaded 500/500: sized | 24 | 1 (350px) | - | answered |
| `layout/fixed-footer/native` | loaded 400/400: sized | 27 | 1 (250px) | - | - |
| `layout/fixed-footer/core` | loaded 400/400: sized | 28 | 1 (250px) | - | answered |
| `layout/sticky-footer/native` | loaded 440/440: sized | 25 | 1 (290px) | - | - |
| `layout/sticky-footer/core` | loaded 400/440: clipped | 28 | 1 (250px) | - | answered |
| `layout/collapsing-margins/native` | loaded 180/180: sized | 28 | 1 (30px) | - | - |
| `layout/collapsing-margins/core` | loaded 180/180: sized | 25 | 1 (30px) | - | answered |
| `layout/late-image/native` | loaded 500/500: sized | 431 | 1 (350px) | - | - |
| `layout/late-image/core` | loaded 500/500: sized | 436 | 1 (350px) | - | answered |
| `layout/zoomed/native` | loaded 600/600: sized | 24 | 1 (450px) | - | - |
| `layout/zoomed/core` | loaded 600/600: sized | 25 | 1 (450px) | - | answered |
| `layout/closed-details/native` | loaded 20/20: sized | 26 | 1 (130px) | - | - |
| `layout/closed-details/core` | loaded 20/20: sized | 26 | 1 (130px) | - | answered |
| `layout/viewport-min-height/native` | loaded 400/400: sized | 27 | 1 (250px) | - | - |
| `layout/viewport-min-height/core` | loaded 400/400: sized | 25 | 1 (250px) | - | answered |
| `layout/viewport-wrapper/native` | loaded 392/400: clipped | 27 | 1 (242px) | - | - |
| `layout/viewport-wrapper/core` | loaded 5520/400: blank-space | 9994 | 320 (5370px) | - | answered |
| `layout/viewport-handler/native` | loaded 400/400: sized | 24 | 1 (250px) | - | - |
| `layout/viewport-handler/core` | loaded 1664/400: blank-space | 9923 | 80 (1514px) | - | answered |
| `steady/core` | loaded 700/700: sized | 2040 | 11 (650px) | - | answered |
| `steady/native` | loaded 100/700: clipped | 26 | 1 (50px) | - | - |
| `steps/swap/core` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 30 | 1 (170px) | 17ms, top 380 to 380; 17ms, top -60 to -60 | answered |
| `steps/swap/native` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 26 | 1 (170px) | 17ms, top 380 to 380; 16ms, top -60 to -60 | - |
| `steps/reload/core` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 28 | 1 (170px) | 17ms, top 380 to 380; 17ms, top -60 to -60 | answered > pending > answered > pending > answered |
| `steps/reload/native` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 27 | 1 (170px) | 17ms, top 380 to 380; 17ms, top -60 to -60 | - |
| `size/small/core` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 25 | 1 (250px) | 17ms; 17ms | answered |
| `size/small/native` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 27 | 1 (250px) | 17ms; 17ms | - |
| `size/large/core` | loaded 15000/15000: sized; grow 15300/15300: sized; shrink 15000/15000: sized | 265 | 1 (14850px) | 102ms; 84ms | answered |
| `size/large/native` | loaded 15000/15000: sized; grow 15300/15300: sized; shrink 15000/15000: sized | 140 | 1 (14850px) | 81ms; 18ms | - |
| `both/native-and-message-250` | loaded 250/400: clipped; grow 250/700: clipped; shrink 250/400: clipped | 25 | 1 (100px) | 0ms; 0ms | answered |
| `both/native-and-message-900` | loaded 900/400: blank-space; grow 900/700: blank-space; shrink 900/400: blank-space | 29 | 1 (750px) | 0ms; 0ms | answered |

## Height readings by layout

Each cell is the reading in a 150px frame and in a 2000px frame. The last column is how many pixels the content grew when only the frame was made 100px taller, at once and 300ms later.

| Layout | Needed | documentElement.scrollHeight | body.scrollHeight | body.offsetHeight | documentElement rect | content walk (#13) | Follows the frame |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `plain` | 400 | 400 / 2000 (wrong) | 400 / 400 | 400 / 400 | 400 / 400 | 400 / 400 | 0 / 0 |
| `body-height-100` | 400 | 400 / 2000 (wrong) | 400 / 2000 (wrong) | 150 / 2000 (wrong) | 150 / 2000 (wrong) | 400 / 400 | 0 / 0 |
| `absolute` | 700 | 700 / 2000 (wrong) | 100 / 100 (wrong) | 100 / 100 (wrong) | 100 / 100 (wrong) | 700 / 700 | 0 / 0 |
| `floated` | 500 | 500 / 2000 (wrong) | 500 / 500 | 0 / 0 (wrong) | 500 / 500 | 500 / 500 | 0 / 0 |
| `fixed-footer` | 400 | 400 / 2000 (wrong) | 400 / 400 | 400 / 400 | 400 / 400 | 400 / 400 | 0 / 0 |
| `sticky-footer` | 440 | 440 / 2000 (wrong) | 440 / 440 | 440 / 440 | 440 / 440 | 400 / 440 (wrong) | 0 / 0 |
| `collapsing-margins` | 180 | 180 / 2000 (wrong) | 100 / 100 (wrong) | 100 / 100 (wrong) | 180 / 180 | 180 / 180 | 0 / 0 |
| `late-image` | 500 | 500 / 2000 (wrong) | 500 / 500 | 500 / 500 | 500 / 500 | 500 / 500 | 0 / 0 |
| `zoomed` | 600 | 600 / 2000 (wrong) | 400 / 400 (wrong) | 400 / 400 (wrong) | 600 / 600 | 600 / 600 | 0 / 0 |
| `closed-details` | 20 | 150 / 2000 (wrong) | 20 / 20 | 20 / 20 | 20 / 20 | 20 / 20 | 0 / 0 |
| `viewport-min-height` | 400 | 400 / 2000 (wrong) | 400 / 2000 (wrong) | 400 / 2000 (wrong) | 400 / 2000 (wrong) | 400 / 2000 (wrong) | 100 / 100 |
| `viewport-wrapper` | 400 | 392 / 2008 (wrong) | 384 / 2000 (wrong) | 150 / 2000 (wrong) | 150 / 2000 (wrong) | 400 / 2016 (wrong) | 100 / 100 |
| `viewport-handler` | 400 | 400 / 2016 (wrong) | 400 / 2016 (wrong) | 400 / 2016 (wrong) | 400 / 2016 (wrong) | 400 / 2016 (wrong) | 0 / 100 |

## Cost

One measurement is the resizer's content walk, run from the parent on a same-origin frame (median of 9). The other columns are the time from a change in the page to the frame's new height (median of 5), with `requestResize()` called for native sizing.

| Page | Elements | One measurement, ms | Resizer, HTML change, ms | Resizer, CSS change, ms | Native, HTML change, ms | Native, CSS change, ms |
| --- | --- | --- | --- | --- | --- | --- |
| small | 8 | 0 | 4.2 | 5.1 | 0.3 | 0.3 |
| large | 20007 | 26 | 130.7 | 135 | 29.5 | 27.9 |
