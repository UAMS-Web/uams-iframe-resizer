/**
 * The child script's entry point, loaded as a classic script by a form's page. It adds one global,
 * `uamsIframeResizeChild`, and nothing else.
 */
import { parseOrigins, startChild } from './child.js'

const NAME = 'uamsIframeResizeChild'
const page = /** @type {Window & Record<string, any>} */ (window)

// A second copy on one page does nothing.
if (!Object.prototype.hasOwnProperty.call(page, NAME)) {
  const script = /** @type {HTMLScriptElement | null} */ (document.currentScript)
  const given = script?.getAttribute('data-parent-origin')
  const origins = parseOrigins(given)
  // Some of what was given may have been left out as not an origin.
  const listed = (given || '').split(/[\s,]+/).filter(Boolean).length
  if ((!origins.length || origins.length < listed) && page.parent !== page) {
    console.warn('uams-iframe-resizer: data-parent-origin must list origins, such as "https://www.example.org"')
  }
  const child = startChild(page, origins)

  const api = Object.freeze({
    version: __VERSION__,
    /** Asks the host page to show the top of the frame, as at a new step of a form. */
    bringIntoView: () => child.bringIntoView(),
    /** Removes every listener and observer, and this global. */
    destroy() {
      child.destroy()
      if (page[NAME] === api) delete page[NAME]
    },
  })
  // Assigned rather than declared, so that it can be deleted.
  page[NAME] = api
}
