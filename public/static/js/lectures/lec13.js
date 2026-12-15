import { h, s, svgRoot, lab, Player, stat, callout, card, cols, formula, table, seg, parseNums, talk, point } from '../lib/ui.js'
import { codeView } from '../lib/code.js'
import { layoutTree, drawGraph, setNodeClass } from '../lib/viz.js'

/* ---------------------------------------------------------
   第13回  アルゴリズムの設計: 動的計画法
   --------------------------------------------------------- */

const CODE_FIB = `
int fib(int n)
{
  if (n == 0 || n == 1)
    return n;

  return fib(n-2) + fib(n-1);
}`

const CODE_F1 = `
int f[N] = {-1}; // 長さ N (> n+1) のメモ用配列(全て-1で初期化)

int fib(int n)
{
  if (f[n] >= 0)
    return f[n]; // 記録していた計算結果(メモ)を返す

  if (n == 0 || n == 1) {
    f[n] = n;    // メモに計算結果を記録
    return n;
  }
  f[n] = fib(n-2) + fib(n-1); // メモに計算結果を記録
  return f[n];   // フィボナッチ数の計算結果を返す
}`

const CODE_F2 = `
int fib(int n)
{
  int f[n+1]; // 長さ n+1 のメモ用配列

  f[0] = 0;
  f[1] = 1;
  for (int i = 2; i <= n; i++)
    f[i] = f[i-2] + f[i-1]; // メモを使って f_i を計算

  return f[n]; // フィボナッチ数の計算結果を返す
}`

const CODE_F3 = `
int fib(int n)
{
  int f, f1, f2; // f_i, f_{i-1} および f_{i-2} を記録するメモ

  f2 = 0;
  f1 = 1;
  for (int i = 2; i <= n; i++) {
    f = f2 + f1; // メモを使って f_i を更新
    f2 = f1;
    f1 = f;
  }
  return f;  // フィボナッチ数の計算結果を返す
}`

const CODE_BRUTE = `
void dec2bin(int i, int n, int *x); // i を n 桁の 2 進数に変換

int solve_subset(int n, int a[], int b)
{
  int sum;         // 総和
  int x[n];        // 0-1 ベクトル

  for(int i = 0; i < 2^n; i++) {
    dec2bin(i, n, x);    // i(10進数) -> x(2進数)
    sum = 0;
    for (int j = 0; j < n; j++) {
      sum += a[j] * x[j];  // 部分和を計算
    }

    if (sum == b) {      // 部分和が b に一致
      return YES;         // 0-1ベクトル x は存在
    }
  }
  return NO;            // 0-1ベクトル x は存在しない
}`

const CODE_DP = `
int solve_subset(int n, int a[], int b)
{
  int y[n][b+1];  // メモ用の二次元配列

  for(int k = 0; k < n; k++) {
    for(int p = 0; p <= b; p++)
      y[k][p] = 0; // メモを全て0で初期化
  }

  y[0][0] = y[0][a[0]] = 1;

  for (int k = 1; k < n; k++){
    for (int p = 0; p <= b; p++) {
      // 漸化式に基づく y_k(p) の更新
      if (y[k-1][p] == 1) // a_k を足さない場合の部分和は p
        y[k][p] = 1;
      else {
        // ↓ a_k を足すと部分和は p
        if (p - a[k] >= 0 and y[k-1][p-a[k]] == 1)
          y[k][p] = 1;
      }
    }
  }

  if (y[n-1][b] == 1)
    return YES;   // 0-1ベクトル x は存在
  else
    return NO;    // 0-1ベクトル x は存在しない
}`

const PAL = ['#d8eeff', '#ffe0cc', '#d3f5e2', '#f1ecf8', '#fff3b8', '#ffd9e6', '#e0f0ff', '#e6f7c8', '#ffe8b8', '#e4dcff']

/** 小さなチップ */
const chip = (txt, sub, { bg = '#fff', hot = false, dim = false } = {}) => h('span', {
  style: {
    display: 'inline-flex', flexDirection: 'column', alignItems: 'center', minWidth: '34px', padding: '3px 6px',
    borderRadius: '10px', border: '2px solid #3d2e54', background: hot ? '#ffd23f' : bg,
    boxShadow: hot ? '0 3px 0 #ff8a3d' : '0 2px 0 #3d2e54', fontFamily: 'var(--f-mono)', opacity: dim ? 0.45 : 1,
  },
}, h('b', { style: { fontSize: '14px' } }, String(txt)), sub != null ? h('small', { style: { fontSize: '9.5px', color: '#8a7f9e' } }, String(sub)) : null)

/** 添字つきセル行 */
const cellRow = (name, arr, { hi = [], src = [], pal = '#fff', labels = null } = {}) =>
  h('div', { style: { marginTop: '8px' } },
    h('div.arr-name', { style: { marginTop: 0 }, html: name }),
    h('div', { style: { display: 'flex', gap: '5px', flexWrap: 'wrap' } },
      arr.map((v, i) => h('div', {
        style: {
          minWidth: '38px', padding: '4px 6px', borderRadius: '10px', border: '2px solid #3d2e54', textAlign: 'center',
          background: hi.includes(i) ? '#ffd23f' : src.includes(i) ? '#d8eeff' : v == null ? '#faf7f2' : pal,
          boxShadow: hi.includes(i) ? '0 3px 0 #ff8a3d' : '0 2px 0 #3d2e54', fontFamily: 'var(--f-mono)',
        },
      },
      h('div', { style: { fontSize: '9.5px', color: '#8a7f9e' } }, labels ? labels[i] : `[${i}]`),
      h('div', { style: { fontSize: '14px', fontWeight: 800 } }, v == null ? '·' : String(v))))))

const fibNum = (n) => { let a = 0, b = 1; for (let i = 0; i < n; i++) [a, b] = [b, a + b]; return a }

/** fib の呼出をシミュレーション（素朴 / 改1）。nodes = 呼出木、ev = イベント列 */
function simulate(n, memoOn) {
  const nodes = [], ev = [], f = Array(n + 1).fill(-1), stack = []
  const snap = (o) => ev.push({ f: f.slice(), stack: stack.slice(), ...o })
  const rec = (m, parent) => {
    const id = nodes.length, nd = { id, m, kids: [], hit: false, val: null }
    nodes.push(nd); if (parent) parent.kids.push(id)
    stack.push(m)
    snap({ t: 'call', id, m, line: memoOn ? 5 : 3 })
    if (memoOn && f[m] >= 0) { nd.hit = true; nd.val = f[m]; snap({ t: 'hit', id, m, v: f[m], line: 6 }); stack.pop(); return f[m] }
    if (m < 2) {
      if (memoOn) f[m] = m
      nd.val = m
      snap({ t: 'base', id, m, v: m, line: memoOn ? 9 : 4 })
      stack.pop(); return m
    }
    const a = rec(m - 2, nd), b = rec(m - 1, nd)
    const v = a + b
    if (memoOn) f[m] = v
    nd.val = v
    snap({ t: 'ret', id, m, v, a, b, line: memoOn ? 12 : 6 })
    stack.pop(); return v
  }
  rec(n, null)
  return { nodes, ev }
}

