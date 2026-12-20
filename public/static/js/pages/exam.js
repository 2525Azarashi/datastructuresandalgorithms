// =========================================================
// 試験対策ページ  #/exam
//   期末試験（第14週）の案内 / 形式 / 各回チェックリスト / 問題例の解答 / 証明集 /
//   図示練習ジェネレータ / 整列・データ構造の比較表 / 落とし穴 / 総合クイズ
// =========================================================
import { h, table, callout, store, typeset, toast, seg } from '../lib/ui.js'
import { quiz } from '../lib/quiz.js'
import { MUST, PROOFS, PITFALLS, FORMAT, PLAN, EXAM_QUIZ } from './exam-data.js'
import { drawBin, heapTree, minHeapInsert, bstBuild, bstHeight, insertionTrace } from './exam-gen.js'
import { ALL_GEN, GEN_META, FIELDS, MOCK_POOL, makeProblem } from './exam-gen2.js'
import { PROOFS2, QUIZ2, APPLIED } from './exam-data2.js'
import { sec, sub, para, problemView, notifyStats } from './exam-common.js'
import { mock, weak } from './exam-mock.js'

const EXAM_AT = new Date('2027-01-06T09:00:00+09:00')
const SEQ = [21, 34, 64, 36, 8, 50, 18, 88, 33, 68]
const SEQ_S = SEQ.join(' ')

const SECTIONS = [
  ['ex-info', '試験案内'], ['ex-weak', '弱点'], ['ex-format', '形式と進め方'], ['ex-check', '各回チェック'], ['ex-sample', '問題例の解答'],
  ['ex-proof', '証明集'], ['ex-apply', '応用問題'], ['ex-gen', '図示練習'], ['ex-mock', '模擬試験'], ['ex-table', '比較表'], ['ex-pit', '落とし穴'], ['ex-quiz', '総合クイズ'],
]

const PROOF_ALL = [...PROOFS, ...PROOFS2]
const QUIZ_ALL = [...EXAM_QUIZ, ...QUIZ2]

/* ---------- 1. 試験案内 ---------- */
function countdown(cleanups) {
  const cells = ['日', '時間', '分', '秒'].map((k) => ({ v: h('span.cd-v', '--'), k }))
  const note = h('div.cd-note')
  const poem = h('div.cd-poem')
  const pad = (n) => String(n).padStart(2, '0')
  const tick = () => {
    const ms = EXAM_AT - new Date()
    if (ms <= 0) { cells.forEach((c) => (c.v.textContent = '00')); poem.textContent = '試験日を過ぎました。おつかれさま。'; return }
    const d = Math.floor(ms / 864e5), hh = Math.floor((ms % 864e5) / 36e5), mm = Math.floor((ms % 36e5) / 6e4), ss = Math.floor((ms % 6e4) / 1e3)
    ;[d, hh, mm, ss].forEach((x, i) => { const t = i === 0 ? String(x) : pad(x); if (cells[i].v.textContent !== t) cells[i].v.textContent = t })
    poem.textContent = d > 30 ? 'まだ、時間はたっぷりある。' : d > 7 ? '一日ずつ、確かに近づいている。' : d > 1 ? 'あと少し。積み重ねたものを信じて。' : 'いよいよ。深呼吸をして。'
  }
  note.textContent = '2027年1月6日（水）1限 9:00 開始 ／ 試験時間 75 分（〜10:15 目安、講義枠は 10:40 まで）'
  tick()
  const t = setInterval(tick, 1000)
  cleanups.push(() => clearInterval(t))
  const row = h('div.cd-row')
  cells.forEach((c, i) => { if (i) row.append(h('span.cd-sep', ':')); row.append(h('div.cd-cell', c.v, h('span.cd-k', c.k))) })
  return h('div.cd', h('div.cd-line', 'Until the exam — 期末試験まで'), row, poem, note)
}

