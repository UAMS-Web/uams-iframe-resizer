# uams-iframe-resizer
Sizes an iframe to its content: a parent-side script, and a child script for a form on another origin. Neither has runtime dependencies or uses iframe-resizer code.

A frame whose origin is the page's own is sized with no script in the framed page. A frame from another origin is sized when its page loads the [child script](#the-child-script); without it, the frame keeps its starting height and reports `no-answer`.

## Use

Serve `dist/uams-iframe-resizer.js` from the site's own origin and call `uamsIframeResize` with the frame and the origin allowed for it:

```html
<iframe id="referral" src="https://forms.example.org/referral" title="Referral form" style="width: 100%; height: 600px"></iframe>
<p id="referral-fallback" hidden><a href="https://forms.example.org/referral">Open the referral form</a></p>
<script src="/vendor/uams-iframe-resizer/uams-iframe-resizer.js"></script>
<script src="/js/referral.js"></script>
```

```js
// /js/referral.js
const frame = document.getElementById('referral')
const fallback = document.getElementById('referral-fallback')

const resizer = uamsIframeResize(frame, 'https://forms.example.org', {
  timeout: 10000,
  onStateChange(state) {
    fallback.hidden = state !== 'no-answer'
  },
})

// Later, if the frame is removed from the page:
resizer.destroy()
```

The script adds that one global, uses no `eval` and adds no `script` or `style` element to the page. An ES module build, `dist/uams-iframe-resizer.esm.js`, exports the same function as `resize`.

### Arguments

