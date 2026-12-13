/**
 * Sizes a frame whose page carries the resizer's child script, from the heights that script sends.
 */
import { message, read } from './protocol.js'

/** @type {import('./core.js').SizingSource} */
export const childProtocol = {
  name: 'child-protocol',
  attach({ frame, origin, size, answer, probe }) {
    /**
     * @param {'hello' | 'bye' | 'probed'} type
     * @param {{ height?: number | null, to?: import('./probe.js').ProbeTo }} [fields]
     */
    function send(type, fields) {
      const target = frame.contentWindow
      if (!target) return
      try {
        // The empty document a frame holds before its page arrives has this page's origin, and the browser
        // logs an error for a message addressed to another one.
        if (target.location.href === 'about:blank') return
      } catch {
        // A page from another origin refuses the read, and is the one to send to.
      }
      // The parent's greeting says that it can change the frame's height for a measurement.
      target.postMessage(message(type, type === 'hello' ? { probe: true } : fields), origin)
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
        else if (sent.type === 'probe') {
          if (sent.to === 'taller' || sent.to === 'start' || sent.to === 'back') {
            // Which change this answers, so that a late answer is not taken for a later one's.
            send('probed', { to: sent.to, height: probe(sent.to) })
          }
        }
        // The child was removed, so the height it last sent will not be kept up to date.
        else if (sent.type === 'bye') answer()
      },
    }
  },
}
