// Runs in the parent page. It frames each form in turn, waits for the frame to settle, records what it
// sees and posts the whole set back to the runner.
import { resize } from '/dist/uams-iframe-resizer.esm.js'
import { measureHeight } from '/src/measure.js'
import { LAYOUTS, STEPS } from '/harness/fixtures.mjs'

const { formOrigin } = await (await fetch('/harness/config')).json()
const native = CSS.supports('frame-sizing', 'content-height')
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))
const stage = document.getElementById('stage')

/** Waits until the frame has kept one height for `quiet` ms, and says when it last changed. */
async function settle(frame, from = frame.getBoundingClientRect().height, { quiet = 700, limit = 10000 } = {}) {
  const start = performance.now()
  let height = from
  let changedAt = start
  let changes = 0
  let moved = 0
  while (performance.now() - start < limit) {
    await sleep(16)
    const next = frame.getBoundingClientRect().height
    if (next !== height) {
      moved += Math.abs(next - height)
      changes += 1
      height = next
      changedAt = performance.now()
    } else if (performance.now() - changedAt >= quiet) break
  }
  return { height: Math.round(height), changedAt, ms: Math.round(changedAt - start), changes, moved: Math.round(moved) }
}

const loaded = (frame) => new Promise((done) => frame.addEventListener('load', done, { once: true }))
const tell = (frame, harness) => frame.contentWindow.postMessage({ harness }, '*')

function formUrl(origin, query) {
  return `${origin}/form?${new URLSearchParams(query)}`
}

/**
 * Frames one form under one way of sizing.
 *
 * `sizing` is `core` (the resizer), `native` (`frame-sizing: content-height`), `native+attr`,
 * `native+css`, `native+script` (an explicit height as well), `native+core` (both), or `fixed`.
 */
async function frameForm({ sizing, origin, query }) {
  stage.textContent = ''
  const frame = document.createElement('iframe')
  frame.title = 'form'
  frame.style.cssText = 'display:block;width:400px;border:0'
  const below = document.createElement('div')
  below.textContent = 'after the form'
  if (sizing.startsWith('native')) frame.style.setProperty('frame-sizing', 'content-height')
  if (sizing === 'native+attr') frame.setAttribute('height', '250')
  if (sizing === 'native+css') frame.style.height = '250px'
  if (sizing === 'fixed') frame.style.height = '250px'
  stage.append(frame, below)
  if (query.steps) {
    const above = document.createElement('div')
    above.style.height = '1000px'
    stage.prepend(above)
    below.style.height = '1000px'
  }
  const initial = frame.getBoundingClientRect().height

  const states = []
  let handle
  const started = performance.now()
  const load = loaded(frame)
  frame.src = formUrl(origin, query)
  if (sizing === 'core' || sizing === 'native+core') {
    const message = {
      name: 'harness-message',
      attach: ({ size }) => ({ detach() {}, message: (data) => size(data.height) }),
    }
    handle = resize(frame, origin, {
      timeout: 3000,
      onStateChange: (state) => states.push(state),
      ...(query.post ? { sources: [message] } : {}),
    })
  }
  await load
  if (sizing === 'native+script') frame.style.height = '250px'
  return { frame, handle, states, started, initial }
}

/** A frame the browser refused to show answers nothing, so no message and no readable document. */
async function isFramed(frame, origin) {
  if (origin === location.origin) return !!frame.contentDocument?.body?.childElementCount
  return new Promise((done) => {
    const timer = setTimeout(() => finish(false), 800)
    function finish(value) {
      clearTimeout(timer)
      removeEventListener('message', heard)
      done(value)
    }
    function heard(event) {
      if (event.source === frame.contentWindow && event.data?.alive) finish(true)
    }
    addEventListener('message', heard)
    tell(frame, 'ping')
  })
}

const origins = () => ({ same: location.origin, cross: formOrigin })

