// The form pages the harness frames. Every page is built from fixed pixel heights, so the height it needs
// is known from its markup and not read back through the code under test. `needed` is the smallest frame height
// at which the whole page fits, and `grown` what it needs after 300px more content is added to the end.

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
  plain: { needed: 400, grown: 700, body: block(400) },
  'body-height-100': { needed: 400, grown: 700, style: 'html,body{height:100%}', body: block(400) },
  // The added content ends above the absolutely placed box, so the height stays.
  absolute: { needed: 700, grown: 700, body: `${block(100)}${block(100, 'position:absolute;top:600px;width:10px')}` },
  floated: { needed: 500, grown: 800, body: block(500, 'float:left;width:10px') },
  'fixed-footer': { needed: 400, grown: 700, body: `${block(400)}${block(50, 'position:fixed;bottom:0;width:100%')}` },
  'sticky-footer': { needed: 440, grown: 740, body: `${block(400)}${block(40, 'position:sticky;bottom:0')}` },
  // The body is as tall as the frame, so a reading that takes the frame's height climbs here.
  'sticky-footer-full-height': {
    needed: 356,
    grown: 656,
    style: 'html,body{height:100%}body{margin:8px}',
    body: `${block(300)}${block(40, 'position:sticky;bottom:0')}`,
  },
  'collapsing-margins': { needed: 180, grown: 480, body: block(100, 'margin:40px 0') },
  'late-image': { needed: 500, grown: 800, body: `${block(100)}<img src="/late.svg" style="display:block" alt="">` },
  // Wider than the frame, so a horizontal scrollbar takes 12px of it.
  wide: {
    needed: 312,
    grown: 612,
    style: '::-webkit-scrollbar{width:12px;height:12px}',
    body: block(300, 'width:600px'),
  },
  // A font that arrives late makes the one line twenty times its size, with no change to the page's nodes.
  'late-font': {
    needed: 400,
    grown: 700,
    style: 'p{margin:0;font:20px Late,monospace}',
    body:
      `<p>x</p><script>setTimeout(()=>{const f=new FontFace('Late','local("Arial")',` +
      `{ascentOverride:'2000%',descentOverride:'0%',lineGapOverride:'0%'});document.fonts.add(f);f.load()},400)</script>`,
  },
  zoomed: { needed: 600, grown: 1050, style: 'html{zoom:1.5}', body: block(400) },
  'closed-details': {
    needed: 20,
    grown: 320,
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

// Three hundred 40px boxes that wrap as text does: 30 rows of ten in 400px, and more rows in anything narrower.
const WRAPPED = `<div style="font-size:0;line-height:0">${'<span style="display:inline-block;width:40px;height:30px;vertical-align:top"></span>'.repeat(300)}</div>`
const SQUARE = '<div style="width:100%;aspect-ratio:1"></div>'
const SCROLLBARS = '::-webkit-scrollbar{width:15px;height:15px}'
// Scrollbars that take no room, as overlay scrollbars do not.
const OVERLAY = 'html{scrollbar-width:none}'
// 300px that a style rule or a shadow root can add without changing any node of the page.
const HIDDEN =
  `${block(400)}<div id="more"></div><div id="host"></div><script>host.attachShadow({mode:'open'})</script>`
const hidden = (full) => ({
  needed: 400,
  style: `${full ? 'html,body{height:100%}' : ''}${OVERLAY}#more{display:none;height:300px}`,
  body: HIDDEN,
})

// 700px of content inside a wrapper as tall as the body, which hides from the height read that it shrank.
const inWrapper = (margin) => ({
  needed: 700 + 2 * margin,
  style: `html,body{height:100%}body{margin:${margin}px}`,
  body: `<div style="height:100%">${block(700, '', 'inner')}</div>`,
})

/** Content that shrinks to 200px inside a full-height wrapper (#40). The `trim` request shrinks it. */
export const WRAPPED_CONTENT = { 'wrapper-content': inWrapper(0), 'wrapper-content-margin': inWrapper(8) }

/**
 * The cases where a scrollbar or a full-height body hides a change (#23). They are recorded and not required.
 */
export const CASES = {
  'wrapped-text': { needed: 900, style: SCROLLBARS, body: WRAPPED },
  'wrapped-text-overlay': { needed: 900, style: OVERLAY, body: WRAPPED },
  square: { needed: 400, style: SCROLLBARS, body: SQUARE },
  'square-overlay': { needed: 400, style: OVERLAY, body: SQUARE },
  'full-height': hidden(true),
  'auto-height': hidden(false),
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
const driver = (requestResize, mode, reveal) => `<script>
addEventListener('message', async (event) => {
  const act = event.data && event.data.harness
  if (!act) return
  if (act === 'ping') return parent.postMessage({ alive: true }, '*')
  const byId = (id) => document.getElementById(id)
  if (act === 'grow') {
    const added = document.createElement('div')
    added.id = 'grown'
    added.style.height = '300px'
    added.style.clear = 'both'
    document.body.append(added)
  } else if (act === 'shrink') byId('grown')?.remove()
  // The same 300px, by a change of style alone, and as many small changes at once.
  else if (act === 'pad') document.body.style.paddingBottom = '300px'
  else if (act === 'unpad') document.body.style.paddingBottom = ''
  else if (act === 'burst') {
    const added = document.createElement('div')
    added.id = 'grown'
    document.body.append(added)
    for (let i = 0; i < 30; i += 1) {
      added.append(Object.assign(document.createElement('div'), { style: 'height:10px' }))
      // Each change is delivered to an observer on its own, and all of them before the next frame.
      await null
    }
  } else if (act === 'html50') {
    const added = document.createElement('div')
    added.style.height = '50px'
    document.body.append(added)
  } else if (act === 'churn50') {
    // Elements taken out and new ones put in, as a form that redraws a list does, and 50px taller.
    const some = [...document.body.children].filter((each) => each.tagName !== 'SCRIPT').slice(-1000)
    for (const each of some) each.replaceWith(each.cloneNode(true))
    const added = document.createElement('div')
    added.style.height = '50px'
    document.body.append(added)
  } else if (act === 'css50') {
    document.body.style.paddingBottom = (parseFloat(document.body.style.paddingBottom || '0') + 50) + 'px'
  }
  else if (act === 'grow10') {
    document.body.append(Object.assign(document.createElement('div'), { style: 'height:10px' }))
  } else if (act === 'rule') document.styleSheets[0].insertRule('#more{display:block}', document.styleSheets[0].cssRules.length)
  else if (act === 'shadow') {
    byId('host').shadowRoot.append(Object.assign(document.createElement('div'), { style: 'height:300px' }))
  } else if (act === 'trim') byId('inner').style.height = '200px'
  else if (act === 'touch') document.body.dataset.touched = '1'
  else if (act === 'width') return parent.postMessage({ width: document.documentElement.clientWidth }, '*')
  else if (act === 'next' || act === 'back') {
    if (${JSON.stringify(mode)} === 'reload') {
      const to = new URL(location.href)
      to.searchParams.set('step', act === 'next' ? 'two' : 'one')
      location.href = to
      return
    }
    byId('one').hidden = act === 'next'
    byId('two').hidden = act !== 'next'
    ${reveal ? 'window.uamsIframeResizeChild?.bringIntoView()' : ''}
  }
  ${requestResize ? "if ('requestResize' in window) window.requestResize()" : ''}
})
${requestResize ? "addEventListener('load', () => { if ('requestResize' in window) window.requestResize() })" : ''}
</script>${
  // A step that is a new page asks as it arrives. The first page has no step in its address.
  reveal && mode === 'reload'
    ? "<script>if (new URL(location.href).searchParams.has('step')) window.uamsIframeResizeChild?.bringIntoView()</script>"
    : ''
}`

/** Posts a height to the parent, standing in for a postMessage source. */
const poster = (height) =>
  `<script>addEventListener('load',()=>parent.postMessage({height:${height}},'*'))</script>`

/**
 * The resizer's child script, served by the form's own origin. `allow` names the parent it accepts, and
 * `late` adds it after the page has loaded.
 */
function childScript(allow, late) {
  const src = '/dist/uams-iframe-resizer-child.js'
  if (!late) return `<script src="${src}" data-parent-origin="${allow}"></script>`
  return (
    `<script>addEventListener('load',()=>setTimeout(()=>{const s=document.createElement('script');` +
    `s.src='${src}';s.dataset.parentOrigin='${allow}';document.head.append(s)},500))</script>`
  )
}

/**
 * @param {URLSearchParams} query
 * @param {string} parentOrigin
 * @returns {string} The form page the query describes.
 */
export function formPage(query, parentOrigin) {
  const meta = query.get('meta')
  const allow = { star: '*', parent: parentOrigin, other: 'https://other.example' }[meta]
  let head = !meta
    ? ''
    : `<meta name="responsive-embedded-sizing"${allow ? ` content="allow-origins=${allow}"` : ''}>`
  const child = query.get('child')
  if (child) {
    const accepted = query.get('allow') === 'other' ? 'https://other.example' : parentOrigin
    head += childScript(accepted, child === 'late')
  }
  // One more request, this long after the page has loaded.
  const late = Number(query.get('late'))
  if (late) head += `<script>addEventListener('load',()=>setTimeout(()=>window.requestResize?.(),${late}))</script>`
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
  else if (query.get('case')) content = CASES[query.get('case')]
  else if (WRAPPED_CONTENT[query.get('layout')]) content = WRAPPED_CONTENT[query.get('layout')]
  else content = LAYOUTS[query.get('layout') || 'plain']

  const post = query.get('post') ? poster(Number(query.get('post'))) : ''
  return page({ head, style: content.style, body: content.body + driver(requestResize, mode, query.get('reveal') === '1') + post })
}
