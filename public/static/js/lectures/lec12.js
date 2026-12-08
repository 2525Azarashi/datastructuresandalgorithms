import { h, s, svgRoot, lab, Player, stat, callout, card, cols, formula, table, seg, parseNums, talk, point } from '../lib/ui.js'
import { codeView } from '../lib/code.js'

/* ---------------------------------------------------------
   第12回  整列のアルゴリズム(5): バケットソート，基数ソート（＋二分探索）
   --------------------------------------------------------- */

const CODE_CS = `
void counting_sort(int n, int m, int a[])
{
  int b[m]; // 各数字 k の出現個数を格納する配列
  int c[m]; // k 以下の出現個数を格納する配列
  int d[n]; // 出現個数に基づいて並び換えた結果を一時的に格納する配列

  for (int k = 0; k < m; k++)
    b[k] = 0; // それぞれの数字の出現個数を 0 で初期化

  // b[k] に k の出現個数を記録
  for (int i = 0; i < n; i++)
    b[a[i]]++; // 数字 a[i] が出現したので +1

  // c[k] に k 以下の出現個数を記録
  c[0] = b[0];
  for (int k = 1; k < m; k++)
    c[k] = c[k-1] + b[k];

  // 出現個数に従って配列 a の要素を並び換え → 配列 d に格納
  for (int i = n-1; i >= 0; i--) {
    int k = a[i];
    d[c[k]-1] = a[i];
    c[k]--;
  }

  for (int i = 0; i < n; i++)
    a[i] = d[i]; // 配列 d を配列 a にコピー
}`

const CODE_BS = `
int binary_search(int a[], int x, int l, int r)
{
  if (l == r) // 探索範囲に要素が無い -> 失敗
    return NO;

  int m = l + (r - l)/2;

  if (a[m] == x)     // x を発見 -> 成功
    return YES;
  else if (a[m] > x)
    return binary_search(a, x, l, m); // 探索範囲を左半分に
  else
    return binary_search(a, x, m+1, r); // 探索範囲を右半分に
}`

const PAL = ['#d8eeff', '#ffe0cc', '#d3f5e2', '#f1ecf8', '#fff3b8', '#ffd9e6', '#e0f0ff', '#e6f7c8', '#ffe8b8', '#e4dcff']

/** 小さなチップ（値＋添字ラベル） */
const chip = (txt, sub, { bg = '#fff', hot = false, dim = false } = {}) => h('span', {
  style: {
    display: 'inline-flex', flexDirection: 'column', alignItems: 'center', minWidth: '34px', padding: '3px 6px',
    borderRadius: '10px', border: '2px solid #3d2e54', background: hot ? '#ffd23f' : bg,
    boxShadow: hot ? '0 3px 0 #ff8a3d' : '0 2px 0 #3d2e54', fontFamily: 'var(--f-mono)', opacity: dim ? 0.45 : 1,
  },
}, h('b', { style: { fontSize: '14px' } }, String(txt)), sub != null ? h('small', { style: { fontSize: '9.5px', color: '#8a7f9e' } }, String(sub)) : null)

/** 添字つきセル行 */
const cellRow = (name, arr, { hi = [], pal = '#fff', labels = null, dim = false } = {}) =>
  h('div', { style: { marginTop: '8px' } },
    h('div.arr-name', { style: { marginTop: 0 }, html: name }),
    h('div', { style: { display: 'flex', gap: '5px', flexWrap: 'wrap' } },
      arr.map((v, i) => h('div', {
        style: {
          minWidth: '38px', padding: '4px 6px', borderRadius: '10px', border: '2px solid #3d2e54', textAlign: 'center',
          background: hi.includes(i) ? '#ffd23f' : v == null ? '#faf7f2' : pal,
          boxShadow: hi.includes(i) ? '0 3px 0 #ff8a3d' : '0 2px 0 #3d2e54', fontFamily: 'var(--f-mono)', opacity: dim ? 0.5 : 1,
        },
      },
      h('div', { style: { fontSize: '9.5px', color: '#8a7f9e' } }, labels ? labels[i] : `[${i}]`),
      h('div', { style: { fontSize: '14px', fontWeight: 800 } }, v == null ? '·' : String(v))))))