/* ========== LAB 13-1: 再帰呼出の木（素朴 vs 改1）スライド 4〜5 ========== */
function callTreeLab() {
  let N = 4, mode = 'naive'
  const board = h('div.stage', { style: { padding: '10px', overflowX: 'auto' } })
  const sts = h('div.stats'), narr = h('div.narr'), cmp = h('div')
  const root = h('div')
  let nodes = [], svgObj = null

  const render = (f, i, all) => {
    const called = new Set(), done = new Set()
    all.slice(0, i + 1).forEach((e) => { if (e.t === 'call') called.add(e.id); else done.add(e.id) })
    setNodeClass(svgObj.nodeEl, (id) => (id === f.id ? 'cur' : done.has(id) ? (nodes[id].hit ? 'ok' : 'vis') : called.has(id) ? 'vis' : 'dim'))
    const calls = all.slice(0, i + 1).filter((e) => e.t === 'call').length
    sts.innerHTML = ''
    sts.append(
      stat('ここまでの呼出回数', `${calls} / ${nodes.length}`, 'cy'),
      stat('全体の呼出回数', mode === 'naive' ? `${nodes.length}（≦ 2<sup>n</sup>−1 = ${2 ** N - 1}）` : `${nodes.length}（= 2n−1 = ${2 * N - 1}）`, 'hl'),
      stat('時間計算量', mode === 'naive' ? 'O(2<sup>n</sup>)' : 'O(n)', mode === 'naive' ? 'li' : 'cy'))
    const nm = `fib(${f.m})`
    narr.innerHTML = f.t === 'call' ? `<b>呼出</b>：<code>${nm}</code> が呼ばれた。${mode === 'memo' ? `<code>f[${f.m}] ≧ 0</code> か調べる（5 行目）…` : ''}`
      : f.t === 'hit' ? `<b class="l">メモ済み！</b> <code>f[${f.m}] = ${f.v}</code> が記録されているので、<b>再帰せずに</b>すぐ返す（6 行目）。これが「<code>f[2]を返す</code>」の枝。`
        : f.t === 'base' ? `<b>基底</b>：<code>${nm} = ${f.v}</code> を返す${mode === 'memo' ? `（<code>f[${f.m}] = ${f.v}</code> をメモ）` : ''}。`
          : `<b>戻り</b>：<code>${nm} = fib(${f.m - 2}) + fib(${f.m - 1}) = ${f.a} + ${f.b} = ${f.v}</code>${mode === 'memo' ? `。<code>f[${f.m}] = ${f.v}</code> をメモする（12 行目）` : ''}。`
  }
  const player = new Player({ interval: 600, keyTarget: root, render })

  const build = () => {
    const sim = simulate(N, mode === 'memo')
    nodes = sim.nodes
    const L = layoutTree(0, (u) => nodes[u].kids, { dx: 44, dy: 58, pad: 28 })
    const edges = []
    nodes.forEach((nd) => nd.kids.forEach((c) => edges.push([nd.id, c])))
    svgObj = drawGraph({ pos: L.pos, edges, W: L.W, H: L.H, r: 15, labels: (id) => String(nodes[id].m) })
    board.innerHTML = ''
    board.append(h('div.arr-name', { style: { marginTop: 0 }, html: `<b>fib(${N})</b> の再帰呼出の木（円の中の数字は引数 n、左の子 = <code>fib(n-2)</code>、右の子 = <code>fib(n-1)</code>）` }), svgObj.svg)
    player.load(sim.ev)
  }

  const drawCmp = () => {
    cmp.innerHTML = ''
    cmp.append(table(['n', '素朴な fib の総呼出回数', '上界 2<sup>n</sup> − 1', '改1 / 改2（メモ化）の呼出・繰り返し'], [5, 10, 20, 30, 40].map((n) => [
      `${n}`, `<b>${(2 * fibNum(n + 1) - 1).toLocaleString()}</b>`, `${(2 ** n - 1).toLocaleString()}`, `<b>${2 * n - 1}</b>（改2は ${n - 1} 回）`,
    ])))
  }

  const nSeg = seg([[3, 'n = 3'], [4, 'n = 4（スライド）'], [5, 'n = 5'], [6, 'n = 6'], [7, 'n = 7']], 4, (v) => { N = v; build() })
  const mSeg = seg([['naive', '素朴な方法（スライド4）'], ['memo', '改1：メモ化（スライド5）']], 'naive', (v) => { mode = v; build() })
  drawCmp()
  root.append(lab({
    title: 'LAB 13-2 — fib の再帰呼出の木：素朴な方法 vs メモ化（スライド 4〜5）',
    hint: '同じ引数の呼出が無駄。メモに残せば 2ⁿ → 2n−1 回に。緑のノード = メモを返しただけ',
    body: h('div',
      h('div.ctrl-row', nSeg, mSeg),
      h('div.sep'),
      board,
      player.el,
      h('div', { style: { display: 'grid', gap: '10px', marginTop: '10px' } }, sts, narr),
      h('div.arr-name', { html: '呼出回数の比較（素朴な方法は <code>2·f<sub>n+1</sub> − 1</code> 回 ＝ 指数的に増える）' }),
      cmp),
  }))
  build()
  return root
}

