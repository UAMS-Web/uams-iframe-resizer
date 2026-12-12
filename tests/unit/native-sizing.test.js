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
 * the default when the height is left to the browser, otherwise the height it was given, and nothing while
 * it is hidden. `page.reads` records the styles each time the height is read.
 */
function makeFrame({ content = 400, optedIn = true, style } = {}) {
  const frame = document.createElement('iframe')
  if (style) frame.setAttribute('style', style)
  document.body.append(frame)
  const page = { content, optedIn, reads: [] }
  const hidden = () => frame.style.display === 'none'
  Object.defineProperty(frame, 'offsetWidth', { get: () => (hidden() ? 0 : 400) })
  Object.defineProperty(frame, 'offsetHeight', {
    get() {
      const own = frame.style.getPropertyValue('height')
      page.reads.push({ height: own, margin: frame.style.marginBottom })
      if (hidden()) return 0
      if (own !== 'auto') return parseFloat(own) || DEFAULT
      const native = frame.style.getPropertyValue('frame-sizing') === 'content-height' && page.optedIn
      return Math.min(native ? page.content : DEFAULT, parseFloat(frame.style.maxHeight) || Infinity)
    },
  })
  return { frame, page }
}

/** Gives the frame a window that records what is posted to it, in order. */
function listen(frame) {
  const sent = []
  Object.defineProperty(frame, 'contentWindow', {
    value: { location: { href: FORMS }, postMessage: (data) => sent.push(data.type) },
  })
  return sent
}

/** Lets the first trial, which waits for its own turn, run. */
const settle = () => vi.advanceTimersByTimeAsync(0)

async function start(frame, options = { nativeSizing: true }) {
  const handle = resize(frame, FORMS, options)
  handles.push(handle)
  await settle()
  return handle
}

const from = (frame, type, fields) =>
  window.dispatchEvent(
    new MessageEvent('message', { data: message(type, fields), origin: FORMS, source: frame.contentWindow }),
  )
const load = async (frame) => {
  frame.dispatchEvent(new Event('load'))
  await settle()
}
const resized = async () => {
  observers.filter((observer) => observer.live).forEach((observer) => observer.callback())
  await settle()
}
const isNative = (frame) => frame.style.getPropertyValue('frame-sizing') !== ''

