import { h, $ } from '../lib/ui.js'
import { LECTURES } from '../lectures/index.js'
import { GLOSSARY } from '../data/glossary.js'

export function openPalette() {
  const rootEl = $('#palette-root')
  if (rootEl.firstChild) return
  const avail = new Set(LECTURES.map((l) => l.n))
  const items = [
    { t: '講義一覧（ホーム）', g: 'ページ', href: '#/' },
    { t: '計算量表', g: 'ページ', href: '#/cheatsheet' },
    { t: '用語集', g: 'ページ', href: '#/glossary' },
    { t: '課題の解説', g: 'ページ', href: '#/answers' },
    { t: '試験対策', g: 'ページ', href: '#/exam' },
    { t: '試験対策：証明集', g: '試験', href: '#/exam?a=ex-proof' },
    { t: '試験対策：図示練習（ランダム問題）', g: '試験', href: '#/exam?a=ex-gen' },
    { t: '試験対策：各回チェックリスト', g: '試験', href: '#/exam?a=ex-check' },
    { t: '試験対策：試験案内（日時・場所・持ち物）', g: '試験', href: '#/exam?a=ex-info' },
    { t: '試験対策：総合クイズ', g: '試験', href: '#/exam?a=ex-quiz' },
    { t: '試験対策：模擬試験（75分・100点）', g: '試験', href: '#/exam?a=ex-mock' },
    { t: '試験対策：弱点ダッシュボード', g: '試験', href: '#/exam?a=ex-weak' },
    { t: '試験対策：応用問題（設計）', g: '試験', href: '#/exam?a=ex-apply' },
    ...LECTURES.map((l) => ({ t: `第${l.n}回 課題レポートの解説`, g: '課題', href: `#/answers?a=r${l.n}` })),
    ...LECTURES.flatMap((l) => [
      { t: `第${l.n}回 ${l.title}`, g: '講義', href: `#/lecture/${l.n}` },
      ...l.chapters.map((c) => ({ t: c.title, g: `第${l.n}回`, href: `#/lecture/${l.n}?a=${c.id}` })),
      { t: `第${l.n}回 類題`, g: `第${l.n}回`, href: `#/lecture/${l.n}?a=quiz` },
    ]),
    ...GLOSSARY.filter((g) => avail.has(g[3])).map(([t, en, , n, id]) => ({ t: `${t}  ·  ${en}`, g: '用語', href: `#/lecture/${n}?a=${id}` })),
  ]
  let sel = 0, list = items
  const input = h('input', { placeholder: '章・用語を検索…（↑↓ で選択, Enter で移動, Esc で閉じる）', 'aria-label': '検索' })
  const ul = h('ul', { role: 'listbox' })
  const close = () => { rootEl.innerHTML = '' }
  const go = (it) => { close(); if (location.hash === it.href) dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = it.href }
  const draw = () => {
    const q = input.value.trim().toLowerCase()
    list = q ? items.filter((i) => (i.t + i.g).toLowerCase().includes(q)) : items
    sel = Math.min(sel, Math.max(0, list.length - 1))
    ul.innerHTML = ''
    if (!list.length) ul.appendChild(h('li.empty', '見つかりません'))
    list.slice(0, 60).forEach((it, i) => ul.appendChild(h('li', { class: i === sel ? 'on' : '' }, h('a', { href: it.href, onclick: (e) => { e.preventDefault(); go(it) }, onmousemove: () => { if (sel !== i) { sel = i; draw() } } }, h('span', it.t), h('span.g', it.g)))))
    ul.querySelector('.on')?.scrollIntoView({ block: 'nearest' })
  }
  input.addEventListener('input', () => { sel = 0; draw() })
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, list.length - 1); draw() }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); draw() }
    else if (e.key === 'Enter' && list[sel]) go(list[sel])
    else if (e.key === 'Escape') close()
  })
  const ov = h('div.palette-overlay', { onclick: (e) => { if (e.target === ov) close() } }, h('div.palette', { role: 'dialog', 'aria-label': 'クイック検索' }, input, ul))
  rootEl.appendChild(ov)
  draw()
  input.focus()
}