/* ========== LAB 12-1: バケットソート1（連結リスト・スライド 3〜4） ========== */
function bucketListLab() {
  const inp = h('input.txt', { value: '2 1 2 0 3 3 2 0 2 1', 'aria-label': '配列 a（0〜7 の整数）', style: { width: '260px' } })
  const board = h('div.stage', { style: { padding: '14px' } })
  const sts = h('div.stats'), narr = h('div.narr')
  const root = h('div')

  const render = (f) => {
    board.innerHTML = ''
    board.append(
      h('div.arr-name', { style: { marginTop: 0 } }, '入力の配列 a（右上の小さい数字は a の添字＝格納順 −1）'),
      h('div', { style: { display: 'flex', gap: '5px', flexWrap: 'wrap' } },
        f.a.map((v, i) => chip(v, `a[${i}]`, { bg: PAL[v % PAL.length], hot: f.hiA === i, dim: f.phase === 'extract' ? false : (f.phase === 'insert' && i > f.hiA) }))),
      h('div.arr-name', { html: `m = ${f.m} 個のバケツ（連結リスト）— 先頭に追加するので、新しい要素ほど<b>手前（head 側）</b>` }),
      h('div', { style: { display: 'grid', gap: '6px' } },
        f.buckets.map((lst, k) => h('div', { style: { display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' } },
          h('span', { style: { minWidth: '78px', fontWeight: 800, fontSize: '12.5px' } }, `${k} のバケツ →`),
          ...lst.map((nd) => chip(nd.v, `a[${nd.id}]`, { bg: PAL[nd.v % PAL.length], hot: f.hotNode === nd })),
          h('span', { style: { fontFamily: 'var(--f-mono)', fontSize: '12px', color: '#8a7f9e' } }, 'null')))),
      h('div.arr-name', { html: '出力の配列 a（<b>後ろから</b>埋めていく）' }),
      h('div', { style: { display: 'flex', gap: '5px', flexWrap: 'wrap' } },
        f.out.map((nd, i) => nd ? chip(nd.v, `←a[${nd.id}]`, { bg: PAL[nd.v % PAL.length], hot: f.hotNode === nd }) : chip('·', `[${i}]`, { bg: '#faf7f2' }))))
    sts.innerHTML = ''
    sts.append(
      stat('フェーズ', f.phase === 'insert' ? '② 仕分け（先頭に追加）' : f.phase === 'extract' ? '③ 取り出し（m−1 番から）' : '準備', 'cy'),
      stat('時間計算量', `O(n + m) = O(${f.a.length} + ${f.m})`, 'hl'),
      stat('安定性', f.stable == null ? '—' : f.stable ? '同じ値の元の順序を保持 ✓' : '崩れた ✗', 'li'))
    narr.innerHTML = f.msg
  }
  const player = new Player({ interval: 650, keyTarget: root, render })

  const build = () => {
    const raw = parseNums(inp.value).map((v) => Math.max(0, Math.min(7, Math.floor(v))))
    const a = (raw.length >= 2 ? raw.slice(0, 14) : [2, 1, 2, 0, 3, 3, 2, 0, 2, 1])
    const n = a.length, m = Math.max(...a) + 1
    const buckets = Array.from({ length: m }, () => [])
    const out = Array(n).fill(null)
    const snap = (o) => ({ a, m, phase: 'init', hiA: -1, hotNode: null, stable: null, ...o, buckets: buckets.map((l) => l.slice()), out: out.slice() })
    const F = [snap({ msg: `<b>① 初期化</b>：要素が 0〜${m - 1} の ${m} 種類なので、<b>${m} 個のバケツ（空の連結リスト）</b>を用意する（O(m)）。` })]
    a.forEach((v, i) => {
      const nd = { v, id: i }
      buckets[v].unshift(nd)
      F.push(snap({ phase: 'insert', hiA: i, hotNode: nd, msg: `<b>② 仕分け</b>：<code>a[${i}] = ${v}</code> を <b>${v} のバケツの先頭</b>に追加（先頭への追加は O(1)）。同じバケツでは後に来た要素ほど先頭側に並ぶ。` }))
    })
    let pos = n - 1
    for (let k = m - 1; k >= 0; k--) {
      buckets[k].forEach((nd) => {
        out[pos] = nd
        F.push(snap({ phase: 'extract', hotNode: nd, msg: `<b>③ 取り出し</b>：<b>${k} のバケツ</b>の先頭から <code>a[${nd.id}]=${nd.v}</code> を取り出し、出力の <code>a[${pos}]</code> に置く（後ろから前へ）。後に格納された要素が後ろに入るので<b>元の順序が保たれる（安定）</b>。` }))
        pos--
      })
    }
    let stable = true
    for (let i = 1; i < n; i++) if (out[i - 1].v === out[i].v && out[i - 1].id > out[i].id) stable = false
    F.push(snap({ phase: 'extract', stable, msg: `<b>整列完了！</b> 仕分けに O(n)、取り出しに O(n + m)（全バケツを見る O(m) ＋ 全要素 O(n)）なので全体で <b>O(n + m)</b>。<code>m = O(n)</code> なら <b>O(n)</b>！` }))
    player.load(F)
  }

  const preset = (v) => () => { inp.value = v; build() }
  inp.addEventListener('change', build)
  root.append(lab({
    title: 'LAB 12-1 — バケットソート 1：m 個の連結リスト（スライド 3〜4）',
    hint: '仕分け → まとめる。先頭に追加 ＋ m−1 番のバケツから取り出す ＝ 安定！',
    body: h('div',
      h('div.ctrl-row',
        h('div.field', h('label', '配列 a ='), inp),
        h('button.op', { onclick: build }, 'トレース生成'),
        h('button.op.ghost', { onclick: preset('2 1 2 0 3 3 2 0 2 1') }, '講義スライド4 (n=10, m=4)'),
        h('button.op.ghost', { onclick: preset('1 0 0 3 1 1 1 1 2 0 0 1') }, '課題1〜4の入力 (n=12)')),
      h('div.sep'),
      board,
      player.el,
      h('div', { style: { display: 'grid', gap: '10px', marginTop: '10px' } }, sts, narr)),
  }))
  build()
  return root
}

/* ========== LAB 12-2: バケットソート2（計数ソート）詳細ステッパ（スライド 5〜7・課題 1〜4） ========== */
function countingSortLab() {
  const inp = h('input.txt', { value: '1 0 0 3 1 1 1 1 2 0 0 1', 'aria-label': '配列 a（0〜9 の整数）', style: { width: '260px' } })
  const trk = h('input.txt', { value: '5', 'aria-label': '追跡する添字', style: { width: '56px' } })
  const code = codeView(CODE_CS)
  const board = h('div.stage', { style: { padding: '14px' } })
  const sts = h('div.stats'), narr = h('div.narr'), jumpRow = h('div.ctrl-row', { style: { marginTop: '6px' } }), detail = h('div')
  const root = h('div')

  const render = (f) => {
    board.innerHTML = ''
    board.append(
      cellRow('入力の配列 a', f.a, { hi: f.hiA, pal: '#fff8ef' }),
      cellRow('配列 b（k の出現個数）— 添字は k', f.b, { hi: f.hiB, pal: '#d8eeff', labels: f.b.map((_, k) => `k=${k}`) }),
      cellRow('配列 c（k 以下の出現個数）— 添字は k', f.c, { hi: f.hiC, pal: '#ffe0cc', labels: f.c.map((_, k) => `k=${k}`) }),
      cellRow('配列 d（並び換え結果）', f.d, { hi: f.hiD, pal: '#d3f5e2' }))
    code.cur(f.line)
    sts.innerHTML = ''
    sts.append(
      stat('いま実行中の行', `${f.line} 行目`, 'cy'),
      stat('n, m', `n = ${f.a.length}, m = ${f.b.length}`, 'hl'),
      stat('追跡中の a[' + f.trk + ']', f.trkMsg, 'li'))
    narr.innerHTML = f.msg
  }
  const player = new Player({ interval: 750, keyTarget: root, render })

  const build = () => {
    const raw = parseNums(inp.value).map((v) => Math.max(0, Math.min(9, Math.floor(v))))
    const a0 = raw.length >= 2 ? raw.slice(0, 16) : [1, 0, 0, 3, 1, 1, 1, 1, 2, 0, 0, 1]
    const n = a0.length, m = Math.max(...a0) + 1
    let t = Math.floor(+trk.value); if (!(t >= 0 && t < n)) t = Math.min(5, n - 1)
    const cur = a0.slice(), b = Array(m).fill(0), c = Array(m).fill(null), d = Array(n).fill(null)
    let trkPos = null
    const F = []
    const push = (o) => F.push({ a: cur.slice(), b: b.slice(), c: c.slice(), d: d.slice(), hiA: [], hiB: [], hiC: [], hiD: [], mark: null, trk: t, trkMsg: trkPos == null ? `a[${t}] = ${a0[t]}（まだ未決定）` : `a[${t}] = ${a0[t]} → <b>a[${trkPos}]</b>`, ...o })

    push({ line: 8, msg: `<b>7〜8行目</b>：<code>b[0..${m - 1}]</code> を 0 で初期化した（O(m)）。<code>c</code>, <code>d</code> はまだ空。` })
    a0.forEach((v, i) => {
      b[v]++
      push({ line: 12, hiA: [i], hiB: [v], msg: `<b>11〜12行目</b>：<code>a[${i}] = ${v}</code> が出現 → <code>b[${v}]++</code>（b[${v}] = ${b[v]}）。` })
    })
    push({ line: 13, mark: 13, hiB: b.map((_, k) => k), msg: `<b class="l">13行目に到達 ＝ 課題1の答え</b>：<code>b[0], b[1], … = ${b.join(' ')}</code>（各 k の出現個数。合計 = ${n}）。` })
    c[0] = b[0]
    push({ line: 15, hiC: [0], hiB: [0], msg: `<b>15行目</b>：<code>c[0] = b[0] = ${c[0]}</code>。` })
    for (let k = 1; k < m; k++) {
      c[k] = c[k - 1] + b[k]
      push({ line: 17, hiC: [k, k - 1], hiB: [k], msg: `<b>16〜17行目</b>：<code>c[${k}] = c[${k - 1}] + b[${k}] = ${c[k - 1]} + ${b[k]} = ${c[k]}</code>（${k} 以下の個数）。` })
    }
    push({ line: 18, mark: 18, hiC: c.map((_, k) => k), msg: `<b class="l">18行目に到達 ＝ 課題2の答え</b>：<code>c[0], c[1], … = ${c.join(' ')}</code>。<code>c[k]</code> は「k 以下の個数」＝ 値 k が入る<b>最後の位置の次</b>。` })
    for (let i = n - 1; i >= 0; i--) {
      const k = a0[i]
      const pos = c[k] - 1
      d[pos] = a0[i]
      const before = c[k]
      c[k]--
      if (i === t) trkPos = pos
      push({
        line: 23, hiA: [i], hiC: [k], hiD: [pos],
        msg: `<b>20〜23行目</b>（<code>i = ${i}</code>、<b>後ろから</b>）：<code>k = a[${i}] = ${k}</code>。<code>d[c[${k}]-1] = d[${before}-1] = d[${pos}]</code> に ${a0[i]} を格納し、<code>c[${k}]--</code>（→ ${c[k]}）。${i === t ? `<br><b>★ 追跡中の a[${t}] はここで d[${pos}] に入った！</b>` : ''}`,
      })
    }
    push({ line: 25, mark: 25, hiC: c.map((_, k) => k), msg: `<b class="l">25行目に到達 ＝ 課題3の答え</b>：<code>c[0], c[1], … = ${c.join(' ')}</code>。各 <code>c[k]</code> は <b>k 未満の要素の個数 ＝ 値 k が入る先頭位置</b>に変わった！` })
    for (let i = 0; i < n; i++) cur[i] = d[i]
    push({ line: 27, hiA: cur.map((_, i) => i), msg: `<b>26〜27行目</b>：<code>d</code> を <code>a</code> にコピー。整列完了！ 後ろから処理したので<b>安定</b>。${trkPos != null ? `<br><b class="l">課題4</b>：入力時の <code>a[${t}] = ${a0[t]}</code> は実行後 <b><code>a[${trkPos}]</code></b> に格納されている。` : ''}` })
    player.load(F)

    // ジャンプボタン
    jumpRow.innerHTML = ''
    ;[[13, '課題1：13行目へ'], [18, '課題2：18行目へ'], [25, '課題3：25行目へ']].forEach(([ln, lb]) => {
      const idx = F.findIndex((f) => f.mark === ln)
      jumpRow.appendChild(h('button.op.ghost', { onclick: () => { player.stop(); player.go(idx) } }, lb))
    })
    jumpRow.appendChild(h('button.op.ghost', { onclick: () => { player.stop(); player.go(F.length - 1) } }, '課題4：最後へ'))

    // 後ろから処理する表（スライド 6 下段）
    // 後ろから格納する表（再計算）
    const bb = Array(m).fill(0); a0.forEach((v) => bb[v]++)
    const c2 = [bb[0]]; for (let k = 1; k < m; k++) c2[k] = c2[k - 1] + bb[k]
    const rows = []
    for (let i = n - 1; i >= 0; i--) { const k = a0[i]; rows.push([`${i}`, `${k}`, `${c2[k]}`, `<b>${c2[k] - 1}</b>`]); c2[k]-- }
    detail.innerHTML = ''
    detail.appendChild(table(['i（後ろから）', 'k = a[i]', 'c[k]（減らす前）', '格納先 d[c[k]-1]'], rows))
  }

  const preset = (v, tr) => () => { inp.value = v; trk.value = tr; build() }
  inp.addEventListener('change', build); trk.addEventListener('change', build)
  root.append(lab({
    title: 'LAB 12-2 — バケットソート 2（計数ソート）完全トレーサ（スライド 5〜7・課題 1〜4 対応）',
    hint: 'b = 個数、c = k 以下の個数、d = 後ろから詰める。13・18・25 行目へ一発ジャンプ！',
    body: h('div',
      h('div.ctrl-row',
        h('div.field', h('label', '配列 a ='), inp),
        h('div.field', h('label', '追跡する添字 i ='), trk),
        h('button.op', { onclick: build }, 'トレース生成'),
        h('button.op.ghost', { onclick: preset('2 1 2 0 3 3 2 0 2 1', 5) }, '講義スライド5〜6 (n=10)'),
        h('button.op.ghost', { onclick: preset('1 0 0 3 1 1 1 1 2 0 0 1', 5) }, '課題1〜4 (n=12, a[5])')),
      jumpRow,
      h('div.sep'),
      h('div.lab-grid', board, code),
      player.el,
      h('div', { style: { display: 'grid', gap: '10px', marginTop: '10px' } }, sts, narr),
      h('details', { style: { marginTop: '10px' } }, h('summary', { style: { cursor: 'pointer', fontWeight: 700, fontSize: '13px' } }, '20〜24 行目の「後ろから」格納表を開く'), detail)),
  }))
  build()
  return root
}

/* ========== LAB 12-3: 基数ソート完全トレーサ（スライド 8・課題 5〜6） ========== */
function radixLab() {
  const inp = h('input.txt', { value: '496 800 105 109 207 887 686 541', 'aria-label': '正の整数の配列 a', style: { width: '300px' } })
  let B = 10
  const bSeg = seg([[10, 'B = 10'], [100, 'B = 100'], [16, 'B = 16'], [2, 'B = 2']], 10, (v) => { B = v; build() })
  const board = h('div.stage', { style: { padding: '14px' } })
  const sts = h('div.stats'), narr = h('div.narr'), jumpRow = h('div.ctrl-row', { style: { marginTop: '6px' } })
  const root = h('div')
  const dg = (v, p) => Math.floor(v / B ** p) % B
  const ds = (d) => (B === 16 ? d.toString(16).toUpperCase() : String(d))

  const render = (f) => {
    board.innerHTML = ''
    const row = (arr, p, hiAll) => h('div', { style: { display: 'flex', gap: '5px', flexWrap: 'wrap' } },
      arr.map((v, i) => chip(v, p >= 0 ? `桁=${ds(dg(v, p))}` : `a[${i}]`, { bg: p >= 0 ? PAL[dg(v, p) % PAL.length] : '#fff8ef', hot: hiAll })))
    if (f.p < 0) {
      board.append(h('div.arr-name', { style: { marginTop: 0 } }, '入力の配列 a'), row(f.before, -1))
    } else {
      board.append(
        h('div.arr-name', { style: { marginTop: 0 }, html: `${f.p + 1} 桁目（${B}<sup>${f.p}</sup> の位）の値で仕分ける前の配列 a（チップ下の「桁」が今回の仕分けキー）` }),
        row(f.before, f.p),
        h('div.arr-name', { html: `${B} 個のバケツ（空でないものだけ表示）— バケットソートは<b>安定</b>なので同じ桁の値は元の順` }),
        h('div', { style: { display: 'grid', gap: '6px' } },
          f.buckets.map((lst, d) => (lst.length ? h('div', { style: { display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' } },
            h('span', { style: { minWidth: '78px', fontWeight: 800, fontSize: '12.5px' } }, `${ds(d)} のバケツ →`),
            ...lst.map((v) => chip(v, null, { bg: PAL[d % PAL.length] }))) : null))),
        h('div.arr-name', { html: `${f.p + 1} 桁目まで整列しおえた後の配列 a` }),
        row(f.after, -1, f.last))
    }
    sts.innerHTML = ''
    sts.append(
      stat('基数 B / 桁数 k', `B = ${B}, k = ${f.k}`, 'cy'),
      stat('1 回のバケットソート', `O(n + B) = O(${f.n} + ${B})`, 'hl'),
      stat('全体 O(nk + Bk)', `${f.k} × (${f.n} + ${B}) = ${f.k * (f.n + B)}`, 'li'))
    narr.innerHTML = f.msg
  }
  const player = new Player({ interval: 1100, keyTarget: root, render })

  const build = () => {
    const raw = parseNums(inp.value).map((v) => Math.max(0, Math.floor(v)))
    const a = raw.length >= 2 ? raw.slice(0, 14) : [496, 800, 105, 109, 207, 887, 686, 541]
    const n = a.length
    const mx = Math.max(...a)
    let k = 1
    while (B ** k <= mx) k++
    let cur = a.slice()
    const F = [{ p: -1, before: cur.slice(), n, k, msg: `入力 <b>${n} 個</b>。最大値 ${mx} は基数 <b>B = ${B}</b> で <b>k = ${k} 桁</b>。<b>下位の桁から</b> k 回、安定なバケットソートを行う（スライド 8）。` }]
    for (let p = 0; p < k; p++) {
      const buckets = Array.from({ length: B }, () => [])
      cur.forEach((v) => buckets[dg(v, p)].push(v))
      const after = buckets.flat()
      const f = { p, before: cur.slice(), buckets, after, n, k, last: p === k - 1, msg: `<b>${p + 1} 桁目</b>：各要素の「${p + 1} 桁目」の値 0〜${B - 1} をキーにバケットソート（m = B = ${B}）。結果：<code>${after.join(' ')}</code>${p === k - 1 ? '<br><b class="l">全桁を整列しおえたので完全に整列！</b>' : ''}` }
      F.push(f)
      cur = after
    }
    player.load(F)
    jumpRow.innerHTML = ''
    for (let p = 0; p < k; p++) jumpRow.appendChild(h('button.op.ghost', { onclick: () => { player.stop(); player.go(p + 1) } }, `${p + 1} 桁目まで終了`))
  }

  const preset = (v, b = 10) => () => { inp.value = v; B = b; build() }
  inp.addEventListener('change', build)
  root.append(lab({
    title: 'LAB 12-3 — 基数ソート完全トレーサ（スライド 8・課題 5〜6 対応）',
    hint: '下位の桁から順に、桁ごとの安定バケットソート。前の桁の順序が保たれるのが安定性のおかげ',
    body: h('div',
      h('div.ctrl-row',
        h('div.field', h('label', '整数 a ='), inp),
        bSeg,
        h('button.op', { onclick: build }, 'トレース生成'),
        h('button.op.ghost', { onclick: preset('571 428 578 206 813') }, '講義スライド8 (n=5)'),
        h('button.op.ghost', { onclick: preset('496 800 105 109 207 887 686 541') }, '課題5〜6 (n=8)')),
      jumpRow,
      h('div.sep'),
      board,
      player.el,
      h('div', { style: { display: 'grid', gap: '10px', marginTop: '10px' } }, sts, narr)),
  }))
  build()
  return root
}

/* ========== LAB 12-4: 基数 B の選び方（スライド 8〜9） ========== */
function baseChoiceLab() {
  let n = 1000, bits = 32
  const nSel = seg([[10, 'n = 10'], [1000, 'n = 1,000'], [100000, 'n = 10⁵'], [1000000, 'n = 10⁶']], 1000, (v) => { n = v; draw() })
  const bitSlider = h('input', { type: 'range', min: 8, max: 63, value: 32, 'aria-label': '値の bit 数', style: { width: '180px' } })
  const bitVal = h('b.mono', '32')
  const stage = h('div.stage', { style: { padding: '14px' } })
  const sts = h('div.stats'), narr = h('div.narr')

  const draw = () => {
    bitVal.textContent = String(bits)
    const rows = []
    for (let j = 1; j <= 16; j++) {
      const B = 2 ** j
      const k = Math.ceil(bits / j)
      rows.push({ B, k, cost: k * (n + B) })
    }
    const best = rows.reduce((p, q) => (q.cost < p.cost ? q : p))
    const mx = Math.max(...rows.map((r) => r.cost))
    stage.innerHTML = ''
    const wrap = h('div', { style: { display: 'grid', gap: '6px' } })
    rows.forEach((r) => {
      const pct = Math.max(2, Math.round((r.cost / mx) * 100))
      const isBest = r === best
      wrap.appendChild(h('div', { style: { display: 'grid', gridTemplateColumns: '92px 1fr 180px', gap: '8px', alignItems: 'center', fontSize: '12.5px' } },
        h('b.mono', `B = ${r.B.toLocaleString()}`),
        h('div', { style: { height: '16px', background: '#f4efe8', borderRadius: '99px', border: '2px solid #3d2e54', overflow: 'hidden' } },
          h('div', { style: { width: `${pct}%`, height: '100%', background: isBest ? '#2fbf71' : r.B < 100 ? '#ff5c8a' : '#3fa9f5', transition: 'width .25s' } })),
        h('span.mono', `k=${r.k}, 回数≈${r.cost.toLocaleString()}${isBest ? ' ★最小' : ''}`)))
    })
    stage.appendChild(wrap)
    sts.innerHTML = ''
    sts.append(
      stat('このモデルでの最小', `B = ${best.B.toLocaleString()}（k = ${best.k}）`, 'li'),
      stat('スライドの結論（実測）', 'B = 256 が最適、次点 512', 'hl'),
      stat('例: n=5, m=1,000 の比較', `バケット O(n+m)=1005 ／ 基数 B=10, k=3: 3×(5+10)=45`, 'cy'))
    narr.innerHTML = `<b>読み方</b>：B を小さくすると 1 回のバケツ処理は軽いが桁数 <code>k</code> が増える（<span style="color:#cf2560">赤</span>）。B を大きくすると k は減るがバケツ B 個の初期化・集計が重くなる（青）。両方のバランスで $O(nk + Bk)$ が最小になる B が存在する。<br>※ ここでは単純な操作回数モデル（$k(n+B)$）で計算している。実測（スライド 9）では <b>キャッシュ等の影響</b>で B = 256（次点 512）が最適とされ、2 のべき乗はビットシフトと相性が良い。`
  }
  bitSlider.addEventListener('input', (e) => { bits = +e.target.value; draw() })
  const root = lab({
    title: 'LAB 12-4 — 基数 B の選び方：大きくても小さくても遅い（スライド 8〜9）',
    hint: 'm = B^k と置いたときの時間計算量 O(nk + Bk)。B = 2^j で k = ⌈bit 数 / j⌉',
    body: h('div',
      h('div.ctrl-row', nSel, h('div.field', h('label', '値の bit 数 ='), bitSlider, bitVal)),
      h('div.sep'),
      stage,
      h('div', { style: { display: 'grid', gap: '10px', marginTop: '12px' } }, sts, narr)),
  })
  draw()
  return root
}

/* ========== LAB 12-5: 二分探索トレーサ（スライド 11〜14・課題 7〜10） ========== */
function binarySearchLab() {
  const inp = h('input.txt', { value: '0 1 4 6 12 13 32 42 49 51 55 59 61 66 68 73 86 87 91 98', 'aria-label': '整列済みの配列 a', style: { width: '340px' } })
  const xIn = h('input.txt', { value: '45', 'aria-label': '探す値 x', style: { width: '70px' } })
  const code = codeView(CODE_BS)
  const board = h('div.stage', { style: { padding: '14px' } })
  const sts = h('div.stats'), narr = h('div.narr'), tblBox = h('div')
  const root = h('div')

  const render = (f) => {
    board.innerHTML = ''
    const n = f.a.length
    if (n <= 24) {
      board.append(h('div', { style: { display: 'flex', gap: '5px', flexWrap: 'wrap' } },
        f.a.map((v, i) => {
          const inR = i >= f.l && i < f.r
          const isM = f.m != null && i === f.m
          return h('div', {
            style: {
              minWidth: '40px', padding: '4px 6px', borderRadius: '10px', border: '2px solid #3d2e54', textAlign: 'center',
              background: isM ? '#ffd23f' : inR ? '#d8eeff' : '#f4efe8', opacity: inR ? 1 : 0.4,
              boxShadow: isM ? '0 3px 0 #ff8a3d' : '0 2px 0 #3d2e54', fontFamily: 'var(--f-mono)',
            },
          }, h('div', { style: { fontSize: '9.5px', color: '#8a7f9e' } }, `[${i}]`), h('div', { style: { fontSize: '14px', fontWeight: 800 } }, String(v)),
          h('div', { style: { fontSize: '9.5px', fontWeight: 800, color: '#cf2560', minHeight: '12px' } }, i === f.l && i === f.m ? 'l,m' : i === f.l ? 'l' : isM ? 'm' : ''))
        })),
      h('div', { style: { fontSize: '11.5px', color: '#8a7f9e', marginTop: '6px' } }, '※ 探索範囲は a[l] 〜 a[r-1]（r は含まない）。青＝探索範囲、黄＝中心点 m'))
    } else {
      const pl = (f.l / n) * 100, pw = Math.max(0.6, ((f.r - f.l) / n) * 100), pm = f.m != null ? (f.m / n) * 100 : null
      board.append(
        h('div', { style: { fontSize: '12.5px', marginBottom: '6px' } }, `要素数 n = ${n.toLocaleString()}。探索範囲の大きさ = r − l = ${(f.r - f.l).toLocaleString()}`),
        h('div', { style: { position: 'relative', height: '26px', background: '#f4efe8', border: '2px solid #3d2e54', borderRadius: '99px', overflow: 'hidden' } },
          h('div', { style: { position: 'absolute', left: `${pl}%`, width: `${pw}%`, top: 0, bottom: 0, background: '#3fa9f5', transition: 'all .25s' } }),
          pm != null ? h('div', { style: { position: 'absolute', left: `${pm}%`, width: '3px', top: 0, bottom: 0, background: '#cf2560' } }) : null))
    }
    code.cur(f.line)
    sts.innerHTML = ''
    sts.append(
      stat('binary_search の呼出', `${f.call} 回目`, 'hl'),
      stat('引数 (l, r)', `l = ${f.l}, r = ${f.r}`, 'cy'),
      stat('中心点 m', f.m == null ? '—（l == r）' : `m = ${f.m}, a[m] = ${f.a[f.m]}`, 'li'),
      stat('範囲の大きさ r − l', `${f.r - f.l}`))
    narr.innerHTML = f.msg
  }
  const player = new Player({ interval: 1000, keyTarget: root, render })

  const build = () => {
    const raw = parseNums(inp.value)
    const a = (raw.length >= 1 ? raw.slice(0, 40) : [4, 12, 18, 21, 25, 30, 37, 42, 51, 58, 62, 63, 68, 79, 82, 83, 84, 87, 92, 95]).slice().sort((p, q) => p - q)
    const x = Number(xIn.value)
    runOn(a, Number.isFinite(x) ? x : 45)
  }
  const runOn = (a, x) => {
    const n = a.length
    const F = [], log = []
    const go = (l, r) => {
      const call = log.length + 1
      if (l === r) {
        log.push({ l, r, m: null, am: null, eq: null, gt: null })
        F.push({ a, l, r, m: null, call, line: 4, msg: `<b>${call} 回目</b> <code>binary_search(a, ${x}, ${l}, ${r})</code>：<code>l == r</code>（探索範囲に要素なし）→ <b class="l">NO を返す</b>（3〜4行目）。` })
        return 'NO'
      }
      const m = l + Math.floor((r - l) / 2)
      const am = a[m]
      if (am === x) {
        log.push({ l, r, m, am, eq: true, gt: null })
        F.push({ a, l, r, m, call, line: 9, msg: `<b>${call} 回目</b> <code>binary_search(a, ${x}, ${l}, ${r})</code>：<code>m = ${l} + (${r} − ${l})/2 = ${m}</code>、<code>a[${m}] = ${am} == x</code> → <b class="l">YES を返す</b>（8〜9行目）。` })
        return 'YES'
      }
      if (am > x) {
        log.push({ l, r, m, am, eq: false, gt: true })
        F.push({ a, l, r, m, call, line: 11, msg: `<b>${call} 回目</b> <code>binary_search(a, ${x}, ${l}, ${r})</code>：<code>m = ${m}</code>、<code>a[${m}] = ${am} &gt; ${x}</code> → <b>左半分</b>へ <code>binary_search(a, x, ${l}, ${m})</code>（10〜11行目）。` })
        return go(l, m)
      }
      log.push({ l, r, m, am, eq: false, gt: false })
      F.push({ a, l, r, m, call, line: 13, msg: `<b>${call} 回目</b> <code>binary_search(a, ${x}, ${l}, ${r})</code>：<code>m = ${m}</code>、<code>a[${m}] = ${am} &lt; ${x}</code> → <b>右半分</b>へ <code>binary_search(a, x, ${m + 1}, ${r})</code>（12〜13行目）。` })
      return go(m + 1, r)
    }
    const res = go(0, n)
    const last = F[F.length - 1]
    F.push({ ...last, msg: `<b class="l">探索終了：${res}</b>（x = ${x}）。<b>呼び出し回数 = ${log.length} 回</b>（最初の <code>binary_search(a, x, 0, ${n})</code> を含む）。<br>引数 l の列：<code>${log.map((q) => q.l).join(' ')}</code> ／ 引数 r の列：<code>${log.map((q) => q.r).join(' ')}</code>` })
    player.load(F)
    tblBox.innerHTML = ''
    if (log.length <= 30) {
      tblBox.appendChild(table(['回', 'l', 'm', 'r', 'a[m] == x?', 'a[m] > x?'], log.map((q, i) => [`${i + 1}`, `${q.l}`, q.m == null ? '—' : `${q.m}`, `${q.r}`, q.eq == null ? '—' : q.eq ? 'Yes' : 'No', q.gt == null ? '—' : q.gt ? 'Yes' : 'No'])))
    }
  }

  const preset = (arr, x) => () => { inp.value = arr.join(' '); xIn.value = String(x); build() }
  inp.addEventListener('change', build); xIn.addEventListener('change', build)
  const q10 = () => {
    inp.value = '（0, 4, 8, …, 10000：2501 個の 4 の倍数）'
    xIn.value = '10'
    const a = Array.from({ length: 2501 }, (_, i) => 4 * i)
    runOn(a, 10)
  }
  root.append(lab({
    title: 'LAB 12-5 — 二分探索 binary_search 完全トレーサ（スライド 11〜14・課題 7〜10 対応）',
    hint: '毎回、探索範囲を半分にする。呼出回数・l・r の列がそのまま答えになる',
    body: h('div',
      h('div.ctrl-row',
        h('div.field', h('label', '整列済み配列 a ='), inp),
        h('div.field', h('label', 'x ='), xIn),
        h('button.op', { onclick: build }, 'トレース生成')),
      h('div.ctrl-row', { style: { marginTop: '6px' } },
        h('button.op.ghost', { onclick: preset([4, 12, 18, 21, 25, 30, 37, 42, 51, 58, 62, 63, 68, 79, 82, 83, 84, 87, 92, 95], 42) }, 'スライド13 x=42'),
        h('button.op.ghost', { onclick: preset([4, 12, 18, 21, 25, 30, 37, 42, 51, 58, 62, 63, 68, 79, 82, 83, 84, 87, 92, 95], 85) }, 'スライド13 x=85'),
        h('button.op.ghost', { onclick: preset([0, 1, 4, 6, 12, 13, 32, 42, 49, 51, 55, 59, 61, 66, 68, 73, 86, 87, 91, 98], 45) }, '課題7〜9 (x=45)'),
        h('button.op.ghost', { onclick: q10 }, '課題10 (4の倍数, x=10)')),
      h('div.sep'),
      h('div.lab-grid', board, code),
      player.el,
      h('div', { style: { display: 'grid', gap: '10px', marginTop: '10px' } }, sts, narr),
      h('details', { style: { marginTop: '10px' } }, h('summary', { style: { cursor: 'pointer', fontWeight: 700, fontSize: '13px' } }, 'スライド 13 形式の実行表を開く'), tblBox)),
  }))
  build()
  return root
}

/* ========== LAB 12-6: 二分探索で方程式 f(x)=0 を解く（スライド 15）＋ 最悪呼出回数 ========== */
function bisectionLab() {
  let eps = 0.01
  const epsSeg = seg([[1, 'ε = 1'], [0.1, 'ε = 0.1'], [0.01, 'ε = 0.01'], [0.0001, 'ε = 0.0001']], 0.01, (v) => { eps = v; build() })
  const board = h('div.stage', { style: { padding: '14px' } })
  const sts = h('div.stats'), narr = h('div.narr'), worstBox = h('div')
  const root = h('div')
  const f = (x) => (x <= 0 ? -100 : x * Math.log2(x) - 100)
  const XMIN = 0, XMAX = 50
  const W = 560, H = 210, px = 36, py = 14

  const render = (fr) => {
    board.innerHTML = ''
    const svg = svgRoot(W, H, { class: 'sort-svg', role: 'img', 'aria-label': 'f(x) = x log2 x − 100 の二分探索' })
    const X = (x) => px + ((x - XMIN) / (XMAX - XMIN)) * (W - px - 10)
    const Y = (v) => py + ((200 - v) / 300) * (H - py * 2)
    svg.appendChild(s('line', { x1: px, y1: Y(0), x2: W - 10, y2: Y(0), stroke: '#8a7f9e', 'stroke-width': 1.5 }))
    svg.appendChild(s('text', { x: 4, y: Y(0) + 4, fill: '#8a7f9e', 'font-size': 10, 'font-family': 'var(--f-mono)', text: 'y=0' }))
    let d = ''
    for (let i = 0; i <= 200; i++) { const x = XMIN + (i / 200) * (XMAX - XMIN); d += `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(f(x)).toFixed(1)}` }
    svg.appendChild(s('path', { d, fill: 'none', stroke: '#3d2e54', 'stroke-width': 2.5 }))
    svg.appendChild(s('rect', { x: X(fr.lo), y: py, width: Math.max(2, X(fr.hi) - X(fr.lo)), height: H - py * 2, fill: 'rgba(63,169,245,0.18)', stroke: '#3fa9f5', 'stroke-dasharray': '4 3' }))
    if (fr.mid != null) {
      svg.appendChild(s('line', { x1: X(fr.mid), y1: py, x2: X(fr.mid), y2: H - py, stroke: '#cf2560', 'stroke-width': 2.4 }))
      svg.appendChild(s('circle', { cx: X(fr.mid), cy: Y(f(fr.mid)), r: 5, fill: '#ffd23f', stroke: '#3d2e54', 'stroke-width': 2 }))
    }
    ;[0, 12.5, 25, 37.5, 50].forEach((t) => svg.appendChild(s('text', { x: X(t), y: H - 1, fill: '#8a7f9e', 'font-size': 10, 'font-family': 'var(--f-mono)', 'text-anchor': 'middle', text: String(t) })))
    board.appendChild(svg)
    sts.innerHTML = ''
    sts.append(
      stat('反復', `${fr.it} 回目`, 'hl'),
      stat('探索範囲 [xmin, xmax]', `[${fr.lo.toFixed(4)}, ${fr.hi.toFixed(4)}]`, 'cy'),
      stat('中心 x と f(x)', fr.mid == null ? '—' : `${fr.mid.toFixed(4)}, ${f(fr.mid).toFixed(3)}`, 'li'),
      stat('範囲の幅', fr.w.toFixed(5)))
    narr.innerHTML = fr.msg
  }
  const player = new Player({ interval: 800, keyTarget: root, render })

  const build = () => {
    let lo = XMIN, hi = XMAX, it = 0
    const F = [{ lo, hi, mid: null, it, w: hi - lo, msg: `<code>f(x) = x log₂ x − 100</code>（<b>単調増加</b>）。<code>f(xmin) &lt; 0 &lt; f(xmax)</code> から解 <code>f(x) = 0</code> が [0, 50] にあることがわかる。` }]
    while (hi - lo > eps) {
      const mid = (lo + hi) / 2
      it++
      const neg = f(mid) < 0
      if (neg) lo = mid; else hi = mid
      F.push({ lo, hi, mid, it, w: hi - lo, msg: `<b>${it} 回目</b>：中心 <code>x = ${mid.toFixed(4)}</code>、<code>f(x) = ${f(mid).toFixed(3)}</code> ${neg ? '&lt; 0 → 解は<b>右半分</b>（xmin ← x）' : '&gt; 0 → 解は<b>左半分</b>（xmax ← x）'}。範囲の幅は ${(hi - lo).toFixed(5)}。` })
    }
    const sol = (lo + hi) / 2
    F.push({ lo, hi, mid: sol, it, w: hi - lo, msg: `<b class="l">範囲が ε = ${eps} 以下になったので終了</b>：<code>x ≈ ${sol.toFixed(3)}</code>（スライドの答え x ≈ 22.32）。反復回数 <b>${it} 回</b> ≈ <code>log₂((xmax − xmin)/ε) = log₂(${(XMAX - XMIN) / eps}) ≈ ${Math.log2((XMAX - XMIN) / eps).toFixed(1)}</code> → 時間計算量 <b>O(log₂(xmax − xmin))</b>。` })
    player.load(F)
  }

  const drawWorst = () => {
    worstBox.innerHTML = ''
    const ns = [1, 3, 7, 15, 20, 100, 1000, 1000000]
    worstBox.appendChild(table(['要素数 n', '最悪の呼出回数（x が無いとき）', '⌊log₂ n⌋ + 2'], ns.map((n) => {
      // 探索範囲の大きさ n → ⌊n/2⌋ → … → 0 まで再帰する。最初の呼出を 1 回に含める
      let cnt = 1, sz = n
      while (sz > 0) { sz = Math.floor(sz / 2); cnt++ }
      return [n.toLocaleString(), `<b>${cnt}</b>`, `${Math.floor(Math.log2(n)) + 2}`]
    })))
  }
  build(); drawWorst()
  root.append(lab({
    title: 'LAB 12-6 — 二分探索で f(x) = 0 を解く／最悪呼出回数（スライド 14〜15）',
    hint: '「配列が昇順」と「f が単調増加」は同じ条件。範囲を半分にして O(log₂(xmax − xmin))',
    body: h('div',
      h('div.ctrl-row', epsSeg, h('button.op', { onclick: build }, 'やり直す')),
      h('div.sep'),
      board,
      player.el,
      h('div', { style: { display: 'grid', gap: '10px', marginTop: '10px' } }, sts, narr),
      h('div.arr-name', { html: '最悪呼出回数（スライド 14）：探索範囲の大きさが 0 になるまで再帰する' }),
      worstBox),
  }))
  return root
}

/* ========== 講義本体 ========== */
export default {
  n: 12,
  title: '整列のアルゴリズム (5)',
  sub: 'バケットソート・基数ソート（比較なしの整列）と二分探索',
  en: 'Bucket Sort, Radix Sort & Binary Search',
  tags: ['バケットソート', '計数ソート', '基数ソート', '比較なし整列', 'O(n)', '二分探索'],
  mini: '<svg viewBox="0 0 120 60"><g stroke="#3d2e54" stroke-width="1.7" fill="none"><rect x="8" y="22" width="20" height="32" rx="4" fill="#d8eeff"/><rect x="34" y="22" width="20" height="32" rx="4" fill="#ffe0cc"/><rect x="60" y="22" width="20" height="32" rx="4" fill="#d3f5e2"/><rect x="86" y="22" width="20" height="32" rx="4" fill="#f1ecf8"/><circle cx="18" cy="12" r="5" fill="#ff8a3d"/><path d="M18 18 L18 26" stroke-width="2"/></g></svg>',
  goals: [
    'バケットソート（連結リスト版・計数ソート版）の手順を説明し、時間計算量 O(n + m) と安定性を述べられる',
    '計数ソートの配列 b（出現個数）・c（k 以下の個数）・d（結果）の中身を、疑似コードの行番号を指定してトレースできる',
    '基数ソートが「桁ごとの安定なバケットソート」であることと、時間計算量 O(nk + Bk)・基数 B の選び方を説明できる',
    '比較なしの整列が入力の制約（種類数 m・桁数）の導入で、比較整列の下限 Ω(n log n) を超えて O(n) を実現できる理由を説明できる',
    '二分探索 binary_search の動作（l, m, r の変化）をトレースし、呼出回数が O(log₂ n) になる理由を説明できる',
  ],
  chapters: [
    {
      id: 'bucket', k: 'BUCKET SORT', title: 'バケットソート：仕分け → まとめる（連結リスト版）',
      build: (el) => el.append(
        talk(`S: 第11回の最後に「2 要素の比較だけを使う整列は最悪 $\\Omega(n \\log_2 n)$ より速くできない」って話をしたよね。
R: はい！ じゃあ <b>「比較を使わなければ」</b> 壁を破れるかも、って予告されてました。
S: それが今回の<b>整列アルゴリズム（比較なし）</b>だよ。ただし<b>入力に制約</b>を付ける。バケットソートでは「要素は <b>m 種類のどれか</b>（講義では $0, 1, \\dots, m-1$）」と限定するんだ（スライド 2〜3）。
R[think]: 制約を付けるかわりに速くなる、ってことですか？
S: その通り！ アイデアは<b>「m 個のバケツに仕分けて、バケツ順にまとめる」</b>だけ。$n=10, m=4$ なら、2 の要素は 2 のバケツへ、0 は 0 のバケツへ…と投げ込んで、0→1→2→3 の順に取り出せば整列済み！
S: 実現方法 1（スライド 4）は <b>m 個の連結リスト</b>を使う。手順はこう：
1. m 個のバケツ（空の連結リスト）を初期化
2. 配列 a を走査して、各バケツの<b>先頭</b>に要素を追加
3. 各バケツから取り出して並べる。ただし<b>m−1 番目のバケツから</b>取り出す（<b>安定性</b>のため）
R: 先頭に追加して、しかも後ろのバケツから取り出すのは、どうしてなんでしょう？
S: 先頭に追加すると、同じバケツでは<b>後に入れた要素ほど手前</b>に並ぶよね。取り出した順に<b>出力の後ろから</b>詰めていくと、同じ値の中で元の順序が保たれる。だから安定性「<b>有</b>」。これが次の基数ソートで<b>決定的に重要</b>になるよ！`),
        bucketListLab(),
        callout('tip', '時間計算量はどうなる？', '<p>初期化 <b>O(m)</b> ＋ 仕分け <b>O(n)</b> ＋ 取り出し <b>O(n + m)</b>（全バケツを見に行く O(m)＋全要素 O(n)）で、全体 <b>O(n + m)</b>。<code>m = O(n)</code> なら <b>O(n)</b>（スライド 4・7）。</p>'),
        point('<b>バケットソート</b>は要素を <b>m 種類</b>に限定し、<b>m 個のバケツに仕分け→まとめる</b>整列。<b>2 要素の比較を使わない</b>ので <b>O(n + m)</b>（<code>m = O(n)</code> なら O(n)）。バケツの先頭追加と m−1 番からの取り出しで<b>安定性を有する</b>。'),
      ),
    },
    {
      id: 'counting', k: 'COUNTING SORT', title: 'バケットソート 2（計数ソート）と疑似コードのトレース',
      build: (el) => el.append(
        talk(`S: 実現方法 2（スライド 5〜7）は連結リストを使わず、<b>配列 a の各要素の個数を数えて、並べ替え後の位置を計算で求める</b>。これは<b>計数ソート（counting sort）</b>とも呼ばれるよ。
R: 位置を計算で…？
S: 値 $x$ が入る場所は「<b>$(x-1)$ 以下の個数</b>」から「<b>$(x$ 以下の個数$) - 1$</b>」までの連続した区間になる。だから「<b>k 以下の個数</b>」さえ分かれば位置が決まるんだ。手順は 4 つ：
1. 各要素の個数を数えて<b>配列 b</b> に入れる（<code>b[k]</code> = k の個数）
2. b から「k 以下の個数」を計算して<b>配列 c</b> に入れる（累積和！）
3. <b>配列 a を後ろから</b>見て、<code>d[c[k]-1] = a[i]; c[k]--</code> で<b>配列 d</b> の位置に入れる
4. 配列 d を配列 a にコピー
R[wow]: 後ろから見るのは、さっきの安定性と同じ理由ですか？
S: そう！ 同じ値の<b>最後の要素</b>を<b>一番後ろの位置</b>へ、その前の要素を 1 つ前へ…と置くから、元の順序が保たれる！
S: 課題 1〜4 は、このコードの <b>13 行目・18 行目・25 行目に到達したときの配列の中身</b>を聞いているよ。下のトレーサの「ジャンプ」ボタンで一発で見られるし、<b>課題 4</b> は追跡する添字 <code>i</code> を指定すれば行き先が分かる！`),
        callout('tip', '課題 1〜4 対策：どの行で何が入っている？', '<p><b>13 行目</b>：b の集計が終わった直後 ＝ <code>b[k]</code> は <b>k の個数</b>。<b>18 行目</b>：c の累積計算が終わった直後 ＝ <code>c[k]</code> は <b>k 以下の個数</b>。<b>25 行目</b>：d への格納ループが終わった直後 ＝ 各 <code>c[k]</code> は <b>k 未満の個数</b>（値 k が入る先頭位置）に変わっている（格納するたびに c[k]-- したため）。</p>'),
        countingSortLab(),
        talk(`R: 時間計算量はどうなりますか？
S: スライド 7 の通り、各部分を見ればいい：
・b の初期化（7〜8行目）：<b>O(m)</b>　・個数のカウント（11〜12行目）：<b>O(n)</b>
・c の計算（15〜17行目）：<b>O(m)</b>　・d への格納（20〜24行目）：<b>O(n)</b>　・コピー（26〜27行目）：<b>O(n)</b>
R: 合計で $O(n + m)$ で、バケットソート 1 と同じなんですね！ $m = O(n)$ なら両方 $O(n)$！`),
        point('計数ソートは <b>b（個数）→ c（k 以下の個数）→ 後ろから d に格納</b> の順。<code>d[c[k]-1] = a[i]; c[k]--</code> の「<b>後ろから</b>」が安定性の鍵。時間計算量は <b>O(m) + O(n) + O(m) + O(n) + O(n) = O(n + m)</b>。'),
      ),
    },
    {
      id: 'radix', k: 'RADIX SORT', title: '基数ソート：桁ごとのバケットソートと基数 B の選び方',
      build: (el) => el.append(
        talk(`S: バケットソートの<b>短所</b>は、要素の種類 $m$ が大きいと遅いこと。例えば $m = 1{,}000$ で $n = 5$ のとき、<code>571 428 578 206 813</code> の 5 個を並べるのに <b>1,000 個のバケツ</b>を初期化したり集計したりするのは無駄だよね（スライド 8）。
R: たしかに！ バケツの処理のほうが重いです。
S: そこで<b>桁ごとにバケットソート</b>する。要素の種類 $m = B^k$（<b>基数 B</b>、<b>k 桁</b>）と置いて、<b>下位の桁から順に k 回</b>のバケットソート（各回 $m = B$）を行うのが<b>基数ソート（radix sort）</b>だよ。
R[think]: 下の桁から…ってことは、1 桁目で並べたあと 2 桁目で並べ直したら、1 桁目の並びが壊れちゃいませんか？
S: そこで<b>バケットソートの安定性</b>が効く！ 2 桁目が同じ要素どうしは、<b>直前までの順序（1 桁目で整列した順）</b>のまま残る。だから最後の桁まで終われば全体が整列済みになるんだ。<b>安定でなければ成立しない</b>（スライド 8 の吹き出し）。
S: 時間計算量は、1 回のバケットソートが $O(n + B)$、それを $k$ 回だから <b>$O(nk + Bk)$</b>。`),
        radixLab(),
        talk(`R: 課題 5・6 は「1 桁目まで」「2 桁目まで」整列しおえた配列ですね。ジャンプボタンで確認できました！ ところで、基数 $B$ はいくつにするのがいいんですか？
S: スライド 9 の通り、<b>B を増やす</b>と 1 回で必要なバケツの数が増え、<b>B を減らす</b>と桁数 $k$ ＝バケットソートの回数が増える。<b>小さくても大きくても遅い</b>んだ。
・1〜$2^{63}-1$ の範囲での実測では、<b>B は 100〜1,000</b> の間がよく、特に <b>B = 256</b> が最適（次点で 512）。
・256 と 512 は <b>2 のべき乗</b>なのでビットシフトとの相性が良い。ただし値の範囲によって最適値は多少変わると予想される。`),
        baseChoiceLab(),
        point('<b>基数ソート</b>＝<b>下位の桁から</b>、桁ごとに<b>安定な</b>バケットソートを k 回。時間計算量は <b>$O(nk + Bk)$</b>（要素の種類 $m = B^k$）。基数 B は<b>小さくても大きくても遅く</b>、実測では <b>B = 256</b> が最適（次点 512）。'),
      ),
    },
    {
      id: 'bsearch', k: 'BINARY SEARCH', title: '整列の応用：二分探索 O(log₂ n) と方程式の解',
      build: (el) => el.append(
        talk(`S: 最後は<b>整列されたデータの使い道</b>として<b>二分探索</b>（スライド 11〜15）。<b>二分探索木と混同しないよう注意</b>ね！
R: <code>MEMBER(A, x)</code>（集合 A に x が含まれるか）を速くするんでしたよね。
S: そう。集合 A を<b>整列された配列 a</b> で持っておけば、線形探索 $O(n)$ のところを <b>$O(\\log_2 n)$</b> にできる。アイデアは、<b>探索範囲 <code>a[l]〜a[r-1]</code> の真ん中 m を見て、範囲を半分にする</b>こと。
・<code>l == r</code>（範囲が空）→ <b>NO</b>　・<code>a[m] == x</code> → <b>YES</b>　・<code>a[m] &gt; x</code> → <b>左半分</b> <code>(l, m)</code>　・<code>a[m] &lt; x</code> → <b>右半分</b> <code>(m+1, r)</code>
R[wow]: 最初は <code>binary_search(a, x, 0, n)</code> で呼び出すんですね。<code>m = l + (r - l)/2</code> は <code>⌊(l + r)/2⌋</code> と同じで、<b>オーバーフローしない書き方</b>…！
S: 課題 7〜9 は、まさにこの<b>呼び出しごとの引数 <code>l</code>, <code>r</code> の列</b>を答えさせる問題。数え方のルールは「<b>最初の <code>binary_search(a, x, 0, n)</code> も 1 回に含める</b>」！`),
        binarySearchLab(),
        talk(`R: 時間計算量はどう評価するんですか？
S: <b><code>binary_search</code> の呼出回数</b>で決まる（再帰以外の部分は定数時間）。呼出回数が最大になるのは<b>x が存在しない</b>とき。探索範囲の大きさが <b>0 になるまで</b>再帰が続くからね。
・$n = 2^k - 1$ とすると、範囲の大きさは $2^k-1 \\to 2^{k-1}-1 \\to \\dots \\to 1 \\to 0$ なので <b>$k+1$ 回</b>呼び出される（スライド 14 の $n=15$ だと <b>5 回</b>）。
・よって最悪 <b>$O(1 + k) = O(\\log_2 n)$</b>、平均も $O(\\log_2 n)$、最良は <b>O(1)</b>。
R: 課題 10 は $n = 2501$ 個の 4 の倍数ですね。「10」は無いから最悪級…ただし<b>途中の分岐で探索範囲の大きさが偶然小さくなる</b>から、最悪の 13 回ではなく <b>12 回</b>ですね！`),
        formula('\\text{最悪の呼出回数} = \\lfloor \\log_2 n \\rfloor + 2 \\quad (\\text{x が存在しないとき,\\ } n \\ge 1)'),
        talk(`S: もうひとつ。二分探索は<b>方程式の解 $f(x) = 0$ を求める</b>のにも使える（スライド 15）。条件は <b>$f(x)$ が単調増加</b>であること（配列が昇順なのと同じ）。
R: スライドの $f(x) = x \\log_2 x - 100$ だと、<code>[0, 50]</code> から始めて毎回半分にして <b>$x \\approx 22.32$</b> に近づくんですね。
S: 探索範囲が $\\epsilon$ 以下になるまで続けるので、時間計算量は <b>$O(\\log_2(x_{max} - x_{min}))$</b>。$f$ が微分可能ならニュートン法のほうが速いよ。`),
        bisectionLab(),
        callout('tip', '余談：カーペンターズアルゴリズム（スライド 10）', '<p>棒を机に立てて<b>一番高く突き出た棒から取り出す</b>だけで整列でき、<b>時間計算量 O(n)</b>。ただし計算機モデルが RAM ではなく<b>「人と机」</b>（棒を一度に n 本つかんで机に立てられる）であることに注意！ 選択ソートに近い発想（降順に出力）。</p>'),
        point('<b>二分探索</b>は<b>整列済み配列</b>で探索範囲を毎回<b>半分</b>にする。呼出回数は最悪 <b>⌊log₂ n⌋ + 2</b> 回、時間計算量は <b>O(log₂ n)</b>（平均も同じ、最良 O(1)）。単調増加関数の <b>f(x)=0 の解</b>にも使え、<b>O(log₂(xmax − xmin))</b>。'),
      ),
    },
  ],
  quiz: [
    {
      kind: 'choice', tag: 'バケットソートの特性',
      q: '要素が m 種類に限定された n 個の要素に対するバケットソートの時間計算量と安定性として、正しいものはどれか？',
      opts: ['O(n + m)、安定性：有', 'O(n log₂ n)、安定性：有', 'O(n + m)、安定性：無', 'O(n²)、安定性：無'],
      answer: 0,
      explain: 'バケットソートは 2 要素の比較を使わず、O(m) の初期化・O(n) の仕分け・O(n + m) の取り出しで合計 O(n + m)。同じバケツ内の順序を保つので安定性は「有」で、これが基数ソートの前提になる（スライド 3, 4, 7）。',
    },
    {
      kind: 'input', tag: '計数ソートのトレース',
      q: '配列 a = (2, 0, 1, 2, 2, 0)（n = 6, m = 3）に対してスライド 6 の計数ソートを実行する。18 行目に到達したときの c[0], c[1], c[2] を空白区切りで答えよ。',
      answer: '2 3 6',
      explain: 'まず b[0], b[1], b[2] = 2 1 3（0 が 2 個、1 が 1 個、2 が 3 個）。c[k] は k 以下の個数なので c[0] = 2、c[1] = 2 + 1 = 3、c[2] = 3 + 3 = 6。',
    },
    {
      kind: 'input', tag: '基数ソート',
      q: '10 進 3 桁の整数 a = (329, 457, 657, 839, 436, 720, 355) を基数ソート（B = 10、下位の桁から）で整列する。1 桁目まで整列しおえたときの a[0], a[1], … を空白区切りで答えよ。',
      answer: '720 355 436 457 657 329 839',
      explain: '1 桁目（一の位）で安定なバケットソートをする。一の位は 329→9, 457→7, 657→7, 839→9, 436→6, 720→0, 355→5。0:720、5:355、6:436、7:457 657（元の順）、9:329 839（元の順）。よって 720 355 436 457 657 329 839。',
    },
    {
      kind: 'input', tag: '二分探索の呼出回数',
      q: '要素数 n = 31 の整列済み配列に対し、スライド 12 の二分探索で配列に存在しない x を探す。binary_search(a, x, 0, 31) を含めた呼出回数の最大値は何回か？（数字のみ）',
      answer: '6',
      explain: 'n = 31 = 2⁵ − 1 なので k = 5。探索範囲の大きさは 31 → 15 → 7 → 3 → 1 → 0 となり、k + 1 = 6 回呼び出される（⌊log₂ 31⌋ + 2 = 4 + 2 = 6）。',
    },
    {
      kind: 'input', tag: '二分探索の呼出回数',
      q: '要素数 n = 1,000,000 の整列済み配列に対し、スライド 12 の二分探索で存在しない x を探したときの呼出回数の最大値は何回か？（数字のみ）',
      answer: '21',
      explain: '最悪の呼出回数は ⌊log₂ n⌋ + 2。⌊log₂ 1,000,000⌋ = 19（2¹⁹ = 524,288 ≤ 10⁶ < 2²⁰）なので 19 + 2 = 21 回。100 万個でも 21 回で済むのが O(log₂ n) のすごさ！',
    },
    {
      kind: 'multi', tag: '比較なし整列の理解',
      q: '講義（第12回）の内容に照らして【正しい記述】をすべて選べ。',
      opts: [
        'バケットソートは m = O(n) のとき時間計算量が O(n) になる',
        '基数ソートは、各桁のバケットソートが安定であることを利用して成り立っている',
        'バケットソートや基数ソートは 2 要素の比較を用いないので、比較整列の下限 Ω(n log₂ n) には縛られない',
        '基数 B は大きいほど常に高速で、B = 1,000,000 が最適である',
      ],
      answer: [0, 1, 2],
      explain: '1・2・3 が正しい。基数 B は大きくても小さくても遅く（大きいとバケツ処理、小さいと桁数 k が増える）、実測では B = 256 が最適（次点 512）なので 4 は誤り（スライド 7〜9, 16）。',
    },
  ],
}
