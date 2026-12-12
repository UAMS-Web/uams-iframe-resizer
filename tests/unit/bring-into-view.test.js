import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { startChild } from '../../src/child.js'
import { resize } from '../../src/index.js'
import { message } from '../../src/protocol.js'

// The child's measuring needs a real page, and is tested elsewhere.
vi.mock('../../src/watch.js', () => ({ followHeight: () => () => {} }))

const FORMS = 'https://forms.example.org'
let handles = []
let reduced = false

beforeEach(() => {
  vi.useFakeTimers()
  reduced = false
  window.matchMedia = (query) => ({ matches: reduced && query === '(prefers-reduced-motion: reduce)' })
  window.scrollBy = vi.fn()
  Object.defineProperty(document.documentElement, 'clientHeight', { configurable: true, value: 800 })
})

afterEach(() => {
  for (const handle of handles) handle.destroy()
  handles = []
  document.body.innerHTML = ''
  document.body.removeAttribute('style')
  document.documentElement.removeAttribute('style')
  delete window.matchMedia
  delete document.documentElement.clientHeight
  vi.useRealTimers()
})

/** A frame 400px tall whose top is `top` pixels down the window. */
function makeFrame(top, { style = '', parent = document.body, height = 400 } = {}) {
  const frame = document.createElement('iframe')
  frame.setAttribute('style', style)
  parent.append(frame)
  frame.getClientRects = () => (frame.style.display === 'none' ? [] : [{}])
  frame.getBoundingClientRect = () => ({ top, height })
  return frame
}

/** A box from `top` in the window, 500px tall, holding 2000px scrolled to 1000. */
function makeBox(top, { style = 'overflow-y: auto', parent = document.body, clientTop = 0 } = {}) {
  const box = document.createElement('div')
  box.setAttribute('style', style)
  parent.append(box)
  box.getBoundingClientRect = () => ({ top })
  for (const [name, value] of Object.entries({ clientHeight: 500, clientTop, scrollHeight: 2000, scrollTop: 1000 })) {
    Object.defineProperty(box, name, { configurable: true, value })
  }
  box.scrollBy = vi.fn()
  return box
}

function start(frame, options = { bringIntoView: true }) {
  handles.push(resize(frame, FORMS, options))
  return frame
}

function ask(frame, { origin = FORMS, source = frame.contentWindow, data = message('reveal') } = {}) {
  window.dispatchEvent(new MessageEvent('message', { data, origin, source }))
}

const by = (top, behavior = 'smooth') => ({ top, behavior })

describe('the option', () => {
  it('leaves the page alone when off', () => {
    ask(start(makeFrame(-500), {}))
    expect(window.scrollBy).not.toHaveBeenCalled()
  })

  it('works whatever sizes the frame', () => {
    ask(start(makeFrame(-500), { bringIntoView: true, sources: [] }))
    expect(window.scrollBy).toHaveBeenCalledTimes(1)
  })

  it('stops with the resizer', () => {
    const frame = start(makeFrame(-500))
    handles[0].destroy()
    ask(frame)
    expect(window.scrollBy).not.toHaveBeenCalled()
  })
})

describe('who may ask', () => {
  it('ignores another origin, another frame and another protocol', () => {
    const frame = start(makeFrame(-500))
    const other = makeFrame(-500)
    ask(frame, { origin: 'https://other.example' })
    ask(frame, { source: other.contentWindow })
    ask(frame, { source: window })
    ask(frame, { data: { ...message('reveal'), ns: 'another' } })
    ask(frame, { data: { ...message('reveal'), v: 2 } })
    expect(window.scrollBy).not.toHaveBeenCalled()
  })

  it('takes nothing from the message about where to scroll', () => {
    const frame = start(makeFrame(-500))
    ask(frame, { data: { ...message('reveal'), top: 9999, block: 'end', behavior: 'auto' } })
    expect(window.scrollBy.mock.calls).toEqual([[by(-500)]])
  })

  it('is heard at most once in half a second', () => {
    const frame = start(makeFrame(-500))
    ask(frame)
    vi.advanceTimersByTime(499)
    ask(frame)
    expect(window.scrollBy).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1)
    ask(frame)
    expect(window.scrollBy).toHaveBeenCalledTimes(2)
  })
})

