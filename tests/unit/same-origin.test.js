// jsdom runs no layout, so boxes and scroll heights are given by the fixtures. What these tests cover is
// which document is read, and which reading is chosen; the sizes themselves are checked in a browser.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { resize, sameOrigin } from '../../src/index.js'
import { measureHeight } from '../../src/measure.js'
import { followHeight } from '../../src/watch.js'

/** Gives an element the box a browser would have computed. */
function box(element, bottom, height = bottom) {
  element.getBoundingClientRect = () => ({ top: bottom - height, bottom, height, width: 100 })
}

function page(html, { viewport, scrollHeight, root, body }) {
  const doc = document.implementation.createHTMLDocument('page')
  Object.defineProperty(doc, 'defaultView', {
    // The inline style stands for the computed one, which this test DOM does not work out.
    value: { scrollY: 0, getComputedStyle: (element) => element.style },
  })
  doc.body.innerHTML = html
  Object.defineProperty(doc.documentElement, 'clientHeight', { value: viewport })
  Object.defineProperty(doc.documentElement, 'scrollHeight', { value: scrollHeight })
  box(doc.documentElement, root)
  box(doc.body, body)
  for (const element of doc.body.querySelectorAll('[data-bottom]')) box(element, Number(element.dataset.bottom), 10)
  return doc
}

describe('measureHeight', () => {
  const stretched = { viewport: 800, scrollHeight: 800, root: 800, body: 800 }

  it('reads the content, not the boxes stretched to the viewport, so a page can shrink', () => {
    expect(measureHeight(page('<p data-bottom="120">a</p>', stretched))).toBe(120)
  })

  it('counts an element that reaches past its parents, such as an absolutely positioned one', () => {
    const doc = page('<p data-bottom="100">a</p><div style="position: absolute" data-bottom="950">b</div>', stretched)
    expect(measureHeight(doc)).toBe(950)
  })

  it('leaves out fixed elements, hidden elements and what a scrolling box clips', () => {
    const doc = page(
      '<div style="position: fixed" data-bottom="800">footer</div>' +
        '<div style="display: none" data-bottom="3000">off</div>' +
        '<div style="overflow-y: auto" data-bottom="200"><p data-bottom="5000">long list</p></div>',
      stretched,
    )
    expect(measureHeight(doc)).toBe(200)
  })

  it("adds the body's bottom edges below the last content", () => {
    const doc = page('<p data-bottom="100">a</p>', stretched)
    doc.body.setAttribute('style', 'padding-bottom: 12px; margin-bottom: 8px')
    expect(measureHeight(doc)).toBe(120)
  })

  it('counts only the summary of a closed details', () => {
    const closed = '<details data-bottom="20"><summary data-bottom="20">s</summary><div data-bottom="1000">x</div></details>'
    expect(measureHeight(page(closed, stretched))).toBe(20)
    expect(measureHeight(page(closed.replace('<details ', '<details open '), stretched))).toBe(1000)
  })

  it('leaves out what content-visibility hides', () => {
    const doc = page('<div style="content-visibility: hidden" data-bottom="30"><p data-bottom="900">x</p></div>', stretched)
    expect(measureHeight(doc)).toBe(30)
  })

  it('reports nothing for an empty page', () => {
    expect(measureHeight(page('', stretched))).toBe(0)
  })
})

