// The child script and the parent's source for it. jsdom runs no layout and frames no page, so the framed
// page's window is a stand-in over real nodes, with animation frames run by hand. Real cross-origin framing
// is measured by the harness.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parseOrigins, startChild } from '../../src/child.js'
import { childProtocol, resize } from '../../src/index.js'
import { message } from '../../src/protocol.js'

const HOST = 'https://www.example.org'
const FORMS = 'https://forms.example.org'

/** A framed page whose one paragraph ends at `state.height`. */
function framedPage({ framed = true, ancestor, readyState = 'complete' } = {}) {
  const doc = document.implementation.createHTMLDocument('form')
  doc.body.innerHTML = '<p></p>'
  const state = { height: 400, readyState }
  doc.body.firstElementChild.getBoundingClientRect = () => ({ bottom: state.height, height: 10, width: 100 })

  /** Every listener, observer and timer that has not been removed. */
  const held = []
  const add = (name, what, capture = false) => {
    if (!held.some((each) => each.name === name && each.what === what && each.capture === capture)) {
      held.push({ name, what, capture })
    }
  }
  const drop = (name, what, capture = false) => {
    const at = held.findIndex((each) => each.name === name && each.what === what && each.capture === capture)
    if (at >= 0) held.splice(at, 1)
  }
  const open = () => held.map((each) => each.name)
  const observe = (name, Base) =>
    class extends Base {
      observe(...args) {
        add(name, this)
        super.observe?.(...args)
      }
      disconnect() {
        drop(name, this)
        super.disconnect?.()
      }
    }

  const frames = []
  const sent = []
  const parent = { postMessage: (data, origin) => sent.push({ ...data, to: origin }) }
  const win = {
    scrollY: 0,
    location: { ancestorOrigins: ancestor ? [ancestor] : undefined },
    getComputedStyle: (element) => element.style,
    MutationObserver: observe('MutationObserver', window.MutationObserver),
    ResizeObserver: observe('ResizeObserver', class {}),
    requestAnimationFrame: (callback) => frames.push(callback),
    cancelAnimationFrame: (id) => (frames[id - 1] = null),
    setTimeout(callback, ms) {
      const id = setTimeout(() => {
        drop('timer', id)
        callback()
      }, ms)
      add('timer', id)
      return id
    },
    clearTimeout(id) {
      drop('timer', id)
      clearTimeout(id)
    },
    addEventListener: (type, fn, capture) => add(type, fn, capture),
    removeEventListener: (type, fn, capture) => drop(type, fn, capture),
  }
  win.parent = framed ? parent : win

  const page = {
    location: { href: `${FORMS}/referral` },
    defaultView: win,
    get readyState() {
      return state.readyState
    },
    documentElement: doc.documentElement,
    body: doc.body,
    createRange: () => doc.createRange(),
    fonts: {
      addEventListener: (type, fn) => add(`fonts ${type}`, fn),
      removeEventListener: (type, fn) => drop(`fonts ${type}`, fn),
    },
    addEventListener(type, fn, capture) {
      add(`document ${type}`, fn, capture)
      doc.addEventListener(type, fn, capture)
    },
    removeEventListener(type, fn, capture) {
      drop(`document ${type}`, fn, capture)
      doc.removeEventListener(type, fn, capture)
    },
  }
  win.document = page

  /** A message arriving at the framed page. */
  const receive = (data, { origin = HOST, source = parent } = {}) =>
    held.find((each) => each.name === 'message')?.what({ data, origin, source })

  /** Lets mutation records be delivered, then runs the animation frames queued. */
  async function frame() {
    await Promise.resolve()
    for (const callback of frames.splice(0)) callback?.()
  }

  return { win, doc, state, sent, parent, open, receive, frame }
}

const heights = (sent) => sent.filter((each) => each.type === 'height').map((each) => each.height)

