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
| `options.sources` | Sizing sources to try in order. The first that accepts the frame is the only one applied. |

The return value has `state` and `destroy()`. `destroy()` removes every listener and timer and gives the frame its starting height back.

### States

| State | Meaning |
| --- | --- |
| `pending` | Waiting for a height. The state at the start, and again when an answered frame loads a new page. |
| `answered` | The frame has been sized. |
| `no-answer` | Nothing answered in time. The frame has its starting height. A later answer moves it to `answered`. |

A frame reports `no-answer` once: a page that loads after the time has run out does not return it to `pending`. The time runs from the call and from each load, so allow for a slow page when setting `timeout`.

### What the script does not touch

It sets the frame's `height` style and nothing else. It never changes scrolling, so a frame that never answers stays reachable, never moves focus, and leaves `title`, `tabindex` and ARIA attributes as the page gave them.

### Sizing a same-origin frame

The height is read from the framed page's own elements, and is read again when the page changes. Fixed-position elements and content clipped by a scrolling box are not counted, and neither is a pseudo-element of `body` or `html`. A page sized from the viewport, such as a `height: 100%` wrapper inside a body with a margin, gets taller each time its frame does. The script does not detect this yet ([#19](https://github.com/UAMS-Web/uams-iframe-resizer/issues/19)): such a frame grows to `maxHeight` and shows blank space below the content. Size a framed page from its content, or set a lower `maxHeight`.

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

- `npm ci` installs the tools, `npm test` runs the unit tests, `npm run typecheck` checks the types and `npm run build` writes `dist/`.
- `npm run harness` measures the built file in the Chrome or Edge on the machine; see [`tests/harness/README.md`](tests/harness/README.md).
- `composer validate --strict` checks `composer.json`.
- `node --test tests/*.test.mjs` checks what an installed archive holds (run after committing, since it reads `git archive HEAD`).
- The files under `dist/` are built from `src/`, and CI fails when the committed files differ from a fresh build.
