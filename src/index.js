/**
 * The ES module entry point.
 */
import { childProtocol } from './child-protocol.js'
import { createResizer } from './core.js'
import { nativeSizing } from './native-sizing.js'
import { sameOrigin } from './same-origin.js'

export { DEFAULT_MAX_HEIGHT, DEFAULT_TIMEOUT } from './core.js'
export { childProtocol, nativeSizing, sameOrigin }

export const version = __VERSION__

/**
 * Sizes one iframe to its content.
 *
 * @param {HTMLIFrameElement} frame
 * @param {string} origin The only origin whose messages may size the frame.
 * @param {import('./core.js').ResizeOptions} [options]
 * @returns {import('./core.js').ResizeHandle}
 */
export function resize(frame, origin, options = {}) {
  // A same-origin frame is measured by the parent, whatever the option says.
  const sources = options.sources ?? [sameOrigin, options.nativeSizing ? nativeSizing : childProtocol]
  return createResizer(frame, origin, { ...options, sources })
}
