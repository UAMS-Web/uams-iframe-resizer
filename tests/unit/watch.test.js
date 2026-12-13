// What the shared watcher observes the size of (UAMS-Web/uams-iframe-resizer#43).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { watchSize } from '../../src/watch.js'

/** A watcher over a document of its own, with the observed elements and the change callback to hand. */
function watching(html) {
  const doc = document.implementation.createHTMLDocument()
  doc.body.innerHTML = html
  const observed = new Set()
  const page = new Set()
  /** @type {(() => void)[]} The page's observer first, then the one over every element. */
  const callbacks = []
  const changed = vi.fn()
  const view = {
    MutationObserver: window.MutationObserver,
    ResizeObserver: class {
      constructor(callback) {
        this.observed = callbacks.push(callback) === 1 ? page : observed
      }
      observe(element) {
        this.observed.add(element)
      }
      unobserve(element) {
        this.observed.delete(element)
      }
      disconnect() {
        this.observed.clear()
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
  return { doc, observed, page, changed, watch, resize: (which) => callbacks[which]() }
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

  it('include the page itself, whose changes are measured at once', () => {
    page = watching('<div></div>')
    expect(page.page).toEqual(new Set([page.doc.documentElement, page.doc.body]))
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

  it('have a change of size reported once it stops, and the page at once', async () => {
    vi.useFakeTimers()
    page = watching('<div></div>')
    page.resize(0)
    vi.advanceTimersByTime(1)
    expect(page.changed).toHaveBeenCalledTimes(1)
    // A transition: an element changes size at every frame, for longer than the wait.
    for (let i = 0; i < 20; i += 1) {
      page.resize(1)
      vi.advanceTimersByTime(16)
    }
    expect(page.changed).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(150)
    expect(page.changed).toHaveBeenCalledTimes(2)
    vi.useRealTimers()
  })

  it('report nothing after stopping, even a change still waiting', async () => {
    page = watching('<div></div>')
    page.resize(1)
    page.watch.stop()
    expect(page.observed.size).toBe(0)
    page.doc.body.append(page.doc.createElement('p'))
    await new Promise((done) => setTimeout(done, 150))
    expect(page.observed.size).toBe(0)
    expect(page.changed).not.toHaveBeenCalled()
  })
})