describe('followHeight', () => {
  /** A page whose one element is always 16px taller than the viewport. */
  function runaway() {
    const state = { viewport: 150, extra: 16 }
    const doc = document.implementation.createHTMLDocument('runaway')
    const listeners = {}
    Object.defineProperty(doc, 'defaultView', {
      value: {
        scrollY: 0,
        getComputedStyle: (element) => element.style,
        MutationObserver: class {
          constructor(callback) {
            listeners.mutation = callback
          }
          observe() {}
          disconnect() {}
        },
        addEventListener: (type, fn) => (listeners[type] = fn),
        removeEventListener() {},
      },
    })
    Object.defineProperty(doc.documentElement, 'clientHeight', { get: () => state.viewport })
    doc.body.innerHTML = '<div>a</div>'
    doc.body.firstElementChild.getBoundingClientRect = () => ({ bottom: state.viewport + state.extra, height: 1, width: 1 })
    return { doc, state, listeners }
  }

  it('stops growth that only the frame being resized causes, and resumes when the content changes', () => {
    const { doc, state, listeners } = runaway()
    const heights = []
    // Frames are run by hand: a real one never runs inside the call that asks for it.
    const frames = []
    const scheduler = { requestAnimationFrame: (fn) => frames.push(fn), cancelAnimationFrame() {} }
    const run = () => {
      while (frames.length) frames.shift()()
    }
    const report = (height) => {
      heights.push(height)
      // The frame takes the reported height, and the page hears that its window was resized.
      if (height !== state.viewport && heights.length < 50) {
        state.viewport = height
        listeners.resize?.()
      }
    }
    const stop = followHeight(doc, scheduler, report)
    listeners.resize?.()
    run()
    expect(heights.length).toBeLessThan(8)
    const stopped = heights.length
    // A page that rewrites an attribute on every resize, and any later change, must not restart the climb.
    for (let i = 0; i < 20; i += 1) {
      listeners.mutation()
      run()
    }
    expect(heights.length).toBe(stopped)
    // New content in such a page is followed by a step, and the climb stops again.
    state.extra = 200
    listeners.mutation()
    run()
    expect(heights.length).toBe(stopped + 1)
    // Content that no longer follows the frame is reported again.
    state.extra = -40
    listeners.mutation()
    run()
    expect(heights.length).toBeGreaterThan(stopped)
    stop()
  })

  it('keeps following a page that grows while its frame stays ahead of it', () => {
    const { doc, state, listeners } = runaway()
    state.extra = 0
    const heights = []
    const frames = []
    const scheduler = { requestAnimationFrame: (fn) => frames.push(fn), cancelAnimationFrame() {} }
    let content = 100
    doc.body.firstElementChild.getBoundingClientRect = () => ({ bottom: content, height: 1, width: 1 })
    const run = () => {
      while (frames.length) frames.shift()()
    }
    const stop = followHeight(doc, scheduler, (height) => {
      heights.push(height)
      state.viewport = height
    })
    for (let i = 0; i < 12; i += 1) {
      content += 40
      listeners.mutation()
      run()
      // The browser tells the page its window was resized before the next change arrives.
      listeners.resize?.()
      run()
    }
    expect(heights.at(-1)).toBe(580)
    stop()
  })

  it('ends at most one step short when every frame both resizes and grows the page', () => {
    const { doc, state, listeners } = runaway()
    let content = 100
    doc.body.firstElementChild.getBoundingClientRect = () => ({ bottom: content, height: 1, width: 1 })
    const frames = []
    const scheduler = { requestAnimationFrame: (fn) => frames.push(fn), cancelAnimationFrame() {} }
    const heights = []
    state.viewport = 100
    const stop = followHeight(doc, scheduler, (height) => {
      heights.push(height)
      state.viewport = height
    })
    for (let i = 0; i < 30; i += 1) {
      content += 10
      listeners.mutation()
      while (frames.length) frames.shift()()
      expect(content - heights.at(-1)).toBeLessThanOrEqual(10)
    }
    stop()
  })
})