describe('the option and the feature', () => {
  it('changes nothing about a frame when the option is off', async () => {
    const { frame, page } = makeFrame({ style: 'height: 600px' })
    const handle = await start(frame, {})
    await load(frame)
    await vi.advanceTimersByTimeAsync(40000)
    expect(frame.getAttribute('style')).toBe('height: 600px')
    expect(page.reads).toEqual([])
    expect(handle.state).toBe('no-answer')
  })

  it('changes nothing where the browser lacks the property, and still hears the child script', async () => {
    supported = false
    const { frame } = makeFrame({ style: 'height: 600px' })
    const handle = await start(frame)
    await load(frame)
    expect(frame.getAttribute('style')).toBe('height: 600px')
    from(frame, 'height', { height: 320 })
    expect(frame.style.height).toBe('320px')
    expect(handle.state).toBe('answered')
  })

  it('leaves the sizing of an opted-in page to the browser, up to maxHeight', async () => {
    const { frame } = makeFrame({ style: 'height: 600px' })
    const handle = await start(frame, { nativeSizing: true, maxHeight: 300 })
    expect(handle.state).toBe('answered')
    expect(frame.style.height).toBe('auto')
    expect(frame.style.getPropertyValue('frame-sizing')).toBe('content-height')
    expect(frame.style.maxHeight).toBe('300px')
    expect(frame.style.marginBottom).toBe('')
  })

  it.each([
    ['max-height: 100px', '100px'],
    ['max-height: 50%', '50%'],
    ['max-height: 900px', '300px'],
    ['box-sizing: border-box; padding: 10px 0; border: 2px solid', '324px'],
  ])('keeps a limit of the host: %s', async (style, expected) => {
    const { frame } = makeFrame({ style })
    await start(frame, { nativeSizing: true, maxHeight: 300 })
    expect(frame.style.maxHeight).toBe(expected)
  })

  it('takes off everything it set on destroy', async () => {
    const bare = makeFrame().frame
    ;(await start(bare)).destroy()
    expect(bare.hasAttribute('style')).toBe(false)

    const styled = makeFrame({ style: 'height: 600px !important' }).frame
    ;(await start(styled)).destroy()
    expect(styled.getAttribute('style')).toBe('height: 600px !important;')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('leaves a same-origin frame to the source that measures it', async () => {
    const attach = vi.spyOn(sameOrigin, 'attach').mockReturnValue({ detach() {} })
    const { frame } = makeFrame()
    await start(frame)
    expect(attach).toHaveBeenCalled()
    expect(isNative(frame)).toBe(false)
    attach.mockRestore()
  })

  it('is exported as a source a host can list', async () => {
    const { frame } = makeFrame()
    await start(frame, { sources: [nativeSizing] })
    expect(isNative(frame)).toBe(true)
  })
})

describe('the trial', () => {
  it('never lets the host page shorten while the height is left to the browser', async () => {
    const { frame, page } = makeFrame({ optedIn: false, style: 'height: 3000px; margin-bottom: 8px' })
    await start(frame)
    const trials = page.reads.filter((read) => read.height === 'auto')
    expect(trials.length).toBeGreaterThan(0)
    expect(trials.every((read) => read.margin === '3008px')).toBe(true)
    expect(frame.style.marginBottom).toBe('8px')
  })

  it('keeps a frame whose page did not opt in at its starting height and reports no-answer', async () => {
    const { frame } = makeFrame({ optedIn: false, style: 'height: 600px' })
    const handle = await start(frame)
    await load(frame)
    await vi.advanceTimersByTimeAsync(40000)
    expect(frame.getAttribute('style')).toBe('height: 600px;')
    expect(handle.state).toBe('no-answer')
    expect(vi.getTimerCount()).toBe(0)
  })

  it.each([100, 1000, 3000, 10000, 30000])('tries again %sms after attaching', async (delay) => {
    const { frame, page } = makeFrame({ content: DEFAULT, style: 'height: 600px' })
    await start(frame)
    await vi.advanceTimersByTimeAsync(delay - 1)
    page.content = 500
    expect(isNative(frame)).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(isNative(frame)).toBe(true)
  })

  it('waits for a hidden frame, and takes no height of nothing', async () => {
    const { frame, page } = makeFrame({ content: 0, style: 'height: 600px; display: none' })
    await start(frame)
    expect(page.reads).toEqual([])
    frame.style.display = ''
    await resized()
    expect(isNative(frame)).toBe(false)
    page.content = 500
    await resized()
    expect(isNative(frame)).toBe(true)
  })

  it('gives a sized frame its starting height back while its page reports nothing', async () => {
    const { frame, page } = makeFrame({ style: 'height: 600px' })
    await start(frame)
    await vi.advanceTimersByTimeAsync(40000)
    frame.style.display = 'none'
    await resized()
    expect(isNative(frame)).toBe(true)
    frame.style.display = ''
    page.content = 0
    await resized()
    expect(isNative(frame)).toBe(false)
    expect(frame.style.height).toBe('600px')
    page.content = 700
    await vi.advanceTimersByTimeAsync(100)
    expect(isNative(frame)).toBe(true)
  })

  it('keeps sizing a page that comes down to the default height', async () => {
    const { frame, page } = makeFrame({ style: 'height: 600px' })
    await start(frame)
    page.content = DEFAULT
    await resized()
    expect(isNative(frame)).toBe(true)
  })

  it('is made again for each page the frame loads', async () => {
    const { frame, page } = makeFrame({ optedIn: false, style: 'height: 600px' })
    const handle = await start(frame)
    page.optedIn = true
    await load(frame)
    expect(isNative(frame)).toBe(true)
    expect(handle.state).toBe('answered')
    page.optedIn = false
    await load(frame)
    expect(frame.getAttribute('style')).toBe('height: 600px;')
    expect(handle.state).toBe('pending')
  })
})

describe('one source at a time', () => {
  it('gives way to the child script for good', async () => {
    const { frame, page } = makeFrame({ style: 'height: 600px' })
    const handle = await start(frame)
    expect(isNative(frame)).toBe(true)
    from(frame, 'height', { height: 320 })
    expect(isNative(frame)).toBe(false)
    expect(frame.style.height).toBe('320px')
    expect(frame.style.maxHeight).toBe('')
    page.content = 700
    await resized()
    await vi.advanceTimersByTimeAsync(40000)
    expect(isNative(frame)).toBe(false)
    expect(frame.style.height).toBe('320px')
    expect(handle.state).toBe('answered')
  })

  it('lets go when the child script says goodbye', async () => {
    const { frame } = makeFrame({ style: 'height: 600px' })
    await start(frame)
    from(frame, 'bye')
    await vi.advanceTimersByTimeAsync(40000)
    expect(frame.getAttribute('style')).toBe('height: 600px;')
  })

  it('says goodbye to the child script on destroy', async () => {
    const { frame } = makeFrame()
    const sent = listen(frame)
    ;(await start(frame, { sources: [nativeSizing] })).destroy()
    expect(sent).toEqual(['hello', 'bye'])
  })

  it('leaves the child script listening when the host starts again as the frame is answered', async () => {
    const { frame } = makeFrame()
    const sent = listen(frame)
    let again = false
    await start(frame, {
      sources: [nativeSizing],
      onStateChange(state) {
        if (state !== 'answered' || again) return
        again = true
        handles.push(resize(frame, FORMS, { sources: [nativeSizing] }))
      },
    })
    await settle()
    expect(again).toBe(true)
    expect(sent).toEqual(['hello', 'bye', 'hello'])
    expect(isNative(frame)).toBe(true)
  })

  it('takes a height from the last page off before the browser sizes the next', async () => {
    const { frame, page } = makeFrame({ optedIn: false, style: 'height: 600px' })
    const handle = await start(frame)
    from(frame, 'height', { height: 320 })
    page.optedIn = true
    await load(frame)
    expect(frame.style.height).toBe('auto')
    handle.destroy()
    expect(frame.getAttribute('style')).toBe('height: 600px;')
  })

  it('stops everything when the host tears down as the frame is answered', async () => {
    const { frame } = makeFrame({ style: 'height: 600px' })
    let handle = null
    handle = resize(frame, FORMS, { nativeSizing: true, onStateChange: (state) => state === 'answered' && handle.destroy() })
    handles.push(handle)
    await vi.advanceTimersByTimeAsync(40000)
    await resized()
    expect(frame.getAttribute('style')).toBe('height: 600px;')
    expect(observers.every((observer) => !observer.live)).toBe(true)
  })
})
