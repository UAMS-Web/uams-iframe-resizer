// Every built JavaScript file starts with the banner naming the version and the license
// (UAMS-Web/uams-iframe-resizer#25). The minifier drops a banner added before it runs.
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'

const root = new URL('../', import.meta.url)
const { version } = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'))
const built = readdirSync(new URL('dist/', root)).filter((name) => name.endsWith('.js'))
const banner = `/*! uams-iframe-resizer ${version} | MIT License | https://github.com/UAMS-Web/uams-iframe-resizer */`

test('there are built files to check', () => {
  assert.ok(built.length >= 3, `only ${built.length} built files found`)
})

for (const name of built) {
  test(`dist/${name} starts with the banner`, () => {
    assert.equal(readFileSync(new URL(`dist/${name}`, root), 'utf8').split('\n')[0], banner)
  })
}
