// =========================================================
// 模擬試験（#ex-mock）と 弱点ダッシュボード（#ex-weak）
// =========================================================
import { h, store, typeset, toast } from '../lib/ui.js'
import { quizProgress } from '../lib/quiz.js'
import { MUST } from './exam-data.js'
import { MOCK_POOL, GEN_META, ALL_GEN, makeProblem, shuffle } from './exam-gen2.js'
import { sec, problemView, notifyStats } from './exam-common.js'

const pick = (a) => a[Math.floor(Math.random() * a.length)]
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
const MOCK_SEC = 75 * 60

const steps = (title, list, note) => {
  const box = h('div.abox')
  let shown = false
  return {
    el: box,
    reveal() {
      if (shown) return
      shown = true
      box.append(h('div.arr-name', { style: { marginTop: 0 } }, title), h('ol', { style: { paddingLeft: '1.4em', lineHeight: 2 } }, list.map((x) => h('li', { html: x }))), note ? h('p.small', { style: { color: 'var(--mute)' }, html: note }) : null)
      typeset(box)
    },
  }
}

/* ---------- 模擬試験 ---------- */
export function mock(cleanups, PROOF_ALL, APPLIED) {
  let items = [], left = MOCK_SEC, running = false, finished = false, startedAt = 0, usedBase = 0
  const scores = {}
  const clock = h('div.mk-clock', fmt(MOCK_SEC))
  const state = h('div.mk-state', '「新しい模擬試験をつくる」を押すと、問題が配られます。')
  const body = h('div.mk-body')
  const result = h('div.mk-result')
  const hist = h('div.mk-hist')
  const live = h('span.tag')
  const bStart = h('button.op', { onclick: () => toggle() }, '開始')
  const bNew = h('button.op.ghost', { onclick: () => build() }, '新しい模擬試験をつくる')
  const bFinish = h('button.op.ghost', { onclick: () => finish() }, '採点して終了')
  bStart.disabled = true; bFinish.disabled = true

  const paint = () => {
    clock.textContent = fmt(Math.max(0, left))
    clock.classList.toggle('warn', left <= 600 && left > 0)
    clock.classList.toggle('over', left <= 0)
  }
  const tick = () => {
    if (!running) return
    left = Math.round(MOCK_SEC - usedBase - (Date.now() - startedAt) / 1000)
    if (left <= 0) {
      left = 0; running = false; bStart.textContent = '時間切れ'; bStart.disabled = true
      state.textContent = '時間切れ。残りの問題を見直して、採点に進もう。'
      toast('時間切れです。採点に進みましょう。')
    }
    paint()
  }
  const timerId = setInterval(tick, 500)
  cleanups.push(() => clearInterval(timerId))

  const toggle = () => {
    if (finished || left <= 0) return
    if (!running) {
      startedAt = Date.now(); running = true; bStart.textContent = '一時停止'
      state.textContent = '試験中。紙に図・表で答えを書いてから「模範解答」を見よう。'
      body.classList.remove('hidden')
    } else {
      usedBase += (Date.now() - startedAt) / 1000; running = false; bStart.textContent = '再開'
      state.textContent = '一時停止中。'
    }
  }

  const sum = () => items.reduce((p, it, i) => p + (scores[i] ?? 0) * it.pt, 0)
  const updLive = () => { live.textContent = `採点済み ${Object.keys(scores).length} / ${items.length} 問 ・ 現在 ${Math.round(sum())} 点` }

  function card(it, i) {
    let view
    const marks = h('div.ctrl-row.mk-mark', { style: { display: 'none' } })
    const mk = (label, v) => h('button.op.ghost', { onclick: (e) => {
      scores[i] = v; updLive()
      marks.querySelectorAll('button').forEach((b) => b.classList.remove('on'))
      e.currentTarget.classList.add('on')
    } }, label)
    marks.append(h('span.small', { style: { color: 'var(--mute)' } }, '自己採点：'), mk('○ 完答', 1), mk('△ 部分点', 0.5), mk('× 不可', 0))
    if (it.kind === 'fig') {
      view = problemView(it.p, { onReveal: () => { marks.style.display = '' } })
    } else if (it.kind === 'proof') {
      const s = steps('模範解答（証明の流れ）', it.p.steps, it.p.note ? '補足：' + it.p.note : '')
      const dom = h('div.pv', h('div.narr', { html: `<b>証明せよ。</b>${it.p.title}` }), h('p', { style: { margin: '8px 0', color: 'var(--ink-2)' }, html: `<b>示すこと：</b>${it.p.claim}` }), s.el)
      typeset(dom)
      view = { el: dom, reveal: () => { s.reveal(); marks.style.display = '' } }
    } else {
      const s = steps('模範解答（設計の流れ）', it.p.steps, '採点の観点：' + it.p.point)
      const dom = h('div.pv', h('div.narr', { html: it.p.q }), s.el)
      typeset(dom)
      view = { el: dom, reveal: () => { s.reveal(); marks.style.display = '' } }
    }
    return h('article.mk-q',
      h('header', h('span.mk-no', `問${i + 1}`), h('span.tag', it.field), h('span.lec-pill', `第${it.lec}回`), h('span.mk-pt', `${it.pt} 点`)),
      view.el,
      h('div.ctrl-row', { style: { marginTop: '12px' } }, h('button.op', { onclick: view.reveal }, '模範解答を見る')),
      marks)
  }

  function build() {
    running = false; finished = false; usedBase = 0; left = MOCK_SEC
    Object.keys(scores).forEach((k) => delete scores[k])
    result.innerHTML = ''
    const used = new Set()
    const draw = (field) => { const id = pick(MOCK_POOL[field].filter((x) => !used.has(x))); used.add(id); return id }
    const ids = shuffle([draw('structure'), draw('structure'), draw('sort'), draw('algo')])
    items = ids.map((id) => {
      const m = GEN_META[id]
      const p = makeProblem(id, 8, { B: pick([5, 7, 11]), mode: pick(['lin', 'quad', 'dbl']) })
      return { kind: 'fig', pt: 15, p, lec: m.lec, field: '図示：' + m.tag }
    })
    const pr = pick(PROOF_ALL), ap = pick(APPLIED)
    items.push({ kind: 'proof', pt: 20, p: pr, lec: pr.lec, field: '証明：' + pr.tag })
    items.push({ kind: 'app', pt: 20, p: ap, lec: ap.lec, field: '応用：' + ap.tag })
    body.innerHTML = ''
    items.forEach((it, i) => body.append(card(it, i)))
    body.classList.add('hidden')
    bStart.disabled = false; bStart.textContent = '開始'; bFinish.disabled = false
    state.textContent = '問題を配りました（図示 4 問・証明 1 問・応用 1 問 ＝ 100 点）。「開始」で 75 分のタイマーが動きます。'
    updLive(); paint()
  }

  function finish() {
    if (!items.length || finished) return
    if (Object.keys(scores).length < items.length && !confirm('自己採点していない問題があります（0 点として扱います）。終了しますか？')) return
    if (running) usedBase += (Date.now() - startedAt) / 1000
    running = false; finished = true; bStart.disabled = true; bFinish.disabled = true
    body.classList.remove('hidden')
    const pts = Math.round(sum()), used = Math.round(usedBase)
    const weakQs = items.map((it, i) => ({ it, s: scores[i] ?? 0 })).filter((x) => x.s < 1)
    const hs = store.get('exam:mock', [])
    hs.push({ at: Date.now(), pts, used, weak: weakQs.map((x) => ({ lec: x.it.lec, f: x.it.field, s: x.s })) })
    store.set('exam:mock', hs.slice(-20)); notifyStats()
    const grade = pts >= 90 ? 'S' : pts >= 80 ? 'A' : pts >= 70 ? 'B' : pts >= 60 ? 'C' : 'D'
    const msg = pts >= 80 ? 'この調子。苦手を 1 つだけ潰して仕上げよう。' : pts >= 60 ? '合格圏。×△の問題を、見ずに再現できるまで。' : '焦らなくて大丈夫。×の回を講義ラボとチェックリストで確認して、もう一度。'
    result.innerHTML = ''
    result.append(
      h('div.mk-score', h('div.mk-grade', grade), h('div', h('div.mk-pts', `${pts}`, h('small', ' / 100 点')), h('div.small', { style: { color: 'var(--mute)' } }, `所要 ${fmt(used)}（制限 75:00）`))),
      h('p', { style: { margin: '10px 0' } }, msg),
      weakQs.length
        ? h('div', h('b', '見直す問題'), h('ul', { style: { margin: '6px 0 0', paddingLeft: '1.2em', lineHeight: 1.9 } }, weakQs.map((x) => h('li', { html: `${x.it.field}（第${x.it.lec}回）　<a href="#/lecture/${x.it.lec}">講義ラボ</a> ・ <a href="#/answers?a=r${x.it.lec}">課題の解説</a>` }))))
        : h('b', '全問完答。おみごと。'))
    result.scrollIntoView({ behavior: 'smooth', block: 'center' })
    drawHist()
  }

  function drawHist() {
    const hs = store.get('exam:mock', [])
    hist.innerHTML = ''
    if (!hs.length) return
    hist.append(h('div.arr-name', '模擬試験の履歴（直近 10 回）'),
      h('div.mk-bars', hs.slice(-10).map((x) => h('div.mk-hb', { title: `${new Date(x.at).toLocaleString('ja-JP')}　${x.pts} 点` }, h('i', { style: { height: Math.max(3, x.pts) + '%' } }), h('span', String(x.pts))))),
      h('p.small', { style: { color: 'var(--mute)' } }, `${hs.length} 回受験 ・ 最高 ${Math.max(...hs.map((x) => x.pts))} 点 ・ 直近 ${hs[hs.length - 1].pts} 点`))
  }
  drawHist()

  const top = h('div.mk-top', h('div.mk-clockbox', h('div.mk-cl', '残り時間'), clock),
    h('div', { style: { display: 'grid', gap: '10px' } }, state, h('div.ctrl-row', bNew, bStart, bFinish, live)))
  return sec('ex-mock', 'Mock exam', '模擬試験（75 分・100 点）',
    '図示 4 問（各 15 点）＋ 証明 1 問（20 点）＋ 応用 1 問（20 点）をランダムに出題。本番と同じように紙に書いてから模範解答で自己採点します。結果は履歴に残り、弱点ダッシュボードにも反映されます。',
    top, body, result, hist)
}