describe('the allowed parent origins', () => {
  it('takes http and https origins separated by spaces', () => {
    expect(parseOrigins(` ${HOST}/path?x=1  http://intranet.example.org:8080 `)).toEqual([
      HOST,
      'http://intranet.example.org:8080',
    ])
  })

  it('takes a list with commas, and an IPv6 address', () => {
    expect(parseOrigins(`${HOST},${FORMS}, http://[::1]:8080`)).toEqual([HOST, FORMS, 'http://[::1]:8080'])
  })

  it('leaves out everything else, a wildcard included', () => {
    expect(parseOrigins('* null www.example.org file:///tmp data:text/html')).toEqual([])
    expect(parseOrigins('https://*.example.org https://a.example.org; https://b$.org')).toEqual([])
    expect(parseOrigins(null)).toEqual([])
  })
})

describe('the child script', () => {
  let child
  afterEach(() => child?.destroy())

  const start = (options, origins = [HOST]) => {
    const page = framedPage(options)
    child = startChild(page.win, origins)
    return page
  }

  it('does nothing when the page is not framed', () => {
    const page = start({ framed: false })
    expect(page.open()).toEqual([])
    expect(page.sent).toEqual([])
  })

  it('does nothing when no parent origin was given', () => {
    const page = start({}, [])
    expect(page.open()).toEqual([])
    expect(page.sent).toEqual([])
  })

  it('says hello to the allowed origin only, and sends no height until the parent answers', async () => {
    const page = start()
    await page.frame()
    expect(page.sent).toEqual([{ ...message('hello'), to: HOST }])
    expect(page.open()).toEqual(['message'])
  })

  it('addresses only the real parent where the browser names it', () => {
    const origins = [HOST, 'https://example.org']
    expect(start({ ancestor: 'https://example.org' }, origins).sent.map((each) => each.to)).toEqual([
      'https://example.org',
    ])
    child.destroy()
    expect(start({ ancestor: 'https://other.example' }, origins).sent).toEqual([])
    child.destroy()
    expect(start({}, origins).sent.map((each) => each.to)).toEqual(origins)
  })

  it('waits for the page to be parsed', () => {
    const page = start({ readyState: 'loading' })
    expect(page.sent).toEqual([])
    page.state.readyState = 'interactive'
    page.doc.dispatchEvent(new Event('DOMContentLoaded'))
    expect(page.sent).toHaveLength(1)
    expect(page.open()).toEqual(['message'])
  })

  it('answers each hello with the height, changed or not', () => {
    const page = start()
    page.receive(message('hello'))
    page.receive(message('hello'))
    expect(heights(page.sent)).toEqual([400, 400])
    expect(page.sent.at(-1).to).toBe(HOST)
  })

  it('sends one height for a burst of changes, and none when the height is unchanged', async () => {
    const page = start()
    page.receive(message('hello'))
    for (let i = 0; i < 20; i += 1) {
      page.state.height += 10
      page.doc.body.append(page.doc.createElement('br'))
      await Promise.resolve()
    }
    await page.frame()
    expect(heights(page.sent)).toEqual([400, 600])

    page.doc.body.setAttribute('class', 'x')
    await page.frame()
    expect(heights(page.sent)).toEqual([400, 600])
  })

  it('sends a smaller height when the page shrinks', async () => {
    const page = start()
    page.receive(message('hello'))
    page.state.height = 120
    page.doc.body.firstElementChild.textContent = 'x'
    await page.frame()
    expect(heights(page.sent)).toEqual([400, 120])
  })

  it.each([
    ['another origin', message('hello'), { origin: 'https://other.example' }],
    ['another window', message('hello'), { source: {} }],
    ['another library', { type: 'hello' }, {}],
    ['another version', { ...message('hello'), v: 2 }, {}],
    ['no data', null, {}],
    ['a string', '[iFrameResizerParent]', {}],
  ])('ignores a message with %s', (_, data, from) => {
    const page = start()
    page.receive(data, from)
    expect(heights(page.sent)).toEqual([])
    expect(page.open()).toEqual(['message'])
  })

  it('reports a change when no animation frame comes, as in a frame off the screen', async () => {
    const page = start()
    page.receive(message('hello'))
    page.state.height = 700
    page.doc.body.append(page.doc.createElement('br'))
    await new Promise((done) => setTimeout(done, 150))
    expect(heights(page.sent)).toEqual([400, 700])
    // The animation frame that was asked for has been given up.
    await page.frame()
    expect(heights(page.sent)).toEqual([400, 700])
  })

  it('adds the height a horizontal scrollbar takes from the frame', () => {
    const page = start()
    Object.defineProperty(page.doc.documentElement, 'scrollWidth', { value: 600 })
    Object.defineProperty(page.doc.documentElement, 'clientWidth', { value: 400 })
    Object.defineProperty(page.doc.documentElement, 'clientHeight', { value: 135 })
    page.win.innerHeight = 150
    page.receive(message('hello'))
    expect(heights(page.sent)).toEqual([415])
  })

  it('stops watching on bye, and starts again on the next hello', async () => {
    const page = start()
    page.receive(message('hello'))
    page.receive(message('bye'))
    expect(page.open()).toEqual(['message'])
    page.state.height = 900
    page.doc.body.append(page.doc.createElement('br'))
    await page.frame()
    expect(heights(page.sent)).toEqual([400])
    page.receive(message('hello'))
    expect(heights(page.sent)).toEqual([400, 900])
  })

  it('leaves no listener or observer after teardown, and tells the parent', () => {
    const page = start()
    page.receive(message('hello'))
    // A second hello must not watch the page twice over.
    const watching = page.open()
    page.receive(message('hello'))
    expect(page.open()).toEqual(watching)
    expect(watching).toEqual(
      expect.arrayContaining(['MutationObserver', 'ResizeObserver', 'resize', 'document load', 'fonts loadingdone']),
    )
    // A change that has asked for an animation frame and set a timer.
    page.doc.dispatchEvent(new Event('change'))
    expect(page.open()).toContain('timer')
    child.destroy()
    child.destroy()
    expect(page.open()).toEqual([])
    expect(page.sent.filter((each) => each.type === 'bye')).toEqual([{ ...message('bye'), to: HOST }])
  })

  it('leaves no listener when torn down while the page is still being parsed', () => {
    const page = start({ readyState: 'loading' })
    child.destroy()
    expect(page.open()).toEqual([])
    page.doc.dispatchEvent(new Event('DOMContentLoaded'))
    expect(page.sent).toEqual([])
  })
})

