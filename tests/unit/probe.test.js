// A page that grows with its frame (UAMS-Web/uams-iframe-resizer#36). The content walk is replaced by a
// formula of the frame's height, which is what a layout would give; real layouts are measured by the harness.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { startChild } from '../../src/child.js'
import { childProtocol, resize } from '../../src/index.js'
import { PROBE_LIMIT } from '../../src/probe.js'
import { message } from '../../src/protocol.js'
import { followHeight } from '../../src/watch.js'

const layout = vi.hoisted(() => ({ height: () => 0 }))
vi.mock('../../src/measure.js', () => ({ measureHeight: () => layout.height() }))

const HOST = 'https://www.example.org'
const FORMS = 'https://forms.example.org'
const turn = () => new Promise((done) => setTimeout(done, 5))

/** A framed page in a frame that starts 150px tall, sized by whatever it reports. */
function framed(content, { probing = true } = {}) {
  const listeners = {}
  const view = {
    innerHeight: 150,
    MutationObserver: class {
      observe() {}
      disconnect() {}
    },
    addEventListener: (type, fn) => (listeners[type] = fn),
    removeEventListener: (type) => delete listeners[type],
  }
  const doc = {
    defaultView: view,
    documentElement: { scrollWidth: 0, clientWidth: 0 },
    body: {},
    addEventListener() {},
    removeEventListener() {},
  }
  const scheduler = {
    requestAnimationFrame: (callback) => setTimeout(callback, 0),
    cancelAnimationFrame: clearTimeout,
    setTimeout: (callback, ms) => setTimeout(callback, ms),
    clearTimeout,
  }
  layout.height = () => content(view.innerHeight)

  const reports = []
  const probes = []
  let kept = 0
  const resizeTo = (height) => {
    if (view.innerHeight === height) return
    view.innerHeight = height
    queueMicrotask(() => listeners.resize?.())
  }
  const probe = async (to) => {
    probes.push(to)
    if (to === 'taller') {
      kept = view.innerHeight
      view.innerHeight += 100
    } else if (to === 'start') view.innerHeight = 150
    else view.innerHeight = kept
    return true
  }
  const stop = followHeight(
    doc,
    scheduler,
    (height) => {
      if (height === reports.at(-1)) return
      reports.push(height)
      // A frame stops growing somewhere, so that a climb ends.
      setTimeout(() => resizeTo(Math.min(height, 3000)), 1)
    },
    probing ? probe : undefined,
  )
  return {
    view,
    reports,
    probes,
    stop,
    async settle() {
      for (let i = 0; i < 40; i += 1) await turn()
    },
    async change(next) {
      content = next
      listeners.resize()
      await this.settle()
    },
  }
}

const wrapper = (extra = 0) => (frame) => Math.max(frame, 384) + 16 + extra

describe('a page that grows with its frame', () => {
  let page
  afterEach(() => page?.stop())

  it('settles at what it needs, and then stays', async () => {
    page = framed(wrapper())
    await page.settle()
    expect(page.view.innerHeight).toBe(400)
    expect(page.reports).toEqual([400])
    expect(page.probes).toEqual(['taller', 'start', 'back'])
  })

  it('climbs without the probe, as it did before', async () => {
    page = framed(wrapper(), { probing: false })
    await page.settle()
    expect(page.view.innerHeight).toBeGreaterThan(500)
  })

  it('follows content added to it, and content taken away', async () => {
    page = framed(wrapper())
    await page.settle()
    await page.change(wrapper(300))
    expect(page.view.innerHeight).toBe(700)
    await page.change(wrapper())
    expect(page.view.innerHeight).toBe(400)
  })

  it.each([
    ['a page of its own height', () => 400, () => 460],
    ['a page at least as tall as its frame', (frame) => Math.max(400, frame), (frame) => Math.max(460, frame)],
  ])('is never probed: %s', async (_, before, after) => {
    page = framed(before)
    await page.settle()
    await page.change(after)
    expect(page.view.innerHeight).toBe(460)
    expect(page.probes).toEqual([])
  })

  it('does not move the frame of a page that only grew again as it was sized', async () => {
    let asked = false
    page = framed((frame) => {
      if (frame === 400 && !asked) asked = true
      return asked ? 460 : 400
    })
    await page.settle()
    expect(page.view.innerHeight).toBe(460)
    expect(page.probes).toEqual(['taller', 'back'])
  })

  it('leaves a page that follows only in part to converge', async () => {
    page = framed((frame) => 200 + Math.floor(frame / 2))
    await page.settle()
    expect(page.view.innerHeight).toBeGreaterThanOrEqual(398)
    expect(page.probes).not.toContain('start')
  })
})