/* ========== LAB 13-2: 改1 / 改2 / 3変数 詳細トレーサ（スライド 5〜8） ========== */
function fibTraceLab() {
  let N = 5, mode = 'f1'
  const codeBox = h('div')
  let code = codeView(CODE_F1)
  const board = h('div.stage', { style: { padding: '14px' } })
  const sts = h('div.stats'), narr = h('div.narr')
  const root = h('div')

  const render = (f) => {
    board.innerHTML = ''
    if (f.f) board.append(cellRow('メモ用配列 f（· は未記録＝ −1）', f.f.map((v) => (v < 0 ? null : v)), { hi: f.hi || [], src: f.src || [], pal: '#d3f5e2', labels: f.f.map((_, i) => `f[${i}]`) }))
    if (f.stack) board.append(h('div', { style: { marginTop: '10px' } }, h('div.arr-name', { style: { marginTop: 0 }, html: '再帰の呼出スタック（右が一番内側）— 深さ ' + f.stack.length }),
      h('div', { style: { display: 'flex', gap: '5px', flexWrap: 'wrap', minHeight: '40px' } }, f.stack.map((m, i) => chip(`fib(${m})`, `深さ${i + 1}`, { bg: PAL[m % PAL.length], hot: i === f.stack.length - 1 })))))
    if (f.vars) board.append(h('div', { style: { marginTop: '10px' } }, h('div.arr-name', { style: { marginTop: 0 }, html: '3 つのメモ（変数）だけで計算する' }),
      h('div', { style: { display: 'flex', gap: '10px', flexWrap: 'wrap' } },
        chip(f.vars.f2 ?? '·', 'f2 = f(i−2)', { bg: '#d8eeff', hot: f.hv === 'f2' }), chip(f.vars.f1 ?? '·', 'f1 = f(i−1)', { bg: '#ffe0cc', hot: f.hv === 'f1' }), chip(f.vars.f ?? '·', 'f = f(i)', { bg: '#d3f5e2', hot: f.hv === 'f' }))))
    code.cur(f.line)
    sts.innerHTML = ''
    sts.append(stat('いま実行中の行', `${f.line} 行目`, 'cy'), stat('方式', mode === 'f1' ? 'トップダウン（再帰＋メモ）' : mode === 'f2' ? 'ボトムアップ（繰り返し）' : 'ボトムアップ・3 変数', 'hl'),
      stat('空間計算量', mode === 'f3' ? 'O(1)' : 'O(n)', mode === 'f3' ? 'li' : 'cy'))
    narr.innerHTML = f.msg
  }
  const player = new Player({ interval: 700, keyTarget: root, render })

  const build = () => {
    const F = []
    code = codeView(mode === 'f1' ? CODE_F1 : mode === 'f2' ? CODE_F2 : CODE_F3)
    codeBox.innerHTML = ''; codeBox.append(code)
    if (mode === 'f1') {
      const sim = simulate(N, true)
      sim.ev.forEach((e) => {
        const base = { f: e.f, stack: e.stack, line: e.line, hi: [e.m] }
        if (e.t === 'call') F.push({ ...base, msg: `<b>${e.stack.length} 段目の呼出</b>：<code>fib(${e.m})</code>。まず 5 行目 <code>f[${e.m}] &ge; 0</code> ？（メモを確認）` })
        else if (e.t === 'hit') F.push({ ...base, msg: `<b class="l">メモ済み</b>：<code>f[${e.m}] = ${e.v}</code> があるので 6 行目で<b>そのまま返す</b>（再帰しない）。` })
        else if (e.t === 'base') F.push({ ...base, msg: `<b>基底</b>：<code>n = ${e.m}</code> なので 9 行目 <code>f[${e.m}] = ${e.v}</code> を記録して <code>${e.v}</code> を返す。` })
        else F.push({ ...base, src: [e.m - 2, e.m - 1], msg: `<b>12 行目</b>：<code>f[${e.m}] = fib(${e.m - 2}) + fib(${e.m - 1}) = ${e.a} + ${e.b} = ${e.v}</code> を記録して返す。` })
      })
      F.push({ f: sim.ev[sim.ev.length - 1].f, stack: [], line: 13, hi: [N], msg: `<b class="l">完了</b>：<code>fib(${N}) = ${fibNum(N)}</code>。呼出回数は <b>${sim.nodes.length} 回（= 2n−1）</b> で、時間計算量は <b>O(n)</b>。再帰の深さの最大は ${Math.max(...sim.ev.map((e) => e.stack.length))}。` })
    } else if (mode === 'f2') {
      const f = Array(N + 1).fill(-1)
      F.push({ f: f.slice(), line: 3, msg: `<b>3 行目</b>：長さ <code>n+1 = ${N + 1}</code> のメモ用配列 <code>f</code> を用意する（<b>空間 O(n)</b>）。` })
      f[0] = 0; F.push({ f: f.slice(), hi: [0], line: 5, msg: '<b>5 行目</b>：<code>f[0] = 0</code>（基底）。' })
      f[1] = 1; F.push({ f: f.slice(), hi: [1], line: 6, msg: '<b>6 行目</b>：<code>f[1] = 1</code>（基底）。' })
      for (let i = 2; i <= N; i++) {
        f[i] = f[i - 2] + f[i - 1]
        F.push({ f: f.slice(), hi: [i], src: [i - 2, i - 1], line: 8, msg: `<b>8 行目（i = ${i}）</b>：<code>f[${i}] = f[${i - 2}] + f[${i - 1}] = ${f[i - 2]} + ${f[i - 1]} = ${f[i]}</code>。<b>小さい問題から大きい問題へ</b>、再帰なしで埋めていく。` })
      }
      F.push({ f: f.slice(), hi: [N], line: 10, msg: `<b class="l">10 行目</b>：<code>f[${N}] = ${f[N]}</code> を返す。繰り返しは <b>n−1 = ${N - 1} 回</b>（i = 2〜${N}）→ 時間計算量 <b>O(n)</b>。` })
    } else {
      let f2 = null, f1 = null, f = null
      F.push({ vars: { f2, f1, f }, line: 3, msg: '<b>3 行目</b>：メモは <code>f, f1, f2</code> の <b>3 つの変数だけ</b>。配列を使わない。' })
      f2 = 0; F.push({ vars: { f2, f1, f }, hv: 'f2', line: 5, msg: '<b>5 行目</b>：<code>f2 = 0</code>（= f₀）。' })
      f1 = 1; F.push({ vars: { f2, f1, f }, hv: 'f1', line: 6, msg: '<b>6 行目</b>：<code>f1 = 1</code>（= f₁）。' })
      for (let i = 2; i <= N; i++) {
        f = f2 + f1
        F.push({ vars: { f2, f1, f }, hv: 'f', line: 8, msg: `<b>8 行目（i = ${i}）</b>：<code>f = f2 + f1 = ${f2} + ${f1} = ${f}</code>（これが f<sub>${i}</sub>）。` })
        f2 = f1; f1 = f
        F.push({ vars: { f2, f1, f }, hv: 'f1', line: 10, msg: `<b>9〜10 行目</b>：<code>f2 ← f1</code>、<code>f1 ← f</code>。メモを<b>1 つずつ前にずらす</b>（古い f<sub>${i - 2}</sub> は不要になって捨てる）。` })
      }
      F.push({ vars: { f2, f1, f }, hv: 'f', line: 12, msg: `<b class="l">12 行目</b>：<code>f = ${f}</code> を返す。メモは常に 3 個 → <b>空間計算量 O(1)</b>。<b>空間計算量も減る例外</b>（普通は DP でメモの分だけ増える）。<br>※ このコードは <code>n ≥ 2</code> を前提（n = 0, 1 だと f が未設定）。` })
    }
    player.load(F)
  }
  const nSeg = seg([[4, 'n = 4'], [5, 'n = 5'], [6, 'n = 6'], [8, 'n = 8'], [10, 'n = 10']], 5, (v) => { N = v; build() })
  const mSeg = seg([['f1', '改1 トップダウン'], ['f2', '改2 ボトムアップ'], ['f3', '改2補足：3 変数']], 'f1', (v) => { mode = v; build() })
  root.append(lab({
    title: 'LAB 13-3 — 改1 / 改2 / 3 変数版の完全トレーサ（スライド 5〜8）',
    hint: 'トップダウン = 再帰で小さく、ボトムアップ = 繰り返しで大きく。3 変数なら空間 O(1)',
    body: h('div',
      h('div.ctrl-row', nSeg, mSeg),
      h('div.sep'),
      h('div.lab-grid', board, codeBox),
      player.el,
      h('div', { style: { display: 'grid', gap: '10px', marginTop: '10px' } }, sts, narr)),
  }))
  build()
  return root
}

/* ========== LAB 13-3: 部分和 総当たり法（スライド 9〜11） ========== */
function bruteLab() {
  const inp = h('input.txt', { value: '8 2 13 9 5', 'aria-label': '配列 a', style: { width: '200px' } })
  const bIn = h('input.txt', { value: '19', 'aria-label': 'b', style: { width: '64px' } })
  const code = codeView(CODE_BRUTE)
  const board = h('div.stage', { style: { padding: '14px' } })
  const sts = h('div.stats'), narr = h('div.narr'), tblBox = h('div')
  const root = h('div')

  const render = (f) => {
    board.innerHTML = ''
    board.append(
      cellRow('配列 a（正整数）', f.a, { pal: '#fff8ef' }),
      cellRow('0-1 ベクトル x（x[0] が最下位ビット）', f.x, { pal: '#d8eeff', hi: f.x.map((v, j) => (v ? j : -1)).filter((j) => j >= 0), labels: f.x.map((_, j) => `x[${j}]`) }),
      h('div', { style: { marginTop: '10px', fontFamily: 'var(--f-mono)', fontSize: '14px' } }, `sum = ${f.terms || '0'} = `, h('b', String(f.sum)), `　（目標 b = ${f.b}）`))
    code.cur(f.line)
    sts.innerHTML = ''
    sts.append(stat('i（10 進）', `${f.i} / ${2 ** f.a.length - 1}`, 'cy'), stat('試した 0-1 ベクトル', `${f.tried} 個（最大 2<sup>n</sup> = ${2 ** f.a.length}）`, 'hl'), stat('時間計算量', 'O(n·2<sup>n</sup>)', 'li'))
    narr.innerHTML = f.msg
  }
  const player = new Player({ interval: 450, keyTarget: root, render })

  const build = () => {
    let a = parseNums(inp.value).map((v) => Math.max(1, Math.floor(v))).slice(0, 8)
    if (a.length < 2) a = [8, 2, 13, 9, 5]
    let b = Math.floor(+bIn.value); if (!(b >= 0)) b = 19
    const n = a.length
    const F = [{ a, b, i: 0, x: Array(n).fill(0), sum: 0, tried: 0, line: 8, msg: `<b>8 行目</b>：<code>i</code> を <code>0 〜 2<sup>n</sup>−1 = ${2 ** n - 1}</code> まで回す。<code>i</code> を <b>n 桁の 2 進数</b> <code>x</code> に直して、<code>x</code> が選ぶ要素の和を調べる。` }]
    let found = -1
    for (let i = 0; i < 2 ** n && found < 0; i++) {
      const x = Array.from({ length: n }, (_, j) => (i >> j) & 1)
      const sum = x.reduce((t, v, j) => t + v * a[j], 0)
      const terms = x.map((v, j) => (v ? a[j] : null)).filter((v) => v != null).join(' + ')
      F.push({ a, b, i, x, sum, terms, tried: i + 1, line: 12, msg: `<b>9〜13 行目</b>：<code>i = ${i}</code> → <code>x = (${x.join(', ')})</code>。部分和を計算：<code>sum = ${terms || '0'} = ${sum}</code>（n 回の足し算 → O(n)）。` })
      if (sum === b) {
        found = i
        F.push({ a, b, i, x, sum, terms, tried: i + 1, line: 16, msg: `<b class="l">15〜16 行目：sum == b = ${b} → YES を返す！</b> 0-1 ベクトル <code>x = (${x.join(', ')})</code> が見つかった（${i + 1} 個目で発見）。` })
      } else F.push({ a, b, i, x, sum, terms, tried: i + 1, line: 15, msg: `<b>15 行目</b>：<code>sum = ${sum} ≠ b = ${b}</code> なので次の <code>i</code> へ。` })
    }
    if (found < 0) F.push({ a, b, i: 2 ** n - 1, x: Array(n).fill(1), sum: a.reduce((p, q) => p + q, 0), terms: a.join(' + '), tried: 2 ** n, line: 19, msg: `<b class="l">19 行目：NO</b>。<b>2<sup>n</sup> = ${2 ** n} 通りすべて</b>調べても一致しなかった。最悪はいつもこれ → 繰り返し 2<sup>n</sup> 回 × 部分和 O(n) ＝ <b>O(n·2<sup>n</sup>)</b>。` })
    player.load(F)
    // スライド11の表
    const rows = []
    for (let i = 0; i < Math.min(2 ** n, 16); i++) {
      const x = Array.from({ length: n }, (_, j) => (i >> j) & 1)
      const sum = x.reduce((t, v, j) => t + v * a[j], 0)
      rows.push([`${i}`, x.join(' '), `${sum}${sum === b ? ' ← <b>b と一致!</b>' : ''}`])
    }
    tblBox.innerHTML = ''
    tblBox.append(table(['i', `x（x[0]〜x[${n - 1}]）`, 'sum'], rows))
  }
  const preset = (v, bb) => () => { inp.value = v; bIn.value = bb; build() }
  inp.addEventListener('change', build); bIn.addEventListener('change', build)
  root.append(lab({
    title: 'LAB 13-5 — 部分和問題の総当たり法（スライド 9〜11）',
    hint: 'x を 2ⁿ 通り全部試す。1 通りの部分和が O(n) → O(n·2ⁿ)。空間は x の O(n)',
    body: h('div',
      h('div.ctrl-row',
        h('div.field', h('label', '配列 a ='), inp), h('div.field', h('label', 'b ='), bIn),
        h('button.op', { onclick: build }, 'トレース生成'),
        h('button.op.ghost', { onclick: preset('8 2 13 9 5', 19) }, 'スライド9：b=19（YES）'),
        h('button.op.ghost', { onclick: preset('8 2 13 9 5', 3) }, 'スライド9：b=3（NO）')),
      h('div.sep'),
      h('div.lab-grid', board, code),
      player.el,
      h('div', { style: { display: 'grid', gap: '10px', marginTop: '10px' } }, sts, narr),
      h('details', { style: { marginTop: '10px' } }, h('summary', { style: { cursor: 'pointer', fontWeight: 700, fontSize: '13px' } }, 'スライド 11 の表（先頭 16 行）を開く'), tblBox)),
  }))
  build()
  return root
}

