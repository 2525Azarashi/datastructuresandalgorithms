"""全ルートで全ボタン・選択肢を実際に押し、例外が出ないかと表示崩れ語を確認する。"""
import sys
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/index.html'
ROUTES = ['/'] + [f'/lecture/{i}' for i in range(1, 14)] + ['/cheatsheet', '/glossary', '/answers', '/exam']
JS = r"""async () => {
  const app = document.querySelector('#app'); let n = 0; const bad = new Set()
  const tick = () => new Promise(r => setTimeout(r, 0))
  const scan = () => { const w = document.createTreeWalker(app, NodeFilter.SHOW_TEXT)
    while (w.nextNode()) { const t = w.currentNode; if (!t.parentElement.closest('pre,code,.katex') && /\bundefined\b|\bNaN\b|\[object /.test(t.textContent)) bad.add(t.textContent.trim().slice(0, 100)) } }
  for (let round = 0; round < 3; round++) {
    for (const b of [...app.querySelectorAll('button')]) { if (!b.isConnected || b.disabled) continue; b.click(); n++; if (n % 25 === 0) await tick() }
    for (const s of app.querySelectorAll('select')) for (const o of [...s.options]) { s.value = o.value; s.dispatchEvent(new Event('change')); n++
      for (let k = 0; k < 8; k++) { const nb = [...app.querySelectorAll('button')].find(x => x.textContent === '新しい問題を出す'); nb?.click(); [...app.querySelectorAll('button')].find(x => /解答を見る/.test(x.textContent))?.click(); scan() } }
    scan(); await tick()
  }
  return { n, bad: [...bad].slice(0, 8), katex: [...app.querySelectorAll('.katex-error')].map(e => e.textContent.slice(0, 60)).slice(0, 5) }
}"""
fail = 0
with sync_playwright() as p:
    b = p.chromium.launch()
    for r in ROUTES:
        ctx = b.new_context(reduced_motion='reduce'); pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append((e.stack or str(e))[:400]))
        pg.on('dialog', lambda d: d.accept())
        pg.goto(BASE + '#' + r); pg.wait_for_timeout(1800)
        res = pg.evaluate(JS); pg.wait_for_timeout(500)
        bad = bool(errs or res['bad'] or res['katex']); fail += bad
        print(r, res['n'], 'NG' if bad else 'ok', *( [errs[:3], res['bad'], res['katex']] if bad else []), flush=True)
        ctx.close()
    b.close()
print('failed pages:', fail); sys.exit(1 if fail else 0)