describe('the visibility rule', () => {
  it.each([-1, 0, 400, 799])('does not move the page when the top is at %spx of 800px', (top) => {
    ask(start(makeFrame(top)))
    expect(window.scrollBy).not.toHaveBeenCalled()
  })

  it.each([
    [-20, -20],
    [800, 100],
    [2000, 1300],
  ])('scrolls when the top is at %spx by %spx', (top, distance) => {
    ask(start(makeFrame(top)))
    expect(window.scrollBy.mock.calls).toEqual([[by(distance)]])
  })

  it('shows all of a short frame that was below', () => {
    ask(start(makeFrame(900, { height: 40 })))
    expect(window.scrollBy.mock.calls).toEqual([[by(140)]])
  })

  it('counts a top under the scroll margin as out of sight', () => {
    ask(start(makeFrame(40, { style: 'scroll-margin-top: 80px' })))
    expect(window.scrollBy.mock.calls).toEqual([[by(-40)]])
  })

  it.each([
    ['120px', -80],
    ['20%', -120],
  ])("keeps clear of the page's scroll padding of %s", (padding, distance) => {
    document.documentElement.style.setProperty('scroll-padding-top', padding)
    ask(start(makeFrame(40)))
    expect(window.scrollBy.mock.calls).toEqual([[by(distance)]])
  })

  it('leaves a hidden or invisible frame alone', () => {
    ask(start(makeFrame(-500, { style: 'display: none' })))
    ask(start(makeFrame(-500, { style: 'visibility: hidden' })))
    expect(window.scrollBy).not.toHaveBeenCalled()
  })

  it('does not animate for a visitor who asked for reduced motion', () => {
    reduced = true
    ask(start(makeFrame(-500)))
    expect(window.scrollBy.mock.calls).toEqual([[by(-500, 'instant')]])
  })
})

