// One command for the two-origin harness: `npm run harness`. It serves the parent and the forms from two
// local origins (and, for the child script, the forms also from a second site, which the browser runs in
// a process of its own), opens the browser on this machine headless, and writes what the parent measured to
// tests/harness/RESULTS.md. `npm run harness -- --headed` shows the browser; BROWSER_PATH picks one.
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { platform, release, tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { formPage } from './fixtures.mjs'
import { report } from './report.mjs'

const root = fileURLToPath(new URL('../..', import.meta.url))
const file = (path) => readFileSync(join(root, path))

const BROWSERS = [
  process.env.BROWSER_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
]
const browser = BROWSERS.find((path) => path && existsSync(path))
if (!browser) {
  console.error('No Chrome or Edge found. Set BROWSER_PATH to a Chromium browser.')
  process.exit(1)
}

let parentOrigin
let formOrigin
let siteOrigin
let finish
const finished = new Promise((done) => (finish = done))

const PARENT = `<!doctype html><html><head><meta charset="utf-8"><title>harness</title><style>body{margin:0}
#stage{height:700px;overflow:auto}</style></head><body><div id="stage"></div>
<script type="module" src="/harness/parent.js"></script></body></html>`

const STATIC = {
  '/harness/parent.js': 'tests/harness/parent.js',
  '/harness/fixtures.mjs': 'tests/harness/fixtures.mjs',
  '/harness/evaluate.mjs': 'tests/harness/evaluate.mjs',
  '/dist/uams-iframe-resizer.esm.js': 'dist/uams-iframe-resizer.esm.js',
  '/src/measure.js': 'src/measure.js',
  '/dist/uams-iframe-resizer-child.js': 'dist/uams-iframe-resizer-child.js',
}

function handle(request, response) {
  const url = new URL(request.url, 'http://localhost')
  const send = (type, body, headers = {}) => {
    response.writeHead(200, { 'content-type': type, 'cache-control': 'no-store', ...headers })
    response.end(body)
  }
  if (url.pathname === '/') return send('text/html', PARENT)
  if (STATIC[url.pathname]) return send('text/javascript', file(STATIC[url.pathname]))
  if (url.pathname === '/host-page') {
    const late = url.searchParams.get('late')
    const form = `${siteOrigin}/form?${new URLSearchParams({ meta: 'star', ...(late ? { late } : {}) })}`
    return send(
      'text/html',
      `<!doctype html><body style="margin:0"><iframe style="width:400px;height:250px;border:0;display:block" src="${form}"></iframe>` +
        `<script type="module">import { resize } from '/dist/uams-iframe-resizer.esm.js'; resize(document.querySelector('iframe'), '${siteOrigin}', { nativeSizing: true })</script>`,
    )
  }
  if (url.pathname === '/harness/config') return send('application/json', JSON.stringify({ formOrigin, siteOrigin }))
  if (url.pathname === '/late.svg') {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="400"><rect width="200" height="400"/></svg>'
    return setTimeout(() => send('image/svg+xml', svg), 400)
  }
  if (url.pathname === '/form') {
    const framing = {
      xfo: { 'x-frame-options': 'SAMEORIGIN' },
      csp: { 'content-security-policy': "frame-ancestors 'self'" },
      'csp-parent': { 'content-security-policy': `frame-ancestors ${parentOrigin}` },
    }[url.searchParams.get('framing')]
    return send('text/html', formPage(url.searchParams, parentOrigin), framing)
  }
  if (url.pathname === '/harness/results' && request.method === 'POST') {
    let body = ''
    request.on('data', (chunk) => (body += chunk))
    request.on('end', () => {
      response.end()
      finish(JSON.parse(body))
    })
    return
  }
  response.writeHead(404)
  response.end()
}

/** Two ports are two origins, on one server program. */
const listen = () =>
  new Promise((done) => {
    const server = createServer(handle)
    server.listen(0, '127.0.0.1', () => done(server))
  })

const servers = [await listen(), await listen()]
;[parentOrigin, formOrigin] = servers.map((server) => `http://127.0.0.1:${server.address().port}`)
// Another port of one address is another origin and the same site. Another host name is another site.
siteOrigin = formOrigin.replace('127.0.0.1', 'localhost')

const profile = mkdtempSync(join(tmpdir(), 'harness-'))
const headed = process.argv.includes('--headed')
const child = spawn(
  browser,
  [
    ...(headed ? [] : ['--headless=new']),
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1000,800',
    `--user-data-dir=${profile}`,
    `${parentOrigin}/`,
  ],
  { stdio: 'ignore' },
)

/** Ends the browser this run started, and nothing else. */
function close() {
  try {
    if (platform() === 'win32') execFileSync('taskkill', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore' })
    else child.kill('SIGKILL')
  } catch {
    // It has already exited.
  }
  for (const server of servers) server.close()
  try {
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
  } catch (error) {
    console.warn(`The temporary browser profile was left at ${profile}: ${error.message}`)
  }
}

const limit = setTimeout(() => finish({ error: 'the browser posted no results within 20 minutes' }), 1200000)
const results = await finished
clearTimeout(limit)
close()

if (results.error) {
  console.error(results.error)
  process.exit(1)
}
const { markdown, ok } = report(results, {
  // The local date of the machine that ran it.
  date: new Date().toLocaleDateString('en-CA'),
  system: `${platform()} ${release()}`,
  headed,
})
writeFileSync(join(root, 'tests/harness/RESULTS.md'), markdown)
console.log(markdown)
process.exit(ok ? 0 : 1)
