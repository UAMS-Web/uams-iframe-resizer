/**
 * The classic-script entry point: it adds one global, `uamsIframeResize`, and nothing else.
 */
import { resize, version } from './index.js'

export default Object.assign(resize, { version })
