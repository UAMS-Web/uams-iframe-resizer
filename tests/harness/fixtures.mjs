// The form pages the harness frames. Every page is built from fixed pixel heights, so the height it needs
// is known from its markup and not read back through the code under test. `needed` is the smallest frame height
// at which the whole page fits.

const page = ({ head = '', style = '', body }) =>
  `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0}button{display:block;height:20px}` +
  `${style}</style>${head}</head><body>${body}</body></html>`

const block = (height, extra = '', id = '') =>
  `<div${id ? ` id="${id}"` : ''} style="height:${height}px;${extra}"></div>`

/**
 * The layouts that can defeat a simple height reading. `needed` is the content height in CSS pixels, and
 * `viewport` marks a page whose own size depends on the frame's.
 */
export const LAYOUTS = {
  plain: { needed: 400, body: block(400) },
  'body-height-100': { needed: 400, style: 'html,body{height:100%}', body: block(400) },
  absolute: { needed: 700, body: `${block(100)}${block(100, 'position:absolute;top:600px;width:10px')}` },
  floated: { needed: 500, body: block(500, 'float:left;width:10px') },
  'fixed-footer': { needed: 400, body: `${block(400)}${block(50, 'position:fixed;bottom:0;width:100%')}` },
  'sticky-footer': { needed: 440, body: `${block(400)}${block(40, 'position:sticky;bottom:0')}` },
  // The body is as tall as the frame, so a reading that takes the frame's height climbs here.
  'sticky-footer-full-height': {
    needed: 356,
    style: 'html,body{height:100%}body{margin:8px}',
    body: `${block(300)}${block(40, 'position:sticky;bottom:0')}`,
  },
  'collapsing-margins': { needed: 180, body: block(100, 'margin:40px 0') },
  'late-image': { needed: 500, body: `${block(100)}<img src="/late.svg" style="display:block" alt="">` },
  zoomed: { needed: 600, style: 'html{zoom:1.5}', body: block(400) },
  'closed-details': {
    needed: 20,
    body: `<details><summary style="height:20px;overflow:hidden">s</summary>${block(900)}</details>`,
  },
  'viewport-min-height': { needed: 400, viewport: true, body: block(400, 'min-height:100vh') },
  'viewport-wrapper': {
    needed: 400,
    viewport: true,
    style: 'html,body{height:100%}body{margin:8px}',
    body: `<div style="height:100%;min-height:384px"></div>`,
  },
  // Its height is always 16px more than the frame's, so no height fits it. It asks for a native resize
  // after each change, as a page that cooperates would.
  'viewport-handler': {
    needed: null,
    viewport: true,
    body:
      block(400, '', 'w') +
      `<script>addEventListener('resize',()=>setTimeout(()=>{w.style.height=Math.max(400,innerHeight+16)+'px';` +
      `if('requestResize' in window)window.requestResize()},100))</script>`,
  },
}

/** An ordinary page that grows in equal steps for its own reasons: ten 60px rows, one every 200ms. */
const STEADY = {
  needed: 700,
  body:
    block(100, '', 'rows') +
    `<script>let n=0;const t=setInterval(()=>{const d=document.createElement('div');d.style.height='60px';` +
    `document.body.append(d);if(++n===10)clearInterval(t)},200)</script>`,
}

/** A page of about twenty thousand elements, kept under the resizer's default `maxHeight` of 20000px. */
function large() {
  const rows = []
  for (let i = 0; i < 5000; i += 1) {
    rows.push(`<div style="height:3px;overflow:hidden"><span><b><i>${i}</i></b></span></div>`)
  }
  return { needed: 15000, body: rows.join('') }
}

/** The heights of the two steps of a multi-step form. */
export const STEPS = { one: 320, two: 760 }

const stepHtml = (step, action) =>
  `<div style="height:${STEPS[step] - 20}px"></div><button id="${action}">${action}</button>`

/**
 * The script every harness form runs. The parent tells it what to do by message, which works across
 * origins, and it asks for a native resize after each change when the run says so.
 */
const driver = (requestResize, mode) => `<script>
addEventListener('message', (event) => {
  const act = event.data && event.data.harness
  if (!act) return
  if (act === 'ping') return parent.postMessage({ alive: true }, '*')
  const byId = (id) => document.getElementById(id)
  if (act === 'grow') {
    const added = document.createElement('div')
    added.id = 'grown'
    added.style.height = '300px'
    document.body.append(added)
  } else if (act === 'shrink') byId('grown')?.remove()
  else if (act === 'next' || act === 'back') {
    if (${JSON.stringify(mode)} === 'reload') {
      const to = new URL(location.href)
      to.searchParams.set('step', act === 'next' ? 'two' : 'one')
      location.href = to
      return
    }
    byId('one').hidden = act === 'next'
    byId('two').hidden = act !== 'next'
  }
  ${requestResize ? "if ('requestResize' in window) window.requestResize()" : ''}
})
${requestResize ? "addEventListener('load', () => { if ('requestResize' in window) window.requestResize() })" : ''}
</script>`

/** Posts a height to the parent, standing in for a postMessage source. */
const poster = (height) =>
  `<script>addEventListener('load',()=>parent.postMessage({height:${height}},'*'))</script>`

/**
 * @param {URLSearchParams} query
 * @param {string} parentOrigin
 * @returns {string} The form page the query describes.
 */
export function formPage(query, parentOrigin) {
  const meta = query.get('meta')
  const allow = { star: '*', parent: parentOrigin, other: 'https://other.example' }[meta]
  const head = !meta
    ? ''
    : `<meta name="responsive-embedded-sizing"${allow ? ` content="allow-origins=${allow}"` : ''}>`
  const requestResize = query.get('request') === '1'
  const mode = query.get('steps') || ''

  let content
  if (mode) {
    const step = query.get('step') === 'two' ? 'two' : 'one'
    content = {
      body:
        mode === 'reload'
          ? stepHtml(step, step === 'one' ? 'next' : 'back')
          : `<div id="one">${stepHtml('one', 'next')}</div><div id="two" hidden>${stepHtml('two', 'back')}</div>`,
    }
  } else if (query.get('size') === 'large') content = large()
  else if (query.get('layout') === 'steady') content = STEADY
  else content = LAYOUTS[query.get('layout') || 'plain']

  const post = query.get('post') ? poster(Number(query.get('post'))) : ''
  return page({ head, style: content.style, body: content.body + driver(requestResize, mode) + post })
}