/* ========== LAB 13-4: 部分和 DP 表 y[k][p]（スライド 12〜15・課題 4〜7） ========== */
function dpTableLab() {
  const inp = h('input.txt', { value: '8 2 13 9 5', 'aria-label': '配列 a', style: { width: '200px' } })
  const bIn = h('input.txt', { value: '19', 'aria-label': 'b', style: { width: '64px' } })
  const code = codeView(CODE_DP)
  const board = h('div.stage', { style: { padding: '14px', overflowX: 'auto' } })
  const sts = h('div.stats'), narr = h('div.narr'), jumpRow = h('div.ctrl-row', { style: { marginTop: '6px' } })
  const root = h('div')

  const render = (f) => {
    const n = f.a.length, b = f.b
    const cell = (v, k, p) => {
      const isCur = f.cur && f.cur[0] === k && f.cur[1] === p
      const isSrc = f.src.some(([kk, pp]) => kk === k && pp === p)
      const isRow = f.rowHi === k
      return h('td', {
        style: {
          width: '26px', minWidth: '26px', textAlign: 'center', padding: '3px 0', fontFamily: 'var(--f-mono)', fontSize: '12.5px', fontWeight: 800,
          border: '1.5px solid #3d2e54', background: isCur ? '#ffd23f' : isSrc ? '#bfe3ff' : v === 1 ? '#d3f5e2' : isRow ? '#fff3b8' : '#fff', color: v === 1 ? '#1d6b45' : '#b9afc8',
        },
      }, v == null ? '' : String(v))
    }
    const tb = h('table', { style: { borderCollapse: 'collapse', margin: '4px 0' } },
      h('thead', h('tr', h('th', { style: { padding: '2px 8px', fontSize: '11px', textAlign: 'right' } }, 'k ＼ p'),
        Array.from({ length: b + 1 }, (_, p) => h('th', { style: { fontSize: '10.5px', color: p === b ? '#ff6a1a' : '#8a7f9e', fontFamily: 'var(--f-mono)' } }, String(p))))),
      h('tbody', f.y.map((row, k) => h('tr',
        h('th', { style: { padding: '2px 8px', fontSize: '11.5px', textAlign: 'right', whiteSpace: 'nowrap', color: f.rowHi === k ? '#ff6a1a' : '#3d2e54' } }, `k=${k}（a[${k}]=${f.a[k]}）`),
        row.map((v, p) => cell(v, k, p))))))
    board.innerHTML = ''
    board.append(h('div.arr-name', { style: { marginTop: 0 }, html: '<code>y[k][p] = 1</code> ⇔ <b>a[0..k] の中から選んで和をちょうど p にできる</b>（緑 = 1、黄 = いま計算中、水色 = 参照しているセル）' }), tb)
    if (f.xvec) board.append(h('div', { style: { marginTop: '10px', fontFamily: 'var(--f-mono)', fontSize: '14px' } }, `復元した 0-1 ベクトル x = (${f.xvec.join(', ')})　→　`, f.xvec.map((v, j) => (v ? f.a[j] : null)).filter((v) => v != null).join(' + '), ` = ${b}`))
    code.cur(f.line)
    const last = f.y[n - 1]
    sts.innerHTML = ''
    sts.append(
      stat('いま実行中の行', `${f.line} 行目`, 'cy'),
      stat('表の大きさ', `n×(b+1) = ${n}×${b + 1} = ${n * (b + 1)} マス`, 'hl'),
      stat('時間 / 空間', 'O(nb) / O(nb)', 'li'),
      stat('最終行の 1 の数', `${last.filter((v) => v === 1).length}（p = 0 を含む）`, 'cy'))
    narr.innerHTML = f.msg
  }
  const player = new Player({ interval: 220, keyTarget: root, render })

  const build = () => {
    let a = parseNums(inp.value).map((v) => Math.max(1, Math.floor(v))).slice(0, 10)
    if (a.length < 2) a = [8, 2, 13, 9, 5]
    let b = Math.floor(+bIn.value); if (!(b >= 1 && b <= 40)) b = 19
    const n = a.length
    const y = Array.from({ length: n }, () => Array(b + 1).fill(null))
    const F = []
    const push = (o) => F.push({ a, b, y: y.map((r) => r.slice()), cur: null, src: [], rowHi: -1, ...o })
    push({ line: 3, msg: `<b>3 行目</b>：メモ用の二次元配列 <code>y[n][b+1] = y[${n}][${b + 1}]</code>（<b>空間 O(nb)</b>）。<b>y<sub>k</sub>(p) ＝「a₀〜a<sub>k</sub> から選んで和をちょうど p にできるか」</b>。` })
    for (let k = 0; k < n; k++) for (let p = 0; p <= b; p++) y[k][p] = 0
    push({ line: 7, msg: '<b>5〜8 行目</b>：メモを<b>すべて 0</b> で初期化（O(nb)）。' })
    y[0][0] = 1; if (a[0] <= b) y[0][a[0]] = 1
    const marks = { 0: F.length }
    push({ line: 10, rowHi: 0, msg: `<b>10 行目（k = 0）</b>：<code>y[0][0] = 1</code>（何も選ばない）、<code>y[0][a[0]] = y[0][${a[0]}] = ${a[0] <= b ? 1 : '範囲外のため設定されない…'}</code>（a[0] だけ選ぶ）。k = 0 の行は<b>基底</b>。${a[0] > b ? '<br>※ 疑似コードのままだと a[0] &gt; b で配列外参照になる。' : ''}` })
    for (let k = 1; k < n; k++) {
      for (let p = 0; p <= b; p++) {
        let msg, line
        const keep = y[k - 1][p] === 1
        const add = p - a[k] >= 0 && y[k - 1][p - a[k]] === 1
        const src = [[k - 1, p]]; if (p - a[k] >= 0) src.push([k - 1, p - a[k]])
        if (keep) { y[k][p] = 1; line = 16; msg = `<b>15〜16 行目（k=${k}, p=${p}）</b>：<code>y[${k - 1}][${p}] = 1</code> → <b>a[${k}] = ${a[k]} を使わなくても</b>和 ${p} が作れる → <code>y[${k}][${p}] = 1</code>。` }
        else if (add) { y[k][p] = 1; line = 20; msg = `<b>19〜20 行目（k=${k}, p=${p}）</b>：<code>y[${k - 1}][${p}] = 0</code> だが、<code>p − a[${k}] = ${p - a[k]} ≧ 0</code> かつ <code>y[${k - 1}][${p - a[k]}] = 1</code> → <b>a[${k}] = ${a[k]} を足して</b>和 ${p} が作れる → <code>y[${k}][${p}] = 1</code>。` }
        else { line = p - a[k] >= 0 ? 19 : 19; msg = `<b>15〜19 行目（k=${k}, p=${p}）</b>：使わない場合 <code>y[${k - 1}][${p}] = 0</code>、使う場合も ${p - a[k] >= 0 ? `<code>y[${k - 1}][${p - a[k]}] = 0</code>` : `<code>p − a[${k}] = ${p - a[k]} &lt; 0</code>`} → <code>y[${k}][${p}]</code> は <b>0 のまま</b>。` }
        push({ line, cur: [k, p], src, rowHi: k, msg })
      }
      marks[k] = F.length - 1
      F[F.length - 1].msg += `<br><b class="l">k = ${k} の行が完成</b>：<code>y[${k}] = ${y[k].join(' ')}</code>`
    }
    // 復元
    const ok = y[n - 1][b] === 1
    push({ line: ok ? 26 : 28, rowHi: n - 1, msg: ok ? `<b class="l">25〜26 行目：<code>y[${n - 1}][${b}] = 1</code> → YES</b>。全体で 二重ループ n × (b+1) → <b>時間 O(nb)</b>、総当たりの O(n·2<sup>n</sup>) から<b>指数 → 多項式</b>に！` : `<b class="l">27〜28 行目：<code>y[${n - 1}][${b}] = 0</code> → NO</b>。` })
    marks.end = F.length - 1
    if (ok) {
      // 復元 (補足)
      const x = Array(n).fill(0); let p = b
      for (let k = n - 1; k >= 1; k--) { if (y[k - 1][p] === 1) x[k] = 0; else { x[k] = 1; p -= a[k] } }
      x[0] = p > 0 ? 1 : 0
      push({ line: 26, rowHi: -1, xvec: x, msg: `<b>補足（復元）</b>：<code>y[${n - 1}][${b}]</code> から表を<b>逆にたどる</b>。<code>y[k−1][p] = 1</code> なら a[k] は使わない、そうでなければ使って <code>p ← p − a[k]</code>。結果 <code>x = (${x.join(', ')})</code>。` })
    }
    player.load(F)
    jumpRow.innerHTML = ''
    for (let k = 0; k < n; k++) jumpRow.appendChild(h('button.op.ghost', { onclick: () => { player.stop(); player.go(marks[k]) } }, `y[${k}] 完成`))
    jumpRow.appendChild(h('button.op.ghost', { onclick: () => { player.stop(); player.go(F.length - 1) } }, '最後へ'))
  }
  const preset = (v, bb) => () => { inp.value = v; bIn.value = bb; build() }
  inp.addEventListener('change', build); bIn.addEventListener('change', build)
  root.append(lab({
    title: 'LAB 13-6 — 動的計画法による部分和：y[k][p] の表づくり（スライド 12〜15・課題 4〜7）',
    hint: 'y[k][p] = y[k−1][p] （使わない）OR y[k−1][p−a[k]] （使う）。「y[2] 完成」「y[4] 完成」へジャンプで課題 4〜6',
    body: h('div',
      h('div.ctrl-row',
        h('div.field', h('label', '配列 a ='), inp), h('div.field', h('label', 'b ='), bIn),
        h('button.op', { onclick: build }, 'トレース生成'),
        h('button.op.ghost', { onclick: preset('8 2 13 9 5', 19) }, 'スライド15：b=19（YES）'),
        h('button.op.ghost', { onclick: preset('8 2 13 9 5', 3) }, 'スライド9：b=3（NO）'),
        h('button.op.ghost', { onclick: preset('11 7 5 2 1 6 8 9', 18) }, '課題4〜7（n=8, b=18）')),
      jumpRow,
      h('div.sep'),
      board,
      h('div.lab-grid', code, h('div', player.el, h('div', { style: { display: 'grid', gap: '10px', marginTop: '10px' } }, sts, narr)))),
  }))
  build()
  return root
}

