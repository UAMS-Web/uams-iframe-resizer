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
| `framing/allow/native` | loaded 400/400: sized | 1 (250px), 12ms | - | - |
| `framing/allow/core` | loaded 150/400: clipped | none | - | - |
| `framing/csp-parent/fixed` | loaded 250/400: clipped | none | - | - |
| `framing/csp-parent/native` | loaded 400/400: sized | 1 (250px), 15ms | - | - |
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
| `native/same/meta-star/request-0` | loaded 400/400: sized; grow 400/700: clipped; shrink 400/400: sized | 1 (250px), 23ms; none; none | - | - |
| `native/same/meta-star/request-1` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 24ms; 1 (300px), 1ms; 1 (300px), 1ms | - | - |
| `native/same/meta-parent/request-0` | loaded 400/400: sized; grow 400/700: clipped; shrink 400/400: sized | 1 (250px), 7ms; none; none | - | - |
| `native/same/meta-parent/request-1` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 21ms; 1 (300px), 1ms; 1 (300px), 1ms | - | - |
| `native/same/meta-other/request-0` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/same/meta-other/request-1` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/cross/meta-none/request-0` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/cross/meta-none/request-1` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/cross/meta-bare/request-0` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/cross/meta-bare/request-1` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/cross/meta-star/request-0` | loaded 400/400: sized; grow 400/700: clipped; shrink 400/400: sized | 1 (250px), 12ms; none; none | - | - |
| `native/cross/meta-star/request-1` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 23ms; 1 (300px), 1ms; 1 (300px), 0ms | - | - |
| `native/cross/meta-parent/request-0` | loaded 400/400: sized; grow 400/700: clipped; shrink 400/400: sized | 1 (250px), 21ms; none; none | - | - |
| `native/cross/meta-parent/request-1` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 25ms; 1 (300px), 1ms; 1 (300px), 1ms | - | - |
| `native/cross/meta-other/request-0` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/cross/meta-other/request-1` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `override/native+attr` | loaded 250/400: clipped; grow 250/700: clipped; shrink 250/400: clipped | none; none; none | - | - |
| `override/native+css` | loaded 250/400: clipped; grow 250/700: clipped; shrink 250/400: clipped | none; none; none | - | - |
| `override/native+script` | loaded 250/400: clipped; grow 250/700: clipped; shrink 250/400: clipped | 1 (100px), 22ms; none; none | - | - |
| `layout/plain/native` | loaded 400/400: sized | 1 (250px), 14ms | - | - |
| `layout/plain/core` | loaded 400/400: sized | 1 (250px), 12ms | - | answered |
| `layout/body-height-100/native` | loaded 400/400: sized | 1 (250px), 18ms | - | - |
| `layout/body-height-100/core` | loaded 400/400: sized | 1 (250px), 10ms | - | answered |
| `layout/absolute/native` | loaded 700/700: sized | 1 (550px), 10ms | - | - |
| `layout/absolute/core` | loaded 700/700: sized | 1 (550px), 10ms | - | answered |
| `layout/floated/native` | loaded 500/500: sized | 1 (350px), 20ms | - | - |
| `layout/floated/core` | loaded 500/500: sized | 1 (350px), 11ms | - | answered |
| `layout/fixed-footer/native` | loaded 400/400: sized | 1 (250px), 17ms | - | - |
| `layout/fixed-footer/core` | loaded 400/400: sized | 1 (250px), 22ms | - | answered |
| `layout/sticky-footer/native` | loaded 440/440: sized | 1 (290px), 12ms | - | - |
| `layout/sticky-footer/core` | loaded 440/440: sized | 1 (290px), 11ms | - | answered |
| `layout/sticky-footer-full-height/native` | loaded 348/356: clipped | 1 (198px), 19ms | - | - |
| `layout/sticky-footer-full-height/core` | loaded 356/356: sized | 1 (206px), 13ms | - | answered |
| `layout/collapsing-margins/native` | loaded 180/180: sized | 1 (30px), 10ms | - | - |
| `layout/collapsing-margins/core` | loaded 180/180: sized | 1 (30px), 21ms | - | answered |
| `layout/late-image/native` | loaded 500/500: sized | 2 (450px), 427ms | - | - |
| `layout/late-image/core` | loaded 500/500: sized | 1 (350px), 420ms | - | answered |
| `layout/wide/native` | loaded 300/312: clipped | 1 (150px), 26ms | - | - |
| `layout/wide/core` | loaded 312/312: sized | 1 (162px), 16ms | - | answered |
| `layout/late-font/native` | loaded 23/400: clipped | 1 (127px), 27ms | - | - |
| `layout/late-font/core` | loaded 400/400: sized | 2 (504px), 427ms | - | answered |
| `layout/zoomed/native` | loaded 600/600: sized | 1 (450px), 26ms | - | - |
| `layout/zoomed/core` | loaded 600/600: sized | 1 (450px), 24ms | - | answered |
| `layout/closed-details/native` | loaded 20/20: sized | 1 (130px), 24ms | - | - |
| `layout/closed-details/core` | loaded 20/20: sized | 1 (130px), 22ms | - | answered |
| `layout/viewport-min-height/native` | loaded 400/400: sized | 1 (250px), 22ms | - | - |
| `layout/viewport-min-height/core` | loaded 400/400: sized | 1 (250px), 21ms | - | answered |
| `layout/viewport-wrapper/native` | loaded 392/400: clipped | 1 (242px), 17ms | - | - |
| `layout/viewport-wrapper/core` | loaded 400/400: sized | 1 (250px), 23ms | - | answered |
| `layout/viewport-handler/native` | loaded still changing at 1760/none: unsettled | 86 (1610px), 9921ms | - | - |
| `layout/viewport-handler/core` | loaded still changing at 1760/none: unsettled | 86 (1610px), 9998ms | - | answered |
| `layout/plain/child` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 34ms; 1 (300px), 14ms; 1 (300px), 14ms | - | answered |
| `layout/body-height-100/child` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 27ms; 1 (300px), 11ms; 1 (300px), 9ms | - | answered |
| `layout/absolute/child` | loaded 700/700: sized; grow 700/700: sized; shrink 700/700: sized | 1 (550px), 29ms; none; none | - | answered |
| `layout/floated/child` | loaded 500/500: sized; grow 800/800: sized; shrink 500/500: sized | 1 (350px), 19ms; 1 (300px), 7ms; 1 (300px), 7ms | - | answered |
| `layout/fixed-footer/child` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 26ms; 1 (300px), 11ms; 1 (300px), 14ms | - | answered |
| `layout/sticky-footer/child` | loaded 440/440: sized; grow 740/740: sized; shrink 440/440: sized | 1 (290px), 29ms; 1 (300px), 10ms; 1 (300px), 5ms | - | answered |
| `layout/sticky-footer-full-height/child` | loaded 356/356: sized; grow 656/656: sized; shrink 356/356: sized | 1 (206px), 22ms; 1 (300px), 12ms; 1 (300px), 14ms | - | answered |
| `layout/collapsing-margins/child` | loaded 180/180: sized; grow 480/480: sized; shrink 180/180: sized | 1 (30px), 26ms; 1 (300px), 15ms; 1 (300px), 6ms | - | answered |
| `layout/late-image/child` | loaded 500/500: sized; grow 800/800: sized; shrink 500/500: sized | 2 (450px), 421ms; 1 (300px), 2ms; 1 (300px), 10ms | - | answered > pending > answered |
| `layout/wide/child` | loaded 312/312: sized; grow 612/612: sized; shrink 312/312: sized | 1 (162px), 25ms; 1 (300px), 13ms; 1 (300px), 19ms | - | answered |
| `layout/late-font/child` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 2 (504px), 429ms; 1 (300px), 16ms; 1 (300px), 6ms | - | answered |
| `layout/zoomed/child` | loaded 600/600: sized; grow 1050/1050: sized; shrink 600/600: sized | 1 (450px), 22ms; 1 (450px), 16ms; 1 (450px), 13ms | - | answered |
| `layout/closed-details/child` | loaded 20/20: sized; grow 320/320: sized; shrink 20/20: sized | 1 (130px), 28ms; 1 (300px), 16ms; 1 (300px), 21ms | - | answered |
| `layout/viewport-min-height/child` | loaded 400/400: sized | 1 (250px), 19ms | - | answered |
| `layout/viewport-wrapper/child` | loaded 400/400: sized | 1 (250px), 17ms | - | answered |
| `layout/viewport-handler/child` | loaded still changing at 1584/none: unsettled | 75 (1434px), 9947ms | - | answered |
| `grow/viewport-wrapper/resizer` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 15ms; 1 (300px), 2ms; 1 (300px), 1ms | - | answered |
| `grow/viewport-wrapper/child-script` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 13ms; 1 (300px), 10ms; 1 (300px), 17ms | - | answered |
| `grow/viewport-wrapper/other-site` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 36ms; 2 (800px), 12ms; 2 (800px), 12ms | - | answered |
| `child/loads-after-parent` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 526ms; 1 (300px), 12ms; 1 (300px), 18ms | - | answered |
| `child/loads-before-parent` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 540ms; 1 (300px), 13ms; 1 (300px), 14ms | - | answered |
| `child/other-parent-origin` | loaded 150/400: clipped | none | - | - |
| `child/css-change` | loaded 400/400: sized; pad 700/700: sized; unpad 400/400: sized | 1 (250px), 24ms; 1 (300px), 13ms; 1 (300px), 11ms | - | answered |
| `child/burst` | loaded 400/400: sized; burst 700/700: sized | 1 (250px), 26ms; 1 (300px), 14ms | - | answered |
| `child/off-screen` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 23ms; 1 (300px), 860ms; 1 (300px), 974ms | - | answered |
| `steady/child` | loaded 700/700: sized | 11 (650px), 2025ms | - | answered |
| `child/other-site` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 35ms; 1 (300px), 1ms; 1 (300px), 1ms | - | answered |
| `option/meta` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (150px), 10ms; 1 (300px), 1ms; 1 (300px), 1ms | - | answered |
| `option/no-opt-in-none` | loaded 250/250: sized | none | - | - |
| `option/no-opt-in-other` | loaded 250/250: sized | none | - | - |
| `option/child-script` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (150px), 29ms; 1 (300px), 2ms; 1 (300px), 17ms | - | answered |
| `option/child-no-meta` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (150px), 17ms; 1 (300px), 11ms; 1 (300px), 14ms | - | answered |
| `option/off-screen` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (150px), 15ms; 1 (300px), 1ms; 1 (300px), 1ms | - | answered |
| `option/late-image` | loaded 500/500: sized | 2 (550px), 419ms | - | answered > pending > answered |
| `steady/core` | loaded 700/700: sized | 11 (650px), 2012ms | - | answered |
| `steady/native` | loaded 100/700: clipped | 1 (50px), 15ms | - | - |
| `option/host-page/1` | loaded 400/400: sized | none | - | - |
| `option/host-page/2` | loaded 400/400: sized | none | - | - |
| `option/host-page/3` | loaded 400/400: sized | none | - | - |
| `option/host-page/4` | loaded 400/400: sized | none | - | - |
| `option/host-page/5` | loaded 400/400: sized | none | - | - |
| `option/host-page/6` | loaded 400/400: sized | none | - | - |
| `option/host-page/7` | loaded 400/400: sized | none | - | - |
| `option/host-page/8` | loaded 400/400: sized | none | - | - |
| `option/host-page/9` | loaded 400/400: sized | none | - | - |
| `option/host-page/10` | loaded 400/400: sized | none | - | - |
| `option/host-page/11` | loaded 400/400: sized | none | - | - |
| `option/host-page/12` | loaded 400/400: sized | none | - | - |
| `option/host-page/13` | loaded 400/400: sized | none | - | - |
| `option/host-page/14` | loaded 400/400: sized | none | - | - |
| `option/host-page/15` | loaded 400/400: sized | none | - | - |
| `option/host-page/16` | loaded 400/400: sized | none | - | - |
| `option/host-page/17` | loaded 400/400: sized | none | - | - |
| `option/host-page/18` | loaded 400/400: sized | none | - | - |
| `option/host-page/19` | loaded 400/400: sized | none | - | - |
| `option/host-page/20` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/1` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/2` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/3` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/4` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/5` | loaded 250/400: clipped | none | - | - |
| `host-page/no-late-request/6` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/7` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/8` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/9` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/10` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/11` | loaded 250/400: clipped | none | - | - |
| `host-page/no-late-request/12` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/13` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/14` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/15` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/16` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/17` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/18` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/19` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/20` | loaded 400/400: sized | none | - | - |
| `case/wrapped-text/resizer` | loaded 900/900: sized; grow10 910/910: sized | 1 (750px), 23ms; 2 (250px), 17ms | - | answered |
| `case/wrapped-text/child-script` | loaded 900/900: sized; grow10 910/910: sized | 2 (990px), 50ms; 2 (250px), 31ms | - | answered |
| `case/wrapped-text-overlay/resizer` | loaded 900/900: sized; grow10 910/910: sized | 1 (750px), 16ms; 1 (10px), 5ms | - | answered |
| `case/wrapped-text-overlay/child-script` | loaded 900/900: sized; grow10 910/910: sized | 1 (750px), 25ms; 1 (10px), 10ms | - | answered |
| `case/square/resizer` | loaded 385/400: clipped | 1 (235px), 23ms | - | answered |
| `case/square/child-script` | loaded 385/400: clipped | 1 (235px), 25ms | - | answered |
| `case/square-overlay/resizer` | loaded 400/400: sized | 1 (250px), 9ms | - | answered |
| `case/square-overlay/child-script` | loaded 400/400: sized | 1 (250px), 17ms | - | answered |
| `case/full-height/rule/resizer` | loaded 400/400: sized; rule 400/700: clipped; touch 700/700: sized | 1 (250px), 21ms; none; 1 (300px), 1ms | - | answered |
| `case/full-height/rule/child-script` | loaded 400/400: sized; rule 400/700: clipped; touch 700/700: sized | 1 (250px), 24ms; none; 1 (300px), 12ms | - | answered |
| `case/full-height/shadow/resizer` | loaded 400/400: sized; shadow 400/700: clipped; touch 700/700: sized | 1 (250px), 27ms; none; 1 (300px), 1ms | - | answered |
| `case/full-height/shadow/child-script` | loaded 400/400: sized; shadow 400/700: clipped; touch 700/700: sized | 1 (250px), 33ms; none; 1 (300px), 8ms | - | answered |
| `case/auto-height/rule/resizer` | loaded 400/400: sized; rule 700/700: sized; touch 700/700: sized | 1 (250px), 20ms; 1 (300px), 20ms; none | - | answered |
| `case/auto-height/rule/child-script` | loaded 400/400: sized; rule 700/700: sized; touch 700/700: sized | 1 (250px), 31ms; 1 (300px), 35ms; none | - | answered |
| `case/auto-height/shadow/resizer` | loaded 400/400: sized; shadow 700/700: sized; touch 700/700: sized | 1 (250px), 17ms; 1 (300px), 10ms; none | - | answered |
| `case/auto-height/shadow/child-script` | loaded 400/400: sized; shadow 700/700: sized; touch 700/700: sized | 1 (250px), 26ms; 1 (300px), 24ms; none | - | answered |
| `steps/swap/core` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 23ms; 1 (440px), 2ms; 1 (440px), 1ms | 380 to 380; -60 to -60 | answered |
| `steps/swap/native` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 13ms; 1 (440px), 0ms; 1 (440px), 0ms | 380 to 380; -60 to -60 | - |
| `steps/swap/child` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 24ms; 1 (440px), 13ms; 1 (440px), 19ms | 380 to 380; -60 to -60 | answered |
| `option/steps-swap` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (70px), 16ms; 1 (440px), 1ms; 1 (440px), 0ms | 380 to 380; -60 to -60 | answered |
| `steps/reload/core` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 19ms; 1 (440px), 20ms; 1 (440px), 24ms | 380 to 380; -60 to -60 | answered > pending > answered > pending > answered |
| `steps/reload/native` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 11ms; 1 (440px), 21ms; 1 (440px), 20ms | 380 to 380; -60 to -60 | - |
| `steps/reload/child` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 17ms; 1 (440px), 10ms; 1 (440px), 28ms | 380 to 380; -60 to -60 | answered > pending > answered > pending > answered |
| `option/steps-reload` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (70px), 15ms; 1 (440px), 9ms; 1 (440px), 13ms | 380 to 380; -60 to -60 | answered > pending > answered > pending > answered |
| `reveal/steps-swap/on` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 20ms; 1 (440px), 4ms; 1 (440px), 4ms | -200 to 0; -200 to 0 | answered |
| `reveal/steps-swap/off` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 21ms; 1 (440px), 7ms; 1 (440px), 2ms | -200 to -200; -200 to -200 | answered |
| `reveal/steps-reload/on` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 22ms; 1 (440px), 23ms; 1 (440px), 29ms | -200 to 0; -200 to 0 | answered > pending > answered > pending > answered |
| `reveal/steps-reload/off` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 31ms; 1 (440px), 19ms; 1 (440px), 15ms | -200 to -200; -200 to -200 | answered > pending > answered > pending > answered |
| `size/small/core` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 14ms; 1 (300px), 1ms; 1 (300px), 1ms | - | answered |
| `size/small/native` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 16ms; 1 (300px), 1ms; 1 (300px), 1ms | - | - |
| `size/small/child` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 24ms; 1 (300px), 13ms; 1 (300px), 14ms | - | answered |
| `size/large/core` | loaded 15000/15000: sized; grow 15300/15300: sized; shrink 15000/15000: sized | 1 (14850px), 317ms; 1 (300px), 110ms; 1 (300px), 42ms | - | answered |
| `size/large/native` | loaded 15000/15000: sized; grow 15300/15300: sized; shrink 15000/15000: sized | 1 (14850px), 161ms; 1 (300px), 73ms; 1 (300px), 6ms | - | - |
| `size/large/child` | loaded 15000/15000: sized; grow 15300/15300: sized; shrink 15000/15000: sized | 1 (14850px), 280ms; 1 (300px), 216ms; 1 (300px), 98ms | - | answered |
| `both/native-and-message-250` | loaded 250/400: clipped; grow 250/700: clipped; shrink 250/400: clipped | 1 (100px), 19ms; none; none | - | answered |
| `both/native-and-message-900` | loaded 900/400: blank-space; grow 900/700: blank-space; shrink 900/400: blank-space | 1 (750px), 12ms; none; none | - | answered |

## Scrollbars and full-height bodies

The cases of #23, in a frame 400px wide that starts 150px tall, by the resizer on the same origin and by the child script from another. They are recorded and not required. "Rendered heights" is each new height the frame was rendered at during the stage, and "page width" the width the page had for its content at the end, which is under 400 where a scrollbar takes room. `rule` adds a style rule that shows 300px, and `shadow` adds 300px inside a shadow root; neither changes a node or attribute of the page. `touch` then changes an attribute.

| Run | Stage | Needed | Rendered heights | Height | Page width | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `case/wrapped-text/resizer` | loaded | 900 | 900 | 900 | 400 | sized |
| `case/wrapped-text/resizer` | grow10 | 910 | 1030, 910 | 910 | 400 | sized |
| `case/wrapped-text/child-script` | loaded | 900 | 1020, 900 | 900 | 400 | sized |
| `case/wrapped-text/child-script` | grow10 | 910 | 1030, 910 | 910 | 400 | sized |
| `case/wrapped-text-overlay/resizer` | loaded | 900 | 900 | 900 | 400 | sized |
| `case/wrapped-text-overlay/resizer` | grow10 | 910 | 910 | 910 | 400 | sized |
| `case/wrapped-text-overlay/child-script` | loaded | 900 | 900 | 900 | 400 | sized |
| `case/wrapped-text-overlay/child-script` | grow10 | 910 | 910 | 910 | 400 | sized |
| `case/square/resizer` | loaded | 400 | 385 | 385 | 385 | clipped |
| `case/square/child-script` | loaded | 400 | 385 | 385 | 385 | clipped |
| `case/square-overlay/resizer` | loaded | 400 | 400 | 400 | 400 | sized |
| `case/square-overlay/child-script` | loaded | 400 | 400 | 400 | 400 | sized |
| `case/full-height/rule/resizer` | loaded | 400 | 400 | 400 | 400 | sized |
| `case/full-height/rule/resizer` | rule | 700 | no change | 400 | 400 | clipped |
| `case/full-height/rule/resizer` | touch | 700 | 700 | 700 | 400 | sized |
| `case/full-height/rule/child-script` | loaded | 400 | 400 | 400 | 400 | sized |
| `case/full-height/rule/child-script` | rule | 700 | no change | 400 | 400 | clipped |
| `case/full-height/rule/child-script` | touch | 700 | 700 | 700 | 400 | sized |
| `case/full-height/shadow/resizer` | loaded | 400 | 400 | 400 | 400 | sized |
| `case/full-height/shadow/resizer` | shadow | 700 | no change | 400 | 400 | clipped |
| `case/full-height/shadow/resizer` | touch | 700 | 700 | 700 | 400 | sized |
| `case/full-height/shadow/child-script` | loaded | 400 | 400 | 400 | 400 | sized |
| `case/full-height/shadow/child-script` | shadow | 700 | no change | 400 | 400 | clipped |
| `case/full-height/shadow/child-script` | touch | 700 | 700 | 700 | 400 | sized |
| `case/auto-height/rule/resizer` | loaded | 400 | 400 | 400 | 400 | sized |
| `case/auto-height/rule/resizer` | rule | 700 | 700 | 700 | 400 | sized |
| `case/auto-height/rule/resizer` | touch | 700 | no change | 700 | 400 | sized |
| `case/auto-height/rule/child-script` | loaded | 400 | 400 | 400 | 400 | sized |
| `case/auto-height/rule/child-script` | rule | 700 | 700 | 700 | 400 | sized |
| `case/auto-height/rule/child-script` | touch | 700 | no change | 700 | 400 | sized |
| `case/auto-height/shadow/resizer` | loaded | 400 | 400 | 400 | 400 | sized |
| `case/auto-height/shadow/resizer` | shadow | 700 | 700 | 700 | 400 | sized |
| `case/auto-height/shadow/resizer` | touch | 700 | no change | 700 | 400 | sized |
| `case/auto-height/shadow/child-script` | loaded | 400 | 400 | 400 | 400 | sized |
| `case/auto-height/shadow/child-script` | shadow | 700 | 700 | 700 | 400 | sized |
| `case/auto-height/shadow/child-script` | touch | 700 | no change | 700 | 400 | sized |

## Cost of observing more boxes

The large page, same origin, with the resizer attached and a further `ResizeObserver` in the framed page over no box, each child of `body` or every element in it. Medians of five rounds that take the three in turn. "Start" is the time until the observer's first report. An observer that also followed added and removed elements is not measured.

| Observed | Boxes | Start, ms | HTML change, ms | CSS change, ms |
| --- | --- | --- | --- | --- |
| none | 0 | 0 | 125.6 | 142.6 |
| children | 5008 | 5.8 | 138.1 | 140.6 |
| all | 20009 | 30.1 | 155.9 | 135.5 |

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
| small | 8 | 0 | 10.1 | 7.1 | 6.9 | 7.9 |
| large | 20007 | 69.4 | 131.5 | 129.5 | 104.9 | 82.3 |

## Cost of the child script

Frames from another origin, timed from the message that asks the form for a change (median of 5): until the child's height arrives at the parent, and until the frame is rendered at it. "Another port" is a form on the parent's site, which this browser runs in the parent's process. "Another site" runs in a process of its own. The budget is 50ms on the small page and 250ms on the large one, for every arrival and for rendering from another site.

| Page | Form | HTML change, arrived, ms | HTML change, rendered, ms | CSS change, arrived, ms | CSS change, rendered, ms |
| --- | --- | --- | --- | --- | --- |
| small | another port | 6.7 | 23.2 | 15.7 | 32.1 |
| small | another site | 1.5 | 10.4 | 1.7 | 7.8 |
| large | another port | 164.2 | 305 | 125.4 | 225.2 |
| large | another site | 94.9 | 103.2 | 108.1 | 119.2 |
