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
  const computed = (name) => parseFloat(window.getComputedStyle(frame).getPropertyValue(name)) || 0
  const inner = () => {
    const own = frame.style.getPropertyValue('height')
    page.reads.push({ height: own })
    if (hidden()) return 0
    let height = parseFloat(own) || DEFAULT
    if (own === 'auto') {
      const native = frame.style.getPropertyValue('frame-sizing') === 'content-height' && page.optedIn
      height = Math.min(native ? page.content : DEFAULT, frame.style.maxHeight.endsWith('px') ? parseFloat(frame.style.maxHeight) : Infinity)
    }
    return Math.max(height, parseFloat(frame.style.minHeight) || 0)
  }
  const client = () => (hidden() ? 0 : inner() + computed('padding-top') + computed('padding-bottom'))
  Object.defineProperty(frame, 'offsetWidth', { get: () => (hidden() ? 0 : 400) })
  Object.defineProperty(frame, 'clientHeight', { configurable: true, get: client })
  Object.defineProperty(frame, 'offsetHeight', {
    get: () => (hidden() ? 0 : client() + computed('border-top-width') + computed('border-bottom-width')),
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
    ['max-height: 900px', '300px'],
    ['max-height: 500%', '300px'],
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
  it('puts back the scroll position a shorter frame moved', async () => {
    const { frame, page } = makeFrame({ optedIn: false, style: 'height: 3000px' })
    const wrapper = document.createElement('div')
    document.body.append(wrapper)
    wrapper.append(frame)
    let top = 2000
    Object.defineProperty(wrapper, 'scrollTop', {
      get() {
        // The browser clamps the position when the content shrinks under it.
        if (frame.style.height === 'auto') top = 0
        return top
      },
    })
    wrapper.scrollTo = vi.fn((to) => {
      top = to.top
    })
    Object.defineProperty(frame, 'clientHeight', {
      configurable: true,
      get() {
        void wrapper.scrollTop
        return DEFAULT
      },
    })
    await start(frame)
    expect(page.optedIn).toBe(false)
    expect(wrapper.scrollTo).toHaveBeenCalledWith({ top: 2000, left: 0, behavior: 'instant' })
    expect(top).toBe(2000)
  })

  it.each([
    'height: 600px',
    'height: 600px; border: 2px solid',
    'height: 600px; padding: 8px 0',
    'height: 600px; min-height: 100px',
  ])('takes a page that reports nothing as no answer: %s', async (style) => {
    const hiddenAtStart = makeFrame({ content: 0, style })
    await start(hiddenAtStart.frame)
    expect(isNative(hiddenAtStart.frame)).toBe(false)

    const sized = makeFrame({ style })
    await start(sized.frame)
    expect(isNative(sized.frame)).toBe(true)
    sized.page.content = 0
    await resized()
    expect(isNative(sized.frame)).toBe(false)
    expect(sized.frame.style.height).toBe('600px')
  })

  it('leaves a percentage limit of the host in charge until the page passes maxHeight', async () => {
    const { frame, page } = makeFrame({ content: 200, style: 'max-height: 50%' })
    const handle = await start(frame, { nativeSizing: true, maxHeight: 300 })
    expect(frame.style.maxHeight).toBe('50%')
    page.content = 900
    await resized()
    expect(frame.style.maxHeight).toBe('300px')
    handle.destroy()
    expect(frame.style.maxHeight).toBe('50%')
  })

  it('leaves a margin the host wrote with a custom property', async () => {
    const { frame } = makeFrame({ optedIn: false, style: 'margin: var(--gap) 0' })
    const before = frame.style.cssText
    await start(frame)
    expect(frame.style.cssText).toBe(before)
  })

  it('does its work after the observer has returned', async () => {
    const { frame, page } = makeFrame({ content: DEFAULT })
    await start(frame)
    page.content = 500
    observers.at(-1).callback()
    expect(isNative(frame)).toBe(false)
    await settle()
    expect(isNative(frame)).toBe(true)
  })

  it('does nothing for an observer call that was still waiting at destroy', async () => {
    const { frame, page } = makeFrame({ content: DEFAULT, style: 'height: 600px' })
    const handle = await start(frame)
    page.content = 500
    observers.at(-1).callback()
    handle.destroy()
    await settle()
    expect(isNative(frame)).toBe(false)
  })

  it('keeps one set of retries however often it starts them', async () => {
    const { frame, page } = makeFrame()
    await start(frame, { sources: [nativeSizing], timeout: 100000 })
    const before = vi.getTimerCount()
    for (const content of [0, 400, 0]) {
      page.content = content
      await resized()
    }
    expect(vi.getTimerCount()).toBe(before)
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