function bagList() {
  const items = ['学生証（必須）', '筆記用具（鉛筆・消しゴム・予備）', '腕時計などの時計（携帯・スマホは時計として使えない）', 'ティッシュ・目薬（机上に置いてよい）', '携帯・スマホはマナーモードか電源オフにしてカバンの中へ', 'カバン・その他の荷物は机の下へ', '会場：6号館101室を確認（特別措置の人は別室・事務から連絡）']
  const saved = store.get('exam:bag', {})
  const box = h('div', { style: { display: 'grid', gap: '6px' } })
  const prog = h('span.tag')
  const upd = () => { const n = items.filter((_, i) => saved[i]).length; prog.textContent = `${n} / ${items.length} 確認済み` }
  items.forEach((t, i) => {
    const cb = h('input', { type: 'checkbox', id: 'bag' + i, checked: saved[i] ? true : null, onchange: (e) => { saved[i] = e.target.checked; store.set('exam:bag', saved); upd() } })
    box.append(h('label', { for: 'bag' + i, style: { display: 'flex', gap: '10px', alignItems: 'center', cursor: 'pointer', fontSize: '14.5px' } }, cb, t))
  })
  upd()
  return h('div.card', h('h4', '持ち物・前日チェック', prog), box)
}

function info(cleanups) {
  return sec('ex-info', 'Exam info', '期末試験の案内（第14週・対面）', '大学から案内された内容を整理したもの。必ず最新の公式連絡（LUNA・掲示）も確認してください。',
    countdown(cleanups),
    table(['項目', '内容'], [
      ['日時', '<b>2027年1月6日（水）1限 9:00〜10:40</b>（講義時間内に実施）。試験時間は <b>75 分</b>'],
      ['場所', '<b>6号館101室</b>（特別措置の学生は別室。事務から個別に連絡）'],
      ['範囲', '<b>第1回〜第13回</b>（この教材の全13回に対応）'],
      ['必須', '<b>学生証</b>。隣の席とは最低 1 席空けて着席'],
      ['持ち込み可', '筆記用具、ティッシュ・目薬、<b>時計</b>（携帯・スマホは不可）。それ以外は机の下へ'],
      ['携帯電話', 'マナーモードか電源オフ。試験中に鳴ったら、本人の許可なく<b>室外へ持ち出される</b>'],
      ['途中退室', '原則不可。一時的な退室（トイレなど）は可'],
      ['遅刻（公共交通機関の遅延）', '<b>30 分以内</b>：遅延証明書を提出、失われた時間は延長される。<b>30 分超</b>：遅延証明書を提出して<b>追試</b>'],
      ['感染症', '学校感染症による登校停止期間に試験日が含まれる場合は<b>追試</b>。事務へ申請'],
    ]),
    h('div.cols', { style: { '--c': 2 } }, bagList(),
      h('div.card', h('h4', '当日の時間配分（目安）'), h('p', { html: '75 分で図示・証明・応用の複数問。<br>① 最初の 3 分：全体に目を通し、<b>確実に取れる図示問題</b>から手をつける。<br>② 図示は途中経過も書く（部分点）。<br>③ 証明は「示すこと → 仮定 → 式変形 → 結論」を 1 行ずつ。<br>④ 最後の 5 分：数字の見直し（高さの数え方・半開区間・向き）。' }))))
}

/* ---------- 2. 形式と進め方 ---------- */
function format() {
  return sec('ex-format', 'Format & plan', '出題形式と学習の進め方', '試験概要スライド（da_exam）にもとづく。',
    table(['種類', '内容', '例'], FORMAT.map(([a, b, c]) => [`<b>${a}</b>`, b, c])),
    sub('試験対策の進め方'),
    h('ol', { style: { paddingLeft: '1.3em', color: 'var(--ink-2)', lineHeight: 2 } }, PLAN.map(([a, b]) => h('li', h('b', a + '　'), h('span', { html: b })))),
    callout('tip', 'ADVICE', '<p>課題レポートを<b>自力で解き直し</b>、似た問題を<b>一人で解ける</b>ようにする。講義スライドの<b>証明を再現</b>できるようにする。ランダムな整数列を作り（<a href="https://keisan.casio.jp/exec/system/1425449868" target="_blank" rel="noopener">高精度計算サイト：乱数生成（重複を許可しない）</a>）、手でアルゴリズムを実行して友達と答え合わせ。下の「図示練習」はそのためのツールです。</p>'))
}

