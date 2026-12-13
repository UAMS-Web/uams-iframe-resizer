// A page that grows with its frame (UAMS-Web/uams-iframe-resizer#36). The content walk is replaced by a
// formula of the frame's height, which is what a layout would give; real layouts are measured by the harness.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { startChild } from '../../src/child.js'
import { childProtocol, resize } from '../../src/index.js'
import { PROBE_LIMIT } from '../../src/probe.js'
import { holdScrolls } from '../../src/scroll.js'
import { message } from '../../src/protocol.js'
import { followHeight } from '../../src/watch.js'

const layout = vi.hoisted(() => ({ height: () => 0, bottom: () => 0 }))
vi.mock('../../src/measure.js', () => ({
  measureHeight: (doc, seen = {}) => {
    seen.bottom = layout.bottom()
    return layout.height()
  },
}))

const HOST = 'https://www.example.org'
const FORMS = 'https://forms.example.org'
const turn = () => new Promise((done) => setTimeout(done, 5))

/** A framed page in a frame that starts 150px tall, sized by whatever it reports. */
function framed(content, { probing = true, max = 3000, startFails = 0, delay = 1 } = {}) {
  let failures = startFails
  const listeners = {}
  /** @type {() => void} Tells the watcher that the page's nodes have changed. */
  let mutate = () => {}
  /** @type {((to?: string) => void) | undefined} */
  let hook
  const view = {
    innerHeight: 150,
    MutationObserver: class {
      constructor(callback) {
        mutate = () => callback([])
      }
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
  // How low the content itself reaches, for a page that says.
  layout.bottom = () => (typeof content.bottom === 'function' ? content.bottom(view.innerHeight) : (content.bottom ?? 0))

  const reports = []
  const probes = []
  /** @type {number | undefined} */
  let kept
  const resizeTo = (height) => {
    if (view.innerHeight === height) return
    hook?.()
    view.innerHeight = height
    queueMicrotask(() => listeners.resize?.())
  }
  const probe = async (to) => {
    probes.push(to)
    hook?.(to)
    // As the parent does: the height to go back to is the one the frame had when the probe began.
    if (to === 'back') {
      view.innerHeight = kept ?? view.innerHeight
      kept = undefined
      return true
    }
    kept ??= view.innerHeight
    if (to === 'taller') view.innerHeight = kept + 100
    else if (failures > 0) {
      failures -= 1
      return false
    } else view.innerHeight = 150
    return true
  }
  const stop = followHeight(
    doc,
    scheduler,
    (height) => {
      if (height === reports.at(-1)) return
      reports.push(height)
      // A frame stops growing somewhere, so that a climb ends.
      setTimeout(() => resizeTo(Math.min(height, max)), delay)
    },
    probing ? probe : undefined,
  )
  return {
    view,
    reports,
    probes,
    stop,
    failNext: (times) => (failures = times),
    /** Runs `fn` at each probe step, with its name, and before the frame takes a height, with none. */
    during: (fn) => (hook = fn),
    /** Changes the page's content without any event but a change of its nodes. */
    edit(next) {
      content = next
      mutate()
    },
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

/** Content of a height of its own inside a wrapper as tall as the frame, with a margin around it. */
function inside(height, margin) {
  // As a browser lays it out: the wrapper is as tall as the frame, and the margin adds to that.
  const content = (frame) => Math.max(frame, height) + 2 * margin
  content.bottom = height + margin
  return content
}

describe('content that shrinks inside a wrapper as tall as the frame (#40)', () => {
  let page
  afterEach(() => page?.stop())

  it.each([0, 8])('is followed, with a margin of %i around the wrapper', async (margin) => {
    page = framed(inside(700, margin))
    await page.settle()
    expect(page.view.innerHeight).toBe(700 + 2 * margin)
    await page.change(inside(200, margin))
    expect(page.view.innerHeight).toBe(200 + 2 * margin)
    await page.change(inside(500, margin))
    expect(page.view.innerHeight).toBe(500 + 2 * margin)
  })

  it('does not send back the old height while the frame has yet to change, as from another origin', async () => {
    page = framed(inside(700, 0), { delay: 15 })
    await page.settle()
    await page.change(inside(200, 0))
    await page.settle()
    expect(page.view.innerHeight).toBe(200)
    expect(page.reports).toEqual([700, 200])
  })

  it('leaves the frame of a page that does not follow it, whose content moved up', async () => {
    const own = (bottom) => Object.assign(() => 600, { bottom })
    page = framed(own(590))
    await page.settle()
    await page.change(own(400))
    expect(page.view.innerHeight).toBe(600)
    expect(page.reports).toEqual([600])
    expect(page.probes).toEqual(['taller', 'back'])
  })

  it('probes a page that does not follow its frame once, however its content moves about', async () => {
    const own = (bottom) => Object.assign(() => 600, { bottom })
    page = framed(own(590))
    await page.settle()
    for (const bottom of [400, 590, 300, 590, 200]) await page.change(own(bottom))
    expect(page.probes).toEqual(['taller', 'back'])
  })

  it('does not probe a following page again for content that only moves about', async () => {
    const carousel = (bottom) => Object.assign(inside(700, 0), { bottom })
    page = framed(carousel(700))
    await page.settle()
    await page.change(carousel(650))
    const probed = page.probes.length
    for (const bottom of [700, 650, 700, 650]) await page.change(carousel(bottom))
    expect(page.probes).toHaveLength(probed)
    // A real shrink still reaches higher than that.
    await page.change(inside(200, 0))
    expect(page.view.innerHeight).toBe(200)
  })

  it('follows a shrink in a frame that was held at its tallest', async () => {
    page = framed(inside(700, 0), { max: 600 })
    await page.settle()
    await page.change(inside(200, 0))
    expect(page.view.innerHeight).toBe(200)
  })

  it('does not keep probing a page held at its tallest for content that only moves about', async () => {
    const carousel = (bottom) => Object.assign(inside(700, 8), { bottom })
    // Seen to follow its frame while it still fit, and then grown past the frame's limit.
    page = framed(inside(400, 8), { max: 600 })
    await page.settle()
    await page.change(carousel(708))
    expect(page.view.innerHeight).toBe(600)
    await page.change(carousel(650))
    const probed = page.probes.length
    for (const bottom of [708, 650, 708, 650]) await page.change(carousel(bottom))
    expect(page.probes).toHaveLength(probed)
  })

  it('takes content moved by a shorter frame for no change of its own', async () => {
    // Something empty that hangs from the bottom of the frame.
    const hanging = (extra) => Object.assign(wrapper(extra), { bottom: (frame) => frame - 8 })
    page = framed(hanging(0))
    await page.settle()
    await page.change(hanging(300))
    const probed = page.probes.length
    await page.change(hanging(0))
    // Anything on the page that asks for one more measurement once the frame has arrived.
    await page.change(hanging(0))
    expect(page.view.innerHeight).toBe(400)
    expect(page.probes.slice(probed)).toEqual(['start', 'back'])
  })

  it('tries a shrink again when it could not be measured', async () => {
    page = framed(inside(700, 8))
    await page.settle()
    page.failNext(1)
    await page.change(inside(200, 8))
    expect(page.view.innerHeight).toBe(216)
  })

  it('does not probe a page whose content stays where it is', async () => {
    const own = () => Object.assign(() => 600, { bottom: 590 })
    page = framed(own())
    await page.settle()
    await page.change(own())
    expect(page.probes).toEqual([])
  })
})

describe('changes that land while a height is being found or is on its way (#42)', () => {
  let page
  afterEach(() => page?.stop())

  it('does not take a page that grew as its frame was made taller for one that follows it', async () => {
    // A page with a height of its own, which gets taller at two unlucky moments.
    const own = (height) => () => height
    page = framed(own(300))
    let first = true
    page.during((to) => {
      if (to === undefined && first) page.edit(own(380))
      if (to === 'taller') {
        first = false
        page.edit(own(500))
      }
    })
    await page.settle()
    expect(page.view.innerHeight).toBe(500)
    page.during(undefined)
    const probed = page.probes.length
    await page.change(own(800))
    await page.change(own(600))
    expect(page.view.innerHeight).toBe(600)
    expect(page.probes.slice(probed)).not.toContain('start')
  })

  it('probes again when content grew while a probed height was on its way', async () => {
    page = framed(wrapper(), { delay: 15 })
    await page.settle()
    let once = true
    page.during((to) => {
      if (to === undefined && once) {
        once = false
        page.edit(wrapper(500))
      }
    })
    await page.change(wrapper(300))
    await page.settle()
    expect(page.view.innerHeight).toBe(900)
  })
})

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

  it('comes down again from a frame held at its tallest', async () => {
    page = framed(wrapper(), { max: 600 })
    await page.settle()
    await page.change(wrapper(300))
    expect(page.view.innerHeight).toBe(600)
    await page.change(wrapper())
    expect(page.view.innerHeight).toBe(400)
  })

  it('gives up on a height it cannot measure, and does not keep trying', async () => {
    page = framed(wrapper(), { startFails: Infinity })
    await page.settle()
    expect(page.probes.filter((to) => to === 'start')).toHaveLength(3)
    expect(page.view.innerHeight).toBe(400)
  })

  it('tries again for a height it could not measure once', async () => {
    page = framed(wrapper())
    await page.settle()
    page.failNext(1)
    await page.change(wrapper(300))
    expect(page.view.innerHeight).toBe(700)
  })

  it('tells a page within a probe of its tallest frame', async () => {
    page = framed(wrapper(), { max: 450 })
    await page.settle()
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

  it('adds no more height for a child that keeps asking', () => {
    vi.useFakeTimers()
    const { frame, receive } = crossFrame()
    handle = resize(frame, FORMS, { sources: [childProtocol] })
    receive(message('height', { height: 400 }))
    for (let i = 0; i < 5; i += 1) {
      receive(message('probe', { to: 'taller' }))
      vi.advanceTimersByTime(PROBE_LIMIT / 4)
      expect(parseFloat(frame.style.height)).toBeLessThanOrEqual(600)
    }
    // Asking again adds no time either: the frame was put back once on the way.
    expect(frame.style.height).toBe('500px')
    vi.advanceTimersByTime(PROBE_LIMIT)
    expect(frame.style.height).toBe('400px')
  })

  it('takes an answer only for what it asked', async () => {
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
    const receive = (data) => listeners.message({ data, origin: HOST, source: parent })
    child = startChild(view, [HOST])
    receive(message('hello', { probe: true }))
    view.innerHeight = 400
    listeners.resize()
    await turn()
    const asked = () => sent.filter((each) => each.type === 'probe').map((each) => each.to)
    expect(asked()).toEqual(['taller'])
    // A late answer to an earlier request.
    receive({ ...message('probed', { height: 400 }), to: 'back' })
    await turn()
    expect(asked()).toEqual(['taller'])
    view.innerHeight = 500
    receive({ ...message('probed', { height: 500 }), to: 'taller' })
    await turn()
    expect(asked()).toEqual(['taller', 'start'])
  })

  it('makes a frame near maxHeight the whole step taller, for the measurement only', () => {
    const { frame, receive } = crossFrame()
    handle = resize(frame, FORMS, { sources: [childProtocol], maxHeight: 450 })
    receive(message('height', { height: 400 }))
    receive(message('probe', { to: 'taller' }))
    expect(frame.style.height).toBe('500px')
    receive(message('probe', { to: 'back' }))
    expect(frame.style.height).toBe('400px')
  })

  it('ignores a probe it does not know', () => {
    const { frame, sent, receive } = crossFrame()
    handle = resize(frame, FORMS, { sources: [childProtocol] })
    receive(message('probe', { to: 'smaller' }))
    expect(frame.getAttribute('style')).toBe(null)
    expect(sent.map((each) => each.type)).toEqual(['hello'])
  })
})

describe('the scroll positions around a probed frame', () => {
  /** An element with a scroll position, and one child to hold. */
  function scroller(top) {
    const outer = document.createElement('div')
    const inner = document.createElement('iframe')
    outer.append(inner)
    document.body.append(outer)
    outer.scrollTo = ({ top, left }) => Object.assign(outer, { scrollTop: top, scrollLeft: left })
    Object.defineProperty(outer, 'scrollTop', { value: top, writable: true })
    Object.defineProperty(outer, 'scrollLeft', { value: 0, writable: true })
    return { outer, inner }
  }
  afterEach(() => (document.body.innerHTML = ''))

  it('puts back what a shorter frame moved, once there is room again', () => {
    const { outer, inner } = scroller(700)
    const held = holdScrolls(inner)
    held.note()
    outer.scrollTop = 200
    // Still too short: putting it back does not take.
    const scrollTo = outer.scrollTo
    outer.scrollTo = () => {}
    held.restore()
    outer.scrollTo = scrollTo
    held.note()
    held.restore()
    expect(outer.scrollTop).toBe(700)
  })

  it('keeps where the visitor scrolled during the probe', () => {
    const { outer, inner } = scroller(0)
    const held = holdScrolls(inner)
    held.note()
    held.restore()
    outer.scrollTop = 300
    held.note()
    held.restore()
    expect(outer.scrollTop).toBe(300)
  })
})