describe('the child script tag', () => {
  const NAME = 'uamsIframeResizeChild'
  // Kept from before the global is stubbed.
  const real = document

  async function load(page, attribute) {
    const script = real.createElement('script')
    if (attribute !== undefined) script.setAttribute('data-parent-origin', attribute)
    vi.stubGlobal('window', page.win)
    vi.stubGlobal('document', Object.assign(page.win.document, { currentScript: script }))
    vi.resetModules()
    await import('../../src/child-global.js')
  }

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('adds one global, and teardown leaves globals, styles, elements and listeners as they were', async () => {
    const page = framedPage()
    const globals = Object.keys(page.win)
    const markup = page.doc.documentElement.outerHTML
    await load(page, HOST)
    expect(Object.keys(page.win)).toEqual([...globals, NAME])
    page.receive(message('hello'))
    expect(page.doc.documentElement.outerHTML).toBe(markup)
    page.win[NAME].destroy()
    expect(Object.keys(page.win)).toEqual(globals)
    expect(page.doc.documentElement.outerHTML).toBe(markup)
    expect(page.open()).toEqual([])
  })

  it('does nothing when loaded a second time', async () => {
    const page = framedPage()
    await load(page, HOST)
    const first = page.win[NAME]
    await load(page, HOST)
    expect(page.win[NAME]).toBe(first)
    expect(page.sent).toHaveLength(1)
    first.destroy()
  })

  it('warns when part of the list is not an origin', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const page = framedPage()
    await load(page, `${HOST} example.org`)
    expect(warn).toHaveBeenCalledOnce()
    expect(page.sent).toHaveLength(1)
    page.win[NAME].destroy()
  })

  it('warns, and stays silent, when a framed page names no parent origin', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const page = framedPage()
    await load(page, undefined)
    expect(warn).toHaveBeenCalledOnce()
    expect(page.sent).toEqual([])
    expect(page.open()).toEqual([])
  })
})

