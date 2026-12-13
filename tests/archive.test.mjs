// What an installed copy of the package holds (UAMS-Web/uams-iframe-resizer#6). Packagist installs the
// archive `git archive` makes of a tag, so the list is read from `git archive HEAD`, which honors the
// `export-ignore` lines in .gitattributes. Committed files only: an uncommitted file is not in HEAD.
import { execFileSync } from 'node:child_process'
import { test } from 'node:test'
import assert from 'node:assert/strict'

const files = execFileSync('git', ['archive', '--format=tar', 'HEAD'], { maxBuffer: 256 * 1024 * 1024 })
  .toString('latin1')
  .split('\0')
  .map((chunk) => chunk.slice(0, 100).replace(/\0.*$/, ''))
  .filter((name) => /^[\w./-]+$/.test(name) && !name.endsWith('/'))

const tracked = execFileSync('git', ['ls-tree', '-r', '--name-only', 'HEAD']).toString().split('\n').filter(Boolean)

test('the archive holds composer.json, the license and the README', () => {
  for (const required of ['composer.json', 'LICENSE', 'README.md']) {
    assert.ok(tracked.includes(required), `${required} is not committed`)
    assert.ok(files.includes(required), `${required} is missing from the archive`)
  }
})

test('the archive holds every committed file under dist/', () => {
  const dist = tracked.filter((name) => name.startsWith('dist/'))
  for (const name of dist) {
    assert.ok(files.includes(name), `${name} is missing from the archive`)
  }
})

test('the archive holds no source, test or tooling file', () => {
  const forbidden = /^(src|tests|scripts|docs|\.github|\.claude|\.agents|\.cursor)\/|^(package\.json|package-lock\.json|tsconfig\.json|vite\.config\.js|vitest\.config\.js|cspell\.json|project-words\.txt|AGENTS\.md|CONTRIBUTING\.md|\.gitattributes|\.gitignore)$/
  const leaked = files.filter((name) => forbidden.test(name))
  assert.deepEqual(leaked, [])
})

test('the control: a tracked file marked export-ignore is tracked and absent from the archive', () => {
  // Proves the archive read lists real names and that export-ignore removes something, so an empty
  // `leaked` above is not an empty read.
  assert.ok(files.length >= 3, `only ${files.length} names read from the archive`)
  assert.ok(tracked.includes('.gitattributes'), '.gitattributes is not committed')
  assert.ok(!files.includes('.gitattributes'), '.gitattributes is in the archive')
})
