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
| `framing/allow/native` | loaded 400/400: sized | 1 (250px), 14ms | - | - |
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
| `native/same/meta-star/request-0` | loaded 400/400: sized; grow 400/700: clipped; shrink 400/400: sized | 1 (250px), 15ms; none; none | - | - |
| `native/same/meta-star/request-1` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 15ms; 1 (300px), 1ms; 1 (300px), 1ms | - | - |
| `native/same/meta-parent/request-0` | loaded 400/400: sized; grow 400/700: clipped; shrink 400/400: sized | 1 (250px), 15ms; none; none | - | - |
| `native/same/meta-parent/request-1` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 16ms; 1 (300px), 1ms; 1 (300px), 1ms | - | - |
| `native/same/meta-other/request-0` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/same/meta-other/request-1` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/cross/meta-none/request-0` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/cross/meta-none/request-1` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/cross/meta-bare/request-0` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/cross/meta-bare/request-1` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/cross/meta-star/request-0` | loaded 400/400: sized; grow 400/700: clipped; shrink 400/400: sized | 1 (250px), 15ms; none; none | - | - |
| `native/cross/meta-star/request-1` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 14ms; 1 (300px), 1ms; 1 (300px), 1ms | - | - |
| `native/cross/meta-parent/request-0` | loaded 400/400: sized; grow 400/700: clipped; shrink 400/400: sized | 1 (250px), 15ms; none; none | - | - |
| `native/cross/meta-parent/request-1` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 15ms; 1 (300px), 1ms; 1 (300px), 1ms | - | - |
| `native/cross/meta-other/request-0` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `native/cross/meta-other/request-1` | loaded 150/400: clipped; grow 150/700: clipped; shrink 150/400: clipped | none; none; none | - | - |
| `override/native+attr` | loaded 250/400: clipped; grow 250/700: clipped; shrink 250/400: clipped | none; none; none | - | - |
| `override/native+css` | loaded 250/400: clipped; grow 250/700: clipped; shrink 250/400: clipped | none; none; none | - | - |
| `override/native+script` | loaded 250/400: clipped; grow 250/700: clipped; shrink 250/400: clipped | 1 (100px), 15ms; none; none | - | - |
| `layout/plain/native` | loaded 400/400: sized | 1 (250px), 15ms | - | - |
| `layout/plain/core` | loaded 400/400: sized | 1 (250px), 15ms | - | answered |
| `layout/body-height-100/native` | loaded 400/400: sized | 1 (250px), 14ms | - | - |
| `layout/body-height-100/core` | loaded 400/400: sized | 1 (250px), 15ms | - | answered |
| `layout/absolute/native` | loaded 700/700: sized | 1 (550px), 15ms | - | - |
| `layout/absolute/core` | loaded 700/700: sized | 1 (550px), 16ms | - | answered |
| `layout/floated/native` | loaded 500/500: sized | 1 (350px), 15ms | - | - |
| `layout/floated/core` | loaded 500/500: sized | 1 (350px), 15ms | - | answered |
| `layout/fixed-footer/native` | loaded 400/400: sized | 1 (250px), 14ms | - | - |
| `layout/fixed-footer/core` | loaded 400/400: sized | 1 (250px), 14ms | - | answered |
| `layout/sticky-footer/native` | loaded 440/440: sized | 1 (290px), 15ms | - | - |
| `layout/sticky-footer/core` | loaded 440/440: sized | 1 (290px), 17ms | - | answered |
| `layout/sticky-footer-full-height/native` | loaded 348/356: clipped | 1 (198px), 14ms | - | - |
| `layout/sticky-footer-full-height/core` | loaded 356/356: sized | 1 (206px), 16ms | - | answered |
| `layout/collapsing-margins/native` | loaded 180/180: sized | 1 (30px), 15ms | - | - |
| `layout/collapsing-margins/core` | loaded 180/180: sized | 1 (30px), 16ms | - | answered |
| `layout/late-image/native` | loaded 500/500: sized | 2 (450px), 447ms | - | - |
| `layout/late-image/core` | loaded 500/500: sized | 1 (350px), 431ms | - | answered |
| `layout/wide/native` | loaded 300/312: clipped | 1 (150px), 14ms | - | - |
| `layout/wide/core` | loaded 312/312: sized | 1 (162px), 15ms | - | answered |
| `layout/late-font/native` | loaded 23/400: clipped | 1 (127px), 15ms | - | - |
| `layout/late-font/core` | loaded 400/400: sized | 2 (504px), 437ms | - | answered |
| `layout/zoomed/native` | loaded 600/600: sized | 1 (450px), 15ms | - | - |
| `layout/zoomed/core` | loaded 600/600: sized | 1 (450px), 15ms | - | answered |
| `layout/closed-details/native` | loaded 20/20: sized | 1 (130px), 16ms | - | - |
| `layout/closed-details/core` | loaded 20/20: sized | 1 (130px), 15ms | - | answered |
| `layout/viewport-min-height/native` | loaded 400/400: sized | 1 (250px), 15ms | - | - |
| `layout/viewport-min-height/core` | loaded 400/400: sized | 1 (250px), 16ms | - | answered |
| `layout/viewport-wrapper/native` | loaded 392/400: clipped | 1 (242px), 14ms | - | - |
| `layout/viewport-wrapper/core` | loaded 400/400: sized | 1 (250px), 17ms | - | answered |
| `layout/viewport-handler/native` | loaded still changing at 1696/none: unsettled | 82 (1546px), 9994ms | - | - |
| `layout/viewport-handler/core` | loaded still changing at 1696/none: unsettled | 82 (1546px), 9908ms | - | answered |
| `layout/plain/child` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 32ms; 1 (300px), 19ms; 1 (300px), 19ms | - | answered |
| `layout/body-height-100/child` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 32ms; 1 (300px), 19ms; 1 (300px), 18ms | - | answered |
| `layout/absolute/child` | loaded 700/700: sized; grow 700/700: sized; shrink 700/700: sized | 1 (550px), 32ms; none; none | - | answered |
| `layout/floated/child` | loaded 500/500: sized; grow 800/800: sized; shrink 500/500: sized | 1 (350px), 14ms; 1 (300px), 19ms; 1 (300px), 19ms | - | answered |
| `layout/fixed-footer/child` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 15ms; 1 (300px), 18ms; 1 (300px), 19ms | - | answered |
| `layout/sticky-footer/child` | loaded 440/440: sized; grow 740/740: sized; shrink 440/440: sized | 1 (290px), 33ms; 1 (300px), 19ms; 1 (300px), 19ms | - | answered |
| `layout/sticky-footer-full-height/child` | loaded 356/356: sized; grow 656/656: sized; shrink 356/356: sized | 1 (206px), 16ms; 1 (300px), 19ms; 1 (300px), 19ms | - | answered |
| `layout/collapsing-margins/child` | loaded 180/180: sized; grow 480/480: sized; shrink 180/180: sized | 1 (30px), 34ms; 1 (300px), 18ms; 1 (300px), 19ms | - | answered |
| `layout/late-image/child` | loaded 500/500: sized; grow 800/800: sized; shrink 500/500: sized | 2 (450px), 443ms; 1 (300px), 18ms; 1 (300px), 19ms | - | answered > pending > answered |
| `layout/wide/child` | loaded 312/312: sized; grow 612/612: sized; shrink 312/312: sized | 1 (162px), 15ms; 1 (300px), 18ms; 1 (300px), 19ms | - | answered |
| `layout/late-font/child` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 2 (504px), 456ms; 1 (300px), 18ms; 1 (300px), 18ms | - | answered |
| `layout/zoomed/child` | loaded 600/600: sized; grow 1050/1050: sized; shrink 600/600: sized | 1 (450px), 16ms; 1 (450px), 19ms; 1 (450px), 19ms | - | answered |
| `layout/closed-details/child` | loaded 20/20: sized; grow 320/320: sized; shrink 20/20: sized | 1 (130px), 33ms; 1 (300px), 19ms; 1 (300px), 18ms | - | answered |
| `layout/viewport-min-height/child` | loaded 400/400: sized | 1 (250px), 15ms | - | answered |
| `layout/viewport-wrapper/child` | loaded 400/400: sized | 1 (250px), 15ms | - | answered |
| `layout/viewport-handler/child` | loaded still changing at 1504/none: unsettled | 70 (1354px), 9928ms | - | answered |
| `grow/viewport-wrapper/resizer` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 16ms; 1 (300px), 1ms; 1 (300px), 2ms | - | answered |
| `grow/viewport-wrapper/child-script` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 33ms; 1 (300px), 18ms; 1 (300px), 19ms | - | answered |
| `grow/viewport-wrapper/other-site` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 36ms; 2 (800px), 19ms; 2 (800px), 19ms | - | answered |
| `shrink/wrapper-content/resizer` | loaded 700/700: sized; trim 200/200: sized | 1 (550px), 16ms; 1 (500px), 2ms | - | answered |
| `shrink/wrapper-content/child-script` | loaded 700/700: sized; trim 200/200: sized | 1 (550px), 33ms; 1 (500px), 18ms | - | answered |
| `shrink/wrapper-content/other-site` | loaded 700/700: sized; trim 200/200: sized | 1 (550px), 33ms; 2 (700px), 19ms | - | answered |
| `shrink/wrapper-content-margin/resizer` | loaded 716/716: sized; trim 216/216: sized | 1 (566px), 15ms; 1 (500px), 2ms | - | answered |
| `shrink/wrapper-content-margin/child-script` | loaded 716/716: sized; trim 216/216: sized | 1 (566px), 32ms; 1 (500px), 18ms | - | answered |
| `shrink/wrapper-content-margin/other-site` | loaded 716/716: sized; trim 216/216: sized | 1 (566px), 32ms; 2 (632px), 19ms | - | answered |
| `child/loads-after-parent` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 552ms; 1 (300px), 19ms; 1 (300px), 19ms | - | answered |
| `child/loads-before-parent` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 534ms; 1 (300px), 18ms; 1 (300px), 19ms | - | answered |
| `child/other-parent-origin` | loaded 150/400: clipped | none | - | - |
| `child/css-change` | loaded 400/400: sized; pad 700/700: sized; unpad 400/400: sized | 1 (250px), 15ms; 1 (300px), 18ms; 1 (300px), 19ms | - | answered |
| `child/burst` | loaded 400/400: sized; burst 700/700: sized | 1 (250px), 15ms; 1 (300px), 19ms | - | answered |
| `child/off-screen` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 14ms; 1 (300px), 840ms; 1 (300px), 990ms | - | answered |
| `steady/child` | loaded 700/700: sized | 11 (650px), 2066ms | - | answered |
| `child/other-site` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 37ms; 1 (300px), 2ms; 1 (300px), 2ms | - | answered |
| `option/meta` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (150px), 15ms; 1 (300px), 1ms; 1 (300px), 1ms | - | answered |
| `option/no-opt-in-none` | loaded 250/250: sized | none | - | - |
| `option/no-opt-in-other` | loaded 250/250: sized | none | - | - |
| `option/child-script` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (150px), 17ms; 1 (300px), 19ms; 1 (300px), 19ms | - | answered |
| `option/child-no-meta` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (150px), 32ms; 1 (300px), 18ms; 1 (300px), 20ms | - | answered |
| `option/off-screen` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (150px), 14ms; 1 (300px), 1ms; 1 (300px), 1ms | - | answered |
| `option/late-image` | loaded 500/500: sized | 2 (550px), 426ms | - | answered > pending > answered |
| `steady/core` | loaded 700/700: sized | 11 (650px), 2033ms | - | answered |
| `steady/native` | loaded 100/700: clipped | 1 (50px), 14ms | - | - |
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
| `host-page/no-late-request/3` | loaded 250/400: clipped | none | - | - |
| `host-page/no-late-request/4` | loaded 250/400: clipped | none | - | - |
| `host-page/no-late-request/5` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/6` | loaded 250/400: clipped | none | - | - |
| `host-page/no-late-request/7` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/8` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/9` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/10` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/11` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/12` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/13` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/14` | loaded 250/400: clipped | none | - | - |
| `host-page/no-late-request/15` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/16` | loaded 250/400: clipped | none | - | - |
| `host-page/no-late-request/17` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/18` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/19` | loaded 400/400: sized | none | - | - |
| `host-page/no-late-request/20` | loaded 400/400: sized | none | - | - |
| `case/wrapped-text/resizer` | loaded 900/900: sized; grow10 910/910: sized | 1 (750px), 24ms; 2 (250px), 22ms | - | answered |
| `case/wrapped-text/child-script` | loaded 900/900: sized; grow10 910/910: sized | 2 (990px), 55ms; 2 (250px), 38ms | - | answered |
| `case/wrapped-text-overlay/resizer` | loaded 900/900: sized; grow10 910/910: sized | 1 (750px), 20ms; 1 (10px), 3ms | - | answered |
| `case/wrapped-text-overlay/child-script` | loaded 900/900: sized; grow10 910/910: sized | 1 (750px), 32ms; 1 (10px), 20ms | - | answered |
| `case/square/resizer` | loaded 385/400: clipped | 1 (235px), 15ms | - | answered |
| `case/square/child-script` | loaded 385/400: clipped | 1 (235px), 16ms | - | answered |
| `case/square-overlay/resizer` | loaded 400/400: sized | 1 (250px), 15ms | - | answered |
| `case/square-overlay/child-script` | loaded 400/400: sized | 1 (250px), 16ms | - | answered |
| `case/full-height/rule/resizer` | loaded 400/400: sized; rule 400/700: clipped; touch 700/700: sized | 1 (250px), 15ms; none; 1 (300px), 1ms | - | answered |
| `case/full-height/rule/child-script` | loaded 400/400: sized; rule 400/700: clipped; touch 700/700: sized | 1 (250px), 16ms; none; 1 (300px), 18ms | - | answered |
| `case/full-height/shadow/resizer` | loaded 400/400: sized; shadow 400/700: clipped; touch 700/700: sized | 1 (250px), 15ms; none; 1 (300px), 1ms | - | answered |
| `case/full-height/shadow/child-script` | loaded 400/400: sized; shadow 400/700: clipped; touch 700/700: sized | 1 (250px), 32ms; none; 1 (300px), 18ms | - | answered |
| `case/auto-height/rule/resizer` | loaded 400/400: sized; rule 700/700: sized; touch 700/700: sized | 1 (250px), 15ms; 1 (300px), 18ms; none | - | answered |
| `case/auto-height/rule/child-script` | loaded 400/400: sized; rule 700/700: sized; touch 700/700: sized | 1 (250px), 16ms; 1 (300px), 37ms; none | - | answered |
| `case/auto-height/shadow/resizer` | loaded 400/400: sized; shadow 700/700: sized; touch 700/700: sized | 1 (250px), 16ms; 1 (300px), 18ms; none | - | answered |
| `case/auto-height/shadow/child-script` | loaded 400/400: sized; shadow 700/700: sized; touch 700/700: sized | 1 (250px), 16ms; 1 (300px), 36ms; none | - | answered |
| `steps/swap/core` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 16ms; 1 (440px), 2ms; 1 (440px), 1ms | 380 to 380; -60 to -60 | answered |
| `steps/swap/native` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 15ms; 1 (440px), 1ms; 1 (440px), 1ms | 380 to 380; -60 to -60 | - |
| `steps/swap/child` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 15ms; 1 (440px), 36ms; 1 (440px), 18ms | 380 to 380; -60 to -60 | answered |
| `option/steps-swap` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (70px), 15ms; 1 (440px), 1ms; 1 (440px), 1ms | 380 to 380; -60 to -60 | answered |
| `steps/reload/core` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 15ms; 1 (440px), 19ms; 1 (440px), 19ms | 380 to 380; -60 to -60 | answered > pending > answered > pending > answered |
| `steps/reload/native` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 16ms; 1 (440px), 18ms; 1 (440px), 18ms | 380 to 380; -60 to -60 | - |
| `steps/reload/child` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 16ms; 1 (440px), 18ms; 1 (440px), 18ms | 380 to 380; -60 to -60 | answered > pending > answered > pending > answered |
| `option/steps-reload` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (70px), 15ms; 1 (440px), 18ms; 1 (440px), 18ms | 380 to 380; -60 to -60 | answered > pending > answered > pending > answered |
| `reveal/steps-swap/on` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 15ms; 1 (440px), 35ms; 1 (440px), 19ms | -200 to 0; -200 to 0 | answered |
| `reveal/steps-swap/off` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 15ms; 1 (440px), 19ms; 1 (440px), 19ms | -200 to -200; -200 to -200 | answered |
| `reveal/steps-reload/on` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 15ms; 1 (440px), 18ms; 1 (440px), 18ms | -200 to 0; -200 to 0 | answered > pending > answered > pending > answered |
| `reveal/steps-reload/off` | loaded 320/320: sized; next 760/760: sized; back 320/320: sized | 1 (170px), 15ms; 1 (440px), 18ms; 1 (440px), 20ms | -200 to -200; -200 to -200 | answered > pending > answered > pending > answered |
| `size/small/core` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 16ms; 1 (300px), 1ms; 1 (300px), 1ms | - | answered |
| `size/small/native` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 16ms; 1 (300px), 1ms; 1 (300px), 1ms | - | - |
| `size/small/child` | loaded 400/400: sized; grow 700/700: sized; shrink 400/400: sized | 1 (250px), 15ms; 1 (300px), 19ms; 1 (300px), 18ms | - | answered |
| `size/large/core` | loaded 15000/15000: sized; grow 15300/15300: sized; shrink 15000/15000: sized | 1 (14850px), 218ms; 1 (300px), 112ms; 1 (300px), 48ms | - | answered |
| `size/large/native` | loaded 15000/15000: sized; grow 15300/15300: sized; shrink 15000/15000: sized | 1 (14850px), 138ms; 1 (300px), 62ms; 1 (300px), 5ms | - | - |
| `size/large/child` | loaded 15000/15000: sized; grow 15300/15300: sized; shrink 15000/15000: sized | 1 (14850px), 251ms; 1 (300px), 156ms; 1 (300px), 86ms | - | answered |
| `both/native-and-message-250` | loaded 250/400: clipped; grow 250/700: clipped; shrink 250/400: clipped | 1 (100px), 25ms; none; none | - | answered |
| `both/native-and-message-900` | loaded 900/400: blank-space; grow 900/700: blank-space; shrink 900/400: blank-space | 1 (750px), 15ms; none; none | - | answered |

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
| none | 0 | 0 | 146.3 | 119 |
| children | 5008 | 5.5 | 118.9 | 131.3 |
| all | 20009 | 15 | 127 | 126.4 |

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
| small | 8 | 0.1 | 18.5 | 18.2 | 18 | 18 |
| large | 20007 | 88.7 | 211.4 | 202.3 | 109.3 | 104.5 |

## Cost of the child script

Frames from another origin, timed from the message that asks the form for a change (median of 5): until the child's height arrives at the parent, and until the frame is rendered at it. "Another port" is a form on the parent's site, which this browser runs in the parent's process. "Another site" runs in a process of its own. The budget is 50ms on the small page and 250ms on the large one, for every arrival and for rendering from another site.

| Page | Form | HTML change, arrived, ms | HTML change, rendered, ms | CSS change, arrived, ms | CSS change, rendered, ms |
| --- | --- | --- | --- | --- | --- |
| small | another port | 18.2 | 36.1 | 18.5 | 36 |
| small | another site | 1.5 | 18.1 | 1.4 | 18.4 |
| large | another port | 103.7 | 195 | 103.1 | 192.8 |
| large | another site | 86.2 | 88.2 | 74.2 | 88.7 |
