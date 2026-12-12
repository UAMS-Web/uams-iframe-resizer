/**
 * The half of the resizer that runs in the framed page. It measures the page and sends its height to the
 * parent, and only to a parent from an origin it was given.
 */
import { message, read } from './protocol.js'
import { followHeight } from './watch.js'

/**
 * @param {string | null | undefined} list Origins separated by spaces or commas.
 * @returns {string[]} The http and https origins among them. Anything else, `*` included, is left out.
 */
export function parseOrigins(list) {
  const origins = []
  for (const item of (list || '').split(/[\s,]+/)) {
    let url
    try {
      url = new URL(item)
    } catch {
      continue
    }
    // A URL accepts marks such as `,` `;` and `*` in a host name, which no real origin has.
    const named = /^([a-z0-9._-]+|\[[0-9a-f:.]+\])$/.test(url.hostname)
    if (named && (url.protocol === 'https:' || url.protocol === 'http:')) origins.push(url.origin)
  }
  return origins
}

/**
 * @param {Window} win The framed page's window.
 * @param {string[]} origins The parent origins allowed, as `parseOrigins` gives them.
 * @returns {{ bringIntoView: () => void, destroy: () => void }}
 */
export function startChild(win, origins) {
  const doc = win.document
  // A page that is not framed is left alone.
  if (win.parent === win || !origins.length) return { bringIntoView() {}, destroy() {} }

  /** @type {string | null} The origin of the parent that has asked for heights. */
  let parent = null
  /** @type {(() => void) | null} */
  let stop = null
  /** @type {number | undefined} */
  let sent
  let destroyed = false

  /**
   * @param {import('./protocol.js').MessageType} type
   * @param {string} origin The browser drops the message unless the parent is from this origin.
   * @param {{ height?: number }} [fields]
   */
  const post = (type, origin, fields) => win.parent.postMessage(message(type, fields), origin)

  /** @param {number} height */
  function report(height) {
    // Zero means nothing to measure, and the parent keeps what it has.
    if (!parent || !(height > 0) || height === sent) return
    sent = height
    post('height', parent, { height })
  }

  function pause() {
    stop?.()
    stop = null
  }

  /** @param {MessageEvent} event */
  function onMessage(event) {
    if (event.source !== win.parent || !origins.includes(event.origin)) return
    const received = read(event.data)
    if (!received) return
    if (received.type === 'hello') {
      pause()
      parent = event.origin
      // Every hello is answered with a height, changed or not.
      sent = undefined
      stop = followHeight(doc, win, report)
    } else if (received.type === 'bye') {
      pause()
    }
  }

  /**
   * Where the browser says who the parent is, a message is not addressed to an origin it cannot reach,
   * which the browser would log as an error.
   */
  function reachable() {
    const actual = win.location.ancestorOrigins?.[0]
    return actual ? origins.filter((origin) => origin === actual) : origins
  }

  function start() {
    doc.removeEventListener('DOMContentLoaded', start)
    win.addEventListener('message', onMessage)
    for (const origin of reachable()) post('hello', origin)
  }

  // A page still being parsed would be measured short.
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start)
  else start()

  return {
    /** Asks the parent to show the top of the frame. A parent that has not turned that on does nothing. */
    bringIntoView() {
      if (destroyed) return
      for (const origin of parent ? [parent] : reachable()) post('reveal', origin)
    },
    destroy() {
      if (destroyed) return
      destroyed = true
      pause()
      doc.removeEventListener('DOMContentLoaded', start)
      win.removeEventListener('message', onMessage)
      if (parent) post('bye', parent)
      parent = null
    },
  }
}
