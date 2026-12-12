import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { startChild } from '../../src/child.js'
import { resize } from '../../src/index.js'
import { message } from '../../src/protocol.js'

const FORMS = 'https://forms.example.org'
let handles = []
let reduced = false

beforeEach(() => {
  reduced = false
  window.matchMedia = (query) => ({ matches: reduced && query === '(prefers-reduced-motion: reduce)' })
  Object.defineProperty(document.documentElement, 'clientHeight', { configurable: true, value: 800 })
})

afterEach(() => {
  for (const handle of handles) handle.destroy()
  handles = []
  document.body.innerHTML = ''
  delete window.matchMedia
  delete document.documentElement.clientHeight
})

/** A frame whose top is `top` pixels down the window. */
function makeFrame(top, { style = '', parent = document.body } = {}) {
  const frame = document.createElement('iframe')
  frame.setAttribute('style', style)
  parent.append(frame)
  frame.getClientRects = () => (frame.style.display === 'none' ? [] : [{}])
  frame.getBoundingClientRect = () => ({ top })
  frame.scrollIntoView = vi.fn()
  return frame
}

function start(frame, options = { bringIntoView: true }) {
  handles.push(resize(frame, FORMS, options))
  return frame
}

function ask(frame, { origin = FORMS, source = frame.contentWindow, data = message('reveal') } = {}) {
  window.dispatchEvent(new MessageEvent('message', { data, origin, source }))
}

describe('the option', () => {
  it('leaves the page alone when off', () => {
    const frame = start(makeFrame(-500), {})
    ask(frame)
    expect(frame.scrollIntoView).not.toHaveBeenCalled()
  })

  it('works whatever sizes the frame', () => {
    const frame = start(makeFrame(-500), { bringIntoView: true, sources: [] })
    ask(frame)
    expect(frame.scrollIntoView).toHaveBeenCalledTimes(1)
  })

  it('stops with the resizer', () => {
    const frame = start(makeFrame(-500))
    handles[0].destroy()
    ask(frame)
    expect(frame.scrollIntoView).not.toHaveBeenCalled()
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
    expect(frame.scrollIntoView).not.toHaveBeenCalled()
    expect(other.scrollIntoView).not.toHaveBeenCalled()
  })

  it('takes nothing from the message about where to scroll', () => {
    const frame = start(makeFrame(-500))
    ask(frame, { data: { ...message('reveal'), top: 9999, block: 'end', behavior: 'auto' } })
    expect(frame.scrollIntoView).toHaveBeenCalledWith({ block: 'start', inline: 'nearest', behavior: 'smooth' })
  })
})

describe('the visibility rule', () => {
  it.each([0, 400, 799])('does not move the page when the top is at %spx of 800px', (top) => {
    const frame = start(makeFrame(top))
    ask(frame)
    expect(frame.scrollIntoView).not.toHaveBeenCalled()
  })

  it.each([
    [-20, 'start'],
    [800, 'nearest'],
    [2000, 'nearest'],
  ])('scrolls when the top is at %spx', (top, block) => {
    const frame = start(makeFrame(top))
    ask(frame)
    expect(frame.scrollIntoView).toHaveBeenCalledWith({ block, inline: 'nearest', behavior: 'smooth' })
  })

  it('counts a top under the scroll margin as out of sight', () => {
    const frame = start(makeFrame(40, { style: 'scroll-margin-top: 80px' }))
    ask(frame)
    expect(frame.scrollIntoView).toHaveBeenCalledTimes(1)
  })

  it.each([
    [50, 1],
    [150, 0],
    [700, 1],
  ])('judges a top at %spx inside a scrolling box from 100px to 600px', (top, calls) => {
    const box = document.createElement('div')
    box.setAttribute('style', 'overflow-y: auto')
    document.body.append(box)
    box.getBoundingClientRect = () => ({ top: 100 })
    Object.defineProperty(box, 'clientHeight', { value: 500 })
    const frame = start(makeFrame(top, { parent: box }))
    ask(frame)
    expect(frame.scrollIntoView).toHaveBeenCalledTimes(calls)
  })

  it('leaves a hidden frame alone', () => {
    const frame = start(makeFrame(-500, { style: 'display: none' }))
    ask(frame)
    expect(frame.scrollIntoView).not.toHaveBeenCalled()
  })

  it('does not animate for a visitor who asked for reduced motion', () => {
    reduced = true
    const frame = start(makeFrame(-500))
    ask(frame)
    expect(frame.scrollIntoView).toHaveBeenCalledWith({ block: 'start', inline: 'nearest', behavior: 'instant' })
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