async function run(scenario) {
  const origin = origins()[scenario.origin]
  const { frame, handle, states, started, initial } = await frameForm({ ...scenario, origin })
  const first = await settle(frame, initial)
  const framed = await isFramed(frame, origin)
  const result = {
    ...scenario,
    framed,
    states,
    // From setting the address to the last change of height.
    firstMs: first.changes ? Math.round(first.changedAt - started) : null,
    changes: first.changes,
    moved: first.moved,
    stages: [{ name: 'loaded', height: first.height, needed: scenario.needed }],
  }
  for (const action of scenario.actions || []) {
    let topBefore
    if (scenario.query.steps) {
      stage.scrollTop += frame.getBoundingClientRect().bottom - stage.getBoundingClientRect().bottom
      topBefore = Math.round(frame.getBoundingClientRect().top)
    }
    tell(frame, action.do)
    const after = await settle(frame)
    result.stages.push({
      name: action.do,
      height: after.height,
      needed: action.needed,
      ms: after.ms,
      topBefore,
      top: topBefore === undefined ? undefined : Math.round(frame.getBoundingClientRect().top),
    })
  }
  handle?.destroy()
  return result
}

// Every switch the harness has, combined where the combination can answer something.
function scenarios() {
  const list = []
  const add = (id, rest) =>
    list.push({ id, origin: 'cross', sizing: 'native', needed: 400, query: {}, ...rest })
  const change = [
    { do: 'grow', needed: 700 },
    { do: 'shrink', needed: 400 },
  ]

  add('control/framing-refused-xfo', { sizing: 'fixed', needed: 250, query: { framing: 'xfo' } })
  add('control/framing-refused-csp', { sizing: 'fixed', needed: 250, query: { framing: 'csp' } })
  for (const framing of ['allow', 'csp-parent', 'xfo', 'csp']) {
    for (const sizing of ['fixed', 'native', 'core']) {
      add(`framing/${framing}/${sizing}`, { sizing, query: { framing, meta: 'star' } })
    }
  }
  for (const origin of ['same', 'cross']) {
    for (const meta of ['', 'bare', 'star', 'parent', 'other']) {
      for (const request of ['0', '1']) {
        add(`native/${origin}/meta-${meta || 'none'}/request-${request}`, {
          origin,
          query: { meta, request },
          actions: change,
        })
      }
    }
  }
  for (const sizing of ['native+attr', 'native+css', 'native+script']) {
    add(`override/${sizing}`, { sizing, query: { meta: 'star', request: '1' }, actions: change })
  }
  for (const [layout, fixture] of Object.entries(LAYOUTS)) {
    add(`layout/${layout}/native`, { needed: fixture.needed, query: { layout, meta: 'star', request: '1' } })
    add(`layout/${layout}/core`, { needed: fixture.needed, origin: 'same', sizing: 'core', query: { layout } })
  }
  for (const [origin, sizing] of [
    ['same', 'core'],
    ['cross', 'native'],
  ]) {
    add(`steady/${sizing}`, { origin, sizing, needed: 700, query: { layout: 'steady', meta: 'star', request: '0' } })
  }
  const steps = [
    { do: 'next', needed: STEPS.two },
    { do: 'back', needed: STEPS.one },
  ]
  for (const mode of ['swap', 'reload']) {
    for (const [origin, sizing] of [
      ['same', 'core'],
      ['cross', 'native'],
    ]) {
      add(`steps/${mode}/${sizing}`, {
        origin,
        sizing,
        needed: STEPS.one,
        query: { steps: mode, meta: 'star', request: '1' },
        actions: steps,
      })
    }
  }
  for (const size of ['small', 'large']) {
    for (const [origin, sizing] of [
      ['same', 'core'],
      ['cross', 'native'],
    ]) {
      const needed = size === 'large' ? 15000 : 400
      add(`size/${size}/${sizing}`, {
        origin,
        sizing,
        needed,
        query: { size, meta: 'star', request: '1' },
        actions: [
          { do: 'grow', needed: needed + 300 },
          { do: 'shrink', needed },
        ],
      })
    }
  }
  // Both on one frame: the page needs 400px, and the message says otherwise.
  for (const post of [250, 900]) {
    add(`both/native-and-message-${post}`, {
      sizing: 'native+core',
      query: { meta: 'star', request: '1', post: String(post) },
      actions: change,
    })
  }
  return list
}