/* ========== LAB 13-5: k 項間漸化式 g(n) とメモの個数（課題 3） ========== */
function kStepLab() {
  let K = 3, N = 10
  const board = h('div.stage', { style: { padding: '14px' } })
  const sts = h('div.stats'), narr = h('div.narr'), memoBox = h('div')
  const root = h('div')

  const render = (f) => {
    board.innerHTML = ''
    const win = f.win
    board.append(
      h('div.arr-name', { style: { marginTop: 0 }, html: `漸化式：<code>g(n) = 1 （n &lt; ${K}）</code>、<code>g(n) = g(n−1) + … + g(n−${K}) （n ≥ ${K}）</code>` }),
      cellRow('求めた値 g(0), g(1), …（全部は覚えない）', f.vals, { hi: f.hi, src: f.src, pal: '#fff8ef', labels: f.vals.map((_, i) => `g(${i})`) }),
      h('div', { style: { marginTop: '10px' } }, h('div.arr-name', { style: { marginTop: 0 }, html: `いま覚えているメモ ＝ 直近の <b>k = ${K} 個</b>（古い順 → 新しい順）` }),
        h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } }, win.map((w, i) => chip(w.v, `g(${w.i})`, { bg: '#d8eeff', hot: i === win.length - 1 && f.newest })))))
    sts.innerHTML = ''
    sts.append(stat('メモの個数', `${K} 個（＋ 足し算用の作業変数 1 個）`, 'cy'), stat('空間計算量', `O(k) = O(${K})`, 'li'), stat('時間計算量', 'O(nk)', 'hl'))
    narr.innerHTML = f.msg
  }
  const player = new Player({ interval: 650, keyTarget: root, render })
  const build = () => {
    const vals = [], F = [], win = []
    for (let n = 0; n <= N; n++) {
      let v, msg
      if (n < K) { v = 1; msg = `<b>g(${n})</b>：<code>n &lt; k = ${K}</code> なので <b>1</b>（基底）。` }
      else { const parts = win.map((w) => w.v); v = parts.reduce((x, y) => x + y, 0); msg = `<b>g(${n})</b> ＝ 直近 ${K} 個のメモの和 ＝ <code>${parts.slice().reverse().join(' + ')} = ${v}</code>。<code>g(${n - K})</code> より前の値は<b>もう使わない</b>。` }
      vals.push(v); win.push({ i: n, v }); if (win.length > K) win.shift()
      F.push({ vals: vals.slice(), win: win.map((w) => ({ ...w })), hi: [n], src: n >= K ? Array.from({ length: K }, (_, j) => n - 1 - j) : [], newest: true, msg })
    }
    F.push({ vals: vals.slice(), win: win.map((w) => ({ ...w })), hi: [], src: [], msg: `<b class="l">答え（課題 3）</b>：<b>g(n−1), g(n−2), …, g(n−k) を覚える <u>k 個のメモ</u></b>が必要で十分。新しい値 g(n) ができたら一番古いメモを捨てて 1 つずつずらす（改2補足の 3 変数と同じ発想。フィボナッチは k = 2 ＋ 作業変数 1 = 3 変数）。` })
    player.load(F)
    memoBox.innerHTML = ''
    memoBox.append(table(['k', 'メモの個数', '例：漸化式', '空間計算量'], [
      ['2', '2 個（＋作業 1 個）', 'フィボナッチ数 f(n) = f(n−2) + f(n−1)', 'O(1)'],
      ['3', '3 個', 'g(n) = g(n−1) + g(n−2) + g(n−3)', 'O(1)'],
      [`<b>k</b>`, `<b>k 個</b>`, 'g(n) = Σ g(n−i)  (i = 1..k)', '<b>O(k)</b>（k は定数なら O(1)）'],
    ]))
  }
  const kSeg = seg([[2, 'k = 2'], [3, 'k = 3'], [4, 'k = 4']], 3, (v) => { K = v; build() })
  const nSeg = seg([[8, 'n = 8'], [10, 'n = 10'], [14, 'n = 14']], 10, (v) => { N = v; build() })
  root.append(lab({
    title: 'LAB 13-4 — k 項間漸化式をボトムアップで：必要なメモは何個？（課題 3）',
    hint: '「何を再利用するか」を考える。g(n) に必要なのは直前の k 個だけ → メモ k 個',
    body: h('div', h('div.ctrl-row', kSeg, nSeg), h('div.sep'), board, player.el,
      h('div', { style: { display: 'grid', gap: '10px', marginTop: '10px' } }, sts, narr), memoBox),
  }))
  build()
  return root
}