/* ---------- 3. 各回チェックリスト ---------- */
function checklist(LECTURES) {
  const saved = store.get('exam:must', {})
  const total = LECTURES.reduce((p, l) => p + (MUST[l.n] || []).length, 0)
  const bar = h('div.stat.cy', { style: { marginBottom: '16px' } })
  const upd = () => {
    const ok = Object.values(saved).filter(Boolean).length
    bar.innerHTML = `<div class="k">習熟度（自己申告）</div><div class="v">${ok} <small style="font-size:14px">/ ${total} 項目</small></div>`
  }
  upd()
  const box = h('div', { style: { display: 'grid', gap: '12px' } })
  LECTURES.forEach((l) => {
    const items = MUST[l.n] || []
    const count = h('span.tag')
    const cnt = () => { count.textContent = `${items.filter((_, i) => saved[`${l.n}-${i}`]).length}/${items.length}` }
    cnt()
    const det = h('details.card', { style: { padding: '14px 18px' }, open: l.n === LECTURES[LECTURES.length - 1].n ? true : null },
      h('summary', { style: { cursor: 'pointer', fontWeight: 900, display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' } },
        h('span.lec-pill', `第${l.n}回`), h('span', l.title), count),
      h('div', { style: { margin: '10px 0 6px', display: 'grid', gap: '6px' } },
        items.map((t, i) => {
          const key = `${l.n}-${i}`
          return h('label', { style: { display: 'flex', gap: '10px', alignItems: 'flex-start', cursor: 'pointer', fontSize: '14.5px', lineHeight: 1.7 } },
            h('input', { type: 'checkbox', checked: saved[key] ? true : null, style: { marginTop: '6px' }, onchange: (e) => { saved[key] = e.target.checked; store.set('exam:must', saved); cnt(); upd() } }),
            h('span', { html: t }))
        })),
      h('div.ctrl-row', { style: { marginTop: '8px', flexWrap: 'wrap' } },
        h('a.btn', { href: `#/lecture/${l.n}` }, '講義ラボ'),
        h('a.btn', { href: `#/answers?a=r${l.n}` }, '課題の解説'),
        l.chapters.slice(0, 6).map((c) => h('a.tag', { href: `#/lecture/${l.n}?a=${c.id}`, style: { textDecoration: 'none' } }, c.title.replace(/^[\d.\s]+/, '').slice(0, 14)))))
    box.append(det)
  })
  return sec('ex-check', 'Checklist', '第1〜13回「これが言えれば合格」', 'できた項目にチェック（ブラウザに保存）。迷う項目は講義ラボ・課題の解説へ。', bar, box)
}

/* ---------- 4. 問題例の解答 ---------- */
function samples() {
  const hp = minHeapInsert(SEQ)
  const t = bstBuild(SEQ), s = [...SEQ].sort((x, y) => x - y)
  const ord = []
  const bal = (l, r) => { if (l > r) return; const m = (l + r) >> 1; ord.push(s[m]); bal(l, m - 1); bal(m + 1, r) }
  bal(0, s.length - 1)
  const ins = insertionTrace(SEQ)
  const exTbl = (arr) => h('div', { style: { margin: '8px 0' } }, arr)
  return sec('ex-sample', 'Worked examples', '試験概要の「問題例 1〜4」を実際に解く', `スライドの問題例と同じ数列 <code>${SEQ_S}</code> で、図示と証明をすべて通して解答します（手計算とプログラムの両方で検算済み）。`,
    sub('問題例 1　最小ヒープ'),
    para(`最小ヒープ（根が最小）に <code>${SEQ_S}</code> を左から順に挿入した木を図示し、高さを答えよ。また n 要素のヒープの高さが ⌊log₂ n⌋ であることを証明せよ。`),
    table(['挿入', '挿入直後の配列', '上へ交換した回数'], hp.rows),
    drawBin(heapTree(hp.a), '完成したヒープ'),
    para(`最終配列 <code>${hp.a.join(' ')}</code>、n = 10 なので高さ = ⌊log₂ 10⌋ = <b>3</b>（根の深さ 0）。証明は下の「証明集」の最初の項目。`),
    sub('問題例 2　2 分探索木'),
    para(`同じ数列を空の 2 分探索木に挿入した木を図示し、高さを答えよ。高さが<b>最小</b>・<b>最大</b>になる挿入順を挙げよ。n 要素の 2 分探索木から <b>O(n)</b> で整列する方法を述べよ。`),
    drawBin(t, '左から順に挿入した木'),
    para(`高さ = <b>${bstHeight(t)}</b>（根 21 → 34 → 64 → 36 → 50 の深さ 4）。`),
    para(`<b>最小の高さ ${Math.floor(Math.log2(10))}</b>：中央の値を先に入れる順、例 <code>${ord.join(' ')}</code>。`),
    drawBin(bstBuild(ord), '高さ最小（3）になる挿入順の木'),
    para(`<b>最大の高さ 9 = n − 1</b>：昇順 <code>${s.join(' ')}</code>（または降順）で挿入すると一列になる。`),
    para(`<b>O(n) の整列</b>：木を<b>中間順（inorder）</b>で巡回すれば昇順 <code>${s.join(' ')}</code> が得られる（各節点を 1 回ずつ訪問）。`),
    sub('問題例 3　挿入ソートとバブルソート'),
    para(`<code>${SEQ_S}</code> を挿入ソートで整列するときの実行順を示せ（i = 1〜n−1 の各回）。また、バブルソートの比較回数が n(n−1)/2 であることを証明せよ。`),
    table(['i', '挿入する値 tmp', '整列済み部分 ｜ 未整列部分', '後ろへずらした個数'], ins.rows),
    para(`ずらした合計 <b>${ins.sh}</b> 回（逆順対の数）、比較の合計 ${ins.cmp} 回。バブルソートの証明は「証明集」。`),
    sub('問題例 4　マージソートの時間'),
    para(`<code>n = 2<sup>k</sup></code> のとき、<code>T(1) = c</code>、<code>T(n) = 2T(⌊n/2⌋) + cn</code>（n &gt; 1）から、マージソートの最悪時間が <b>O(n log₂ n)</b> であることを証明せよ。`),
    para('→「証明集」の 3 つ目（<b>T(2ᵏ) = c·2ᵏ(k+1)</b> を等差数列で導く）。'),
    table(['k', 'n = 2ᵏ', 'T(n) の値', '式 cn(log₂n+1)'], [0, 1, 2, 3, 4, 5].map((k) => [String(k), String(2 ** k), ((function f(n) { return n === 1 ? 1 : 2 * f(n / 2) + n })(2 ** k)).toString() + '（c=1）', `${2 ** k}·${k + 1} = ${2 ** k * (k + 1)}`])))
}

/* ---------- 5. 証明集 ---------- */
function proofs() {
  const dets = PROOF_ALL.map((p) => h('details.card', { id: p.id, style: { padding: '14px 18px', marginBottom: '10px' } },
    h('summary', { style: { cursor: 'pointer', fontWeight: 900, display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' } },
      h('span.tag', p.tag), h('span.lec-pill', `第${p.lec}回`), h('span', { html: p.title })),
    h('div.prose', { style: { marginTop: '10px', maxWidth: 'none' } },
      h('p', { html: `<b>示すこと：</b>${p.claim}` }),
      h('ol', { style: { paddingLeft: '1.4em', lineHeight: 2 } }, p.steps.map((x) => h('li', { html: x }))),
      p.note ? callout('tip', 'NOTE', `<p>${p.note}</p>`) : null,
      h('a.btn', { href: `#/lecture/${p.lec}` }, `第${p.lec}回の講義へ`))))
  const hint = h('p.small', { style: { color: 'var(--mute)' } }, '練習法：タイトルだけ見て、白紙に自分で書く → 開いて照合。開くと数式が読み込まれます。')
  const openAll = h('button.op.ghost', { onclick: () => { dets.forEach((d) => (d.open = true)); typeset(box) } }, 'すべて開く')
  const closeAll = h('button.op.ghost', { onclick: () => dets.forEach((d) => (d.open = false)) }, 'すべて閉じる')
  const box = h('div', dets)
  return sec('ex-proof', 'Proofs', '証明集（そのまま答案に書ける形）', `試験の「証明問題」用。講義スライドの証明を、手順ごとに整理（${PROOF_ALL.length} 本）。`,
    hint, h('div.ctrl-row', openAll, closeAll), box)
}

/* ---------- 6. 図示練習ジェネレータ ---------- */
function generator() {
  let kind = ALL_GEN[0].id, n = 8, B = 7, mode = 'lin', cur = null, marked = false
  const stat = () => store.get('exam:gen', {})
  const sel = h('select', { 'aria-label': '問題の種類', style: { padding: '8px 12px', borderRadius: '12px', border: '1px solid var(--line-2)', background: 'var(--glass)', font: 'inherit', maxWidth: '100%' }, onchange: (e) => { kind = e.target.value; make() } },
    FIELDS.map(([f, label]) => h('optgroup', { label },
      ALL_GEN.filter((g) => MOCK_POOL[f].includes(g.id)).map((g) => h('option', { value: g.id }, `［第${GEN_META[g.id].lec}回］${g.label}`)))))
  const nSel = seg([[6, '6個'], [8, '8個'], [10, '10個（試験と同じ）']], 8, (v) => { n = v; make() })
  const bSel = seg([[5, 'B=5'], [7, 'B=7'], [11, 'B=11']], 7, (v) => { B = v; make() })
  const mSel = seg([['lin', '線形'], ['quad', '2次'], ['dbl', '2重']], 'lin', (v) => { mode = v; make() })
  const holder = h('div')
  const optRow = h('div.ctrl-row')
  const marks = h('div.ctrl-row.gen-mark', { style: { display: 'none' } })
  const counter = h('div.small', { style: { color: 'var(--mute)', marginTop: '8px' } })
  const paintCounter = () => {
    const all = Object.values(stat()).reduce((p, x) => ({ ok: p.ok + (x.ok || 0), ng: p.ng + (x.ng || 0) }), { ok: 0, ng: 0 })
    const me = stat()[kind] || { ok: 0, ng: 0 }
    counter.textContent = `この種類：○ ${me.ok || 0} / × ${me.ng || 0}　・　全体：${all.ok + all.ng} 問練習（正答率 ${all.ok + all.ng ? Math.round((all.ok / (all.ok + all.ng)) * 100) : 0}%）`
  }
  const record = (ok) => {
    if (marked) return
    marked = true
    const st = stat(); const e = st[kind] || { ok: 0, ng: 0 }
    e[ok ? 'ok' : 'ng']++; st[kind] = e; store.set('exam:gen', st); notifyStats(); paintCounter()
    marks.querySelectorAll('button').forEach((b) => (b.disabled = true))
    counter.textContent += ok ? '　✓ ○ を記録しました' : '　✓ × を記録しました（弱点ダッシュボードに反映）'
  }
  marks.append(h('span.small', { style: { color: 'var(--mute)' } }, '自己採点：'),
    h('button.op', { onclick: () => record(true) }, '○ できた'), h('button.op.ghost', { onclick: () => record(false) }, '× 間違えた'))
  let view = null
  const show = h('button.op', { onclick: () => view && view.reveal() }, '解答を見る')
  const make = () => {
    const g = ALL_GEN.find((x) => x.id === kind)
    cur = makeProblem(kind, n, { B, mode })
    marked = false
    marks.style.display = 'none'; marks.querySelectorAll('button').forEach((b) => (b.disabled = false))
    optRow.innerHTML = ''
    optRow.append(...[h('div.field', h('label', '個数'), nSel), g.needB ? h('div.field', h('label', 'B'), bSel) : null, g.needMode ? h('div.field', h('label', '探査'), mSel) : null].filter(Boolean))
    view = problemView(cur, { onReveal: () => { marks.style.display = '' } })
    holder.innerHTML = ''
    holder.append(view.el)
    paintCounter()
  }
  const root = h('div.lab-body', { style: { padding: '18px', border: 'var(--bd)', borderRadius: 'var(--r)', background: 'var(--panel)', boxShadow: 'var(--sh)' } },
    h('div.ctrl-row', h('div.field', h('label', '種類'), sel), h('button.op', { onclick: make }, '新しい問題を出す'), show),
    optRow, h('div.sep'), holder, marks, counter)
  make()
  return sec('ex-gen', 'Practice generator', `図示練習：ランダムな問題で手を動かす（${ALL_GEN.length} 種類）`, '紙に自分で解いてから「解答を見る」→ ○×で自己採点。記録は「弱点ダッシュボード」に集計されます。ヒープ・2 分探索木・AVL・ハッシュ・整列 8 種・木の巡回・グラフ（BFS／隣接行列）・待ち行列・互除法・フィボナッチ・動的計画法など、試験の図示問題の主要パターンを網羅。', root)
}

/* ---------- 応用問題（設計） ---------- */
function applied() {
  const dets = APPLIED.map((p) => h('details.card', { id: p.id, style: { padding: '14px 18px', marginBottom: '10px' } },
    h('summary', { style: { cursor: 'pointer', fontWeight: 900, display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' } },
      h('span.tag', p.tag), h('span.lec-pill', `第${p.lec}回`), h('span', { html: p.title })),
    h('div.prose', { style: { marginTop: '10px', maxWidth: 'none' } },
      h('div.narr', { html: p.q }),
      h('div.arr-name', '解答の流れ'),
      h('ol', { style: { paddingLeft: '1.4em', lineHeight: 2 } }, p.steps.map((x) => h('li', { html: x }))),
      callout('tip', '採点の観点', `<p>${p.point}</p>`),
      h('a.btn', { href: `#/lecture/${p.lec}` }, `第${p.lec}回の講義へ`))))
  const box = h('div', dets)
  return sec('ex-apply', 'Applied problems', `応用問題：データ構造を選んで設計する（${APPLIED.length} 題）`,
    '「どのデータ構造を」「操作を何回」「1 回いくらか」の 3 点を書けば計算量が出ます。まず自分で設計を書き、開いて照合しましょう。',
    h('div.ctrl-row', h('button.op.ghost', { onclick: () => { dets.forEach((d) => (d.open = true)); typeset(box) } }, 'すべて開く'), h('button.op.ghost', { onclick: () => dets.forEach((d) => (d.open = false)) }, 'すべて閉じる')), box)
}

/* ---------- 7. 比較表 ---------- */
function tables() {
  return sec('ex-table', 'Comparison', '整列とデータ構造の総まとめ表', null,
    sub('整列アルゴリズム（第8〜12回）'),
    table(['アルゴリズム', '最悪', '平均', '最良', '安定', '追加領域', 'メモ'], [
      ['バブルソート', 'O(n²)', 'O(n²)', 'O(n²)※', '○', 'O(1)', '比較は常に n(n−1)/2。※無交換で終了する改良版は最良 O(n)'],
      ['選択ソート', 'O(n²)', 'O(n²)', 'O(n²)', '×', 'O(1)', '交換は高々 n−1 回'],
      ['挿入ソート', 'O(n²)', 'O(n²)', 'O(n)', '○', 'O(1)', '整列済みに強い。逆順対の数 ＝ ずらす回数'],
      ['シェルソート', '—', 'O(n^1.25)', 'O(n)', '×', 'O(1)', '間隔を空けた挿入ソート'],
      ['ヒープソート', 'O(n log n)', 'O(n log n)', 'O(n log n)', '×', 'O(1)', 'Heapify O(n) + 取り出し n 回'],
      ['クイックソート', 'O(n²)', 'O(n log n)', 'O(n log n)', '×', 'O(log n)〜', '右端ピボットだと整列済みが最悪'],
      ['マージソート', 'O(n log n)', 'O(n log n)', 'O(n log n)', '○', 'O(n)', '外部整列。併合 n−1 回'],
      ['バケット／計数', 'O(n+m)', 'O(n+m)', 'O(n+m)', '○', 'O(n+m)', 'm 種類に限る。比較しない'],
      ['基数ソート', 'O(nk+Bk)', '同左', '同左', '○', 'O(n+B)', '下の桁から安定な整列'],
    ], (c, ri, ci) => (ci >= 1 && ci <= 3 ? (/n²/.test(c) ? 'on' : /n log n/.test(c) ? 'mid' : /O\(n\)|O\(n\+m\)/.test(c) ? 'o1' : '') : '')),
    sub('データ構造（第3〜7回）'),
    table(['データ構造', '検索', '挿入', '削除', '備考'], [
      ['配列リスト', 'O(1)（i 番目）／ O(n)（値）', 'O(n)', 'O(n)', '空間 O(K)'],
      ['連結リスト', 'O(n)', 'O(1)（位置既知）', 'O(1)（位置既知）', '探索込みなら O(n)'],
      ['スタック／待ち行列', 'TOP O(1)', 'O(1)', 'O(1)', '後入れ先出し／先入れ先出し'],
      ['ハッシュ（チェイン）', '平均 O(1)／最悪 O(|A|)', '同左', '同左', '末尾に追加'],
      ['ハッシュ（開番地）', '平均 O(1/(1−α))', '同左', '同左', 'α → 1 で急に悪化'],
      ['ヒープ', '最小 O(1)', 'O(log n)', 'DELETEMIN O(log n)', '高さ ⌊log₂ n⌋、Heapify O(n)'],
      ['2 分探索木', 'O(高さ)', 'O(高さ)', 'O(高さ)', '高さ ⌊log₂ n⌋〜n−1、inorder で整列 O(n)'],
      ['AVL 木', 'O(log n)', 'O(log n)', 'O(log n)', '回転 O(1)'],
      ['グラフ', '隣接行列 O(n²)／隣接リスト O(m+n)', '—', '—', 'BFS・DFS は O(n)（木）'],
    ]),
    sub('探索・設計'),
    table(['手法', '時間', '備考'], [
      ['線形探索', 'O(n)', '整列不要'],
      ['二分探索', 'O(log n)', '整列済み。[l, r) の半開区間'],
      ['フィボナッチ（素朴な再帰）', 'O(2ⁿ)', '呼出 2fₙ₊₁−1 回'],
      ['フィボナッチ（メモ化／ボトムアップ）', 'O(n)', '3 変数なら空間 O(1)'],
      ['部分和（総当たり）', 'O(n·2ⁿ)', '空間 O(n)'],
      ['部分和（動的計画法）', 'O(nb)', '空間 O(nb)、疑似多項式時間'],
    ]))
}

/* ---------- 8. 落とし穴 ---------- */
function pitfalls() {
  return sec('ex-pit', 'Pitfalls', '採点で差がつく落とし穴', 'ケアレスミスで落とすのがいちばんもったいない。', h('div.cols', { style: { '--c': 2 } }, PITFALLS.map(([a, b]) => h('div.card', h('h4', a), h('p', { html: b })))))
}

/* ---------- 9. 総合クイズ ---------- */
function examQuiz() {
  return sec('ex-quiz', 'Mixed quiz', '総合クイズ（第1〜13回を横断）', `${QUIZ_ALL.length} 問。答えを見るまえに紙で解くと効果的。`, quiz('exam', QUIZ_ALL))
}

/* ---------- ナビ ---------- */
function toc() {
  return h('nav.wrap', { 'aria-label': '試験対策の目次', style: { display: 'flex', gap: '8px', flexWrap: 'wrap', paddingBottom: '8px' } },
    SECTIONS.map(([id, t]) => h('button.tag', { style: { cursor: 'pointer', font: 'inherit', fontWeight: 700 }, onclick: () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, t)))
}

export function renderExam(root, LECTURES) {
  const cleanups = []
  root.append(
    h('section.page-hero.wrap', h('div.eyebrow', 'Exam prep'), h('h1', '試験対策'),
      h('p', '期末試験（2027年1月6日・第1〜13回）に向けた総まとめ。案内・各回チェック・問題例の解答・証明集・図示の練習問題をひとつに。')),
    toc(),
    info(cleanups), weak(LECTURES, cleanups), format(), checklist(LECTURES), samples(), proofs(), applied(), generator(), mock(cleanups, PROOF_ALL, APPLIED), tables(), pitfalls(), examQuiz(),
    h('div', { style: { height: '90px' } }))
  return () => cleanups.forEach((f) => f())
}
