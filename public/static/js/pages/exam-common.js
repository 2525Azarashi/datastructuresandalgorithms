// 試験対策ページの共通部品
import { h, typeset } from '../lib/ui.js'

export const sec = (id, eyebrow, title, desc, ...body) =>
  h('section.section.wrap', { id, style: { paddingBlock: 'clamp(36px,6vw,64px)' } },
    h('div.sec-head', h('div', h('div.eyebrow', eyebrow), h('h2', title)), desc ? h('p', { html: desc }) : null),
    ...body)

export const sub = (t) => h('h3', { style: { margin: '28px 0 10px', fontSize: '18px', fontWeight: 900 }, html: t })
export const para = (htm) => h('p', { style: { margin: '8px 0', color: 'var(--ink-2)' }, html: htm })

/** 統計の保存先（全体で 1 か所に集約）。変更したら 'exam-stats' を飛ばす */
export const notifyStats = () => document.dispatchEvent(new CustomEvent('exam-stats'))

/** 図示問題の表示部品。reveal() で模範解答を開く */
export function problemView(p, { onReveal } = {}) {
  const qBox = h('div.narr', { html: p.q })
  const figs = p.qx && p.qx.length ? h('div.qfig', p.qx) : null
  const nums = p.showNums ? h('div.numbox', h('span.numlab', '乱数列'), p.nums.join('  ')) : null
  const aBox = h('div.abox')
  let shown = false
  const reveal = () => {
    if (shown) return
    shown = true
    aBox.innerHTML = ''
    aBox.append(h('div.arr-name', { style: { marginTop: 0 } }, '模範解答'), ...p.a)
    typeset(aBox)
    onReveal && onReveal()
  }
  const el = h('div.pv', nums, qBox, figs, aBox)
  typeset(qBox)
  return { el, reveal, isShown: () => shown }
}