/* ========== LAB 13-6: 指数 vs 多項式 計算量メーター（スライド 3, 4, 10, 14） ========== */
function growthLab() {
  let B = 100
  const out = h('div'), narr = h('div.narr')
  const root = h('div')
  const fmt = (x) => (x < 1e12 ? Math.round(x).toLocaleString() : x.toExponential(2).replace('e+', '×10^'))
  const draw = () => {
    out.innerHTML = ''
    const ns = [5, 10, 20, 30, 40, 50, 60]
    out.append(
      h('div.arr-name', { style: { marginTop: 0 }, html: '<b>フィボナッチ</b>：素朴な fib（≈ 2<sup>n</sup>）と 改1/改2（≈ n）の演算回数' }),
      table(['n', '素朴 2·f<sub>n+1</sub> − 1', '改1/改2 2n − 1', '10⁹ 回/秒なら素朴は…'], ns.map((n) => {
        const c = 2 * fibNum(n + 1) - 1
        const sec = c / 1e9
        const t = sec < 1 ? `${(sec * 1000).toFixed(sec * 1000 < 1 ? 3 : 1)} ミリ秒` : sec < 3600 ? `${sec.toFixed(1)} 秒` : sec < 86400 * 365 ? `${(sec / 3600).toFixed(1)} 時間` : `${fmt(sec / 86400 / 365)} 年`
        return [`${n}`, fmt(c), `${2 * n - 1}`, `<b>${t}</b>`]
      })),
      h('div.arr-name', { html: `<b>部分和問題</b>（b = ${B.toLocaleString()} のとき）：総当たり n·2<sup>n</sup> と DP n·b の演算回数` }),
      table(['n', '総当たり n·2<sup>n</sup>', 'DP n·b（b = ' + B + '）', '総当たり ÷ DP'], ns.map((n) => {
        const c1 = n * 2 ** n, c2 = n * B
        return [`${n}`, fmt(c1), fmt(c2), c1 > c2 ? `<b>${fmt(c1 / c2)} 倍</b>` : `<span style="color:#b9afc8">DP のほうが遅い（${fmt(c2 / c1)} 倍）</span>`]
      })))
    narr.innerHTML = `<b>指数 → 多項式</b>：<code>n = 60</code> で素朴な fib は ${fmt(2 * fibNum(61) - 1)} 回（宇宙の寿命級）、改2 なら <b>119 回</b>。<br>
      <b>ただし注意</b>：部分和 DP の <code>O(nb)</code> は <b>b の値そのもの</b>に比例する。b が小さい（n に対して多項式程度）なら速いが、b が <code>2<sup>n</sup></code> 程度に巨大だと <b>総当たりより遅くなる</b>（上の表で n が小さいと「DP のほうが遅い」）。さらに表が O(nb) の空間を食う（DP のデメリット）。`
  }
  const bSeg = seg([[20, 'b = 20'], [100, 'b = 100'], [1000, 'b = 1,000'], [100000, 'b = 10⁵'], [1e9, 'b = 10⁹']], 100, (v) => { B = v; draw() })
  draw()
  root.append(lab({
    title: 'LAB 13-1 — 指数 vs 多項式：計算量メーター（スライド 3, 4, 10, 14）',
    hint: '動的計画法は「指数 → 多項式」。ただし部分和の O(nb) は b の大きさに依存（疑似多項式）',
    body: h('div', h('div.ctrl-row', bSeg), h('div.sep'), out, h('div', { style: { marginTop: '10px' } }, narr)),
  }))
  return root
}

