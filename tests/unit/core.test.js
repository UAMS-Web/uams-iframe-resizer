import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resize } from '../../src/index.js'

const FORMS = 'https://forms.example.org'

/** A source standing in for a message protocol: it sizes the frame from `{ height }` messages. */
function fakeSource() {
  const source = {
    name: 'fake',
    attached: 0,
    detached: 0,
    context: undefined,
    attach(context) {
      source.attached += 1
      source.context = context
      return {
        detach() {
          source.detached += 1
        },
        message(data) {
          context.size(data.height)
        },
      }
    },
  }
  return source
}

function makeFrame(attributes = {}) {
  const frame = document.createElement('iframe')
  for (const [name, value] of Object.entries(attributes)) frame.setAttribute(name, value)
  document.body.append(frame)
  return frame
}

function post(frame, height, { origin = FORMS, source = frame.contentWindow } = {}) {
  window.dispatchEvent(new MessageEvent('message', { data: { height }, origin, source }))
}

const load = (frame) => frame.dispatchEvent(new Event('load'))

let handles = []
function start(frame, options, origin = FORMS) {
  const handle = resize(frame, origin, options)
  handles.push(handle)
  return handle
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  for (const handle of handles) handle.destroy()
  handles = []
  document.body.innerHTML = ''
  vi.useRealTimers()
})

describe('states and the timer', () => {
  it('reports no-answer once, after ten seconds by default', () => {
    const onStateChange = vi.fn()
    const handle = start(makeFrame(), { sources: [], onStateChange })
    vi.advanceTimersByTime(9999)
    expect(handle.state).toBe('pending')
    vi.advanceTimersByTime(60000)
    expect(handle.state).toBe('no-answer')
    expect(onStateChange.mock.calls.map(([state, previous]) => [previous, state])).toEqual([['pending', 'no-answer']])
  })

  it('takes a configured time', () => {
    const handle = start(makeFrame(), { sources: [], timeout: 500 })
    vi.advanceTimersByTime(500)
    expect(handle.state).toBe('no-answer')
  })

  it('leaves a frame with no source at its starting height and never touches scrolling', () => {
    const frame = makeFrame({ style: 'height: 600px', scrolling: 'auto' })
    start(frame, { sources: [] })
    vi.advanceTimersByTime(20000)
    expect(frame.getAttribute('style')).toBe('height: 600px')
    expect(frame.getAttribute('scrolling')).toBe('auto')
    expect(frame.style.overflow).toBe('')
  })

  it('moves a late answer from no-answer to answered, one callback for each change', () => {
    const frame = makeFrame()
    const onStateChange = vi.fn()
    const handle = start(frame, { sources: [fakeSource()], onStateChange })
    vi.advanceTimersByTime(10000)
    post(frame, 900)
    post(frame, 950)
    expect(handle.state).toBe('answered')
    expect(frame.style.height).toBe('950px')
    expect(onStateChange.mock.calls.map(([state]) => state)).toEqual(['no-answer', 'answered'])
  })

  it('does not report no-answer for a frame that answered in time', () => {
    const frame = makeFrame()
    const handle = start(frame, { sources: [fakeSource()] })
    post(frame, 400)
    vi.advanceTimersByTime(60000)
    expect(handle.state).toBe('answered')
  })

  it('starts over when the frame loads a new page, and reports the changes again', () => {
    const frame = makeFrame()
    const source = fakeSource()
    const onStateChange = vi.fn()
    const handle = start(frame, { sources: [source], onStateChange })
    post(frame, 400)
    load(frame)
    expect(handle.state).toBe('pending')
    expect([source.attached, source.detached]).toEqual([2, 1])
    post(frame, 700)
    expect(handle.state).toBe('answered')
    expect(frame.style.height).toBe('700px')
    expect(onStateChange.mock.calls.map(([state]) => state)).toEqual(['answered', 'pending', 'answered'])
  })

  it('gives the frame its starting height back when a new page never answers', () => {
    const frame = makeFrame({ style: 'height: 600px' })
    const handle = start(frame, { sources: [fakeSource()] })
    post(frame, 1800)
    load(frame)
    vi.advanceTimersByTime(10000)
    expect(handle.state).toBe('no-answer')
    expect(frame.style.height).toBe('600px')
  })

  it('reports no-answer once for a frame that loads after the time ran out, and still takes its answer', () => {
    const frame = makeFrame()
    const source = fakeSource()
    const onStateChange = vi.fn()
    const handle = start(frame, { sources: [source], onStateChange })
    vi.advanceTimersByTime(10000)
    load(frame)
    vi.advanceTimersByTime(60000)
    expect(onStateChange.mock.calls.map(([state]) => state)).toEqual(['no-answer'])
    expect(source.attached).toBe(2)
    post(frame, 800)
    expect(handle.state).toBe('answered')
  })

  it('takes an answer that sets no height, for a source that leaves sizing to the browser', () => {
    const frame = makeFrame({ style: 'height: 600px' })
    const source = fakeSource()
    const handle = start(frame, { sources: [source] })
    post(frame, 900)
    load(frame)
    source.context.answer()
    vi.advanceTimersByTime(60000)
    expect(handle.state).toBe('answered')
    expect(frame.style.height).toBe('600px')
  })

  it('stays whole when the host callback throws, and throws the error again later', () => {
    const frame = makeFrame()
    const eager = { name: 'eager', attach: ({ size }) => (size(300), { detach: vi.fn() }) }
    const handle = start(frame, {
      sources: [eager],
      onStateChange() {
        throw new Error('host bug')
      },
    })
    expect(handle.state).toBe('answered')
    expect(frame.style.height).toBe('300px')
    expect(() => vi.advanceTimersByTime(1)).toThrow('host bug')
  })

  it.each([[undefined, '20000px'], [800, '800px']])('gives a frame no more than maxHeight %j', (maxHeight, expected) => {
    const frame = makeFrame()
    start(frame, { sources: [fakeSource()], maxHeight })
    post(frame, 1e9)
    expect(frame.style.height).toBe(expected)
  })

  it.each([0, -5, NaN, '800'])('refuses %j as a maxHeight', (maxHeight) => {
    expect(() => resize(makeFrame(), FORMS, { maxHeight })).toThrow(TypeError)
  })

  it('ignores a size from a source it has detached', () => {
    const frame = makeFrame()
    const source = fakeSource()
    start(frame, { sources: [source] })
    const old = source.context
    load(frame)
    old.size(1234)
    expect(frame.style.height).toBe('')
  })

  it('applies one source at a time: the first that accepts the frame', () => {
    const first = { name: 'declines', attach: vi.fn(() => null) }
    const second = fakeSource()
    const third = fakeSource()
    start(makeFrame(), { sources: [first, second, third] })
    expect(first.attach).toHaveBeenCalledTimes(1)
    expect([second.attached, third.attached]).toEqual([1, 0])
  })

  it('detaches a source whose first size makes the host destroy the resizer', () => {
    const detach = vi.fn()
    const eager = {
      name: 'eager',
      attach({ size }) {
        size(300)
        return { detach }
      },
    }
    let handle
    const frame = makeFrame()
    const holder = {
      name: 'holder',
      attach(context) {
        return context.frame.dataset.ready ? eager.attach(context) : null
      },
    }
    handle = start(frame, { sources: [holder], onStateChange: () => handle.destroy() })
    frame.dataset.ready = '1'
    load(frame)
    expect(detach).toHaveBeenCalledTimes(1)
    expect(frame.style.height).toBe('')
  })
})