/** Reads one layout by several methods, in a short frame and in a tall one, and whether it follows the frame. */
async function readings(layout) {
  const { frame } = await frameForm({ sizing: 'fixed', origin: location.origin, query: { layout } })
  await sleep(500)
  const read = () => {
    const doc = frame.contentDocument
    return {
      'documentElement.scrollHeight': doc.documentElement.scrollHeight,
      'body.scrollHeight': doc.body.scrollHeight,
      'body.offsetHeight': doc.body.offsetHeight,
      'documentElement rect': Math.round(doc.documentElement.getBoundingClientRect().height),
      'content walk (#13)': measureHeight(doc),
    }
  }
  frame.style.height = '150px'
  await sleep(300)
  const short = read()
  frame.style.height = '2000px'
  await sleep(300)
  const tall = read()

  // Does the content change when only the frame does? At once, and after the page's own handlers have run.
  frame.style.height = `${LAYOUTS[layout].needed}px`
  await sleep(300)
  const before = measureHeight(frame.contentDocument)
  frame.style.height = `${LAYOUTS[layout].needed + 100}px`
  const atOnce = measureHeight(frame.contentDocument) - before
  await sleep(300)
  const later = measureHeight(frame.contentDocument) - before

  return { layout, needed: LAYOUTS[layout].needed, short, tall, follows: { atOnce, later } }
}

const median = (values) => Number(values.sort((a, b) => a - b)[Math.floor(values.length / 2)].toFixed(1))

/** Makes one change of 50px to the framed page, and returns how long the frame took to move. */
async function latency(frame, kind, ask) {
  const doc = frame.contentDocument
  const before = frame.getBoundingClientRect().height
  const start = performance.now()
  if (kind === 'html') {
    const added = doc.createElement('div')
    added.style.height = '50px'
    doc.body.append(added)
  } else doc.body.style.paddingBottom = `${parseFloat(doc.body.style.paddingBottom || '0') + 50}px`
  if (ask) frame.contentWindow.requestResize()
  while (frame.getBoundingClientRect().height === before) {
    if (performance.now() - start > 5000) throw new Error(`the frame did not follow a ${kind} change`)
    await sleep(1)
  }
  return performance.now() - start
}

/** How long one measurement takes, and how long the frame takes to follow a change, by each way of sizing. */
async function cost(size) {
  const result = { size }
  for (const sizing of ['core', 'native']) {
    const { frame, handle } = await frameForm({ sizing, origin: location.origin, query: { size, meta: 'star' } })
    await sleep(1000)
    const doc = frame.contentDocument
    result.elements = doc.getElementsByTagName('*').length
    if (sizing === 'core') {
      const times = []
      for (let i = 0; i < 9; i += 1) {
        doc.body.setAttribute('data-n', String(i))
        const start = performance.now()
        measureHeight(doc)
        times.push(performance.now() - start)
      }
      result.measureMs = median(times)
      await sleep(300)
    }
    for (const kind of ['html', 'css']) {
      const times = []
      for (let i = 0; i < 5; i += 1) {
        times.push(await latency(frame, kind, sizing === 'native'))
        await sleep(200)
      }
      result[`${sizing}.${kind}`] = median(times)
    }
    handle?.destroy()
  }
  return result
}

const results = { native, userAgent: navigator.userAgent, runs: [], readings: [], cost: [] }
try {
  const version = await navigator.userAgentData?.getHighEntropyValues(['fullVersionList'])
  results.brands = version?.fullVersionList
  for (const scenario of scenarios()) {
    document.title = scenario.id
    results.runs.push(await run(scenario))
  }
  for (const layout of Object.keys(LAYOUTS)) results.readings.push(await readings(layout))
  for (const size of ['small', 'large']) results.cost.push(await cost(size))
} catch (error) {
  results.error = `${error.message}\n${error.stack}`
}
await fetch('/harness/results', { method: 'POST', body: JSON.stringify(results) })
