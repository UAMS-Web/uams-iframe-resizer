# Harness results

Written by `npm run harness`. Do not edit by hand.

- Date: 2026-12-12
- Browser: Google Chrome 158.0.8127.108, headless
- System: win32 10.0.26200
- `CSS.supports('frame-sizing', 'content-height')`: true
- Not measured: Firefox and Safari.
- Controls (a form that refuses framing fails the "frame sized" check, and one that allows it passes): held
- Child script (every height it is required to report, and 50ms small, 250ms large for a change to reach the parent): held

## Runs

Each stage reads "height/needed: verdict", in CSS pixels, with a tolerance of 2. "unsettled" is a height still changing after 10s, and "no-fit" a page that no height fits. "Shift" is, for each stage, how many times the rendered height changed, the pixels the content below the frame moved in total, and the time from setting the address or asking for the change to the last of them. The multi-step runs have content above and below the frame, and each step starts with the frame's bottom at the bottom of the viewport; "top" is the frame's top before and after the step, which shows only whether sizing scrolled the parent, since nothing is clicked or focused inside the frame.

| Run | Stages | Shift by stage | Top by step | Resizer states |
| --- | --- | --- | --- | --- |
| `control/refused-xfo` | loaded 250/250: empty | none | - | - |
| `control/refused-csp` | loaded 250/250: empty | none | - | - |
| `control/framed-same-origin` | loaded 250/250: sized | none | - | - |
| `control/framed-cross-origin` | loaded 250/250: sized | none | - | - |
| `framing/allow/fixed` | loaded 250/400: clipped | none | - | - |
| `framing/allow/native` | loaded 400/400: sized | 1 (250px), 24ms | - | - |
| `framing/allow/core` | loaded 150/400: clipped | none | - | - |
| `framing/csp-parent/fixed` | loaded 250/400: clipped | none | - | - |
| `framing/csp-parent/native` | loaded 400/400: sized | 1 (250px), 27ms | - | - |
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
| `native/same/meta-star/request-0` | loaded 400/400: sized; grow 400/700: clipped; shrink 400/400: sized | 1 (250px), 33ms; none; none | - | - |
| `native/same/meta-star/request-1` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 19ms; 1 (300px), 1ms; 1 (300px), 1ms | - | - |
| `native/same/meta-parent/request-0` | loaded 400/400: sized; grow 400/700: clipped; shrink 400/400: sized | 1 (250px), 23ms; none; none | - | - |
| `native/same/meta-parent/request-1` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 25ms; 1 (300px), 1ms; 1 (300px), 1ms | - | - |
| `native/same/meta-other/request-0` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/same/meta-other/request-1` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/cross/meta-none/request-0` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/cross/meta-none/request-1` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/cross/meta-bare/request-0` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/cross/meta-bare/request-1` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/cross/meta-star/request-0` | loaded 400/400: sized; grow 400/700: clipped; shrink 400/400: sized | 1 (250px), 34ms; none; none | - | - |
| `native/cross/meta-star/request-1` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 33ms; 1 (300px), 1ms; 1 (300px), 1ms | - | - |
| `native/cross/meta-parent/request-0` | loaded 400/400: sized; grow 400/700: clipped; shrink 400/400: sized | 1 (250px), 30ms; none; none | - | - |
| `native/cross/meta-parent/request-1` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 35ms; 1 (300px), 1ms; 1 (300px), 1ms | - | - |
| `native/cross/meta-other/request-0` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/cross/meta-other/request-1` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `override/native+attr` | loaded 250/400: clipped; grow 250/700: clipped; shrink 250/400: clipped | none; none; none | - | - |
| `override/native+css` | loaded 250/400: clipped; grow 250/700: clipped; shrink 250/400: clipped | none; none; none | - | - |
| `override/native+script` | loaded 250/400: clipped; grow 250/700: clipped; shrink 250/400: clipped | 1 (100px), 16ms; none; none | - | - |
| `layout/plain/native` | loaded 400/400: sized | 1 (250px), 13ms | - | - |
| `layout/plain/core` | loaded 400/400: sized | 1 (250px), 31ms | - | answered |
| `layout/body-height-100/native` | loaded 400/400: sized | 1 (250px), 10ms | - | - |
| `layout/body-height-100/core` | loaded 400/400: sized | 1 (250px), 42ms | - | answered |
| `layout/absolute/native` | loaded 700/700: sized | 1 (550px), 12ms | - | - |
| `layout/absolute/core` | loaded 700/700: sized | 1 (550px), 32ms | - | answered |
| `layout/floated/native` | loaded 500/500: sized | 1 (350px), 35ms | - | - |
| `layout/floated/core` | loaded 500/500: sized | 1 (350px), 9ms | - | answered |
| `layout/fixed-footer/native` | loaded 400/400: sized | 1 (250px), 31ms | - | - |
| `layout/fixed-footer/core` | loaded 400/400: sized | 1 (250px), 37ms | - | answered |
| `layout/sticky-footer/native` | loaded 440/440: sized | 1 (290px), 29ms | - | - |
| `layout/sticky-footer/core` | loaded 440/440: sized | 1 (290px), 32ms | - | answered |
| `layout/sticky-footer-full-height/native` | loaded 348/356: clipped | 1 (198px), 10ms | - | - |
| `layout/sticky-footer-full-height/core` | loaded 356/356: sized | 1 (206px), 12ms | - | answered |
| `layout/collapsing-margins/native` | loaded 180/180: sized | 1 (30px), 34ms | - | - |
| `layout/collapsing-margins/core` | loaded 180/180: sized | 1 (30px), 39ms | - | answered |
| `layout/late-image/native` | loaded 500/500: sized | 2 (450px), 450ms | - | - |
| `layout/late-image/core` | loaded 500/500: sized | 1 (350px), 417ms | - | answered |
| `layout/wide/native` | loaded 300/312: clipped | 1 (150px), 38ms | - | - |
| `layout/wide/core` | loaded 312/312: sized | 1 (162px), 41ms | - | answered |
| `layout/late-font/native` | loaded 23/400: clipped | 1 (127px), 13ms | - | - |
| `layout/late-font/core` | loaded 400/400: sized | 2 (504px), 410ms | - | answered |
| `layout/zoomed/native` | loaded 600/600: sized | 1 (450px), 20ms | - | - |
| `layout/zoomed/core` | loaded 600/600: sized | 1 (450px), 40ms | - | answered |
| `layout/closed-details/native` | loaded 20/20: sized | 1 (130px), 14ms | - | - |
| `layout/closed-details/core` | loaded 20/20: sized | 1 (130px), 31ms | - | answered |
| `layout/viewport-min-height/native` | loaded 400/400: sized | 1 (250px), 39ms | - | - |
| `layout/viewport-min-height/core` | loaded 400/400: sized | 1 (250px), 30ms | - | answered |
| `layout/viewport-wrapper/native` | loaded 392/400: clipped | 1 (242px), 35ms | - | - |
| `layout/viewport-wrapper/core` | loaded still changing at 5536/400: unsettled | 321 (5386px), 10012ms | - | answered |
| `layout/viewport-handler/native` | loaded still changing at 1680/none: unsettled | 81 (1530px), 9998ms | - | - |
| `layout/viewport-handler/core` | loaded still changing at 1664/none: unsettled | 80 (1514px), 9923ms | - | answered |
| `layout/plain/child` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 30ms; 1 (300px), 16ms; 1 (300px), 3ms | - | answered |
| `layout/body-height-100/child` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 41ms; 1 (300px), 17ms; 1 (300px), 16ms | - | answered |
| `layout/absolute/child` | loaded 700/700: sized; grow 700/700: sized; shrink 700/700: sized | 1 (550px), 32ms; none; none | - | answered |
| `layout/floated/child` | loaded 500/500: sized; grow 800/800: sized; shrink 500/500: sized | 1 (350px), 34ms; 1 (300px), 8ms; 1 (300px), 18ms | - | answered |
| `layout/fixed-footer/child` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 44ms; 1 (300px), 16ms; 1 (300px), 14ms | - | answered |
| `layout/sticky-footer/child` | loaded 440/440: sized; grow 740/740: sized; shrink 440/440: sized | 1 (290px), 41ms; 1 (300px), 16ms; 1 (300px), 3ms | - | answered |
| `layout/sticky-footer-full-height/child` | loaded 356/356: sized; grow 656/656: sized; shrink 356/356: sized | 1 (206px), 37ms; 1 (300px), 7ms; 1 (300px), 16ms | - | answered |
| `layout/collapsing-margins/child` | loaded 180/180: sized; grow 480/480: sized; shrink 180/180: sized | 1 (30px), 43ms; 1 (300px), 18ms; 1 (300px), 7ms | - | answered |
| `layout/late-image/child` | loaded 500/500: sized; grow 800/800: sized; shrink 500/500: sized | 2 (450px), 449ms; 1 (300px), 17ms; 1 (300px), 2ms | - | answered > pending > answered |
| `layout/wide/child` | loaded 312/312: sized; grow 612/612: sized; shrink 312/312: sized | 1 (162px), 38ms; 1 (300px), 17ms; 1 (300px), 8ms | - | answered |
| `layout/late-font/child` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 2 (504px), 418ms; 1 (300px), 7ms; 1 (300px), 15ms | - | answered |
| `layout/zoomed/child` | loaded 600/600: sized; grow 1050/1050: sized; shrink 600/600: sized | 1 (450px), 29ms; 1 (450px), 6ms; 1 (450px), 17ms | - | answered |
| `layout/closed-details/child` | loaded 20/20: sized; grow 320/320: sized; shrink 20/20: sized | 1 (130px), 29ms; 1 (300px), 8ms; 1 (300px), 18ms | - | answered |
| `layout/viewport-min-height/child` | loaded 400/400: sized | 1 (250px), 31ms | - | answered |
| `layout/viewport-wrapper/child` | loaded still changing at 2944/400: unsettled | 160 (2794px), 10006ms | - | answered |
| `layout/viewport-handler/child` | loaded still changing at 1408/none: unsettled | 64 (1258px), 9892ms | - | answered |
| `child/loads-after-parent` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 548ms; 1 (300px), 6ms; 1 (300px), 14ms | - | answered |
| `child/loads-before-parent` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 539ms; 1 (300px), 3ms; 1 (300px), 11ms | - | answered |
| `child/other-parent-origin` | loaded 150/400: clipped | none | - | - |
| `child/css-change` | loaded 400/400: sized; pad 700/700: sized; unpad 400/400: sized | 1 (250px), 26ms; 1 (300px), 5ms; 1 (300px), 15ms | - | answered |
| `child/burst` | loaded 400/400: sized; burst 700/700: sized | 1 (250px), 39ms; 1 (300px), 13ms | - | answered |
| `child/off-screen` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 31ms; 1 (300px), 667ms; 1 (300px), 989ms | - | answered |
| `steady/child` | loaded 700/700: sized | 11 (650px), 2026ms | - | answered |
| `child/other-site` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 41ms; 1 (300px), 2ms; 1 (300px), 2ms | - | answered |
| `option/meta` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (150px), 13ms; 1 (300px), 1ms; 1 (300px), 1ms | - | answered |
| `option/no-opt-in-none` | loaded 250/250: sized | none | - | - |
| `option/no-opt-in-other` | loaded 250/250: sized | none | - | - |
| `option/child-script` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (150px), 32ms; 1 (300px), 10ms; 1 (300px), 18ms | - | answered |
| `option/child-no-meta` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (150px), 40ms; 1 (300px), 2ms; 1 (300px), 17ms | - | answered |
| `option/off-screen` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (150px), 38ms; 1 (300px), 1ms; 1 (300px), 1ms | - | answered |
| `option/late-image` | loaded 500/500: sized | 2 (550px), 421ms | - | answered > pending > answered |
| `steady/core` | loaded 700/700: sized | 11 (650px), 2010ms | - | answered |
| `steady/native` | loaded 100/700: clipped | 1 (50px), 10ms | - | - |
| `steps/swap/core` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 37ms; 1 (440px), 1ms; 1 (440px), 1ms | 380 to 380; -60 to -60 | answered |
| `steps/swap/native` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 30ms; 1 (440px), 1ms; 1 (440px), 1ms | 380 to 380; -60 to -60 | - |
| `steps/swap/child` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 28ms; 1 (440px), 37ms; 1 (440px), 10ms | 380 to 380; -60 to -60 | answered |
| `option/steps-swap` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (70px), 15ms; 1 (440px), 1ms; 1 (440px), 1ms | 380 to 380; -60 to -60 | answered |
| `steps/reload/core` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 32ms; 1 (440px), 14ms; 1 (440px), 17ms | 380 to 380; -60 to -60 | answered > pending > answered > pending > answered |
| `steps/reload/native` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 40ms; 1 (440px), 16ms; 1 (440px), 14ms | 380 to 380; -60 to -60 | - |
| `steps/reload/child` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 31ms; 1 (440px), 41ms; 1 (440px), 16ms | 380 to 380; -60 to -60 | answered > pending > answered > pending > answered |
| `option/steps-reload` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (70px), 38ms; 1 (440px), 37ms; 1 (440px), 12ms | 380 to 380; -60 to -60 | answered > pending > answered > pending > answered |
| `reveal/steps-swap/on` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 32ms; 1 (440px), 40ms; 1 (440px), 13ms | -200 to 0; -200 to 0 | answered |
| `reveal/steps-swap/off` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 30ms; 1 (440px), 4ms; 1 (440px), 15ms | -200 to -200; -200 to -200 | answered |
| `reveal/steps-reload/on` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 42ms; 1 (440px), 36ms; 1 (440px), 39ms | -200 to 0; -200 to 0 | answered > pending > answered > pending > answered |
| `reveal/steps-reload/off` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 12ms; 1 (440px), 39ms; 1 (440px), 13ms | -200 to -200; -200 to -200 | answered > pending > answered > pending > answered |
| `size/small/core` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 35ms; 1 (300px), 1ms; 1 (300px), 1ms | - | answered |
| `size/small/native` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 15ms; 1 (300px), 1ms; 1 (300px), 1ms | - | - |
| `size/small/child` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 21ms; 1 (300px), 8ms; 1 (300px), 15ms | - | answered |
| `size/large/core` | loaded 15000/15000: sized; grow 15300/15300: sized; shrink 15000/15000: sized | 1 (14850px), 331ms; 1 (300px), 144ms; 1 (300px), 53ms | - | answered |
| `size/large/native` | loaded 15000/15000: sized; grow 15300/15300: sized; shrink 15000/15000: sized | 1 (14850px), 224ms; 1 (300px), 114ms; 1 (300px), 5ms | - | - |
| `size/large/child` | loaded 15000/15000: sized; grow 15300/15300: sized; shrink 15000/15000: sized | 1 (14850px), 245ms; 1 (300px), 155ms; 1 (300px), 72ms | - | answered |
| `both/native-and-message-250` | loaded 250/400: clipped; grow 250/700: clipped; shrink 250/400: clipped | 1 (100px), 25ms; none; none | - | answered |
| `both/native-and-message-900` | loaded 900/400: blank-space; grow 900/700: blank-space; shrink 900/400: blank-space | 1 (750px), 30ms; none; none | - | answered |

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
| `wide` | 312 | 300 / 1988 (wrong) | 300 / 300 (wrong) | 300 / 300 (wrong) | 300 / 300 (wrong) | 300 / 300 (wrong) | 0 / 0 |
| `late-font` | 400 | 400 / 2000 (wrong) | 400 / 400 | 400 / 400 | 400 / 400 | 400 / 400 | 0 / 0 |
| `zoomed` | 600 | 600 / 2000 (wrong) | 400 / 400 (wrong) | 400 / 400 (wrong) | 600 / 600 | 600 / 600 | 0 / 0 |
| `closed-details` | 20 | 150 / 2000 (wrong) | 20 / 20 | 20 / 20 | 20 / 20 | 20 / 20 | 0 / 0 |
| `viewport-min-height` | 400 | 400 / 2000 (wrong) | 400 / 2000 (wrong) | 400 / 2000 (wrong) | 400 / 2000 (wrong) | 400 / 2000 (wrong) | 100 / 100 |
| `viewport-wrapper` | 400 | 392 / 2008 (wrong) | 384 / 2000 (wrong) | 150 / 2000 (wrong) | 150 / 2000 (wrong) | 400 / 2016 (wrong) | 100 / 100 |
| `viewport-handler` | none | 400 / 2016 | 400 / 2016 | 400 / 2016 | 400 / 2016 | 400 / 2016 | 0 / 100 |

## Cost

All of these are same-origin frames. One measurement is the resizer's content walk after a change that needs a new layout (median of 9). The other columns are the time from a change in the page to the first rendered frame with the new height (median of 5), with `requestResize()` called for native sizing.

| Page | Elements | One measurement, ms | Resizer, HTML change, ms | Resizer, CSS change, ms | Native, HTML change, ms | Native, CSS change, ms |
| --- | --- | --- | --- | --- | --- | --- |
| small | 8 | 0 | 11.7 | 15.6 | 8.9 | 13.5 |
| large | 20007 | 52.2 | 131.5 | 124.3 | 81.3 | 77.7 |

## Cost of the child script

Frames from another origin, timed from the message that asks the form for a change (median of 5): until the child's height arrives at the parent, and until the frame is rendered at it. "Another port" is a form on the parent's site, which this browser runs in the parent's process. "Another site" runs in a process of its own. The budget is 50ms on the small page and 250ms on the large one, for every arrival and for rendering from another site.

| Page | Form | HTML change, arrived, ms | HTML change, rendered, ms | CSS change, arrived, ms | CSS change, rendered, ms |
| --- | --- | --- | --- | --- | --- |
| small | another port | 14.8 | 46.2 | 14.6 | 45.7 |
| small | another site | 1.1 | 14.5 | 1 | 17 |
| large | another port | 122.4 | 202.1 | 110.8 | 181.8 |
| large | another site | 85 | 110.2 | 93.5 | 111.7 |
