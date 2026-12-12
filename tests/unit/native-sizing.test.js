import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nativeSizing, resize, sameOrigin } from '../../src/index.js'
import { message } from '../../src/protocol.js'

const FORMS = 'https://forms.example.org'
/** The height a browser gives a frame whose content has no say. */
const DEFAULT = 150

let observers = []
let handles = []
let supported = true

beforeEach(() => {
  vi.useFakeTimers()
  supported = true
  window.CSS = { supports: (property, value) => supported && property === 'frame-sizing' && value === 'content-height' }
  window.ResizeObserver = class {
    constructor(callback) {
      this.callback = callback
      this.live = false
      observers.push(this)
    }
    observe() {
      this.live = true
    }
    disconnect() {
      this.live = false
    }
  }
})

afterEach(() => {
  for (const handle of handles) handle.destroy()
  handles = []
  observers = []
  document.body.innerHTML = ''
  delete window.CSS
  delete window.ResizeObserver
  vi.useRealTimers()
})

/**
 * A frame laid out as a browser would: its page's height when native sizing is on and the page opted in,
 * the default when the height is left to the browser, and otherwise the height it was given.
 */
function makeFrame({ content = 400, optedIn = true, style } = {}) {
  const frame = document.createElement('iframe')
  if (style) frame.setAttribute('style', style)
  document.body.append(frame)
  const page = { content, optedIn }
  Object.defineProperty(frame, 'offsetHeight', {
    configurable: true,
    get() {
      const own = frame.style.getPropertyValue('height')
      if (own !== 'auto') return parseFloat(own) || DEFAULT
      const native = frame.style.getPropertyValue('frame-sizing') === 'content-height' && page.optedIn
      const height = native ? page.content : DEFAULT
      return Math.min(height, parseFloat(frame.style.getPropertyValue('max-height')) || Infinity)
    },
  })
  return { frame, page }
}

function start(frame, options = { nativeSizing: true }) {
  const handle = resize(frame, FORMS, options)
  handles.push(handle)
  return handle
}

const from = (frame, type, fields) =>
  window.dispatchEvent(
    new MessageEvent('message', { data: message(type, fields), origin: FORMS, source: frame.contentWindow }),
  )
const load = (frame) => frame.dispatchEvent(new Event('load'))
const resized = () => observers.filter((observer) => observer.live).forEach((observer) => observer.callback())
const isNative = (frame) => frame.style.getPropertyValue('frame-sizing') !== ''

describe('the option and the feature', () => {
  it('changes nothing about a frame when the option is off', () => {
    const { frame } = makeFrame({ style: 'height: 600px' })
    const handle = start(frame, {})
    load(frame)
    vi.advanceTimersByTime(20000)
    expect(frame.getAttribute('style')).toBe('height: 600px')
    expect(handle.state).toBe('no-answer')
  })

  it('changes nothing where the browser lacks the property, and still hears the child script', () => {
    supported = false
    const { frame } = makeFrame({ style: 'height: 600px' })
    const handle = start(frame)
    load(frame)
    expect(frame.getAttribute('style')).toBe('height: 600px')
    from(frame, 'height', { height: 320 })
    expect(frame.style.height).toBe('320px')
    expect(handle.state).toBe('answered')
  })

  it('leaves the sizing of an opted-in page to the browser, up to maxHeight', () => {
    const { frame } = makeFrame({ style: 'height: 600px' })
    const handle = start(frame, { nativeSizing: true, maxHeight: 300 })
    expect(handle.state).toBe('answered')
    expect(frame.style.height).toBe('auto')
    expect(frame.style.getPropertyValue('frame-sizing')).toBe('content-height')
    expect(frame.style.maxHeight).toBe('300px')
  })

  it('takes off everything it set on destroy', () => {
    const { frame } = makeFrame()
    start(frame).destroy()
    expect(frame.hasAttribute('style')).toBe(false)
  })

  it('leaves a same-origin frame to the source that measures it', () => {
    const attach = vi.spyOn(sameOrigin, 'attach').mockReturnValue({ detach() {} })
    const { frame } = makeFrame()
    start(frame)
    expect(attach).toHaveBeenCalled()
    expect(isNative(frame)).toBe(false)
    attach.mockRestore()
  })

  it('is exported as a source a host can list', () => {
    const { frame } = makeFrame()
    start(frame, { sources: [nativeSizing] })
    expect(isNative(frame)).toBe(true)
  })
})

