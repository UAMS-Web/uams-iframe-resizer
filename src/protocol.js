/**
 * The messages the parent and the child script send each other. The format is the resizer's own, and is
 * described under "Protocol" in the README.
 */

/** Marks a message as this resizer's, so that it is not mistaken for another library's. */
export const NAMESPACE = 'uams-iframe-resizer'

/** Raised when a message changes in a way the other side cannot read. */
export const PROTOCOL_VERSION = 1

/** @typedef {'hello' | 'height' | 'bye' | 'reveal' | 'probe' | 'probed'} MessageType */

/**
 * @param {MessageType} type
 * @param {{ height?: number | null, probe?: boolean, to?: import('./probe.js').ProbeTo }} [fields]
 */
export function message(type, fields) {
  return { ns: NAMESPACE, v: PROTOCOL_VERSION, type, ...fields }
}

/**
 * @param {unknown} data What a `message` event carried.
 * @returns {{ type: unknown, height?: unknown, probe?: unknown, to?: unknown } | null} Null for anything that is not this protocol at this
 *   version.
 */
export function read(data) {
  const sent = /** @type {{ ns?: unknown, v?: unknown, type?: unknown, height?: unknown, probe?: unknown, to?: unknown }} */ (data)
  if (!sent || typeof sent !== 'object') return null
  if (sent.ns !== NAMESPACE || sent.v !== PROTOCOL_VERSION) return null
  return { type: sent.type, height: sent.height, probe: sent.probe, to: sent.to }
}
