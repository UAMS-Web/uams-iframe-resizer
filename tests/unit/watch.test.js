// What the shared watcher observes the size of (UAMS-Web/uams-iframe-resizer#43).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { watchSize } from '../../src/watch.js'

/** A watcher over a document of its own, with the observed elements and the change callback to hand. */
function watching(html) {
  const doc = document.implementation.createHTMLDocument()
  doc.body.innerHTML = html
  const observed = new Set()
  let resized
  const changed = vi.fn()
  const view = {
    MutationObserver: window.MutationObserver,
    ResizeObserver: class {
      constructor(callback) {
        resized = callback
      }
      observe(element) {
        observed.add(element)
      }
      unobserve(element) {
        observed.delete(element)
      }
      disconnect() {
        observed.clear()
      }
    },
    addEventListener() {},
    removeEventListener() {},
  }
  Object.defineProperty(doc, 'defaultView', { value: view })
  const scheduler = {
    requestAnimationFrame: (callback) => setTimeout(callback, 0),
    cancelAnimationFrame: clearTimeout,
    setTimeout: (callback, ms) => setTimeout(callback, ms),
    clearTimeout,
  }
  const watch = watchSize(doc, scheduler, changed)
  return { doc, observed, changed, watch, resize: () => resized() }
}
const turn = () => new Promise((done) => setTimeout(done, 5))
const everything = (doc) => new Set([doc.documentElement, ...doc.documentElement.getElementsByTagName('*')])

describe('the elements whose size is watched', () => {
  let page
  afterEach(() => page?.watch.stop())

  it('are all of the page', () => {
    page = watching('<div><p><span>x</span></p></div><div id="host"></div>')
    expect(page.observed).toEqual(everything(page.doc))
  })

  it('take in what is added later, with what is inside it', async () => {
    page = watching('<div></div>')
    const added = page.doc.createElement('section')
    added.innerHTML = '<ul><li></li></ul>'
    page.doc.body.firstElementChild.append(added)
    await turn()
    expect(page.observed).toEqual(everything(page.doc))
  })

  it('leave out what is removed', async () => {
    page = watching('<div><p><span></span></p></div><i></i>')
    page.doc.querySelector('div').remove()
    await turn()
    expect(page.observed).toEqual(everything(page.doc))
  })

  it('keep what is only moved', async () => {
    page = watching('<div id="a"><p></p></div><div id="b"></div>')
    const moved = page.doc.querySelector('p')
    page.doc.getElementById('b').append(moved)
    await turn()
    expect(page.observed.has(moved)).toBe(true)
  })

  it('report a change of size, and nothing after stopping', async () => {
    page = watching('<div></div>')
    page.resize()
    await turn()
    expect(page.changed).toHaveBeenCalledTimes(1)
    page.watch.stop()
    expect(page.observed.size).toBe(0)
    page.doc.body.append(page.doc.createElement('p'))
    await turn()
    expect(page.observed.size).toBe(0)
    expect(page.changed).toHaveBeenCalledTimes(1)
  })
})