describe('what is scrolled', () => {
  it('scrolls only the box when that is enough', () => {
    const box = makeBox(100)
    ask(start(makeFrame(50, { parent: box })))
    expect(box.scrollBy.mock.calls).toEqual([[by(-50)]])
    expect(window.scrollBy).not.toHaveBeenCalled()
  })

  it.each([150, 599])('leaves a top at %spx inside a box from 100px to 600px', (top) => {
    const box = makeBox(100)
    ask(start(makeFrame(top, { parent: box })))
    expect(box.scrollBy).not.toHaveBeenCalled()
    expect(window.scrollBy).not.toHaveBeenCalled()
  })

  it("counts the box's border and scroll padding", () => {
    const box = makeBox(100, { style: 'overflow-y: auto; scroll-padding-top: 30px', clientTop: 5 })
    ask(start(makeFrame(105, { parent: box })))
    expect(box.scrollBy.mock.calls).toEqual([[by(-30)]])
  })

  it('goes on to the window and outer boxes for what the inner box cannot do', () => {
    const outer = makeBox(-300)
    const inner = makeBox(-100, { parent: outer })
    ask(start(makeFrame(-150, { parent: inner })))
    // The inner box brings the top to -100, the outer one to -300 + 0, and the window the rest.
    expect(inner.scrollBy.mock.calls).toEqual([[by(-50)]])
    expect(outer.scrollBy).not.toHaveBeenCalled()
    expect(window.scrollBy.mock.calls).toEqual([[by(-100)]])
  })

  it.each(['overflow: hidden', 'overflow: clip', 'overflow-y: visible'])('never scrolls a box with %s', (style) => {
    const box = makeBox(100, { style })
    ask(start(makeFrame(350, { parent: box })))
    expect(box.scrollBy).not.toHaveBeenCalled()
    expect(window.scrollBy).not.toHaveBeenCalled()
  })

  it('leaves alone a box that does not move an absolute frame', () => {
    const box = makeBox(100)
    ask(start(makeFrame(400, { parent: box, style: 'position: absolute' })))
    ask(start(makeFrame(50, { parent: box, style: 'position: absolute' })))
    expect(box.scrollBy).not.toHaveBeenCalled()
  })

  it('scrolls nothing for a fixed frame', () => {
    ask(start(makeFrame(-500, { style: 'position: fixed' })))
    expect(window.scrollBy).not.toHaveBeenCalled()
  })

  it("moves a box no further than it goes, and the window for the rest: upwards", () => {
    const box = makeBox(0)
    Object.defineProperty(box, 'scrollTop', { value: 30 })
    ask(start(makeFrame(-100, { parent: box })))
    expect(window.scrollBy.mock.calls).toEqual([[by(-70)]])
  })

  it('moves a box no further than it goes, and the window for the rest: downwards', () => {
    const box = makeBox(400)
    Object.defineProperty(box, 'scrollTop', { value: 1450 })
    ask(start(makeFrame(1000, { parent: box })))
    // The box has 50px left of the 200 it was asked for, which leaves the top at 950.
    expect(window.scrollBy.mock.calls).toEqual([[by(250)]])
  })

  it('knows that a reversed column scrolls upwards from 0', () => {
    const box = makeBox(0, { style: 'overflow-y: auto; display: flex; flex-direction: column-reverse' })
    Object.defineProperty(box, 'scrollTop', { value: -100 })
    ask(start(makeFrame(-300, { parent: box })))
    expect(box.scrollBy.mock.calls).toEqual([[by(-300)]])
    expect(window.scrollBy).not.toHaveBeenCalled()
  })

  it("scrolls a zoomed box in the box's own pixels", () => {
    const box = makeBox(100)
    box.getBoundingClientRect = () => ({ top: 100, height: 1000 })
    Object.defineProperty(box, 'offsetHeight', { value: 500 })
    // On screen the box runs from 100 to 1100, and a top at 1300 is 200 below it, plus 100 to show.
    ask(start(makeFrame(1300, { parent: box })))
    expect(box.scrollBy.mock.calls).toEqual([[by(150)]])
  })

  it("takes a percentage of a box's own height, and adds up a calc", () => {
    const percent = makeBox(100, { style: 'overflow-y: auto; scroll-padding-top: 10%' })
    ask(start(makeFrame(100, { parent: percent })))
    expect(percent.scrollBy.mock.calls).toEqual([[by(-50)]])
    const sum = makeBox(100, { style: 'overflow-y: scroll; scroll-padding-top: calc(10% + 20px)' })
    ask(start(makeFrame(100, { parent: sum })))
    expect(sum.scrollBy.mock.calls).toEqual([[by(-70)]])
  })

  it('shows no more than the room left under the margin', () => {
    const box = makeBox(100)
    Object.defineProperty(box, 'clientHeight', { value: 90 })
    ask(start(makeFrame(300, { parent: box, style: 'scroll-margin-top: 30px' })))
    expect(box.scrollBy.mock.calls).toEqual([[by(170)]])
  })

  it('does not animate a box for a visitor who asked for reduced motion', () => {
    reduced = true
    const box = makeBox(100)
    ask(start(makeFrame(50, { parent: box })))
    expect(box.scrollBy.mock.calls).toEqual([[by(-50, 'instant')]])
  })

  it('follows an absolute frame to the box that holds it and on out', () => {
    const outer = makeBox(100)
    const wrapper = document.createElement('div')
    wrapper.setAttribute('style', 'position: relative')
    outer.append(wrapper)
    ask(start(makeFrame(50, { parent: wrapper, style: 'position: absolute' })))
    expect(outer.scrollBy.mock.calls).toEqual([[by(-50)]])
  })

  it.each(['absolute', 'fixed'])('counts a transform as holding a %s frame', (position) => {
    const box = makeBox(100)
    const wrapper = document.createElement('div')
    wrapper.setAttribute('style', 'transform: translateZ(0)')
    box.append(wrapper)
    ask(start(makeFrame(50, { parent: wrapper, style: `position: ${position}` })))
    expect(box.scrollBy.mock.calls).toEqual([[by(-50)]])
  })

  it('scrolls nothing for a frame inside a fixed wrapper', () => {
    const wrapper = document.createElement('div')
    wrapper.setAttribute('style', 'position: fixed')
    document.body.append(wrapper)
    ask(start(makeFrame(-500, { parent: wrapper })))
    expect(window.scrollBy).not.toHaveBeenCalled()
  })

  it('finds the box around a slot', () => {
    const host = document.createElement('div')
    document.body.append(host)
    const shadow = host.attachShadow({ mode: 'open' })
    const box = makeBox(100, { parent: shadow })
    box.append(document.createElement('slot'))
    const frame = makeFrame(50, { parent: host })
    ask(start(frame))
    expect(box.scrollBy.mock.calls).toEqual([[by(-50)]])
  })

  it.each(['overflow-y: clip', 'overflow-y: hidden; overflow-x: hidden'])('keeps a page stopped by %s', (style) => {
    document.documentElement.setAttribute('style', style)
    ask(start(makeFrame(-500)))
    expect(window.scrollBy).not.toHaveBeenCalled()
  })

  it("does not take the body's overflow for the window's where the root has its own", () => {
    document.documentElement.setAttribute('style', 'overflow-x: clip')
    document.body.setAttribute('style', 'overflow: hidden')
    ask(start(makeFrame(-500)))
    expect(window.scrollBy).toHaveBeenCalledTimes(1)
  })

  it('finds the box around a shadow root', () => {
    const box = makeBox(100)
    const host = document.createElement('div')
    box.append(host)
    const frame = makeFrame(50, { parent: host.attachShadow({ mode: 'open' }) })
    ask(start(frame))
    expect(box.scrollBy.mock.calls).toEqual([[by(-50)]])
  })

  it.each([
    ['documentElement', 'overflow: hidden'],
    ['body', 'overflow-y: hidden'],
  ])('leaves a page whose %s stops it scrolling', (name, style) => {
    document[name].setAttribute('style', style)
    ask(start(makeFrame(-500)))
    expect(window.scrollBy).not.toHaveBeenCalled()
  })

  it("takes the body's overflow for the window's, not for a box", () => {
    document.body.setAttribute('style', 'overflow-y: scroll')
    document.body.scrollBy = vi.fn()
    ask(start(makeFrame(-500)))
    expect(document.body.scrollBy).not.toHaveBeenCalled()
    expect(window.scrollBy).toHaveBeenCalledTimes(1)
  })

  it("takes the window's height from the body without a doctype", () => {
    Object.defineProperty(document, 'compatMode', { configurable: true, value: 'BackCompat' })
    Object.defineProperty(document.body, 'clientHeight', { configurable: true, value: 600 })
    ask(start(makeFrame(700)))
    expect(window.scrollBy.mock.calls).toEqual([[by(200)]])
    delete document.compatMode
    delete document.body.clientHeight
  })
})

