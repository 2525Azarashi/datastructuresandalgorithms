"""全ルートをデスクトップ/モバイル幅で開き、実害のある不具合を洗い出す。
使い方: python3 tests/audit.py [URL]   (既定 http://localhost:8123/index.html)"""
import sys, json
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/index.html'
ROUTES = ['/'] + [f'/lecture/{i}' for i in range(1, 14)] + ['/cheatsheet', '/glossary', '/answers', '/exam']
ONLY_W = [int(sys.argv[2])] if len(sys.argv) > 2 else [1280, 360]

JS = r"""() => {
  const vw = document.documentElement.clientWidth, out = {}
  out.pageOverflow = document.documentElement.scrollWidth - vw
  const app = document.querySelector('#app')
  out.katexErr = [...app.querySelectorAll('.katex-error')].map(e => e.textContent.slice(0, 60))
  const bad = [], raw = []
  const w = document.createTreeWalker(app, NodeFilter.SHOW_TEXT)
  while (w.nextNode()) {
    const n = w.currentNode, p = n.parentElement
    if (p.closest('pre,code,.katex,script,style')) continue
    const t = n.textContent
    if (/\bundefined\b|\bNaN\b|\[object /.test(t)) bad.push(t.trim().slice(0, 80))
    if (/\$[^$]*\\[a-z]+[^$]*\$|\\(frac|lfloor|le|ge|log|cdot|Theta|Omega)\b|<\/?(b|code|br|span)>/.test(t)) raw.push(t.trim().slice(0, 80))
  }
  out.badText = bad.slice(0, 6); out.rawMarkup = raw.slice(0, 6)
  // 横スクロールできないのに右へはみ出して切れている要素
  const clipped = []
  for (const el of app.querySelectorAll('p,li,h1,h2,h3,table,pre,svg,button,.card,.katex-display')) {
    const r = el.getBoundingClientRect()
    if (!r.width || r.right <= vw + 2) continue
    let a = el, ok = false
    while (a && a !== app) { const s = getComputedStyle(a); if (/(auto|scroll)/.test(s.overflowX) || a.matches('.marquee,.hero,[aria-hidden=true]')) { ok = true; break } a = a.parentElement }
    if (!ok) clipped.push(el.tagName + '.' + el.className.toString().slice(0, 30) + ' +' + Math.round(r.right - vw) + ' ' + el.textContent.trim().slice(0, 40))
  }
  out.clipped = clipped.slice(0, 6)
  const ids = [...document.querySelectorAll('[id]')].map(e => e.id)
  out.dupIds = [...new Set(ids.filter((x, i) => ids.indexOf(x) !== i))].slice(0, 6)
  out.unnamed = [...app.querySelectorAll('button,input,select,a[href]')].filter(e => !(e.textContent.trim() || e.getAttribute('aria-label') || e.title || e.placeholder || e.closest('label') || e.labels?.length)).length
  return out
}"""

found = 0
with sync_playwright() as p:
    b = p.chromium.launch()
    for width in ONLY_W:
        ctx = b.new_context(viewport={'width': width, 'height': 800}, reduced_motion='reduce')
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append('pageerror ' + str(e)[:200]))
        pg.on('console', lambda m: errs.append('console ' + m.text[:200]) if m.type == 'error' else None)
        pg.goto(BASE + '#/', wait_until='load')
        for r in ROUTES:
            errs.clear()
            pg.evaluate('r => location.hash = r', r)
            pg.wait_for_timeout(1500)
            res = pg.evaluate(JS)
            res = {k: v for k, v in res.items() if v and not (k == 'pageOverflow' and v <= 0)}
            if errs: res['errors'] = errs[:5]
            if res:
                found += 1
                print(width, r, json.dumps(res, ensure_ascii=False), flush=True)
        ctx.close()
    b.close()
print('pages with findings:', found)