describe('the origin check', () => {
  it('ignores a message from another origin', () => {
    const frame = makeFrame()
    const handle = start(frame, { sources: [fakeSource()] })
    post(frame, 900, { origin: 'https://evil.example.org' })
    post(frame, 900, { origin: 'http://forms.example.org' })
    post(frame, 900, { origin: 'https://forms.example.org.evil.example' })
    expect(handle.state).toBe('pending')
    expect(frame.style.height).toBe('')
  })

  it('ignores a message from another window', () => {
    const frame = makeFrame()
    const other = makeFrame()
    const handle = start(frame, { sources: [fakeSource()] })
    post(frame, 900, { source: other.contentWindow })
    post(frame, 900, { source: window })
    post(frame, 900, { source: null })
    expect(handle.state).toBe('pending')
    expect(frame.style.height).toBe('')
  })

  it('accepts the control message, from the allowed origin and the frame', () => {
    const frame = makeFrame()
    start(frame, { sources: [fakeSource()] })
    post(frame, 900)
    expect(frame.style.height).toBe('900px')
  })

  it('reads an address as its origin', () => {
    const frame = makeFrame()
    start(frame, { sources: [fakeSource()] }, 'https://FORMS.example.org:443/referral?x=1')
    post(frame, 500)
    expect(frame.style.height).toBe('500px')
  })

  it.each(['*', 'null', '', 'forms.example.org', 'javascript:alert(1)', 'data:text/html,x'])(
    'refuses %j as an origin',
    (origin) => {
      expect(() => resize(makeFrame(), origin)).toThrow(TypeError)
    },
  )

  it.each([0, -1, NaN, Infinity, 2 ** 31])('refuses %j as a timeout', (timeout) => {
    expect(() => resize(makeFrame(), FORMS, { timeout })).toThrow(TypeError)
  })

  it('refuses something that is not an iframe', () => {
    expect(() => resize(document.createElement('div'), FORMS)).toThrow(TypeError)
    expect(() => resize(null, FORMS)).toThrow(TypeError)
  })

  it.each([NaN, Infinity, 0, -5, '900', undefined])('does not size a frame from %j', (height) => {
    const frame = makeFrame()
    const handle = start(frame, { sources: [fakeSource()] })
    post(frame, height)
    expect(handle.state).toBe('pending')
    expect(frame.style.height).toBe('')
  })

  it("adds the frame's own borders and padding under border-box sizing", () => {
    const frame = makeFrame({ style: 'box-sizing: border-box; padding: 5px 0; border: 2px solid' })
    start(frame, { sources: [fakeSource()] })
    post(frame, 100)
    expect(frame.style.height).toBe('114px')
  })
})

