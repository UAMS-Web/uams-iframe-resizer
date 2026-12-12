# uams-iframe-resizer
A parent-side script that sizes an iframe to its content, speaking the iframe-resizer v5 child protocol.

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

- `composer validate --strict` checks `composer.json`.
- `node --test tests/*.test.mjs` checks what an installed archive holds (run after committing, since it reads `git archive HEAD`).
- The files under `dist/` are built from `src/`, and CI fails when the committed files differ from a fresh build.