describe('a page that did not opt in', () => {
  it('keeps the frame at its starting height and reports no-answer', () => {
    const { frame } = makeFrame({ optedIn: false, style: 'height: 600px' })
    const handle = start(frame)
    expect(frame.getAttribute('style')).toBe('height: 600px;')
    load(frame)
    vi.advanceTimersByTime(20000)
    expect(frame.getAttribute('style')).toBe('height: 600px;')
    expect(handle.state).toBe('no-answer')
  })

  it('is let go when the frame falls back to the default height, before it loads', () => {
    const { frame, page } = makeFrame({ style: 'height: 600px' })
    start(frame)
    page.optedIn = false
    resized()
    expect(frame.getAttribute('style')).toBe('height: 600px;')
    load(frame)
    vi.advanceTimersByTime(5000)
    expect(frame.getAttribute('style')).toBe('height: 600px;')
  })

  it('is replaced by an opted-in page and back across loads', () => {
    const { frame, page } = makeFrame({ optedIn: false, style: 'height: 600px' })
    const handle = start(frame)
    page.optedIn = true
    load(frame)
    expect(isNative(frame)).toBe(true)
    expect(handle.state).toBe('answered')
    page.optedIn = false
    load(frame)
    expect(frame.getAttribute('style')).toBe('height: 600px;')
    expect(handle.state).toBe('pending')
  })

  it('is tried again, and once it takes room', () => {
    const late = makeFrame({ content: DEFAULT })
    start(late.frame)
    late.page.content = 500
    vi.advanceTimersByTime(100)
    expect(isNative(late.frame)).toBe(true)

    const hidden = makeFrame({ content: DEFAULT })
    start(hidden.frame)
    vi.advanceTimersByTime(5000)
    hidden.page.content = 500
    resized()
    expect(isNative(hidden.frame)).toBe(true)
  })
})

describe('one source at a time', () => {
  it('gives way to the child script for good', () => {
    const { frame, page } = makeFrame({ style: 'height: 600px' })
    const handle = start(frame)
    expect(isNative(frame)).toBe(true)
    from(frame, 'height', { height: 320 })
    expect(isNative(frame)).toBe(false)
    expect(frame.style.height).toBe('320px')
    expect(frame.style.maxHeight).toBe('')
    page.content = 700
    resized()
    vi.advanceTimersByTime(5000)
    expect(isNative(frame)).toBe(false)
    expect(frame.style.height).toBe('320px')
    expect(handle.state).toBe('answered')
  })

  it('takes a height from the last page off before the browser sizes the next', () => {
    const { frame } = makeFrame({ optedIn: false, style: 'height: 600px' })
    const handle = start(frame)
    from(frame, 'height', { height: 320 })
    Object.defineProperty(frame, 'offsetHeight', {
      get: () => (frame.style.getPropertyValue('frame-sizing') ? 400 : DEFAULT),
    })
    load(frame)
    expect(frame.style.height).toBe('auto')
    handle.destroy()
    expect(frame.getAttribute('style')).toBe('height: 600px;')
  })

  it('stops everything when the host tears down as the frame is answered', () => {
    const { frame, page } = makeFrame({ optedIn: false, style: 'height: 600px' })
    let handle = null
    handle = start(frame, { nativeSizing: true, onStateChange: (state) => state === 'answered' && handle.destroy() })
    page.optedIn = true
    load(frame)
    vi.advanceTimersByTime(5000)
    resized()
    expect(frame.getAttribute('style')).toBe('height: 600px;')
    expect(observers.every((observer) => !observer.live)).toBe(true)
  })
})