/* ========== 講義本体 ========== */
export default {
  n: 13,
  title: 'アルゴリズムの設計：動的計画法',
  sub: 'メモ化で指数時間を多項式時間へ（フィボナッチ数・部分和問題）',
  en: 'Dynamic Programming',
  tags: ['動的計画法', 'メモ化', 'トップダウン', 'ボトムアップ', 'フィボナッチ数', '部分和問題', 'O(nb)'],
  mini: '<svg viewBox="0 0 120 60"><g stroke="#3d2e54" stroke-width="1.7" fill="none"><rect x="10" y="10" width="20" height="16" rx="3" fill="#d8eeff"/><rect x="34" y="10" width="20" height="16" rx="3" fill="#d3f5e2"/><rect x="58" y="10" width="20" height="16" rx="3" fill="#d3f5e2"/><rect x="82" y="10" width="20" height="16" rx="3" fill="#d3f5e2"/><rect x="10" y="32" width="20" height="16" rx="3" fill="#d3f5e2"/><rect x="34" y="32" width="20" height="16" rx="3" fill="#ffd23f"/><path d="M44 28 L44 31" stroke-width="2"/></g></svg>',
  goals: [
    '動的計画法（部分問題の解をメモに記録して同じ計算の繰り返しを避ける）を、利点（指数 → 多項式）と欠点（空間計算量の増加）を含めて説明できる',
    'フィボナッチ数の素朴な再帰が O(2ⁿ) になる理由と、トップダウン（改1）・ボトムアップ（改2）が O(n) になる理由を説明できる',
    'ボトムアップ方式でどんなメモ（変数）が何個必要かを考えられる（フィボナッチは 3 変数で空間 O(1)）',
    '部分和問題の総当たり法 O(n·2ⁿ) と、動的計画法 O(nb)（空間 O(nb)）の違いを説明できる',
    '配列 y[k][p] の漸化式を理解し、疑似コードに従って y の各行の値をトレースできる',
  ],
  chapters: [
    {
      id: 'dp', k: 'DYNAMIC PROGRAMMING', title: '動的計画法とは：メモして、同じ計算を二度しない',
      build: (el) => el.append(
        talk(`S: 最終回の内容は<b>動的計画法（Dynamic Programming）</b>。アルゴリズム設計の中でもすごく重要な考え方だよ（スライド 2〜3）。
R: 名前は難しそうですけど、何をするんですか？
S: 一言でいうと<b>「部分問題の解をメモリに記録（メモ化）して、同じ計算の繰り返しを避ける」</b>。それで<b>時間計算量の指数関数オーダ $O(k^n)$ を多項式オーダ $O(n^l)$ に削減</b>できることがあるんだ。
R[wow]: 指数が多項式に！ それってすごい効果ですよね？
S: ただし条件があるよ。<b>全体問題の解の一部が、部分問題の解と一致している必要がある</b>。「部分問題に分けられれば必ず速くなる」わけじゃない（課題 1 の引っかけ！）。それと<b>デメリット</b>は、解を記録する分<b>空間計算量が大きくなる</b>こと。
R: 時間を節約するかわりにメモリを使う、トレードオフなんですね。
S: そう。適用例は<b>フィボナッチ数の計算</b>、<b>部分和問題</b>、<b>最短路問題（ダイクストラ法）</b>。今回は最初の 2 つを扱うよ。
R[think]: 課題 1 の選択肢 1「Programming の意味は、部分問題の解をまとめた<b>表を作成すること</b>」は？
S: ここでの Programming は<b>コンピュータのプログラミングではなく、「表を使って計画的に解く（tabular method）」</b>という意味で使われた用語。だから選択肢 1 は<b>正しい記述</b>。課題 1 は<b>間違っているものを選ぶ</b>問題で、間違いは<b>選択肢 4「部分問題に分けられれば必ず削減できる」</b>だけだよ。`),
        callout('tip', '動的計画法の 3 点セット', '<p><b>① 部分問題に分ける</b>（漸化式で表せる）　<b>② 解をメモに記録する</b>（メモ化）　<b>③ 記録した解を再利用する</b>（同じ計算をしない）。<br>適用方式は 2 種類：<b>トップダウン方式</b>（再帰で小さく）と<b>ボトムアップ方式</b>（繰り返しで大きく）。</p>'),
        growthLab(),
        point('<b>動的計画法</b>＝部分問題の解を<b>メモ化</b>して再利用し、<b>指数オーダ → 多項式オーダ</b>に落とす設計法。条件は<b>部分問題の解が全体の解の一部になること</b>、デメリットは<b>空間計算量の増加</b>。適用例：フィボナッチ数・部分和問題・最短路問題。'),
      ),
    },
    {
      id: 'fib', k: 'FIBONACCI', title: 'フィボナッチ数：素朴な再帰 → 改1（トップダウン）→ 改2（ボトムアップ）',
      build: (el) => el.append(
        talk(`S: フィボナッチ数は漸化式 $f_n = n \\;(n = 0, 1)$、$f_n = f_{n-2} + f_{n-1} \\;(n \\ge 2)$ で定義される（$0, 1, 1, 2, 3, 5, 8, \\dots$）。定義どおりに書いたのがスライド 4 の<b>素朴な方法</b>。
R: <code>return fib(n-2) + fib(n-1);</code> ですね。なんで遅いんですか？
S: <b>同じ引数の fib を何度も呼ぶ</b>から。$fib(4)$ なら $fib(2)$ が 2 回、$fib(1)$ が 3 回…と<b>無駄な呼出</b>だらけ。総呼出回数は高さ $n-1$ の完全二分木の節点数以下、つまり <b>$\\le 2^n - 1$</b>。時間計算量は <b>$O(2^n)$</b>。
R: 下のラボで $n = 7$ にすると木が一気に大きくなりますね…。`),
        callTreeLab(),
        talk(`S: そこで<b>改1</b>（スライド 5）。<b>メモ用配列 <code>f</code></b> を <code>-1</code> で初期化しておき、<b>一度計算した <code>fib(i)</code> を <code>f[i]</code> に記録</b>する。呼ばれたらまず <code>f[n] &gt;= 0</code> か（5〜6 行目）を調べて、あれば<b>再帰せずに返す</b>。
R: 呼出の木で「<code>f[2]を返す</code>」の枝が伸びないのがそれですね。
S: 呼出回数は <b>$2n - 1$ 回</b>に削減される。理由：<code>fib(i)</code>（$i \\ge 2$）の<b>中身が実行されるのは最初の 1 回だけ</b>で、そのとき 2 回の再帰呼出をする。$i = 2, \\dots, n$ の $n - 1$ 個で $2(n-1)$ 回、これに最初の <code>fib(n)</code> の 1 回を足して $2n - 1$。2 回目以降の呼出はメモを返すだけで O(1)。結論として<b>時間計算量 $O(n)$</b>。
R: 再帰を使って問題を小さくしていくのは同じだから<b>トップダウン方式</b>なんですね。
S: 次に<b>改2</b>（スライド 6）。再帰をやめて、<code>f[0], f[1]</code> から<b>繰り返しで $f[2], f[3], \\dots$ と大きくしていく</b>のが<b>ボトムアップ方式</b>。繰り返し回数は <b>$n - 1$ 回</b>、時間計算量 <b>$O(n)$</b>。<b>再帰を使わないのでオーバーヘッドが小さい</b>のが利点。`),
        fibTraceLab(),
        talk(`S: スライド 7 のまとめ。<b>空間計算量</b>はどうなる？
R: 素朴な方法は<b>再帰の深さが最大 $n-1$</b> でスタックを使うから $O(n)$。改1 と改2 は<b>長さ $n+1$ のメモ配列</b>を使うから $O(n)$、ですよね。
S: さらにスライド 8 の補足。改2 は $n+1$ 個のメモを持つけど、<code>f_i</code> の計算に必要なのは<b>直前の 2 つ</b>だけ。だから<b>3 つの変数 <code>f2</code>（$f_{i-2}$）, <code>f1</code>（$f_{i-1}$）, <code>f</code>（途中計算）で十分</b>。空間計算量は <b>$O(1)$</b>。
R[wow]: 動的計画法なのに空間計算量も減るんですね！
S: これは<b>例外の一つ</b>。普通は DP はメモの分だけ空間が増える。課題 3 は、これと同じ発想を $k$ 項間漸化式に一般化させる問題だよ。`),
        kStepLab(),
        callout('warn', 'トップダウン vs ボトムアップ（課題 2 の整理）', '<p><b>トップダウン</b>：再帰を使う／必要な部分問題だけ計算する場合がある（遅延評価）／再帰の深さ分スタックを使う。<br><b>ボトムアップ</b>：通常再帰を使わない／小さい問題から順に計算するので<b>必要ない部分問題も計算することがある</b>／スタック使用量が小さい。<br>「ボトムアップのほうが<b>必ず</b>高速」は誤り（定数倍の差はあるが漸近的な時間計算量は同じ O(n)）。</p>'),
        point('<b>素朴な fib は O(2ⁿ)</b>（呼出 ≦ 2ⁿ−1、同じ引数の呼出が無駄）。<b>改1（トップダウン：再帰＋メモ）</b>と<b>改2（ボトムアップ：繰り返し）</b>はどちらも <b>O(n)</b>。空間は改1・改2 が O(n)（メモ配列）、素朴な方法も O(n)（再帰の深さ）。<b>3 変数 f, f1, f2</b> にすれば空間 <b>O(1)</b>。'),
      ),
    },
    {
      id: 'subset', k: 'SUBSET SUM', title: '部分和問題と総当たり法 O(n·2ⁿ)',
      build: (el) => el.append(
        talk(`S: 次は<b>部分和問題</b>（スライド 9）。<b>正整数 $a_0, \\dots, a_{n-1}$ と正整数 $b$</b> が与えられたとき、$\\sum_{j=0}^{n-1} a_j x_j = b$ を満たす <b>0-1 ベクトル $x = (x_0, \\dots, x_{n-1})$ が存在するか</b>を調べる。あれば YES、なければ NO。
R: $x_j = 1$ なら $a_j$ を部分和に使う、ってことですね。<code>a = (8, 2, 13, 9, 5)</code> で <code>b = 19</code> なら $x = (1, 1, 0, 1, 0)$ で $8 + 2 + 9 = 19$ だから YES、<code>b = 3</code> は作れないから NO！
S: 素朴な解き方は<b>総当たり法</b>（スライド 10〜11、第 1 回の方法を少し修正）。$i = 0, \\dots, 2^n - 1$ を <b>$n$ 桁の 2 進数に直して $x$ にし</b>、その部分和 <code>sum</code> が $b$ に一致するか調べるだけ。
・繰り返し回数 <b>$2^n$</b>　・1 回の部分和計算 <b>$O(n)$</b>　→　<b>時間計算量 $O(n \\cdot 2^n)$</b>、空間計算量 $O(n)$（$x$ の分）。`),
        bruteLab(),
        callout('tip', '「第 1 回」の復習：なぜ指数が避けられないか', '<p>$x$ は $2^n$ 通りあり、<b>NO のとき</b>はすべて調べるまで終わらない。$n = 40$ で $2^{40} \\approx 10^{12}$、$n = 60$ では現実的に終わらない。ここを<b>動的計画法で多項式にする</b>のが次の章。</p>'),
        point('<b>部分和問題</b>：<code>Σ aⱼxⱼ = b</code> を満たす 0-1 ベクトル x が存在するか。<b>総当たり法</b>は 2ⁿ 通り × 部分和 O(n) ＝ <b>時間 O(n·2ⁿ)、空間 O(n)</b>。'),
      ),
    },
    {
      id: 'dpsubset', k: 'DP FOR SUBSET SUM', title: '動的計画法による部分和：y[k][p] の漸化式と O(nb)',
      build: (el) => el.append(
        talk(`S: 動的計画法の出番（スライド 12〜15）。部分問題を<b>「$a_0, \\dots, a_k$ だけを使って、和をちょうど $p$ にできるか」</b>と定義して、それを <b>$y_k(p)$（$\\in \\{0, 1\\}$）</b>とおく。
R: 全体の答えは $y_{n-1}(b)$ ですね。
S: そう。漸化式は<b>$a_k$ を使うか使わないか</b>で場合分け：
・使わない：$a_0, \\dots, a_{k-1}$ で和 $p$ が作れる ⇔ $y_{k-1}(p) = 1$
・使う：$a_0, \\dots, a_{k-1}$ で和 $p - a_k$ が作れる ⇔ $p - a_k \\ge 0$ かつ $y_{k-1}(p - a_k) = 1$
この <b>OR</b> が $y_k(p)$。基底は <b>$y_0(0) = 1$（何も選ばない）、$y_0(a_0) = 1$（$a_0$ だけ選ぶ）</b>、他は 0。`),
        formula('y_k(p) = \\begin{cases} 1 & y_{k-1}(p) = 1 \\text{ （$a_k$ を使わない）} \\\\ 1 & p - a_k \\ge 0 \\text{ かつ } y_{k-1}(p - a_k) = 1 \\text{ （$a_k$ を使う）} \\\\ 0 & \\text{それ以外} \\end{cases}'),
        talk(`R: 疑似コード（スライド 14）は、$k = 1, \\dots, n-1$ について $p = 0, \\dots, b$ の二重ループで表を埋めていくんですね。小さい $k$ から大きい $k$ へだから<b>ボトムアップ方式</b>。
S: 計算量は<b>表のマス数 $n(b+1)$</b> に比例して<b>時間 $O(nb)$</b>、<b>空間 $O(nb)$</b>。総当たりの $O(n \\cdot 2^n)$ と比べて、<b>$b$ が小さければ指数が多項式に</b>！
R: 課題 4〜6 は <code>a = (11, 7, 5, 2, 1, 6, 8, 9)</code>、<code>b = 18</code> のときの <code>y[2]</code>、<code>y[4]</code>、<code>y[7]</code> の中身ですね。下のラボで「課題4〜7」ボタン → 「y[2] 完成」へジャンプすると確認できました。
S: 課題 7 は<b>最終行 <code>y[n-1]</code> の 1 の数</b>＝ 0 以上 18 以下で<b>部分和として作れる値 $b$ の個数</b>。$p = 0$（何も選ばない）も 1 なので数に含めるのが基本。課題 8 は、その 1 を数える処理が $b + 1$ 個の要素を 1 回ずつ見るだけだから <b>$O(b)$</b>（$n$ には依存しない）。`),
        dpTableLab(),
        callout('warn', 'DP の O(nb) は「多項式」ではなく「疑似多項式」', '<p>$O(nb)$ は<b>入力の個数 $n$ と、数の「値」$b$</b> の積。$b$ を<b>ビット数</b>で測ると $b$ は $2^{(\\text{ビット数})}$ に相当するので、実は入力サイズに対して<b>指数的</b>になりうる。講義では「$b$ が小さいとき（$n$ の多項式で抑えられるとき）に速い」と理解すればよい。さらに<b>表が $O(nb)$ の空間</b>を食うのも DP のデメリット。</p>'),
        point('<b>DP による部分和</b>：<code>y[k][p] = 1</code> ⇔ <b>a₀〜aₖ から和をちょうど p にできる</b>。<code>y[k][p] = y[k−1][p] ∨ y[k−1][p−a[k]]</code>（p−a[k] ≧ 0 のとき）、基底は <code>y[0][0] = y[0][a[0]] = 1</code>。答えは <code>y[n−1][b]</code>。<b>時間 O(nb)・空間 O(nb)</b>（総当たりは O(n·2ⁿ)）。'),
      ),
    },
  ],
  quiz: [
    {
      kind: 'multi', tag: '動的計画法の理解',
      q: '動的計画法の説明として【正しい記述】をすべて選べ。',
      opts: [
        '部分問題の解をメモリに記録して、同じ計算の繰り返しを避ける',
        '時間計算量を指数オーダから多項式オーダに削減できることがある',
        '多くの場合、メモを持つ分だけ空間計算量は増える',
        '問題を部分問題に分けられさえすれば、必ず時間計算量を削減できる',
      ],
      answer: [0, 1, 2],
      explain: '全体問題の解の一部が部分問題の解と一致している必要がある（重なりのある部分問題が必要）ため、「分けられれば必ず削減できる」は誤り（スライド 3、課題 1）。',
    },
    {
      kind: 'input', tag: '呼出回数',
      q: '素朴な fib(n)（スライド 4）で fib(4) を実行したとき、関数 fib の総呼出回数は何回か？（fib(4) 自身を含める。数字のみ）',
      answer: '9',
      explain: '呼出回数 C(n) は C(0) = C(1) = 1、C(n) = 1 + C(n−2) + C(n−1)。C(2) = 3、C(3) = 5、C(4) = 1 + 3 + 5 = 9（= 2·f₅ − 1 = 2·5 − 1）。上界 2⁴ − 1 = 15 以下。',
    },
    {
      kind: 'input', tag: '改1の呼出回数',
      q: 'メモ化した fib（改1、スライド 5）で fib(4) を実行したとき、fib の総呼出回数は何回か？（fib(4) 自身を含める。数字のみ）',
      answer: '7',
      explain: 'fib(4) → fib(2) → fib(0), fib(1)、続いて fib(3) → fib(1)（メモ済み）, fib(2)（メモ済み）。呼出は fib(4), fib(2), fib(0), fib(1), fib(3), fib(1), fib(2) の 7 回 = 2n − 1。',
    },
    {
      kind: 'choice', tag: '空間計算量',
      q: 'フィボナッチ数を 3 つの変数 f, f1, f2 だけで計算するボトムアップ版（スライド 8）の空間計算量はどれか？',
      opts: ['O(1)', 'O(n)', 'O(n²)', 'O(2ⁿ)'],
      answer: 0,
      explain: 'f_i の計算に必要なのは直前の 2 つだけなので、メモは n に依らず 3 個で済み、空間計算量は O(1)。動的計画法で空間も減る例外。',
    },
    {
      kind: 'input', tag: '部分和DPのトレース',
      q: 'a = (3, 5, 7)（n = 3）、b = 12 のとき、スライド 14 の疑似コード終了時の y[2][0], y[2][1], …, y[2][12] を空白区切りで答えよ。',
      answer: '1 0 0 1 0 1 0 1 1 0 1 0 1',
      explain: 'y[0] は p = 0, 3 が 1。y[1]（a[1] = 5）は 0, 3, 5, 8。y[2]（a[2] = 7）は 0, 3, 5, 8 に 7 を足した 7, 10, 12, 15(範囲外) を加えて 0, 3, 5, 7, 8, 10, 12。y[2][12] = 1 なので 5 + 7 = 12 で YES。',
    },
    {
      kind: 'multi', tag: '計算量の整理',
      q: '部分和問題の解法に関する【正しい記述】をすべて選べ。',
      opts: [
        '総当たり法の時間計算量は O(n·2ⁿ) である',
        '動的計画法（スライド 14）の時間計算量は O(nb)、空間計算量も O(nb) である',
        '動的計画法のほうが、b が極端に大きい（例：2ⁿ 程度）場合でも常に総当たり法より高速である',
        '動的計画法の疑似コードはボトムアップ方式である',
      ],
      answer: [0, 1, 3],
      explain: 'O(nb) は b の値に比例するため、b が 2ⁿ のように巨大だと総当たり法より遅くなりうる（3 は誤り）。疑似コードは k を小さいほうから埋めるボトムアップ方式。',
    },
  ],
}