describe('the same-origin source', () => {
  let handle
  afterEach(() => {
    handle?.destroy()
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  function frameWith(doc) {
    const frame = document.createElement('iframe')
    document.body.append(frame)
    const read = vi.fn(() => doc)
    Object.defineProperty(frame, 'contentDocument', { get: read })
    return { frame, read }
  }

  function loaded(height) {
    const doc = document.implementation.createHTMLDocument('form')
    const listeners = []
    // Every listener and observer the source adds is listed here until it is removed.
    const drop = (name) => listeners.splice(listeners.indexOf(name), 1)
    const view = {
      scrollY: 0,
      getComputedStyle: (element) => window.getComputedStyle(element),
      MutationObserver: class extends window.MutationObserver {
        observe(target, options) {
          listeners.push('MutationObserver')
          super.observe(target, options)
        }
        disconnect() {
          drop('MutationObserver')
          super.disconnect()
        }
      },
      ResizeObserver: class {
        observe() {
          if (!listeners.includes('ResizeObserver')) listeners.push('ResizeObserver')
        }
        disconnect() {
          drop('ResizeObserver')
        }
      },
      addEventListener: (type) => listeners.push(type),
      removeEventListener: (type) => drop(type),
    }
    Object.defineProperty(doc.documentElement, 'clientHeight', { value: 10000 })
    Object.defineProperty(doc.documentElement, 'scrollHeight', { value: 0 })
    const state = { height }
    doc.body.innerHTML = '<p></p>'
    doc.body.firstElementChild.getBoundingClientRect = () => ({ bottom: state.height, height: 10, width: 100 })
    for (const element of [doc.documentElement, doc.body]) {
      element.getBoundingClientRect = () => ({ bottom: state.height, height: state.height, width: 100 })
    }
    // A document's own `location` cannot be replaced, so the source is given a stand-in over the real nodes.
    const stand = {
      location: { href: `${window.location.origin}/form` },
      defaultView: view,
      documentElement: doc.documentElement,
      body: doc.body,
      createElement: (name) => doc.createElement(name),
      createRange: () => doc.createRange(),
      addEventListener: (type, fn, capture) => {
        listeners.push(`document ${type}`)
        doc.addEventListener(type, fn, capture)
      },
      removeEventListener: (type, fn, capture) => {
        drop(`document ${type}`)
        doc.removeEventListener(type, fn, capture)
      },
    }
    return { doc: stand, state, listeners }
  }

  it('sizes a same-origin frame from its document, and again after it changes', async () => {
    const { doc, state, listeners } = loaded(640)
    const { frame } = frameWith(doc)
    handle = resize(frame, window.location.origin)
    expect(handle.state).toBe('answered')
    expect(frame.style.height).toBe('640px')

    state.height = 410
    doc.body.append(doc.createElement('p'))
    await vi.waitFor(() => expect(frame.style.height).toBe('410px'))

    expect(listeners).toEqual(expect.arrayContaining(['MutationObserver', 'ResizeObserver', 'resize', 'document load']))
    handle.destroy()
    expect(listeners).toEqual([])
    state.height = 999
    doc.body.append(doc.createElement('p'))
    await new Promise((done) => setTimeout(done, 50))
    expect(frame.style.height).toBe('')
  })

  it('never reads the document of a cross-origin frame', () => {
    const { frame, read } = frameWith(loaded(640).doc)
    handle = resize(frame, 'https://forms.example.org')
    frame.dispatchEvent(new Event('load'))
    expect(read).not.toHaveBeenCalled()
    expect(handle.state).toBe('pending')
  })

  it('passes over a frame that turns out to be cross-origin', () => {
    const frame = document.createElement('iframe')
    document.body.append(frame)
    Object.defineProperty(frame, 'contentDocument', { get: () => null })
    const next = { name: 'next', attach: vi.fn(() => ({ detach() {} })) }
    handle = resize(frame, window.location.origin, {
      sources: [sameOrigin, next],
    })
    expect(next.attach).toHaveBeenCalled()
  })

  it('passes over the document a frame holds before its page arrives', () => {
    const blank = loaded(150).doc
    blank.location.href = 'about:blank'
    const { frame } = frameWith(blank)
    handle = resize(frame, window.location.origin)
    expect(handle.state).toBe('pending')
    expect(frame.style.height).toBe('')
  })
})