| Argument | Meaning |
| --- | --- |
| `frame` | The `iframe` element. Calling again for the same frame tears the earlier call down first. |
| `origin` | The only origin whose messages may size the frame, such as `https://forms.example.org`. A longer address is read as its origin. `*` is refused. |
| `options.timeout` | Milliseconds a frame may stay unanswered before it reports `no-answer`. Default 10000. |
| `options.maxHeight` | The tallest content height the frame is given, in CSS pixels. Default 20000. A longer page scrolls inside the frame. |
| `options.onStateChange` | Called as `(state, previous, frame)` once for each change of state. |
| `options.bringIntoView` | Scroll the page to the frame when [the form asks](#bringing-a-frame-into-view). Default `false`. |
| `options.bringIntoViewOnLoad` | Scroll the page to the frame when it [loads a page while the visitor uses it](#when-the-forms-page-cannot-be-changed), which needs nothing from the form. Default `false`. |
| `options.nativeSizing` | Let the browser size a frame whose page [opted in](#native-sizing), where the browser supports it. Default `false`. |
| `options.sources` | Sizing sources to try in order. The first that accepts the frame is the only one applied. The default is `[sameOrigin, childProtocol]`, and with `nativeSizing` it is `[sameOrigin, nativeSizing]`. The ES module build exports all three, and a list given here replaces the default whatever the option says. |

The return value has `state` and `destroy()`. `destroy()` removes every listener and timer and gives the frame its starting height back.

### States

| State | Meaning |
| --- | --- |
| `pending` | Waiting for a height. The state at the start, and again when an answered frame loads a new page. |
| `answered` | The frame has been sized. |
| `no-answer` | Nothing answered in time. The frame has its starting height. A later answer moves it to `answered`. |

A frame reports `no-answer` once: a page that loads after the time has run out does not return it to `pending`. The time runs from the call and from each load, so allow for a slow page when setting `timeout`.

### What the script does not touch

It sets the frame's `height` style and nothing else, except under [native sizing](#native-sizing). It scrolls the page only where the host turns that on, for a form that asks to be [brought into view](#bringing-a-frame-into-view) or a [step that loads a new page](#when-the-forms-page-cannot-be-changed), and never turns off the page's or the frame's scrolling, so a frame that never answers stays reachable. It never moves focus, and leaves `title`, `tabindex` and ARIA attributes as the page gave them.

### Sizing a same-origin frame

The height is read from the framed page's own elements, as described under [How the height is measured](#how-the-height-is-measured), and is read again when the page changes. A page sized from the viewport is [handled where it can be](#a-page-that-grows-with-its-frame).

## The child script

A form on another origin is sized when its page loads `dist/uams-iframe-resizer-child.js`, served from wherever the form serves its scripts:

```html
<script src="/js/uams-iframe-resizer-child.js" data-parent-origin="https://www.example.org"></script>
```

| Point | Behavior |
| --- | --- |
| `data-parent-origin` | The origins allowed to frame the form, separated by spaces or commas, such as `https://www.example.org https://example.org`. Required. There is no wildcard. |
| Where it goes | A classic script tag, in the `head` or the `body`, with or without `async` or `defer`. It can load before or after the host's parent script, or be added to the page later by another script. A `type="module"` script does not work, since it cannot read its own tag. |
| Not framed | The script does nothing. |
| Another parent | The script sends nothing but a greeting addressed to the allowed origins, which the browser does not deliver to any other, and it ignores every message from any other. |
| What it adds | One global, `uamsIframeResizeChild`, with `version`, `bringIntoView()` and `destroy()`. No elements, attributes or styles. It watches the page only once an allowed parent has asked. |
| `destroy()` | Removes every listener, observer and the global, and tells the parent to give the frame its starting height back. |
| Multi-step forms | A step swapped on the same page, and a step that loads a new page, are both followed. The new page needs the script too. |

The form's own content security policy must allow the script (`script-src`). The page that frames it needs nothing beyond the parent script, and the form's `frame-ancestors` must allow that page as usual.

**Cost.** Each batch of changes is measured once, in the next animation frame, or by a 100ms timer where the browser holds animation frames back, as it does for a cross-origin frame off the screen. The browser delays timers in such a frame too, so a change there can take about a second to be reported. There is no polling. On a page of 20,000 elements, on one Windows machine, a change's height reached the parent in under 200ms; see the [harness results](tests/harness/RESULTS.md). A form on the same site as its host, such as two subdomains of one domain, shares the host's browser process, and on that large page the frame took about 220 to 350ms, from run to run, to be redrawn at the new height.

**At the first load** a host can see the state go from `answered` back to `pending` and to `answered` again, when the script answers before the frame has finished loading. A host that shows its fallback link only for `no-answer` is not affected.

## A page that grows with its frame

A page sized from the viewport, such as a `height: 100%` wrapper inside a body with a margin, gets taller each time its frame does. Both scripts look for this. When a frame has been given the height asked for and its content is still taller, the frame is made 100px taller for a moment, and the page measured again. A page that grew by as much is then measured with the frame at its starting height, the one it had before the resizer touched it, and that figure is used. From then on the page is measured that way. Content added to such a page is followed the same way.

Inside a full-height wrapper, content that shrinks leaves the page's height as it was. Both scripts also watch how low the text and empty boxes reach: where that moves up and the height does not, the frame is checked the same way.

| Point | Behavior |
| --- | --- |
| Ordinary pages | Never probed where the content fits the frame it asked for. Real growth that lands just as the frame is resized is probed once. A page is taken to follow its frame only if it comes down again when the frame is put back. |
| What a visitor sees | On the same origin, nothing: the frame is changed and put back before anything is painted. From another origin the frame's height can change on screen for a moment, for a page that is probed. From another site, a page that follows its frame was measured to drop to the starting height and back at each change of its content. |
| A starting height taller than the page needs | Such a page keeps about that height, since it fills what it is given. Give the frame a starting height no taller than the form. |
| A page sized only from the viewport, such as a full-height map | Settles near the starting height. |
| A part sized from the viewport beside other content, such as a full-height banner above a form | The frame is given the starting height plus the other content. The banner then fills that frame, and what is below it scrolls inside. |
| Not caught | A page that answers a resize later, such as a `resize` handler on a timer that sets a height from `innerHeight`. It climbs to `maxHeight`. Size such a page from its content, or set a lower `maxHeight`. |
| Content removed from inside a full-height wrapper | Followed where the lowest text or empty box moves up. Not where something as tall as the frame stays at the bottom, such as an empty full-height background, or where the content shrinks while the frame itself is getting shorter, as during a CSS transition on the frame's height. A page that does not follow its frame is probed once at most for content moving up, and keeps its height. A page that does follow it is probed again only when content reaches higher than any that changed nothing. |
| An older script on one side | A child script or parent script from 0.4.0 or earlier probes nothing and behaves as before. |

## Bringing a frame into view

A form with several steps changes height at each one, while the host page stays where it was, so a visitor who clicks Next low on a tall step can land partway down the next. The form's page asks for its top to be shown with one call at each step change:

```js
window.uamsIframeResizeChild?.bringIntoView()
```

The host turns it on for the frame:

```js
uamsIframeResize(frame, 'https://forms.example.org', { bringIntoView: true })
```

| Point | Behavior |
| --- | --- |
| When | For a step swapped on the same page, call it after the swap. For a step that is a new page, call it on that page's `load` event, such as `addEventListener('load', () => window.uamsIframeResizeChild?.bringIntoView())`, so that the child script has run however its tag loads it. Do not call it on the first step, which would scroll a visitor who has only opened the host page. |
| What the host does | Scrolls up or down just far enough for the frame's top edge to be visible, and nothing when it already is. A frame that was below the screen is brought up to 100px into it. |
| What is scrolled | The host page, and boxes around the frame that the visitor can scroll (`overflow: auto` or `scroll`), each only as far as needed. Never a clipped box (`overflow: hidden`), a page that such a rule has stopped from scrolling, a page around a host that is itself framed, or anything sideways. |
| A fixed or sticky header | Give the frame a `scroll-margin-top` of the header's height, such as `iframe { scroll-margin-top: 80px }`, or set `scroll-padding-top` on the page, in pixels, percentages or a `calc()` of the two. A top under either counts as out of sight. |
| Reduced motion | For a visitor who asked for it, the page jumps instead of gliding. |
| How often | A frame is scrolled to at most once in half a second. A form that keeps calling still pulls the visitor back each time, so call it at a step change and nowhere else. |
| What the message cannot do | It carries no position, so a form cannot choose where the host scrolls, cannot bring anything but its own frame into view, and learns nothing about the host page. |
| With the option off | The resizer scrolls nothing. This does not stop a form using the browser's own `scrollIntoView`, which in Chrome can move the host page from inside a frame. |
| A same-origin frame | Needs the child script for the call, like any other. |
| Not handled | A scrolling box inside a closed shadow root that the frame is slotted into, a page without a doctype that scrolls its `body` rather than the window, and a frame inside a `position: sticky` element that is stuck, which stays where it is while the page scrolls. |

## When the form's page cannot be changed

Who controls a form's page differs from form to form: the same site, another team, an outside vendor or a hosted service. What the resizer can do depends on what that page already is:

| The form's page | Height | A new step |
| --- | --- | --- |
| On the host page's own origin | Sized by the parent, with nothing added. | `bringIntoViewOnLoad`, where the step loads a new page. |
| Carries the child script | Sized. | The form calls `bringIntoView()`, or `bringIntoViewOnLoad` covers a step that loads a new page. |
| Carries only the [native sizing](#native-sizing) meta tag | Sized with `nativeSizing`, in browsers that support it, but [not on every load](#when-a-frame-stays-unsized). | `bringIntoViewOnLoad`, where the step loads a new page. |
| Carries none of these, and each step is a new page | Stays at the height the host gives the frame, and scrolls inside it. | `bringIntoViewOnLoad`. |
| Carries none of these, and changes step on the same page | Stays at the host's height. | Nothing: the host page gets no signal. |
| Refuses to be framed (`X-Frame-Options` or `frame-ancestors`) | Nothing: the browser shows no form. | Nothing. |

For a form that cannot be sized, the host chooses the frame's height, in CSS, to suit that form, and keeps a link that opens the form in its own tab. A frame that reports `no-answer` may be a form that works and merely carries no script, or one the browser refused to show: the page around it cannot tell which.

With `bringIntoViewOnLoad`, a load scrolls the page as [`bringIntoView`](#bringing-a-frame-into-view) does, and only where all of these hold:

| Condition | Why |
| --- | --- |
| The form has already arrived | The first page in a frame is not a step, however long it takes and whatever it focuses. While the host page is still loading or the frame is still blank, the resizer takes the first load it sees as that arrival, until the host page finishes loading. Call it then, or as the frame is added, before or after. |
| Keyboard focus is in the frame | It is after a visitor submits a step or follows a link inside the form, and not once they have clicked elsewhere on the host page. |
| The visitor has interacted with the page | A form that reloads itself before anyone has touched the page moves nothing. Where a browser does not report this, the condition is not applied. |
| The frame is on screen | A visitor who has scrolled away is left alone, from a second after the frame leaves the screen. A frame wholly under the page's `scroll-padding-top` is off screen. A frame that left because it shrank, as for a shorter step, counts for ten seconds more. |

What the host page cannot see, and so does not handle:

- **Why the frame loaded.** A form that reloads itself while the visitor is in it, such as to renew a session, is treated as a new step.
- **When the visitor pressed the button.** A step is scrolled to when it has finished loading, so one slow to finish can pull back a visitor who has already scrolled down to read it.
- **The arrival of a `loading="lazy"` frame.** Where the resizer is called after such a frame has loaded and before the host page has, the first step is taken for the arrival.
- **A step that sends the frame to a page on the host page's own site.** Chrome takes focus out of the frame, so nothing moves.

### Deciding what to do about a form

To find which row a form is in, frame it on a test page with `nativeSizing` on and watch its state in Chrome or Edge 154 or later: `answered` means it can be sized as it is, and `no-answer` is not proof that it cannot, since [a load can be missed](#when-a-frame-stays-unsized). A browser that refuses to frame it says so in its console. Then:

**Ask whoever controls the form's page** for what is missing, in this order:

1. Permission to be framed, where it is refused: a `Content-Security-Policy` `frame-ancestors` header that names the host's origin, with no `X-Frame-Options` header that forbids it.
2. The [child script](#sizing-a-form-on-another-origin), with `data-parent-origin` naming the host's origin. It gives sizing in every browser this package supports.
3. A call to `window.uamsIframeResizeChild?.bringIntoView()` after each step, where steps change on the same page.
4. Where they cannot add a script file, the [native sizing](#native-sizing) meta tag, with its `requestResize()` calls, [one of them after load](#when-a-frame-stays-unsized). It sizes in fewer browsers.

**Do without the form** where it cannot be framed and that cannot change, or where it must open at its full height and nobody can add either the script or the meta tag. A link to it still works.

**Accept what is missing** otherwise: the frame keeps the height the host gives it and scrolls inside it, and a step that changes on the same page leaves the visitor where they were.

## Native sizing

With `nativeSizing: true`, a frame from another origin can be sized by the browser itself, with no script of the resizer's in the form:

```js
uamsIframeResize(frame, 'https://forms.example.org', { nativeSizing: true })
```

| Point | Behavior |
| --- | --- |
| Browsers | Chrome and Edge 154 and later, which support `frame-sizing: content-height`. Its specification is an early draft. In any other browser the option changes nothing. |
| The form's page | Carries `<meta name="responsive-embedded-sizing" content="allow-origins=https://www.example.org">` in the HTML it loads with. The meta tag does nothing without `allow-origins`. |
| Changes after load | The page calls `window.requestResize()` after each one. Without the call, the frame keeps the height the page loaded at. |
| A page that did not opt in | The frame keeps its starting height and reports `no-answer`. |
| A content height of exactly 150px at load | Read as not opted in, because it is the height the browser gives a frame that is not sized. The frame keeps its starting height. |
| When it is tried | At once and again for up to 30 seconds after each load, and when the frame's own size changes. A page that renders its form later than that stays at the starting height. |
| A hidden frame | Tried once it is shown. A form whose page was not laid out while it was hidden keeps its starting height until it calls `requestResize()`, and is picked up only within those 30 seconds or when the frame's size changes. The same goes for a sized form that changed while hidden, whose state stays `answered`. |
| Moving to a page that did not opt in | The frame shows 150px while that page loads, and takes its starting height back once it has. |
| A frame whose height the host's layout decides | A frame stretched in a flex row or a grid is not sized, and reports `no-answer`. |
| A page that also runs the child script | The child script takes over with its first height, and native sizing stays off until the frame's next `load` event, which for a script that answers early is the same page's. The script needs no `requestResize()` calls. |
| A same-origin frame | Measured by the parent, as without the option. |
| What it sets on the frame | `height: auto`, `frame-sizing: content-height` and `max-height`. A lower one of the host's is left alone, as is one that is not a length, such as a percentage, until the page passes `maxHeight`. All are taken off on `destroy()`. Each trial also sets the transition and minimum height aside for an instant and puts back any scroll position it moved, so a host may see a `scroll` event that ends where it began. |

### When a frame stays unsized

**Native sizing is not reliable on every load.** Chrome can lose the height of a form from another site. The frame then keeps its starting height and reports `no-answer`, and stays that way. The figures here are from Chrome 158, headless, on Windows 11, with a form that carries only the meta tag. Rates moved widely from run to run.

**On the host page, read the frame's layout right after it.** This needs nothing from the form:

```html
<iframe id="referral" src="https://forms.example.org/referral" title="Referral form" style="width: 100%; height: 600px"></iframe>
<script>document.getElementById('referral').offsetHeight</script>
```

| Host page | Sized without the line | With it |
| --- | --- | --- |
| The ES module build | 10 of 20 | 20 of 20 |
| The classic script build | 18 of 20 | 20 of 20 |
| The ES module build, a script keeping the page busy for 2s | 8 of 20 | 19 of 20 |

It was measured as an inline script, which a `Content-Security-Policy` has to allow, and for a frame written in the page's HTML. A frame added by script was not measured. Why the read helps is not known.

**On the form's page, ask once more a moment after it has loaded:**

```html
<script>
  addEventListener('load', () => setTimeout(() => { try { window.requestResize?.() } catch {} }, 1000))
</script>
```

The resizer picks the height up at its next try, within a few seconds. In one run of 80 loads the form was sized in all 80 with this call and 33 without it. A host page still busy when the call arrives can lose it too, and a call made as the page loads does not help. `requestResize()` throws where the page is not framed by an origin its meta tag allows, such as a form opened in its own tab, hence the `try`.

The fault is Chrome's and happens without this package: with `frame-sizing: content-height` written in a host page's HTML, a script after the frame that only kept the page busy for 60ms lost the height in 83 of 100 loads, against none of 100 with no script. In a separate run of 30 loads each, a form on the host page's own origin, or on another origin of the same site, was not affected. Once a height was lost, changing the frame's width, hiding and showing it, or leaving the style on did not bring it back. Loading the form again did, which the resizer does not do.

Where neither line can be added, give the frame a starting height that suits the form. The [child script](#sizing-a-form-on-another-origin) does not have this fault, and is the choice where it can be added.

## How the height is measured

The child script and the same-origin source measure the same way. The browser's page-level values are not used, because each one is wrong for some layout:

| Value | Where it goes wrong |
| --- | --- |
| `documentElement.scrollHeight` | Never less than the frame's height, so a page that shrinks keeps a tall frame. |
| `body.scrollHeight`, `body.offsetHeight` | Miss absolutely positioned content, collapsing margins and CSS `zoom`, and follow the frame at `height: 100%`. `offsetHeight` also misses floats. |
| `documentElement` bounding rectangle | Misses absolutely positioned content and follows the frame at `height: 100%`. |

Readings that disagree do not say which of them is right, so the script does not choose among them. It walks the content and takes the lowest edge reached by any element or line of text, with its bottom margin, then adds the padding, border and margin below `body` and the root. This walk is the fallback from the page-level values, used for every layout. Along the way:

| Layout | Handling |
| --- | --- |
| Floated and absolutely positioned elements | Counted by their own boxes. |
| `position: fixed` | Left out: its place follows the frame. |
| `position: sticky; bottom: 0` | Placed after the content before it, where it would be in a frame tall enough to hold everything. |
| Margins that collapse through a wrapper | The child's margin is counted where the browser lays it. |
| `display: contents` | Its children are counted as its parent's. |
| Scrolling or clipping boxes, closed `details`, `content-visibility: hidden` | Only what is shown is counted. |
| Content wider than the frame | The height of the horizontal scrollbar is added, where the browser's scrollbars take room. |
| Late images and fonts, transitions, animations, style and class changes, focus moving | Measured again when they happen. |

Not handled: a pseudo-element of `body` or `html`, and a sticky footer in a grid, a flex row, a `column-reverse` or reordered column, or at a `bottom` other than 0.

Two limits come from measuring without adding styles to the page. Where scrollbars take room, a frame still too short has one, so wrapped text is first measured narrower than it will be: the frame grows a little past the content and then settles, and an image or box as wide as the frame can leave an unused vertical scrollbar. Growth that changes no node or attribute, such as a `:hover` rule or content inside a shadow root, is seen by the size of the elements on the page, all of which are watched. Under `html, body { height: 100% }`, one that changes no element's size, such as a rule that only moves things or a change in an inline element directly inside the full-height box, including a custom element left inline, is seen only when something else changes. A change seen only this way is measured 100ms after sizes stop changing, so not while an animation that changes a size keeps running.

## Protocol

Each message is an object sent with `postMessage`, carrying `ns: "uams-iframe-resizer"`, the version `v: 1` and a `type`. A message with another `ns` or `v` is ignored. Each side sends to the other's exact origin, never `*`, and accepts a message only from the expected origin and window.

| `type` | From | Meaning |
| --- | --- | --- |
| `hello` | child | The child has started. The parent replies with `hello`. |
| `hello` | parent | Send the height, and again after each change. `probe: true` says the parent answers `probe`. Sent when the parent starts on a frame, after each load of it, and in reply to the child. The child always answers with a `height`, unless the page has nothing to measure. |
| `height` | child | `height` is the content height in CSS pixels, a positive number. Sent when it changes. |
| `bye` | parent | Stop watching until the next `hello`. Sent on teardown and before a new `hello`. |
| `bye` | child | The child was removed. The parent gives the frame its starting height back. |
| `reveal` | child | The form's page asks for the frame's top to be shown. It carries nothing else, and a parent without `bringIntoView` ignores it. |
| `probe` | child | Change the frame's height for a measurement: `to` is `taller` (100px more), `start` (the height before the resizer touched it) or `back` (the height before the probe). Sent only to a parent whose `hello` had `probe: true`. |
| `probed` | parent | The answer to `probe`: `to` repeats the request's, and `height` is the content height the frame now has. The child waits until its page has that height. A frame left without `back` is put back after 2s. |

## Pinning a version

`dist/manifest.json` gives the version and, for each built file, a `sha384` integrity value for a `<script integrity>` attribute and a `sha256` digest. The first line of each built file carries the version too.

## Installation

```bash
composer require uams-web/uams-iframe-resizer
```

The package carries no PHP. It holds the built script files under `dist/`, committed in every tagged commit, and nothing else a site needs: the source, tests and tooling are left out of the installed archive. The package has no version field; the version is the git tag.

### Statamic add-on

After `composer require`, the built files are at `vendor/uams-web/uams-iframe-resizer/dist/`. An add-on that serves the script publishes that folder to the host's public path through its service provider (for example `$this->publishes([__DIR__.'/../vendor/uams-web/uams-iframe-resizer/dist' => public_path('vendor/uams-iframe-resizer')], 'uams-iframe-resizer')`, run by `php artisan vendor:publish --tag=uams-iframe-resizer`), then loads it with a `<script src>` from that path. No Node or build step runs on the site.

### WordPress plugin

A WordPress plugin installs Composer dependencies on the developer's machine or in its release job, not on the site. At release, copy `vendor/uams-web/uams-iframe-resizer/dist/` into the plugin's own folder (for example `assets/uams-iframe-resizer/`) before the plugin zip is built, and enqueue the file from there with `wp_enqueue_script`. The site then serves the script from the plugin's own origin, with no Composer or Node on the site.

## Development

- `npm ci` installs the tools, `npm test` runs the unit tests, `npm run typecheck` checks the types, `npm run spell` checks the spelling and `npm run build` writes `dist/`.
- `npm run harness` measures the built file in the Chrome or Edge on the machine; see [`tests/harness/README.md`](tests/harness/README.md).
- `composer validate --strict` checks `composer.json`.
- `node --test tests/*.test.mjs` checks what an installed archive holds (run after committing, since it reads `git archive HEAD`).
- The files under `dist/` are built from `src/`, and CI fails when the committed files differ from a fresh build.