describe('an older script on one side', () => {
  let child, handle
  afterEach(() => {
    child?.destroy()
    handle?.destroy()
    document.body.innerHTML = ''
    vi.useRealTimers()
  })

  it('a child whose parent does not say it can probe never asks', async () => {
    const sent = []
    const listeners = {}
    const parent = { postMessage: (data) => sent.push(data) }
    const view = {
      innerHeight: 150,
      scrollY: 0,
      location: {},
      parent,
      MutationObserver: class {
        observe() {}
        disconnect() {}
      },
      requestAnimationFrame: (callback) => setTimeout(callback, 0),
      cancelAnimationFrame: clearTimeout,
      setTimeout: (callback, ms) => setTimeout(callback, ms),
      clearTimeout,
      addEventListener: (type, fn) => (listeners[type] = fn),
      removeEventListener() {},
    }
    view.document = {
      defaultView: view,
      readyState: 'complete',
      documentElement: { scrollWidth: 0, clientWidth: 0 },
      body: {},
      addEventListener() {},
      removeEventListener() {},
    }
    layout.height = () => wrapper()(view.innerHeight)
    child = startChild(view, [HOST])
    listeners.message({ data: message('hello'), origin: HOST, source: parent })
    view.innerHeight = 400
    listeners.resize()
    await turn()
    expect(sent.filter((each) => each.type === 'height').map((each) => each.height)).toEqual([400, 416])
    expect(sent.map((each) => each.type)).not.toContain('probe')
  })

  function crossFrame() {
    const frame = document.createElement('iframe')
    document.body.append(frame)
    const sent = []
    const inner = {
      postMessage: (data) => sent.push(data),
      get location() {
        throw new DOMException('cross-origin', 'SecurityError')
      },
    }
    Object.defineProperty(frame, 'contentWindow', { get: () => inner })
    Object.defineProperty(frame, 'clientHeight', { get: () => parseFloat(frame.style.height) || 150 })
    const receive = (data) => {
      const event = new MessageEvent('message', { data, origin: FORMS })
      Object.defineProperty(event, 'source', { value: inner })
      window.dispatchEvent(event)
    }
    return { frame, sent, receive }
  }

  it('a parent changes nothing for a child that never asks', () => {
    const { frame, receive } = crossFrame()
    handle = resize(frame, FORMS, { sources: [childProtocol] })
    receive(message('height', { height: 400 }))
    expect(frame.getAttribute('style')).toBe('height: 400px;')
  })

  it('makes the frame taller, then at its start, then as it was', () => {
    const { frame, sent, receive } = crossFrame()
    frame.setAttribute('style', 'width: 90%')
    handle = resize(frame, FORMS, { sources: [childProtocol] })
    receive(message('height', { height: 400 }))
    const before = frame.style.cssText
    receive(message('probe', { to: 'taller' }))
    expect(frame.style.height).toBe('500px')
    receive(message('probe', { to: 'start' }))
    expect(frame.style.height).toBe('')
    receive(message('probe', { to: 'back' }))
    expect(frame.style.cssText).toBe(before)
    expect(sent.filter((each) => each.type === 'probed').map((each) => each.height)).toEqual([500, 150, 400])
  })

  it('puts the frame back by itself when the child stops asking, and on a new height', () => {
    vi.useFakeTimers()
    const { frame, receive } = crossFrame()
    handle = resize(frame, FORMS, { sources: [childProtocol] })
    receive(message('height', { height: 400 }))
    receive(message('probe', { to: 'taller' }))
    vi.advanceTimersByTime(PROBE_LIMIT)
    expect(frame.style.height).toBe('400px')
    receive(message('probe', { to: 'taller' }))
    receive(message('height', { height: 620 }))
    expect(frame.style.height).toBe('620px')
    expect(frame.style.transition).toBe('')
  })

  it('ignores a probe it does not know', () => {
    const { frame, sent, receive } = crossFrame()
    handle = resize(frame, FORMS, { sources: [childProtocol] })
    receive(message('probe', { to: 'smaller' }))
    expect(frame.getAttribute('style')).toBe(null)
    expect(sent.map((each) => each.type)).toEqual(['hello'])
  })
})