describe('the parent source for the child script', () => {
  let handle
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    handle?.destroy()
    document.body.innerHTML = ''
    vi.useRealTimers()
  })

  /** A frame holding a page from another origin, which refuses to have its address read. */
  function crossFrame() {
    const frame = document.createElement('iframe')
    document.body.append(frame)
    const sent = []
    const inner = {
      postMessage: (data, origin) => sent.push({ ...data, to: origin }),
      get location() {
        throw new DOMException('cross-origin', 'SecurityError')
      },
    }
    Object.defineProperty(frame, 'contentWindow', { get: () => inner })
    const receive = (data, { origin = FORMS, source = inner } = {}) => {
      const event = new MessageEvent('message', { data, origin })
      Object.defineProperty(event, 'source', { value: source })
      window.dispatchEvent(event)
    }
    return { frame, sent, receive }
  }

  const types = (sent) => sent.map((each) => each.type)

  it('is one of the default sources, and says hello to the given origin', () => {
    const { frame, sent } = crossFrame()
    handle = resize(frame, FORMS)
    // The greeting says this parent can change the frame's height for a measurement.
    expect(sent).toEqual([{ ...message('hello'), probe: true, to: FORMS }])
  })

  it('sends nothing to the empty document before the page arrives', () => {
    const frame = document.createElement('iframe')
    document.body.append(frame)
    const post = vi.spyOn(frame.contentWindow, 'postMessage')
    handle = resize(frame, FORMS)
    expect(frame.contentWindow.location.href).toBe('about:blank')
    expect(post).not.toHaveBeenCalled()
  })

  it('answers a child that starts later, and sizes the frame from its heights', () => {
    const { frame, sent, receive } = crossFrame()
    handle = resize(frame, FORMS)
    receive(message('hello'))
    expect(types(sent)).toEqual(['hello', 'hello'])
    receive(message('height', { height: 812.4 }))
    expect(handle.state).toBe('answered')
    expect(frame.style.height).toBe('813px')
    receive(message('height', { height: 300 }))
    expect(frame.style.height).toBe('300px')
  })

  it.each([
    ['another origin', message('height', { height: 900 }), { origin: 'https://other.example' }],
    ['another window', message('height', { height: 900 }), { source: null }],
    ['another library', { type: 'height', height: 900 }, {}],
    ['another version', { ...message('height', { height: 900 }), v: 2 }, {}],
    ['a height that is not a number', message('height', { height: '900' }), {}],
    ['a height that is not positive', message('height', { height: -1 }), {}],
  ])('does not size the frame from a message with %s', (_, data, from) => {
    const { frame, receive } = crossFrame()
    handle = resize(frame, FORMS)
    receive(data, from)
    expect(frame.style.height).toBe('')
    expect(handle.state).toBe('pending')
  })

  it('takes the height off when the child is removed', () => {
    const { frame, receive } = crossFrame()
    handle = resize(frame, FORMS)
    receive(message('height', { height: 900 }))
    receive(message('bye'))
    expect(frame.style.height).toBe('')
    expect(handle.state).toBe('answered')
  })

  it('asks again after the frame loads a new page', () => {
    const { frame, sent, receive } = crossFrame()
    handle = resize(frame, FORMS)
    receive(message('height', { height: 900 }))
    frame.dispatchEvent(new Event('load'))
    expect(handle.state).toBe('pending')
    expect(types(sent)).toEqual(['hello', 'bye', 'hello'])
    receive(message('height', { height: 500 }))
    expect(frame.style.height).toBe('500px')
  })

  it('tells the child to stop when torn down', () => {
    const { frame, sent } = crossFrame()
    handle = resize(frame, FORMS, { sources: [childProtocol] })
    handle.destroy()
    expect(types(sent)).toEqual(['hello', 'bye'])
  })
})