/* ---------- 弱点ダッシュボード ---------- */
export function weak(LECTURES, cleanups) {
  const root = h('div')
  let order = 'weak'
  const calc = () => {
    const must = store.get('exam:must', {})
    const gs = store.get('exam:gen', {})
    return LECTURES.map((l) => {
      const q = quizProgress('lec' + l.n, l.quiz.length)
      const mi = MUST[l.n] || []
      const mDone = mi.filter((_, i) => must[`${l.n}-${i}`]).length
      const ids = Object.keys(GEN_META).filter((k) => GEN_META[k].lec === l.n)
      const g = ids.reduce((p, k) => ({ ok: p.ok + (gs[k]?.ok || 0), n: p.n + (gs[k]?.ok || 0) + (gs[k]?.ng || 0) }), { ok: 0, n: 0 })
      const parts = [
        { k: 'クイズ', v: q.total ? q.ok / q.total : 0, t: `${q.ok}/${q.total}` },
        { k: 'チェック', v: mi.length ? mDone / mi.length : 0, t: `${mDone}/${mi.length}` },
      ]
      if (ids.length) parts.push({ k: '図示', v: g.n ? (g.ok / g.n) * Math.min(1, g.n / 3) : 0, t: g.n ? `${g.ok}/${g.n} 正解` : '未練習' })
      const score = parts.reduce((p, x) => p + x.v, 0) / parts.length
      return { l, parts, score, started: q.done + mDone + g.n > 0 }
    })
  }
  const genStats = () => {
    const gs = store.get('exam:gen', {})
    const rows = ALL_GEN.filter((g) => gs[g.id]).map((g) => ({ g, ok: gs[g.id].ok || 0, ng: gs[g.id].ng || 0 }))
      .sort((a, b) => a.ok / (a.ok + a.ng) - b.ok / (b.ok + b.ng))
    if (!rows.length) return h('p.small', { style: { color: 'var(--mute)', marginTop: '14px' } }, '図示練習で「○ できた／× 間違えた」を記録すると、ここに種類ごとの正答率が出ます。')
    return h('div', { style: { marginTop: '18px' } }, h('div.arr-name', '図示練習の種類別正答率（低い順）'),
      h('div.wk-gen', rows.map(({ g, ok, ng }) => h('div.wk-g', h('span', g.label.replace(/^[^：]*：/, '').slice(0, 28)), h('span.tag', `${ok}/${ok + ng}`), h('b', `${Math.round((ok / (ok + ng)) * 100)}%`)))),
      h('div.ctrl-row', { style: { marginTop: '10px' } }, h('button.op.ghost', { onclick: () => { if (confirm('図示練習の記録を消しますか？')) { store.set('exam:gen', {}); notifyStats() } } }, '図示練習の記録をリセット')))
  }
  const paint = () => {
    const rows = calc()
    const avg = rows.reduce((p, r) => p + r.score, 0) / rows.length
    const list = order === 'weak' ? [...rows].sort((a, b) => a.score - b.score) : rows
    const worst = [...rows].sort((a, b) => a.score - b.score).slice(0, 3)
    const ex = quizProgress('exam', 999)
    root.innerHTML = ''
    root.append(
      h('div.wk-top',
        h('div.wk-ring', { style: { '--p': Math.round(avg * 100) } }, h('div.wk-ring-in', h('b', `${Math.round(avg * 100)}`, h('small', '%')), h('span', '総合習熟度'))),
        h('div.wk-next', h('div.arr-name', { style: { marginTop: 0 } }, '次にやること（いちばん手薄な 3 回）'),
          h('ol', worst.map((r) => h('li', h('a', { href: `#/lecture/${r.l.n}` }, `第${r.l.n}回 ${r.l.title}`), h('span.small', { style: { color: 'var(--mute)', marginLeft: '8px' } }, r.started ? `${Math.round(r.score * 100)}%` : '未着手')))),
          h('p.small', { style: { color: 'var(--mute)', margin: '8px 0 0' } }, `総合クイズ：${ex.done ? Math.round((ex.ok / ex.done) * 100) + '% 正答（' + ex.done + ' 問回答）' : '未回答'}`))),
      h('div.ctrl-row', { style: { margin: '16px 0 8px' } }, h('span.small', '並び順：'),
        h('button.op' + (order === 'weak' ? '.on' : '.ghost'), { onclick: () => { order = 'weak'; paint() } }, '弱い順'),
        h('button.op' + (order === 'lec' ? '.on' : '.ghost'), { onclick: () => { order = 'lec'; paint() } }, '講義順')),
      h('div.wk-list', list.map((r) => h('div.wk-row', { class: r.score < 0.34 ? 'low' : r.score < 0.67 ? 'mid' : 'hi' },
        h('div.wk-name', h('span.lec-pill', `第${r.l.n}回`), h('span', r.l.title)),
        h('div.wk-bar', h('i', { style: { width: Math.max(2, r.score * 100) + '%' } })),
        h('div.wk-pct', `${Math.round(r.score * 100)}%`),
        h('div.wk-parts', r.parts.map((x) => h('span.tag', `${x.k} ${x.t}`))),
        h('div.wk-links', h('a.tag', { href: `#/lecture/${r.l.n}` }, '講義'), h('a.tag', { href: `#/answers?a=r${r.l.n}` }, '解説'))))),
      genStats())
  }
  const on = () => { if (root.isConnected) paint() }
  document.addEventListener('exam-stats', on)
  document.addEventListener('progress', on)
  cleanups.push(() => { document.removeEventListener('exam-stats', on); document.removeEventListener('progress', on) })
  paint()
  return sec('ex-weak', 'Weak points', '弱点ダッシュボード', 'クイズの正答・チェックリスト・図示練習の自己採点から、手薄な回を自動で並べます。<b>ここを上から潰すのが最短ルート</b>です。', root)
}