describe('a load while the visitor uses the frame', () => {
  let active

  beforeEach(() => {
    active = true
    window.navigator.userActivation = {
      get hasBeenActive() {
        return active
      },
    }
  })

  afterEach(() => {
    delete window.navigator.userActivation
    delete window.IntersectionObserver
    delete window.ResizeObserver
  })

  function load(frame) {
    frame.dispatchEvent(new Event('load'))
  }

  /** A frame the resizer is on, with focus in it, whose top is above the window. */
  function focused(top = -100, options = { bringIntoViewOnLoad: true }, parent = document.body) {
    const frame = makeFrame(top, { parent })
    frame.getBoundingClientRect = () => ({ top, bottom: top + 400, height: 400 })
    start(frame, options)
    // The form arriving, which is never a step.
    load(frame)
    frame.focus()
    return frame
  }

  /** Stands in for the browser's two observers, which the test page lacks. */
  function observed() {
    const made = {}
    for (const name of ['ResizeObserver', 'IntersectionObserver']) {
      window[name] = class {
        constructor(callback) {
          made[name] = this
          this.say = (isIntersecting) => callback([{ isIntersecting }])
          this.observe = vi.fn()
          this.disconnect = vi.fn()
        }
      }
    }
    return { places: () => made.IntersectionObserver, sizes: () => made.ResizeObserver }
  }

  it('brings the top back without any message from the form', () => {
    load(focused())
    expect(window.scrollBy.mock.calls).toEqual([[by(-100)]])
  })

  it('works in a browser that does not report whether the visitor has interacted', () => {
    delete window.navigator.userActivation
    load(focused())
    expect(window.scrollBy).toHaveBeenCalledTimes(1)
  })

  it('finds focus inside a shadow root', () => {
    const host = document.createElement('div')
    document.body.append(host)
    load(focused(-100, { bringIntoViewOnLoad: true }, host.attachShadow({ mode: 'open' })))
    expect(window.scrollBy).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['the option is off', () => focused(-100, { bringIntoView: true })],
    ['the visitor has not interacted', () => ((active = false), focused())],
    ['focus is elsewhere', () => {
      const frame = focused()
      const button = document.createElement('button')
      document.body.append(button)
      button.focus()
      return frame
    }],
    ['the frame is all above the screen', () => focused(-400)],
    ['the frame is all under a header', () => (document.documentElement.style.setProperty('scroll-padding-top', '100px'), focused(-300))],
    ['the frame is all below the screen', () => focused(window.innerHeight)],
    ['the top is already in view', () => focused(10)],
  ])('moves nothing when %s', (_, make) => {
    load(make())
    expect(window.scrollBy).not.toHaveBeenCalled()
  })

  it('never takes the form arriving for a step', () => {
    const frame = makeFrame(-100)
    frame.getBoundingClientRect = () => ({ top: -100, bottom: 300, height: 400 })
    start(frame, { bringIntoViewOnLoad: true })
    frame.focus()
    load(frame)
    expect(window.scrollBy).not.toHaveBeenCalled()
    load(frame)
    expect(window.scrollBy).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['takes the load after the page finished for a step', {}, 1],
    ['still waits for a lazy frame to arrive', { loading: 'lazy' }, 0],
  ])('%s', (_, attributes, calls) => {
    Object.defineProperty(document, 'readyState', { configurable: true, value: 'loading' })
    const frame = makeFrame(-100)
    for (const [name, value] of Object.entries(attributes)) frame.setAttribute(name, value)
    frame.getBoundingClientRect = () => ({ top: -100, bottom: 300, height: 400 })
    Object.defineProperty(frame, 'contentDocument', { configurable: true, value: null })
    start(frame, { bringIntoViewOnLoad: true })
    window.dispatchEvent(new Event('load'))
    frame.focus()
    load(frame)
    expect(window.scrollBy).toHaveBeenCalledTimes(calls)
    delete document.readyState
  })

  it('judges where the frame was before this load resized it', () => {
    let height = 1500
    const sizing = {
      name: 'shrinks',
      attach() {
        height = 300
        return { detach() {} }
      },
    }
    const frame = makeFrame(-1200)
    frame.getBoundingClientRect = () => ({ top: -1200, bottom: -1200 + height, height })
    start(frame, { bringIntoViewOnLoad: true, sources: [sizing] })
    height = 1500
    load(frame)
    height = 1500
    frame.focus()
    load(frame)
    expect(window.scrollBy).toHaveBeenCalledTimes(1)
  })

  it.each([
    [999, 1],
    [1000, 0],
  ])('counts a frame scrolled off the screen %sms ago as on it: %s scroll', (ago, calls) => {
    const { places } = observed()
    const frame = focused()
    places().say(true)
    places().say(false)
    vi.advanceTimersByTime(ago)
    load(frame)
    expect(window.scrollBy).toHaveBeenCalledTimes(calls)
  })

  it.each([
    [9999, 1],
    [10000, 0],
  ])('counts a frame that shrank off the screen %sms ago as on it: %s scroll', (ago, calls) => {
    const { places, sizes } = observed()
    const frame = focused()
    places().say(true)
    sizes().say()
    places().say(false)
    vi.advanceTimersByTime(ago)
    load(frame)
    expect(window.scrollBy).toHaveBeenCalledTimes(calls)
  })

  it('takes a frame back on screen as no longer shrunk away', () => {
    const { places, sizes } = observed()
    const frame = focused()
    places().say(true)
    sizes().say()
    places().say(false)
    vi.advanceTimersByTime(200)
    places().say(true)
    places().say(false)
    vi.advanceTimersByTime(1000)
    load(frame)
    expect(window.scrollBy).not.toHaveBeenCalled()
  })

  it('reads the scroll padding at the load, whatever the observer says', () => {
    const { places, sizes } = observed()
    const frame = focused(-340)
    places().say(true)
    document.documentElement.style.setProperty('scroll-padding-top', '100px')
    load(frame)
    expect(window.scrollBy).not.toHaveBeenCalled()
    handles[0].destroy()
    expect(places().disconnect).toHaveBeenCalled()
    expect(sizes().disconnect).toHaveBeenCalled()
  })

  it('waits for a frame not yet added to arrive', () => {
    const frame = makeFrame(-100)
    frame.getBoundingClientRect = () => ({ top: -100, bottom: 300, height: 400 })
    Object.defineProperty(frame, 'isConnected', { configurable: true, value: false })
    start(frame, { bringIntoViewOnLoad: true })
    delete frame.isConnected
    frame.focus()
    load(frame)
    expect(window.scrollBy).not.toHaveBeenCalled()
    load(frame)
    expect(window.scrollBy).toHaveBeenCalledTimes(1)
  })

  it('scrolls once when the new step also asks', () => {
    const frame = focused(-100, { bringIntoView: true, bringIntoViewOnLoad: true })
    load(frame)
    ask(frame)
    expect(window.scrollBy).toHaveBeenCalledTimes(1)
  })

  it('stops with the resizer', () => {
    const frame = focused()
    handles[0].destroy()
    load(frame)
    expect(window.scrollBy).not.toHaveBeenCalled()
  })
})

