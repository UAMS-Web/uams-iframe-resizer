// Runs in the parent page. It frames each form in turn, waits for the frame to settle, records what it
// sees and posts the whole set back to the runner.
import { resize } from '/dist/uams-iframe-resizer.esm.js'
import { measureHeight } from '/src/measure.js'
import { CASES, LAYOUTS, STEPS } from '/harness/fixtures.mjs'
import { shift } from '/harness/evaluate.mjs'

const { formOrigin, siteOrigin } = await (await fetch('/harness/config')).json()
const native = CSS.supports('frame-sizing', 'content-height')
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))
const stage = document.getElementById('stage')

/**
 * Records every height the frame is rendered at. A `ResizeObserver` reports after layout and before paint,
 * so a height that lasts one frame is recorded too.
 */
function record(frame) {
  const rendered = [{ at: performance.now(), height: frame.getBoundingClientRect().height }]
  const observer = new ResizeObserver(() => {
    const height = frame.getBoundingClientRect().height
    if (height !== rendered.at(-1).height) rendered.push({ at: performance.now(), height })
  })
  observer.observe(frame)
  return { rendered, stop: () => observer.disconnect() }
}

/** Waits until the frame has kept one height for `quiet` ms, and says what it did since `since`. */
async function settle(recording, since, { quiet = 700, limit = 10000 } = {}) {
  const start = performance.now()
  let settled = false
  while (performance.now() - start < limit) {
    await sleep(16)
    if (performance.now() - Math.max(start, recording.rendered.at(-1).at) >= quiet) {
      settled = true
      break
    }
  }
  return { settled, height: Math.round(recording.rendered.at(-1).height), ...shift(recording.rendered, since) }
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
 * `native+css`, `native+script` (an explicit height as well), `native+core` (both), `option` (the resizer
 * with its native sizing option, over a starting height of 250px), or `fixed`.
 */
async function frameForm({ sizing, origin, query, parentLate, offscreen, bringIntoView }) {
  stage.textContent = ''
  const frame = document.createElement('iframe')
  frame.title = 'form'
  frame.style.cssText = 'display:block;width:400px;border:0'
  const below = document.createElement('div')
  below.textContent = 'after the form'
  if (sizing.startsWith('native')) frame.style.setProperty('frame-sizing', 'content-height')
  if (sizing === 'native+attr') frame.setAttribute('height', '250')
  if (sizing === 'native+css') frame.style.height = '250px'
  if (sizing === 'fixed' || sizing === 'option') frame.style.height = '250px'
  stage.append(frame, below)
  if (query.steps) {
    const above = document.createElement('div')
    above.style.height = '1000px'
    stage.prepend(above)
    below.style.height = '1000px'
  }
  if (offscreen) {
    const above = document.createElement('div')
    above.style.height = '3000px'
    stage.prepend(above)
  }
  stage.scrollTop = 0
  const recording = record(frame)

  const states = []
  let handle
  const started = performance.now()
  const load = loaded(frame)
  frame.src = formUrl(origin, query)
  // The parent script starts after the form, and its child script, are already there.
  if (parentLate) await load.then(() => sleep(500))
  if (sizing === 'core' || sizing === 'native+core' || sizing === 'option') {
    const message = {
      name: 'harness-message',
      attach: ({ size }) => ({ detach() {}, message: (data) => size(data.height) }),
    }
    handle = resize(frame, origin, {
      timeout: 3000,
      onStateChange: (state) => states.push(state),
      ...(sizing === 'option' ? { nativeSizing: true } : {}),
      bringIntoView,
      ...(query.post ? { sources: [message] } : {}),
    })
  }
  await load
  if (sizing === 'native+script') frame.style.height = '250px'
  return { frame, handle, states, started, recording }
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

const origins = () => ({ same: location.origin, cross: formOrigin, site: siteOrigin })

/** Whether the frame's top edge can be seen in the stage, which is what scrolls. */
function inView(frame) {
  const top = frame.getBoundingClientRect().top
  const around = stage.getBoundingClientRect()
  return top >= around.top - 1 && top < around.bottom
}

/** The width the framed page has for its content, which is narrower than the frame where a scrollbar takes room. */
function formWidth(frame) {
  return new Promise((done) => {
    const heard = (event) => {
      if (event.source !== frame.contentWindow || typeof event.data?.width !== 'number') return
      removeEventListener('message', heard)
      done(event.data.width)
    }
    addEventListener('message', heard)
    tell(frame, 'width')
  })
}

/**
 * Loads a host page of its own, with the form in its HTML and the resizer started by its script, which a frame
 * added by this page does not reproduce. Read once, after the resizer's try that follows a late request.
 */
async function hostPage(scenario) {
  stage.textContent = ''
  const page = document.createElement('iframe')
  page.style.cssText = 'display:block;width:600px;height:650px;border:0'
  const load = loaded(page)
  page.src = `/host-page?${new URLSearchParams(scenario.query)}`
  stage.append(page)
  await load
  await sleep(4500)
  const height = page.contentDocument.querySelector('iframe').offsetHeight
  return { ...scenario, framed: true, states: [], stages: [{ name: 'loaded', needed: scenario.needed, height }] }
}

async function run(scenario) {
  if (scenario.page) return hostPage(scenario)
  const origin = origins()[scenario.origin]
  const { frame, handle, states, started, recording } = await frameForm({ ...scenario, origin })
  const first = await settle(recording, started)
  const framed = await isFramed(frame, origin)
  const result = {
    ...scenario,
    framed,
    states,
    stages: [{ name: 'loaded', needed: scenario.needed, ...first }],
  }
  const heights = (since) => recording.rendered.slice(1).filter((entry) => entry.at >= since).map((entry) => Math.round(entry.height))
  if (scenario.case) Object.assign(result.stages[0], { heights: heights(started), width: await formWidth(frame) })
  for (const action of scenario.actions || []) {
    let topBefore
    if (scenario.query.steps) {
      // A visitor at the step's button, or, where the frame may be brought into view, one scrolled past its top.
      stage.scrollTop += scenario.query.reveal
        ? frame.getBoundingClientRect().top - stage.getBoundingClientRect().top + 200
        : frame.getBoundingClientRect().bottom - stage.getBoundingClientRect().bottom
      topBefore = Math.round(frame.getBoundingClientRect().top)
    }
    const since = performance.now()
    let messages = 0
    const count = (event) => {
      if (event.source === frame.contentWindow && event.data?.type === 'height') messages += 1
    }
    addEventListener('message', count)
    tell(frame, action.do)
    // The browser throttles a frame that is off the screen, which can report a change after most of a second.
    const after = await settle(recording, since, scenario.offscreen ? { quiet: 2000 } : {})
    removeEventListener('message', count)
    result.stages.push({
      ...(scenario.case ? { heights: heights(since), width: await formWidth(frame) } : {}),
      name: action.do,
      needed: action.needed,
      ...after,
      messages,
      topBefore,
      top: topBefore === undefined ? undefined : Math.round(frame.getBoundingClientRect().top),
      inView: topBefore === undefined ? undefined : inView(frame),
    })
  }
  recording.stop()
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

  // The page is 400px, so a frame fixed at 250px is used only to ask whether anything was shown.
  add('control/refused-xfo', { sizing: 'fixed', needed: 250, query: { framing: 'xfo' } })
  add('control/refused-csp', { sizing: 'fixed', needed: 250, query: { framing: 'csp' } })
  add('control/framed-same-origin', { origin: 'same', sizing: 'fixed', needed: 250, query: {} })
  add('control/framed-cross-origin', { sizing: 'fixed', needed: 250, query: {} })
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
  // The resizer's child script, framed from another origin.
  const child = (id, rest) => add(id, { sizing: 'core', ...rest, query: { child: '1', ...rest.query } })
  const added = (fixture) => [
    { do: 'grow', needed: fixture.grown },
    { do: 'shrink', needed: fixture.needed },
  ]
  for (const [layout, fixture] of Object.entries(LAYOUTS)) {
    child(`layout/${layout}/child`, {
      needed: fixture.needed,
      query: { layout },
      // A page sized from the viewport has no height to grow to.
      ...(fixture.viewport ? {} : { actions: added(fixture) }),
    })
  }
  // A page that grows with its frame, given content of its own and then relieved of it.
  for (const [source, rest] of [
    ['resizer', { origin: 'same', query: { layout: 'viewport-wrapper' } }],
    ['child-script', { query: { layout: 'viewport-wrapper', child: '1' } }],
    ['other-site', { origin: 'site', query: { layout: 'viewport-wrapper', child: '1' } }],
  ]) {
    add(`grow/viewport-wrapper/${source}`, { sizing: 'core', actions: [{ do: 'grow', needed: 700 }, { do: 'shrink', needed: 400 }], ...rest })
  }
  // Content that shrinks inside a wrapper as tall as the frame, which the page's height does not show (#40).
  for (const [layout, margin] of [['wrapper-content', 0], ['wrapper-content-margin', 8]]) {
    for (const [source, rest] of [
      ['resizer', { origin: 'same', query: { layout } }],
      ['child-script', { query: { layout, child: '1' } }],
      ['other-site', { origin: 'site', query: { layout, child: '1' } }],
    ]) {
      const actions = [{ do: 'trim', needed: 200 + 2 * margin }]
      add(`shrink/${layout}/${source}`, { sizing: 'core', needed: 700 + 2 * margin, actions, ...rest })
    }
  }
  const plain = added(LAYOUTS.plain)
  child('child/loads-after-parent', { query: { child: 'late' }, actions: plain })
  child('child/loads-before-parent', { query: {}, parentLate: true, actions: plain })
  child('child/other-parent-origin', { query: { allow: 'other' } })
  child('child/css-change', {
    query: {},
    actions: [
      { do: 'pad', needed: 700 },
      { do: 'unpad', needed: 400 },
    ],
  })
  child('child/burst', { query: {}, actions: [{ do: 'burst', needed: 700 }] })
  // The browser holds back the animation frames of a frame that is off the screen.
  child('child/off-screen', { query: {}, offscreen: true, actions: plain })
  child('steady/child', { needed: 700, query: { layout: 'steady' } })
  child('child/other-site', { origin: 'site', query: {}, actions: plain })
  // The resizer's native sizing option, framed from another origin, over a starting height of 250px.
  const option = (id, rest) => add(`option/${id}`, { sizing: 'option', ...rest })
  option('meta', { query: { meta: 'star', request: '1' }, actions: change })
  for (const meta of ['', 'other']) {
    option(`no-opt-in-${meta || 'none'}`, { needed: 250, query: { meta, request: '1' } })
  }
  option('child-script', { query: { meta: 'star', request: '0', child: '1' }, actions: change })
  option('child-no-meta', { query: { child: '1' }, actions: change })
  option('off-screen', { query: { meta: 'star', request: '1' }, offscreen: true, actions: change })
  option('late-image', { needed: LAYOUTS['late-image'].needed, query: { layout: 'late-image', meta: 'star' } })
  for (const [origin, sizing] of [
    ['same', 'core'],
    ['cross', 'native'],
  ]) {
    add(`steady/${sizing}`, { origin, sizing, needed: 700, query: { layout: 'steady', meta: 'star', request: '0' } })
  }
  // Chrome can lose a form's height when a host page starts up with a form from another site already in its HTML.
  // Repeated, since it does not happen on every load: sized every time where the form asks once more after it has
  // loaded, and recorded without that request, which shows whether the browser still loses it.
  for (let i = 1; i <= 20; i += 1) add(`option/host-page/${i}`, { page: true, needed: 400, query: { late: '1000' } })
  for (let i = 1; i <= 20; i += 1) add(`host-page/no-late-request/${i}`, { page: true, needed: 400, query: {} })
  // Where a scrollbar or a full-height body hides a change, by the resizer and by the child script.
  for (const [name, fixture] of Object.entries(CASES)) {
    const changes = name.startsWith('wrapped')
      ? [[{ do: 'grow10', needed: 910 }]]
      : name.startsWith('square')
        ? [[]]
        : // Each change on its own page, then an ordinary change of an attribute.
          ['rule', 'shadow'].map((act) => [
            { do: act, needed: 700 },
            { do: 'touch', needed: 700 },
          ])
    for (const actions of changes) {
      const id = `case/${name}${actions.length > 1 ? `/${actions[0].do}` : ''}`
      const rest = { case: true, sizing: 'core', needed: fixture.needed, actions }
      add(`${id}/resizer`, { ...rest, origin: 'same', query: { case: name } })
      add(`${id}/child-script`, { ...rest, query: { case: name, child: '1' } })
    }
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
    child(`steps/${mode}/child`, { needed: STEPS.one, query: { steps: mode }, actions: steps })
    add(`option/steps-${mode}`, {
      sizing: 'option',
      needed: STEPS.one,
      query: { steps: mode, meta: 'star', request: '1' },
      actions: steps,
    })
  }
  // A form that asks for its top to be shown at each step, with the host's option on and, as the control, off.
  for (const mode of ['swap', 'reload']) {
    for (const on of [true, false]) {
      add(`reveal/steps-${mode}/${on ? 'on' : 'off'}`, {
        sizing: 'core',
        bringIntoView: on,
        needed: STEPS.one,
        query: { steps: mode, child: '1', reveal: '1' },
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
    const needed = size === 'large' ? 15000 : 400
    child(`size/${size}/child`, {
      needed,
      query: { size },
      actions: [
        { do: 'grow', needed: needed + 300 },
        { do: 'shrink', needed },
      ],
    })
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
  const base = LAYOUTS[layout].needed ?? 400
  frame.style.height = `${base}px`
  await sleep(300)
  const before = measureHeight(frame.contentDocument)
  frame.style.height = `${base + 100}px`
  const atOnce = measureHeight(frame.contentDocument) - before
  await sleep(300)
  const later = measureHeight(frame.contentDocument) - before

  return { layout, needed: LAYOUTS[layout].needed, short, tall, follows: { atOnce, later } }
}

const median = (values) => Number(values.sort((a, b) => a - b)[Math.floor(values.length / 2)].toFixed(1))

/** Resolves once the next frame has been rendered. */
const painted = () => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 0)))

/** Makes one change of 50px to the framed page, and returns how long until the new height was rendered. */
async function latency(frame, kind, ask) {
  const doc = frame.contentDocument
  await painted()
  const before = frame.getBoundingClientRect().height
  const start = performance.now()
  if (kind === 'html') {
    const added = doc.createElement('div')
    added.style.height = '50px'
    doc.body.append(added)
  } else doc.body.style.paddingBottom = `${parseFloat(doc.body.style.paddingBottom || '0') + 50}px`
  if (ask) frame.contentWindow.requestResize()
  do {
    if (performance.now() - start > 5000) throw new Error(`the frame did not follow a ${kind} change`)
    await painted()
  } while (frame.getBoundingClientRect().height === before)
  return performance.now() - start
}

/**
 * The same for a form on another origin with the child script, which is asked to make the change. Returns how
 * long until its height arrived here, and until the new height was rendered.
 */
async function childLatency(frame, act) {
  await painted()
  const before = frame.getBoundingClientRect().height
  let arrived
  const start = performance.now()
  const heard = (event) => {
    if (event.source === frame.contentWindow && event.data?.type === 'height') arrived ??= performance.now() - start
  }
  addEventListener('message', heard)
  tell(frame, act)
  do {
    if (performance.now() - start > 5000) throw new Error(`the frame did not follow ${act} from the child`)
    await painted()
  } while (frame.getBoundingClientRect().height === before)
  removeEventListener('message', heard)
  return { arrived, rendered: performance.now() - start }
}

/**
 * How long one measurement takes, and how long the frame takes to follow a change, by each way of sizing.
 * The first two are same origin, so the parent can make the change itself. The child script is measured across
 * origins, from the message that asks for the change, so its figures include that message.
 */
async function cost(size) {
  const result = { size }
  for (const sizing of ['core', 'native']) {
    const { frame, handle, recording } = await frameForm({ sizing, origin: location.origin, query: { size, meta: 'star' } })
    await sleep(1000)
    recording.stop()
    const doc = frame.contentDocument
    result.elements = doc.getElementsByTagName('*').length
    if (sizing === 'core') {
      const times = []
      for (let i = 0; i < 9; i += 1) {
        // A change of width, so that the measurement pays for layout as it would after a real change.
        doc.body.style.width = i % 2 ? '390px' : '380px'
        const start = performance.now()
        measureHeight(doc)
        times.push(performance.now() - start)
      }
      result.measureMs = median(times)
      doc.body.style.width = ''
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
  if (size === 'large') Object.assign(result, await observing(size))
  // `port` is a form on another port, which shares the parent's process, and `site` one on another site.
  for (const [name, origin] of [
    ['port', formOrigin],
    ['site', siteOrigin],
  ]) {
    const { handle, recording } = await frameForm({ sizing: 'core', origin, query: { size, child: '1' } })
    const frame = stage.querySelector('iframe')
    await sleep(1000)
    recording.stop()
    for (const kind of ['html', 'css']) {
      const times = []
      for (let i = 0; i < 5; i += 1) {
        times.push(await childLatency(frame, `${kind}50`))
        await sleep(200)
      }
      for (const point of ['arrived', 'rendered']) {
        result[`${name}.${kind}.${point}`] = median(times.map((time) => time[point]))
      }
    }
    handle?.destroy()
  }
  return result
}

/**
 * What it costs a large page to observe more boxes than `html` and `body`: the time to start observing, and
 * then the time from a change to the rendered height, with each set observed in turn over five rounds.
 */
async function observing(size) {
  const { frame, handle, recording } = await frameForm({ sizing: 'core', origin: location.origin, query: { size } })
  await sleep(1000)
  recording.stop()
  const doc = frame.contentDocument
  const sets = {
    none: () => [],
    children: () => [...doc.body.children],
    all: () => [...doc.body.getElementsByTagName('*')],
  }
  const times = {}
  const note = (key, value) => (times[key] ??= []).push(value)
  for (let i = 0; i < 5; i += 1) {
    for (const [name, list] of Object.entries(sets)) {
      const targets = list()
      let delivered
      const observer = new frame.contentWindow.ResizeObserver(() => delivered?.())
      const start = performance.now()
      if (targets.length) {
        await new Promise((done) => {
          delivered = done
          for (const target of targets) observer.observe(target)
        })
      }
      note(`${name}.start`, performance.now() - start)
      note(`${name}.boxes`, targets.length)
      await sleep(200)
      for (const kind of ['html', 'css']) {
        note(`${name}.${kind}`, await latency(frame, kind, false))
        await sleep(200)
      }
      observer.disconnect()
    }
  }
  handle.destroy()
  return { observing: Object.fromEntries(Object.entries(times).map(([key, values]) => [key, median(values)])) }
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