describe('accessibility', () => {
  const attributes = { title: 'Referral form', tabindex: '3', 'aria-label': 'Referral', 'aria-describedby': 'help' }

  it('leaves title, tabindex and ARIA attributes as the host gave them', () => {
    const frame = makeFrame(attributes)
    start(frame, { sources: [fakeSource()] })
    post(frame, 900)
    load(frame)
    vi.advanceTimersByTime(10000)
    for (const [name, value] of Object.entries(attributes)) expect(frame.getAttribute(name)).toBe(value)
    expect(frame.getAttributeNames().filter((name) => name !== 'style').sort()).toEqual(Object.keys(attributes).sort())
  })

  it('never moves focus', () => {
    const button = document.createElement('button')
    document.body.append(button)
    const frame = makeFrame()
    button.focus()
    const focus = vi.spyOn(HTMLElement.prototype, 'focus')
    const blur = vi.spyOn(HTMLElement.prototype, 'blur')
    const handle = start(frame, { sources: [fakeSource()] })
    post(frame, 900)
    load(frame)
    vi.advanceTimersByTime(10000)
    handle.destroy()
    expect(document.activeElement).toBe(button)
    expect(focus).not.toHaveBeenCalled()
    expect(blur).not.toHaveBeenCalled()
    vi.restoreAllMocks()
  })
})

describe('teardown', () => {
  const snapshot = () => ({
    globals: Object.getOwnPropertyNames(window).sort(),
    html: document.documentElement.outerHTML,
  })

  it('puts the page back as it was: globals, attributes, styles, listeners and timers', () => {
    const frame = makeFrame({ title: 'Form' })
    const listeners = new Map()
    for (const target of [window, frame]) {
      const set = new Set()
      listeners.set(target, set)
      const add = target.addEventListener.bind(target)
      const remove = target.removeEventListener.bind(target)
      vi.spyOn(target, 'addEventListener').mockImplementation((type, fn, options) => {
        set.add(`${type}:${fn.name}`)
        add(type, fn, options)
      })
      vi.spyOn(target, 'removeEventListener').mockImplementation((type, fn, options) => {
        set.delete(`${type}:${fn.name}`)
        remove(type, fn, options)
      })
    }
    const before = snapshot()

    const source = fakeSource()
    const handle = resize(frame, FORMS, { sources: [source] })
    post(frame, 900)
    expect([listeners.get(window).size, listeners.get(frame).size]).toEqual([1, 1])
    handle.destroy()

    expect(snapshot()).toEqual(before)
    expect([listeners.get(window).size, listeners.get(frame).size]).toEqual([0, 0])
    expect(vi.getTimerCount()).toBe(0)
    expect(source.detached).toBe(source.attached)
    post(frame, 400)
    load(frame)
    expect(frame.hasAttribute('style')).toBe(false)
    vi.restoreAllMocks()
  })

  it('restores a starting height and keeps the other styles the host gave', () => {
    const frame = makeFrame({ style: 'width: 100%; height: 40em !important' })
    const handle = start(frame, { sources: [fakeSource()] })
    post(frame, 900)
    handle.destroy()
    expect(frame.style.getPropertyValue('height')).toBe('40em')
    expect(frame.style.getPropertyPriority('height')).toBe('important')
    expect(frame.style.width).toBe('100%')
  })

  it('tears the first call down when the same frame is started twice', () => {
    const frame = makeFrame()
    const first = fakeSource()
    const second = fakeSource()
    start(frame, { sources: [first] })
    start(frame, { sources: [second] })
    expect([first.detached, second.detached]).toEqual([1, 0])
  })
})
