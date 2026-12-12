/**
 * Sizes a frame whose page carries the resizer's child script, from the heights that script sends.
 */
import { message, read } from './protocol.js'

/** @type {import('./core.js').SizingSource} */
export const childProtocol = {
  name: 'child-protocol',
  attach({ frame, origin, size, answer }) {
    /** @param {'hello' | 'bye'} type */
    function send(type) {
      const target = frame.contentWindow
      if (!target) return
      try {
        // The empty document a frame holds before its page arrives has this page's origin, and the browser
        // logs an error for a message addressed to another one.
        if (target.location.href === 'about:blank') return
      } catch {
        // A page from another origin refuses the read, and is the one to send to.
      }
      target.postMessage(message(type), origin)
    }

    // A child that started before this is asked for its height. One that starts later says hello itself.
    send('hello')

    return {
      detach: () => send('bye'),
      // The core has already checked the sender's window and origin.
      message(data) {
        const sent = read(data)
        if (!sent) return
        if (sent.type === 'hello') send('hello')
        else if (sent.type === 'height') size(/** @type {number} */ (sent.height))
        // The child was removed, so the height it last sent will not be kept up to date.
        else if (sent.type === 'bye') answer()
      },
    }
  },
}
