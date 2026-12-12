// jsdom runs no layout, so boxes and scroll heights are given by the fixtures. What these tests cover is
// which document is read, and which reading is chosen; the sizes themselves are checked in a browser.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { resize, sameOrigin } from '../../src/index.js'
import { measureHeight } from '../../src/measure.js'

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
  for (const element of doc.body.querySelectorAll('[data-bottom]')) {
    box(element, Number(element.dataset.bottom), Number(element.dataset.height ?? 10))
    element.computedStyleMap = () => new Map([['height', element.style.height || 'auto'], ['min-height', '0px']])
  }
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

  // A 40px footer stuck to the bottom of a 150px frame is drawn over the 400px block before it.
  const block = '<div data-bottom="400" data-height="400">a</div>'
  const footer = (css = 'bottom: 0px', bottom = 150) =>
    `<div style="position: sticky; ${css}" data-bottom="${bottom}" data-height="40">f</div>`

  it('counts a stuck footer at its place after the content before it', () => {
    expect(measureHeight(page(block + footer(), stretched))).toBe(440)
    expect(measureHeight(page(block + footer('bottom: 0px; margin-top: 10px'), stretched))).toBe(450)
  })

  it('leaves a footer that is already in its place where it is', () => {
    expect(measureHeight(page(block + footer('bottom: 0px', 440), stretched))).toBe(440)
  })

  it('places two stacked footers one after the other', () => {
    expect(measureHeight(page(block + footer() + footer(), stretched))).toBe(480)
  })

  it('counts the gap of a column, and leaves a row alone', () => {
    const inside = (css) => `<div style="${css}" data-bottom="400" data-height="400">${block}${footer()}</div>`
    expect(measureHeight(page(inside('display: flex; flex-direction: column; row-gap: 5px'), stretched))).toBe(445)
    expect(measureHeight(page(inside('display: flex; flex-direction: row'), stretched))).toBe(400)
  })

  const before = (css, bottom = 400, height = 400, inner = 'a') =>
    `<div style="${css}" data-bottom="${bottom}" data-height="${height}">${inner}</div>`

  it.each([
    // The last paragraph's margin passes through the wrapper that holds it.
    ['a wrapper', before('', 400, 400, before('margin-bottom: 30px')) + footer(), 470],
    ['a wrapper with a set height', before('height: 400px', 400, 400, before('margin-bottom: 30px')) + footer(), 440],
    ['a float it does not clear', block + before('float: right', 700, 300) + footer('bottom: 0px; clear: left'), 700],
    ['a first, empty block', before('margin: 50px 0px', 50, 0, '') + footer('bottom: 0px', 20), 100],
    ['a padded wrapper', before('padding-bottom: 1px', 400, 400, before('margin-bottom: 30px')) + footer(), 440],
    // `display: contents` leaves its children in the flow of the box around it.
    ['display: contents before', `<div style="display: contents">${block}</div>` + footer(), 440],
    ['display: contents around', block + `<div style="display: contents">${footer()}</div>`, 440],
    ['an empty block', block + before('margin: 50px 0px', 450, 0, '') + footer(), 500],
    ['a shifted block', before('position: relative; top: 100px', 500) + footer(), 500],
    ['a cleared float', before('', 100, 100) + before('float: left', 400, 300) + footer('bottom: 0px; clear: both'), 440],
    ['an inline footer', block + footer('bottom: 0px; display: inline-block'), 400],
  ])('places a footer after %s', (_name, html, height) => {
    expect(measureHeight(page(html, stretched))).toBe(height)
  })

  it('does not place a footer after content outside the flow, or one with an inset', () => {
    const lifted = '<div style="position: absolute" data-bottom="900" data-height="10">x</div>'
    expect(measureHeight(page(block + lifted + footer(), stretched))).toBe(900)
    expect(measureHeight(page(block + footer('bottom: 20px'), stretched))).toBe(400)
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