describe('the call in the form', () => {
  function page({ framed = true, ancestor } = {}) {
    const sent = []
    const listeners = {}
    const win = {
      document: { readyState: 'complete', addEventListener() {}, removeEventListener() {} },
      location: ancestor ? { ancestorOrigins: [ancestor] } : {},
      addEventListener: (type, listener) => (listeners[type] = listener),
      removeEventListener() {},
    }
    win.parent = framed ? { postMessage: (data, origin) => sent.push([data.type, origin]) } : win
    return { win, sent }
  }
  const origins = ['https://www.example.org', 'https://example.org']

  it('asks every origin allowed until a parent has spoken', () => {
    const { win, sent } = page()
    startChild(win, origins).bringIntoView()
    expect(sent.filter(([type]) => type === 'reveal')).toEqual(origins.map((origin) => ['reveal', origin]))
  })

  it('asks only the origin that frames the page where the browser says which', () => {
    const { win, sent } = page({ ancestor: 'https://example.org' })
    startChild(win, origins).bringIntoView()
    expect(sent.filter(([type]) => type === 'reveal')).toEqual([['reveal', 'https://example.org']])
  })

  it('asks only the parent that has asked for heights', () => {
    const { win, sent } = page()
    let receive
    win.addEventListener = (type, listener) => (receive = listener)
    const child = startChild(win, origins)
    receive({ source: win.parent, origin: 'https://example.org', data: message('hello') })
    sent.length = 0
    child.bringIntoView()
    expect(sent).toEqual([['reveal', 'https://example.org']])
  })

  it('does nothing outside a frame or after destroy', () => {
    const alone = page({ framed: false })
    startChild(alone.win, origins).bringIntoView()
    const gone = page()
    const child = startChild(gone.win, origins)
    child.destroy()
    child.bringIntoView()
    expect(gone.sent.filter(([type]) => type === 'reveal')).toEqual([])
  })
})

describe('the global the form calls', () => {
  it('passes the call to the child', async () => {
    const bring = vi.fn()
    vi.resetModules()
    vi.doMock('../../src/child.js', () => ({
      parseOrigins: () => [],
      startChild: () => ({ bringIntoView: bring, destroy() {} }),
    }))
    await import('../../src/child-global.js')
    window.uamsIframeResizeChild.bringIntoView()
    expect(bring).toHaveBeenCalledTimes(1)
    window.uamsIframeResizeChild.destroy()
    vi.doUnmock('../../src/child.js')
  })
})
