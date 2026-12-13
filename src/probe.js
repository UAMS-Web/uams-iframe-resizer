/**
 * Changes a frame's height for a moment, so that whoever measures the framed page can tell a page that grows
 * with its frame from one that has grown for its own reasons.
 */
import { holdScrolls } from './scroll.js'

/** How much taller the frame is made to see whether the content follows, in CSS pixels. */
export const PROBE_BY = 100

/** A frame is put back after this long, in milliseconds, in case nothing asks for it. */
export const PROBE_LIMIT = 2000

/**
 * `taller` is `PROBE_BY` more than the frame has now, `start` the height it had before the resizer
 * touched it, and `back` what it had before the probe.
 *
 * @typedef {'taller' | 'start' | 'back'} ProbeTo
 */

/**
 * @param {HTMLIFrameElement} frame
 * @param {{ value: string, priority: string }} starting The frame's own inline height.
 * @param {() => number} extra What the frame's height holds besides its content.
 * @param {number} maxHeight The tallest content height the frame may be given, which a probe keeps within.
 */
export function createProbe(frame, starting, extra, maxHeight) {
  const view = /** @type {Window} */ (frame.ownerDocument.defaultView)
  /** @type {{ css: string, hadStyle: boolean, height: number, scrolls: ReturnType<typeof holdScrolls> } | null} */
  let held = null
  /** @type {number | undefined} */
  let timer

  /** The height inside the frame's padding and border, which is what its page is given. */
  function contentHeight() {
    const style = view.getComputedStyle(frame)
    return frame.clientHeight - (parseFloat(style.paddingTop) || 0) - (parseFloat(style.paddingBottom) || 0)
  }

  function end() {
    if (!held) return
    const { css, hadStyle, scrolls } = held
    held = null
    view.clearTimeout(timer)
    scrolls.note()
    // The whole text, so that shorthands holding custom properties survive. It is settled with transitions
    // still off, so that putting the height back does not animate.
    frame.style.cssText = css
    frame.style.setProperty('transition', 'none', 'important')
    void frame.clientHeight
    frame.style.cssText = css
    if (!hadStyle) frame.removeAttribute('style')
    scrolls.restore()
  }

  return {
    end,
    /**
     * @param {ProbeTo} to
     * @returns {number} The content height the frame has now.
     */
    to(to) {
      if (to === 'back') {
        end()
        return contentHeight()
      }
      // Set once for a probe: asking again adds no height and no time, so a page cannot keep a frame tall.
      if (!held) {
        held = {
          css: frame.style.cssText,
          hadStyle: frame.hasAttribute('style'),
          height: contentHeight(),
          scrolls: holdScrolls(frame),
        }
        timer = view.setTimeout(end, PROBE_LIMIT)
      }
      held.scrolls.note()
      const taller = to === 'taller' ? Math.min(held.height + PROBE_BY, Math.max(held.height, maxHeight)) + extra() : 0
      frame.style.setProperty('transition', 'none', 'important')
      if (taller) frame.style.setProperty('height', `${taller}px`)
      else if (starting.value) frame.style.setProperty('height', starting.value, starting.priority)
      else frame.style.removeProperty('height')
      const height = contentHeight()
      held.scrolls.restore()
      return height
    },
  }
}
