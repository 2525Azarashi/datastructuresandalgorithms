import { h, s, svgRoot, lab, Player, stat, callout, card, cols, formula, table, seg, parseNums, range, toast, talk, point } from '../lib/ui.js'
import { codeView } from '../lib/code.js'
import { layoutTree, drawGraph, setNodeClass } from '../lib/viz.js'

/* ---------------------------------------------------------
   第11回  整列のアルゴリズム(4): マージソート，整列アルゴリズムの計算量の下限
   --------------------------------------------------------- */

const CODE_MS = `void MS(int a[], int left, int right)
{
  int mid; // left と right の中間点

  if (left + 1 < right) { // 要素数 = 1 となるまで分割
    mid = (left + right)/2; // mid を計算(小数点以下は切捨)

    MS(a, left, mid); // 分割した左半分を整列
    MS(a, mid, right); // 分割した右半分を整列

    merge(a, left, mid, right); // 整列された左半分と右半分を併合
  }
}`

const CODE_MERGE = `void merge(int a[], int left, int mid, int right)
{
  int i, j, k;
  int n1 = mid - left;   // 左半分の要素数
  int n2 = right - mid;  // 右半分の要素数

  for (i = 0; i < n1; i++)
    L[i] = a[left + i];  // 左半分を配列 L にコピー
  for (i = 0; i < n2; i++)
    R[i] = a[mid + i];   // 右半分を配列 R にコピー

  L[n1] = R[n2] = INFTY; // 番兵を入れる
  i = j = 0;

  // 併合していく
  for (k = left; k < right; k++) {
    if (L[i] <= R[j]) // 小さいほうを a に入れる
      a[k] = L[i++];
    else
      a[k] = R[j++];
  }
}`

/** 純粋な merge 処理（番兵付き、比較回数と操作ログを返す） */
function runMergePure(a, left, mid, right) {
  const n1 = mid - left, n2 = right - mid
  const L = a.slice(left, mid)
  const R = a.slice(mid, right)
  L.push(Infinity)
  R.push(Infinity)
  let i = 0, j = 0, comps = 0
  for (let k = left; k < right; k++) {
    comps++
    if (L[i] <= R[j]) a[k] = L[i++]
    else a[k] = R[j++]
  }
  return comps
}

/** 配列の棒グラフ＋区間ハイライト SVG */
function msBars(a, {
  zone = () => '',
  dividers = [],
  activeRange = null,
  midIdx = null,
  W = 540,
  H = 185,
} = {}) {
  const n = a.length || 1
  const mx = Math.max(1, ...a.map((v) => Math.abs(v)))
  const padX = 20, topY = 22, barMaxH = 88, cellY = topY + barMaxH + 8, cellH = 30
  const slotW = (W - padX * 2) / n
  const bw = Math.max(14, Math.min(40, slotW - 5))
  const svg = svgRoot(W, H, { class: 'sort-svg', role: 'img', 'aria-label': 'マージソート配列の状態' })

  // 操作範囲 [left, right) のハイライト
  if (activeRange && activeRange[0] < activeRange[1]) {
    const [al, ar] = activeRange
    const rx = padX + al * slotW + 1
    const rw = (ar - al) * slotW - 2
    svg.appendChild(s('rect', {
      x: rx, y: topY - 6, width: Math.max(4, rw), height: barMaxH + cellH + 20,
      rx: 10, fill: 'rgba(255, 210, 63, 0.14)', stroke: 'rgba(61,46,84,0.28)', 'stroke-width': 1.5, 'stroke-dasharray': '4 3',
    }))
  }

  const COLORS = {
    left: ['#d8eeff', '#3d2e54'],
    right: ['#ffe0cc', '#3d2e54'],
    merged: ['#d3f5e2', '#0f7d47'],
    ok: ['#2fbf71', '#ffffff'],
    cur: ['#ffd23f', '#3d2e54'],
    dim: ['#f4efe8', '#9c92ad'],
  }

  a.forEach((v, idx) => {
    const cx = padX + (idx + 0.5) * slotW
    const bh = Math.max(8, Math.round((Math.abs(v) / mx) * (barMaxH - 10)))
    const by = topY + barMaxH - bh
    const z = zone(idx) || ''
    const [fill, txtFill] = COLORS[z] || ['#ffffff', '#3d2e54']
    const op = z === 'dim' ? 0.4 : 1
    svg.appendChild(s('rect', { x: cx - bw / 2, y: by, width: bw, height: bh, rx: 6, fill, stroke: '#3d2e54', 'stroke-width': 2, 'stroke-opacity': op }))
    svg.appendChild(s('rect', { x: cx - bw / 2, y: cellY, width: bw, height: cellH, rx: 8, fill, stroke: '#3d2e54', 'stroke-width': 2, 'stroke-opacity': op }))
    svg.appendChild(s('text', { x: cx, y: cellY + cellH / 2 + 1, fill: txtFill, 'font-family': 'var(--f-mono)', 'font-size': bw < 26 ? 10.5 : 13, 'font-weight': 700, 'text-anchor': 'middle', 'dominant-baseline': 'central', text: String(v) }))
    svg.appendChild(s('text', { x: cx, y: cellY + cellH + 13, fill: '#8a7f9e', 'font-family': 'var(--f-mono)', 'font-size': 10, 'text-anchor': 'middle', text: String(idx) }))
  })

  if (midIdx != null) {
    const x = padX + midIdx * slotW
    svg.appendChild(s('line', { x1: x, y1: topY - 4, x2: x, y2: cellY + cellH + 5, stroke: '#cf2560', 'stroke-width': 2.5, 'stroke-dasharray': '4 3' }))
    svg.appendChild(s('text', { x, y: 12, fill: '#cf2560', 'font-family': 'var(--f-mono)', 'font-size': 10.5, 'font-weight': 700, 'text-anchor': 'middle', text: `mid=${midIdx}` }))
  }

  dividers.forEach((d) => {
    const x = padX + d * slotW
    svg.appendChild(s('line', { x1: x, y1: cellY - 5, x2: x, y2: cellY + cellH + 5, stroke: '#3d2e54', 'stroke-width': 2.4 }))
  })

  return svg
}

/* ========== LAB 11-1: 分割と併合の段階イメージ（スライド 4） ========== */
function splitMergeIdeaLab() {
  const inp = h('input.txt', { value: '14 85 77 26 50 45 66 79', 'aria-label': '配列 a', style: { width: '260px' } })
  const stage = h('div.stage', { style: { padding: '14px' } })
  const narr = h('div.narr')

  const draw = () => {
    const raw = parseNums(inp.value)
    const a = (raw.length >= 2 ? raw.slice(0, 12) : [14, 85, 77, 26, 50, 45, 66, 79]).slice()
    const n = a.length

    // 再帰木から深さごとの分割区間と併合後区間を作る
    const splitLevels = []
    const walkSplit = (segs) => {
      splitLevels.push(segs.map(([l, r]) => a.slice(l, r)))
      if (segs.every(([l, r]) => r - l <= 1)) return
      const next = []
      segs.forEach(([l, r]) => {
        if (r - l <= 1) next.push([l, r])
        else {
          const m = Math.floor((l + r) / 2)
          next.push([l, m], [m, r])
        }
      })
      walkSplit(next)
    }
    walkSplit([[0, n]])

    // 各段階のセグメント内を昇順にしたものが「結果の併合」フェーズ（逆順）
    const mergeLevels = splitLevels.slice().reverse().map((lvl) => lvl.map((segArr) => segArr.slice().sort((x, y) => x - y)))

    const renderPhase = (title, levels, bgCol) => h('div', {
      style: { background: '#fff', border: '2px solid #3d2e54', borderRadius: '16px', padding: '12px 14px', boxShadow: '0 4px 0 #3d2e54' },
    },
    h('div', { style: { fontWeight: 900, fontSize: '13.5px', marginBottom: '10px', color: '#3d2e54' } }, title),
    h('div', { style: { display: 'grid', gap: '8px' } },
      levels.map((segs, li) => h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' } },
        h('span', { style: { fontFamily: 'var(--f-mono)', fontSize: '11px', color: '#8a7f9e', minWidth: '46px' } }, `段 ${li}:`),
        ...segs.map((g) => h('span', {
          style: {
            display: 'inline-flex', gap: '4px', padding: '3px 8px',
            borderRadius: '9px', border: '2px solid #3d2e54', background: bgCol,
            fontFamily: 'var(--f-mono)', fontWeight: 700, fontSize: '12.5px',
          },
        }, g.join(' ')))))))

    stage.innerHTML = ''
    stage.appendChild(cols(2,
      renderPhase('① 問題の分割（要素数 1 になるまで半分ずつ割る）', splitLevels, '#fff8ef'),
      renderPhase('② 結果の併合（整列済みの 2 数列をマージして倍々に育てる）', mergeLevels, '#d3f5e2'),
    ))
    narr.innerHTML = `要素数 $n = ${n}$ の配列を半分ずつ割っていくと約 $\\lceil \\log_2 ${n} \\rceil = ${Math.ceil(Math.log2(n))}$ 段で要素数 1 の部分配列になる。要素 1 個だけの数列は<b>すでに整列済み</b>だから、今度は隣同士の整列済み数列を先頭から比べながら<b>併合（マージ）</b>していけば全体が昇順に整列される！（※実際のプログラムでは深さ優先探索の順で分割と併合が進むよ）`
  }

  const preset = (v) => () => { inp.value = v; draw() }
  inp.addEventListener('change', draw)

  const root = lab({
    title: 'LAB 11-1 — 分割（Divide）と併合（Merge）の全体イメージ（スライド 4）',
    hint: '仕切りの中の数列はすべて整列済み！ 要素 1 個まで割ってから併合していく',
    body: h('div',
      h('div.ctrl-row',
        h('div.field', h('label', '配列 a ='), inp),
        h('button.op', { onclick: draw }, '表示更新'),
        h('button.op.ghost', { onclick: preset('14 85 77 26 50 45 66 79') }, '講義スライド4 (n=8)'),
        h('button.op.ghost', { onclick: preset('1 58 10 17 53 89 40 59 35 31 26 30') }, '課題1〜2 (n=12)')),
      h('div.sep'),
      stage,
      h('div', { style: { marginTop: '12px' } }, narr)),
  })
  draw()
  return root
}

/* ========== LAB 11-2: merge(a, left, mid, right) 番兵つき詳細ステッパ（スライド 7〜8・課題 6 対応） ========== */
function mergeDetailLab() {
  const inp = h('input.txt', { value: '14 77 85 26 45 50', 'aria-label': '配列 a（前半・後半がそれぞれ整列済み）', style: { width: '250px' } })
  const code = codeView(CODE_MERGE, { counts: true })
  const board = h('div.stage', { style: { padding: '14px' } })
  const sts = h('div.stats'), narr = h('div.narr'), detailTbl = h('div')
  const root = h('div')

  const renderCells = (arr, { curIdx = -1, doneBefore = 0, pal = '#fff', showInf = false } = {}) =>
    h('div', { style: { display: 'flex', gap: '5px', flexWrap: 'wrap' } },
      arr.map((v, idx) => {
        const isCur = idx === curIdx
        const isDone = idx < doneBefore
        const label = showInf && v === Infinity ? '∞' : String(v)
        return h('div', {
          style: {
            minWidth: '38px', padding: '5px 7px', borderRadius: '10px',
            border: '2px solid #3d2e54',
            background: isCur ? '#ffd23f' : isDone ? '#f1ecf8' : pal,
            opacity: isDone ? 0.55 : 1,
            boxShadow: isCur ? '0 3px 0 #ff8a3d' : '0 2px 0 #3d2e54',
            fontFamily: 'var(--f-mono)', textAlign: 'center',
          },
        },
        h('div', { style: { fontSize: '9.5px', color: '#8a7f9e' } }, `[${idx}]`),
        h('div', { style: { fontSize: '13.5px', fontWeight: 800 } }, label))
      }))

  const render = (f) => {
    board.innerHTML = ''
    board.append(
      h('div.arr-name', { style: { marginTop: 0 } }, `配列 a（left = 0, mid = ${f.mid}, right = ${f.right}）`),
      renderCells(f.a, { curIdx: f.k, doneBefore: 0, pal: '#d3f5e2' }),
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '12px' } },
        h('div',
          h('div.arr-name', { style: { marginTop: 0 } }, `外部配列 L（左半分 n1 = ${f.n1} 個 ＋ 番兵 ∞）`),
          renderCells(f.L, { curIdx: f.i, doneBefore: f.i, pal: '#d8eeff', showInf: true })),
        h('div',
          h('div.arr-name', { style: { marginTop: 0 } }, `外部配列 R（右半分 n2 = ${f.n2} 個 ＋ 番兵 ∞）`),
          renderCells(f.R, { curIdx: f.j, doneBefore: f.j, pal: '#ffe0cc', showInf: true }))),
    )
    code.cur(f.line)
    code.counts(f.cnts)
    sts.innerHTML = ''
    sts.append(
      stat('併合要素数 L = right−left', `${f.right}<small>個</small>`, 'cy'),
      stat('ポインタ (k, i, j)', `k=${f.k >= 0 ? f.k : '—'}, i=${f.i}, j=${f.j}`, 'hl'),
      stat('17行目の比較回数', `${f.comps} / ${f.right}<small>回</small>`, 'li'),
      stat('安定性（L[i] <= R[j]）', '等しい時は L[i] 優先 ✓'),
    )
    narr.innerHTML = f.msg
  }
  const player = new Player({ interval: 800, keyTarget: root, render })

  const build = () => {
    const raw = parseNums(inp.value)
    const base = raw.length >= 2 ? raw.slice(0, 14) : [14, 77, 85, 26, 45, 50]
    const left = 0, right = base.length, mid = Math.floor((left + right) / 2)
    // 左半分と右半分をそれぞれ昇順にしておく（merge の前提条件）
    const a = [...base.slice(0, mid).sort((x, y) => x - y), ...base.slice(mid).sort((x, y) => x - y)]
    const n1 = mid - left, n2 = right - mid
    const L = [...a.slice(left, mid), Infinity]
    const R = [...a.slice(mid, right), Infinity]
    let i = 0, j = 0, comps = 0
    const cnts = {}
    const bump = (ln, c = 1) => { cnts[ln] = (cnts[ln] || 0) + c }
    const F = []
    const rows = []

    bump(4); bump(5); bump(7, n1 + 1); bump(8, n1); bump(9, n2 + 1); bump(10, n2); bump(12); bump(13)
    F.push({
      a: a.slice(), L: L.slice(), R: R.slice(), mid, right, n1, n2, k: -1, i: 0, j: 0, comps: 0, line: 12, cnts: { ...cnts },
      msg: `<b>準備完了</b>：左半分 <code>a[0..${mid - 1}]</code> を配列 <code>L</code> に、右半分 <code>a[${mid}..${right - 1}]</code> を配列 <code>R</code> にコピーし、末尾に<b>番兵 <code>∞ (INFTY)</code></b> を入れたよ！`,
    })

    for (let k = left; k < right; k++) {
      bump(16); bump(17); comps++
      const lv = L[i] === Infinity ? '∞' : L[i]
      const rv = R[j] === Infinity ? '∞' : R[j]
      const takeLeft = L[i] <= R[j]
      rows.push([
        `${k}`, `${i}`, `${j}`,
        a.join(' '),
        L.map((v, idx) => { const s0 = v === Infinity ? '∞' : v; return idx === i ? `<b>${s0}</b>` : s0 }).join(' '),
        R.map((v, idx) => { const s0 = v === Infinity ? '∞' : v; return idx === j ? `<b>${s0}</b>` : s0 }).join(' '),
        takeLeft ? '<b>YES</b>' : 'NO',
      ])
      if (takeLeft) {
        const picked = L[i]
        bump(18); a[k] = L[i++]
        F.push({
          a: a.slice(), L: L.slice(), R: R.slice(), mid, right, n1, n2, k, i, j, comps, line: 18, cnts: { ...cnts },
          msg: `<code>k = ${k}</code>：<code>L[${i - 1}](${lv}) &lt;= R[${j}](${rv})</code> は <b>YES</b> → 左の <b>${picked}</b> を <code>a[${k}]</code> に入れ <code>i++</code>（比較 ${comps} 回目）`,
        })
      } else {
        const picked = R[j]
        bump(20); a[k] = R[j++]
        F.push({
          a: a.slice(), L: L.slice(), R: R.slice(), mid, right, n1, n2, k, i, j, comps, line: 20, cnts: { ...cnts },
          msg: `<code>k = ${k}</code>：<code>L[${i}](${lv}) &lt;= R[${j - 1}](${rv})</code> は <b>NO</b> → 右の <b>${picked}</b> を <code>a[${k}]</code> に入れ <code>j++</code>（比較 ${comps} 回目）`,
        })
      }
    }
    bump(16)
    rows.push([`${right} (break)`, `${i}`, `${j}`, `<b>${a.join(' ')}</b>`, '—', '—', '—'])
    F.push({
      a: a.slice(), L: L.slice(), R: R.slice(), mid, right, n1, n2, k: -1, i, j, comps, line: 21, cnts: { ...cnts },
      msg: `<b class="l">併合完了！</b> <code>k = left</code> から <code>right - 1</code> までループが回るので、17行目の 2 要素比較回数は入力の中身によらず<b>必ずちょうど <code>right - left = ${right}</code> 回</b>になる！`,
    })

    detailTbl.innerHTML = ''
    detailTbl.appendChild(table(['k', 'i', 'j', '処理前の配列 a', '配列 L', '配列 R', 'L[i] <= R[j]?'], rows))
    player.load(F)
  }

  const preset = (v) => () => { inp.value = v; build() }
  inp.addEventListener('change', build)

  root.append(lab({
    title: 'LAB 11-2 — merge(a, left, mid, right) 番兵つき詳細ステッパ（スライド 7〜8・課題 6 対応）',
    hint: '番兵 ∞ のおかげで片方が空になっても比較式 L[i] <= R[j] のまま止まらず動く！',
    body: h('div',
      h('div.ctrl-row',
        h('div.field', h('label', '配列 a ='), inp),
        h('button.op', { onclick: build }, 'トレース生成'),
        h('button.op.ghost', { onclick: preset('14 77 85 26 45 50') }, '講義スライド7〜8 (n=6)'),
        h('button.op.ghost', { onclick: preset('1 10 17 53 58 89 26 30 31 35 40 59') }, '課題1〜2の最終merge (n=12)'),
        h('button.op.ghost', { onclick: preset('20 30 50 20 30 40') }, '同じ値を含む例（安定性確認）')),
      h('div.sep'),
      h('div.lab-grid', board, code),
      h('div', { style: { display: 'grid', gap: '10px', marginTop: '10px' } }, sts, narr),
      h('details', { style: { marginTop: '10px' } }, h('summary', { style: { cursor: 'pointer', fontWeight: 700, fontSize: '13px' } }, 'スライド 8 形式の for 文実行表を開く'), detailTbl)),
    foot: player.el,
  }))
  build()
  return root
}

/* ========== LAB 11-3: MS(a, left, right) 再帰木＆深さ優先トレーサ（スライド 5〜6・課題 1〜5 対応） ========== */
function msRecursionLab() {
  const inp = h('input.txt', { value: '14 85 77 26', 'aria-label': '配列 a', style: { width: '270px' } })
  const code = codeView(CODE_MS)
  const arrStage = h('div.stage', { style: { padding: '8px' } })
  const treeStage = h('div.stage', { style: { padding: '8px', display: 'grid', placeItems: 'center', minHeight: '215px', overflowX: 'auto' } })
  const jumpRow = h('div.ctrl-row', { style: { marginTop: '6px' } })
  const sts = h('div.stats'), narr = h('div.narr'), callTbl = h('div')
  const root = h('div')

  let treeNodes = []
  let treeLayout = null

  const render = (f) => {
    arrStage.innerHTML = ''
    arrStage.appendChild(msBars(f.a, {
      activeRange: [f.left, f.right],
      midIdx: f.mid,
      zone: (k) => {
        if (k < f.left || k >= f.right) return 'dim'
        if (f.phase === 'merged') return 'ok'
        if (f.mid != null) return k < f.mid ? 'left' : 'right'
        return 'cur'
      },
    }))

    // 呼び出し二分木の描画（スライド 6）
    treeStage.innerHTML = ''
    if (treeLayout) {
      const edges = []
      treeNodes.forEach((nd) => nd.kids.forEach((c) => edges.push([nd.id, c])))
      const g = drawGraph({
        pos: treeLayout.pos, edges, W: Math.max(260, treeLayout.W), H: Math.max(160, treeLayout.H), r: 17, directed: true,
        labels: (id) => `${treeNodes[id].left},${treeNodes[id].right}`,
      })
      Object.entries(treeLayout.pos).forEach(([id, p]) => {
        const nd = treeNodes[id]
        g.gN.appendChild(s('text', {
          x: p.x - 19, y: p.y - 14, fill: '#5b4c72', 'font-family': 'var(--f-mono)', 'font-size': 10, 'font-weight': 800,
          text: `${nd.callOrder}.`,
        }))
      })
      setNodeClass(g.nodeEl, (id) => {
        if (id === f.nodeId) return 'cur'
        if (f.mergedSet.includes(id)) return 'ok'
        if (f.visitedSet.includes(id)) return 'vis'
        return ''
      })
      treeStage.appendChild(g.svg)
    }

    code.cur(f.line)
    sts.innerHTML = ''
    sts.append(
      stat('総 MS 呼出回数 (2n−1)', `${f.callCount} / ${treeNodes.length}<small>回</small>`, 'hl'),
      stat('現在の区間 [left, right)', `MS(a, ${f.left}, ${f.right})`, 'cy'),
      stat('完了した merge 回数', `${f.mergeCount}<small>回</small>`, 'li'),
      stat('累積 2要素比較回数', `${f.totalComps}<small>回</small>`),
    )
    narr.innerHTML = f.msg
  }
  const player = new Player({ interval: 850, keyTarget: root, render })

  const build = () => {
    const raw = parseNums(inp.value)
    const a = (raw.length >= 1 ? raw.slice(0, 14) : [14, 85, 77, 26]).slice()
    const n = a.length
    treeNodes = []

    // まず呼び出し木を構築（DFS 訪問順 = callOrder）
    const makeTree = (left, right) => {
      const id = treeNodes.length
      const nd = { id, left, right, mid: null, kids: [], callOrder: id + 1 }
      treeNodes.push(nd)
      if (left + 1 < right) {
        const mid = Math.floor((left + right) / 2)
        nd.mid = mid
        nd.kids.push(makeTree(left, mid), makeTree(mid, right))
      }
      return id
    }
    makeTree(0, n)
    treeLayout = layoutTree(0, (u) => treeNodes[u].kids, { dx: n > 8 ? 44 : 58, dy: 58, pad: 30 })

    // 実行フレーム生成
    const F = []
    const visited = []
    const merged = []
    const callRows = []
    let callCount = 0, mergeCount = 0, totalComps = 0
    const jumps = {}

    const sim = (id) => {
      const nd = treeNodes[id]
      const { left, right, mid } = nd
      callCount++
      visited.push(id)
      callRows.push([
        `<b>${nd.callOrder}</b>`,
        `<code>MS(a, ${left}, ${right})</code>`,
        `${left} ${right}`,
        right - left,
        mid != null ? `mid = ${mid} → 左(${left},${mid}), 右(${mid},${right})` : '要素数 1（分割終了）',
      ])

      if (left + 1 < right) {
        F.push({
          a: a.slice(), nodeId: id, left, right, mid, phase: 'call', line: 6,
          callCount, mergeCount, totalComps, visitedSet: visited.slice(), mergedSet: merged.slice(),
          msg: `<b>${nd.callOrder} 回目の呼出 <code>MS(a, ${left}, ${right})</code></b>（要素数 ${right - left}）：<code>mid = ⌊(${left}+${right})/2⌋ = ${mid}</code> で左半分 <code>[${left}..${mid - 1}]</code> と右半分 <code>[${mid}..${right - 1}]</code> に分割！`,
        })
        sim(nd.kids[0])
        if (id === 0) {
          jumps.afterLine8 = F.length
          F.push({
            a: a.slice(), nodeId: id, left, right, mid, phase: 'after8', line: 8,
            callCount, mergeCount, totalComps, visitedSet: visited.slice(), mergedSet: merged.slice(),
            msg: `<b>根 <code>MS(a, 0, ${n})</code> の 8行目終了時点！</b> 左半分 <code>a[0..${mid - 1}]</code> の整列が完了（右半分はまだ初期状態）：<br><code>${a.join(' ')}</code>`,
          })
        }
        sim(nd.kids[1])
        if (id === 0) {
          jumps.afterLine9 = F.length
          F.push({
            a: a.slice(), nodeId: id, left, right, mid, phase: 'after9', line: 9,
            callCount, mergeCount, totalComps, visitedSet: visited.slice(), mergedSet: merged.slice(),
            msg: `<b>根 <code>MS(a, 0, ${n})</code> の 9行目終了時点！</b> 左半分 <code>a[0..${mid - 1}]</code> と右半分 <code>a[${mid}..${n - 1}]</code> がそれぞれ整列済み：<br><code>${a.join(' ')}</code>`,
          })
        }
        totalComps += runMergePure(a, left, mid, right)
        mergeCount++
        merged.push(id)
        F.push({
          a: a.slice(), nodeId: id, left, right, mid, phase: 'merged', line: 11,
          callCount, mergeCount, totalComps, visitedSet: visited.slice(), mergedSet: merged.slice(),
          msg: `<b><code>merge(a, ${left}, ${mid}, ${right})</code> 完了</b>（後順タイミング #${mergeCount}）：<code>a[${left}..${right - 1}]</code> が昇順に併合されたよ！（比較 +${right - left} 回）`,
        })
        if (id === 0) jumps.done = F.length - 1
      } else {
        merged.push(id)
        F.push({
          a: a.slice(), nodeId: id, left, right, mid: null, phase: 'merged', line: 5,
          callCount, mergeCount, totalComps, visitedSet: visited.slice(), mergedSet: merged.slice(),
          msg: `<b>${nd.callOrder} 回目の呼出 <code>MS(a, ${left}, ${right})</code></b>：<code>left + 1 &lt; right</code> を満たさない（要素 1 個 <code>a[${left}] = ${a[left]}</code>）のでそのまま戻る！`,
        })
      }
    }
    sim(0)

    jumpRow.innerHTML = ''
    if (jumps.afterLine8 != null) {
      jumpRow.append(
        h('span.muted', { style: { fontSize: '12px', fontWeight: 700 } }, '一発ジャンプ：'),
        h('button.op.ghost', { onclick: () => { player.stop(); player.go(0) } }, '初期状態'),
        h('button.op', { onclick: () => { player.stop(); player.go(jumps.afterLine8) } }, `MS(a,0,${n}) の 8行目終了後`),
        h('button.op', { onclick: () => { player.stop(); player.go(jumps.afterLine9) } }, `MS(a,0,${n}) の 9行目終了後`),
        h('button.op.ghost', { onclick: () => { player.stop(); player.go(jumps.done) } }, '整列完了 (11行目後)'),
      )
    }

    callTbl.innerHTML = ''
    callTbl.appendChild(table(['呼出順', '関数呼出', 'left right', '対象要素数', '分割内容'], callRows))
    player.load(F)
  }

  const preset = (v) => () => { inp.value = v; build() }
  inp.addEventListener('change', build)

  root.append(lab({
    title: 'LAB 11-3 — MS(a, left, right) 再帰呼び出し木 ＆ 8行目・9行目スナップショット（スライド 5〜6・課題 1〜5 対応）',
    hint: 'MS の呼び出しは深さ優先探索（前順）、merge の実行は深さ優先探索（後順）と同じ順序！',
    body: h('div',
      h('div.ctrl-row',
        h('div.field', h('label', '配列 a ='), inp),
        h('button.op', { onclick: build }, 'トレース生成'),
        h('button.op.ghost', { onclick: preset('14 85 77 26') }, 'スライド6 (n=4)'),
        h('button.op.ghost', { onclick: preset('14 85 77 26 50 45') }, 'スライド5 (n=6)'),
        h('button.op.ghost', { onclick: preset('10 20 30 40 50 60 70 80 90 100') }, '課題5: n=10 呼出順確認'),
        h('button.op.ghost', { onclick: preset('1 58 10 17 53 89 40 59 35 31 26 30') }, '課題1〜2 (n=12)')),
      jumpRow,
      h('div.sep'),
      h('div.lab-grid',
        h('div', h('div.arr-name', { style: { marginTop: 0 } }, '配列 a（a[left]〜a[right−1] が対象、right は含まない半開区間！）'), arrStage, code),
        h('div', h('div.arr-name', { style: { marginTop: 0 } }, 'MS(a, left, right) の呼び出し二分木（左上 = 呼出番号、節点内 = left,right）'), treeStage, h('div', { style: { display: 'grid', gap: '10px', marginTop: '10px' } }, sts, narr))),
      h('details', { style: { marginTop: '10px' } }, h('summary', { style: { cursor: 'pointer', fontWeight: 700, fontSize: '13px' } }, '全 MS(a, left, right) 呼び出し順テーブルを開く（合計 2n − 1 回）'), callTbl)),
    foot: player.el,
  }))
  build()
  return root
}

/* ========== LAB 11-4: 高等整列 3 種（ヒープ・クイック・マージ）の特性マトリクス＆安定性検証 ========== */
function advancedSortCompareLab() {
  let tab = 'table'
  const stage = h('div.stage', { style: { padding: '14px' } })
  const narr = h('div.narr')

  const draw = () => {
    stage.innerHTML = ''
    if (tab === 'table') {
      stage.appendChild(table(
        ['特性項目', 'ヒープソート（第9回）', 'クイックソート（第10回）', 'マージソート（第11回）'],
        [
          ['<b>最悪時間計算量</b>', '<b class="lime">O(n log₂ n)</b>', '<b class="rose">O(n²)</b>', '<b class="lime">O(n log₂ n)</b>'],
          ['<b>平均時間計算量</b>', '<b class="lime">O(n log₂ n)</b>', '<b class="lime">O(n log₂ n)</b>', '<b class="lime">O(n log₂ n)</b>'],
          ['<b>最良時間計算量</b>', '<b class="lime">O(n log₂ n)</b>', '<b class="lime">O(n log₂ n)</b>', '<b class="lime">O(n log₂ n)</b>'],
          ['<b>安定性</b>', '<b class="rose">無</b>', '<b class="rose">無</b>', '<b class="lime">有（L[i] &lt;= R[j] で維持）</b>'],
          ['<b>内部整列 / 外部整列</b>', '<b>内部整列</b>（in-place）', '<b>内部整列</b>（in-place）', '<b class="amber">外部整列</b>（外部配列 L, R を使用）'],
          ['<b>設計手法</b>', '最大ヒープ＋Heapify', '分割統治法（統合なし）', '<b>分割統治法</b>（分割＋併合）'],
        ],
      ))
      narr.innerHTML = `<b>ヒープソートとマージソートの違い（課題 7 のポイント）</b>：最悪・平均・最良の時間計算量のオーダはどちらも同じ $O(n \\log_2 n)$ だけど、マージソートは<b>①「安定性を有する」</b>ことと、<b>②「外部整列（外部配列 <code>L, R</code> を使用する out-place 整列）を行う」</b>ことの 2 点がヒープソートとは異なる！`
    } else {
      // 安定性の実演: [30(A), 10, 30(B), 20]
      const steps = [
        ['初期配列', [{ v: 30, id: 'A', bg: '#ffe0cc' }, { v: 10, id: '', bg: '#fff' }, { v: 30, id: 'B', bg: '#d8eeff' }, { v: 20, id: '', bg: '#fff' }], '同じ値 <code>30</code> が左に <b>30(A)</b>、右に <b>30(B)</b> の順で入っている。'],
        ['左右それぞれを整列後', [{ v: 10, id: '', bg: '#fff' }, { v: 30, id: 'A', bg: '#ffe0cc' }, { v: 20, id: '', bg: '#fff' }, { v: 30, id: 'B', bg: '#d8eeff' }], '左半分 <code>L = [10, 30(A), ∞]</code>、右半分 <code>R = [20, 30(B), ∞]</code>。<b>30(A) は必ず L 側、30(B) は必ず R 側</b>にいる！'],
        ['merge で L[i]=30(A) と R[j]=30(B) が対決', [{ v: 10, id: '', bg: '#d3f5e2' }, { v: 20, id: '', bg: '#d3f5e2' }, { v: 30, id: 'A', bg: '#ffe0cc' }, { v: 30, id: 'B', bg: '#d8eeff' }], '17行目の条件が <b><code>if (L[i] &lt;= R[j])</code>（等号つき！）</b>なので、等しいときは<b>左半分 <code>L[i]</code> の 30(A) が先に <code>a</code> に入る</b> → 元の順序 <b>A → B が完璧に保たれる（安定性：有）</b>！'],
      ]
      const list = h('div', { style: { display: 'grid', gap: '10px' } })
      steps.forEach(([lbl, arr, desc]) => {
        list.appendChild(h('div', { style: { background: '#fff', border: '2px solid #3d2e54', borderRadius: '14px', padding: '10px 14px' } },
          h('div', { style: { fontWeight: 900, fontSize: '12.5px', color: '#5b4c72', marginBottom: '6px' } }, lbl),
          h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' } },
            arr.map((it, idx) => h('span', {
              style: { display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '5px 12px', borderRadius: '10px', border: '2px solid #3d2e54', background: it.bg, fontFamily: 'var(--f-mono)', fontWeight: 700, fontSize: '13.5px' },
            }, `a[${idx}]: ${it.v}`, it.id ? h('small', { style: { background: '#fff', padding: '0 5px', borderRadius: '99px', border: '1.5px solid #3d2e54', fontSize: '11px' } }, it.id) : null))),
          h('div', { style: { fontSize: '13.5px' }, html: desc })))
      })
      stage.appendChild(list)
      narr.innerHTML = 'もし 17 行目を <code>L[i] &lt; R[j]</code>（等号なし）に書き換えてしまうと、右の <code>30(B)</code> が先に出て不安定になってしまう。<code>&lt;=</code> の等号 1 文字が安定性の決め手なんだ！'
    }
  }

  const sel = seg([['table', '高等整列 3 種の比較表'], ['stable', 'マージソートが安定になる理由']], 'table', (v) => { tab = v; draw() })
  const root = lab({
    title: 'LAB 11-4 — ヒープ・クイック・マージソートの徹底比較＆安定性の仕組み（スライド 2, 10, 16・課題 7 対応）',
    hint: '時間計算量だけでなく「安定性」と「内部整列 / 外部整列」の違いを押さえよう',
    body: h('div', h('div.ctrl-row', sel), h('div.sep'), stage, h('div', { style: { marginTop: '12px' } }, narr)),
  })
  draw()
  return root
}

/* ========== LAB 11-5: n=3 の決定木エクスプローラ（バブルソート vs 挿入ソート：スライド 13〜14・課題 8〜9 対応） ========== */
function decisionTreeLab() {
  let algo = 'bubble'
  const inp = h('input.txt', { value: '2 4 1', 'aria-label': '3要素の入力 a', style: { width: '140px' } })
  const treeBox = h('div.stage', { style: { padding: '10px', overflowX: 'auto' } })
  const sts = h('div.stats'), narr = h('div.narr')

  // n = 3 に対するバブルソート（スライド 14）と挿入ソート（最小高さ 3）の決定木定義
  // perm 記号は元の要素 (a, b, c) が昇順でどう並ぶかを表す
  const TREES = {
    bubble: {
      name: 'バブルソートの決定木（スライド 14：常に 3 回比較・高さ 3）',
      formulaStr: 'n(n − 1) / 2',
      buildTree: (vals) => {
        // バブルソート (i=0: j=2, j=1 / i=1: j=2)
        // step1: a[1] < a[2]?
        // step2: a[0] < a[1]?
        // step3: a[1] < a[2]?
        const nodes = [
          { id: 0, x: 330, y: 34, cands: 'abc acb / bac bca / cab cba', cond: 'a[1] < a[2]?', cmp: (w) => w[1].v < w[2].v, swapOnNo: [1, 2], yes: 1, no: 2 },
          { id: 1, x: 165, y: 112, cands: 'abc bac bca', cond: 'a[0] < a[1]?', cmp: (w) => w[0].v < w[1].v, swapOnNo: [0, 1], yes: 3, no: 4 },
          { id: 2, x: 495, y: 112, cands: 'acb cab cba', cond: 'a[0] < a[1]?', cmp: (w) => w[0].v < w[1].v, swapOnNo: [0, 1], yes: 5, no: 6 },
          { id: 3, x: 75, y: 192, cands: 'abc', cond: 'a[1] < a[2]? (必ずyes)', cmp: () => true, swapOnNo: null, yes: 7, no: null },
          { id: 4, x: 235, y: 192, cands: 'bac bca', cond: 'a[1] < a[2]?', cmp: (w) => w[1].v < w[2].v, swapOnNo: [1, 2], yes: 8, no: 9 },
          { id: 5, x: 405, y: 192, cands: 'acb', cond: 'a[1] < a[2]? (必ずyes)', cmp: () => true, swapOnNo: null, yes: 10, no: null },
          { id: 6, x: 565, y: 192, cands: 'cab cba', cond: 'a[1] < a[2]?', cmp: (w) => w[1].v < w[2].v, swapOnNo: [1, 2], yes: 11, no: 12 },
          { id: 7, x: 75, y: 268, cands: 'abc', leaf: true },
          { id: 8, x: 190, y: 268, cands: 'bac', leaf: true },
          { id: 9, x: 280, y: 268, cands: 'bca', leaf: true },
          { id: 10, x: 405, y: 268, cands: 'acb', leaf: true },
          { id: 11, x: 520, y: 268, cands: 'cab', leaf: true },
          { id: 12, x: 615, y: 268, cands: 'cba', leaf: true },
        ]
        const w = vals.map((v, idx) => ({ v, sym: 'abc'[idx] }))
        const path = [0]
        let u = 0, depth = 0
        while (!nodes[u].leaf) {
          const nd = nodes[u]
          const ok = nd.cmp(w)
          if (!ok && nd.swapOnNo) {
            const [p, q] = nd.swapOnNo
            ;[w[p], w[q]] = [w[q], w[p]]
          }
          u = ok ? nd.yes : nd.no
          depth++
          path.push(u)
        }
        return { nodes, path, depth, height: 3, outVals: w.map((x) => x.v), outSyms: w.map((x) => x.sym).join('') }
      },
    },
    insertion: {
      name: '挿入ソートの決定木（n=3：最良 2 回比較・最悪 3 回比較 → 木の高さは 3）',
      formulaStr: 'n(n − 1) / 2',
      buildTree: (vals) => {
        // 挿入ソート n=3:
        // i=1: a < b? (yes -> [a,b,c], no -> [b,a,c])
        // i=2: (left branch [a,b,c]) b <= c? yes -> abc (depth 2!), no -> a <= c? (yes -> acb, no -> cab) (depth 3)
        //      (right branch [b,a,c]) a <= c? yes -> bac (depth 2!), no -> b <= c? (yes -> bca, no -> cba) (depth 3)
        const nodes = [
          { id: 0, x: 330, y: 34, cands: 'abc acb / bac bca / cab cba', cond: 'a ≤ b?', yes: 1, no: 2 },
          { id: 1, x: 175, y: 112, cands: 'abc acb cab', cond: 'b ≤ c?', yes: 3, no: 4 },
          { id: 2, x: 485, y: 112, cands: 'bac bca cba', cond: 'a ≤ c?', yes: 5, no: 6 },
          { id: 3, x: 95, y: 192, cands: 'abc (2回で決定!)', leaf: true },
          { id: 4, x: 245, y: 192, cands: 'acb cab', cond: 'a ≤ c?', yes: 7, no: 8 },
          { id: 5, x: 405, y: 192, cands: 'bac (2回で決定!)', leaf: true },
          { id: 6, x: 555, y: 192, cands: 'bca cba', cond: 'b ≤ c?', yes: 9, no: 10 },
          { id: 7, x: 195, y: 268, cands: 'acb', leaf: true },
          { id: 8, x: 295, y: 268, cands: 'cab', leaf: true },
          { id: 9, x: 505, y: 268, cands: 'bca', leaf: true },
          { id: 10, x: 605, y: 268, cands: 'cba', leaf: true },
        ]
        const [a, b, c] = vals
        const path = [0]
        let u = 0
        if (a <= b) {
          path.push(1)
          if (b <= c) { u = 3; path.push(3) }
          else { path.push(4); u = a <= c ? 7 : 8; path.push(u) }
        } else {
          path.push(2)
          if (a <= c) { u = 5; path.push(5) }
          else { path.push(6); u = b <= c ? 9 : 10; path.push(u) }
        }
        const sorted = vals.slice().sort((x, y) => x - y)
        return { nodes, path, depth: path.length - 1, height: 3, outVals: sorted, outSyms: nodes[u].cands.slice(0, 3) }
      },
    },
  }

  const draw = () => {
    const raw = parseNums(inp.value)
    const vals = raw.length >= 3 ? raw.slice(0, 3) : [2, 4, 1]
    const cfg = TREES[algo]
    const res = cfg.buildTree(vals)
    const onPath = new Set(res.path)

    const svg = svgRoot(660, 302, { role: 'img', 'aria-label': '決定木' })
    // 辺の描画
    res.nodes.forEach((nd) => {
      if (nd.leaf) return
      ;[['yes', nd.yes, -14], ['no', nd.no, 14]].forEach(([lbl, cid, dx]) => {
        if (cid == null) return
        const ch = res.nodes[cid]
        const active = onPath.has(nd.id) && onPath.has(cid)
        svg.appendChild(s('line', {
          x1: nd.x, y1: nd.y + 18, x2: ch.x, y2: ch.y - 18,
          stroke: active ? '#ff8a3d' : 'rgba(61,46,84,0.35)',
          'stroke-width': active ? 3.4 : 1.8,
        }))
        svg.appendChild(s('text', {
          x: (nd.x + ch.x) / 2 + dx, y: (nd.y + ch.y) / 2 + 2,
          fill: active ? '#d4570e' : '#5b4c72', 'font-family': 'var(--f-mono)', 'font-size': 10, 'font-weight': 700, 'text-anchor': 'middle',
          text: lbl,
        }))
      })
    })
    // 節点の描画
    res.nodes.forEach((nd) => {
      const active = onPath.has(nd.id)
      const isFinal = nd.id === res.path[res.path.length - 1]
      const w = nd.id === 0 ? 156 : nd.leaf ? 74 : 104
      const hgt = nd.leaf ? 30 : 34
      const fill = isFinal ? '#2fbf71' : active ? '#ffd23f' : '#ffffff'
      const txtCol = isFinal ? '#ffffff' : '#3d2e54'
      svg.appendChild(s('rect', {
        x: nd.x - w / 2, y: nd.y - hgt / 2, width: w, height: hgt, rx: 8,
        fill, stroke: '#3d2e54', 'stroke-width': active ? 2.5 : 1.8,
      }))
      svg.appendChild(s('text', {
        x: nd.x, y: nd.y + (nd.cond ? -3 : 1), fill: txtCol,
        'font-family': 'var(--f-mono)', 'font-size': 9.8, 'font-weight': 700, 'text-anchor': 'middle', 'dominant-baseline': 'central',
        text: nd.cands,
      }))
      if (nd.cond) {
        svg.appendChild(s('text', {
          x: nd.x, y: nd.y + 9, fill: '#cf2560',
          'font-family': 'var(--f-mono)', 'font-size': 9.2, 'font-weight': 700, 'text-anchor': 'middle', 'dominant-baseline': 'central',
          text: nd.cond,
        }))
      }
    })

    treeBox.innerHTML = ''
    treeBox.appendChild(svg)

    sts.innerHTML = ''
    sts.append(
      stat('葉の数（順列総数 n!）', '3! = 6<small>個</small>', 'cy'),
      stat('今回の入力の路の長さ', `${res.depth}<small>回の比較</small>`, 'hl'),
      stat('決定木の高さ（最悪比較回数）', `h = 3<small>（一般 n では ${cfg.formulaStr}）</small>`, 'li'),
      stat('決定された昇順', `${res.outVals.join(' ')} (${res.outSyms})`),
    )
    narr.innerHTML = algo === 'bubble'
      ? `<b>バブルソートの決定木（スライド 14・課題 8）</b>：どの入力でも <code>i=0..n-2</code>, <code>j=n-1..i+1</code> のすべての比較を行うため、すべての葉が深さ 3 に並び、<b>一般の要素数 $n$ での決定木の高さ（＝最悪の比較回数）は $\\dfrac{n(n-1)}{2}$</b> になる！`
      : `<b>挿入ソートの決定木（課題 9）</b>：すでに昇順 <code>[1, 2, 4]</code> なら深さ 2（$n-1$ 回の比較）の浅い葉に到達するけれど、<b>「木の高さ」とは根から最も深い葉までの路の長さ（＝最悪の場合の比較回数）</b>のこと！ 逆順入力 <code>[4, 2, 1]</code> では $1 + 2 + \\dots + (n-1) = \\mathbf{\\dfrac{n(n-1)}{2}}$ 回比較するから、挿入ソートの決定木の高さもバブルソートと同じ <b>$\\dfrac{n(n-1)}{2}$</b> だよ！`
  }

  const sel = seg([['bubble', 'バブルソートの決定木（スライド14）'], ['insertion', '挿入ソートの決定木（課題9対策）']], 'bubble', (v) => { algo = v; draw() })
  const preset = (v) => () => { inp.value = v; draw() }
  inp.addEventListener('change', draw)

  const root = lab({
    title: 'LAB 11-5 — 決定木エクスプローラ：n=3 の全 6 順列と最悪比較回数（スライド 13〜14・課題 8〜9 対応）',
    hint: '入力 (a, b, c) を変えるとオレンジ色の経路が切り替わる！ 木の高さ＝最悪比較回数',
    body: h('div',
      h('div.ctrl-row',
        sel,
        h('div.field', h('label', '入力 (a,b,c) ='), inp),
        h('button.op', { onclick: draw }, '遷移を確認'),
        h('button.op.ghost', { onclick: preset('2 4 1') }, 'スライド14 (2 4 1)'),
        h('button.op.ghost', { onclick: preset('1 2 4') }, '昇順 (1 2 4)'),
        h('button.op.ghost', { onclick: preset('4 2 1') }, '逆順・最悪 (4 2 1)')),
      h('div.sep'),
      treeBox,
      h('div', { style: { display: 'grid', gap: '10px', marginTop: '10px' } }, sts, narr)),
  })
  draw()
  return root
}

/* ========== LAB 11-6: 決定木の高さの下限 ⌈log₂(n!)⌉ vs 各アルゴリズムの決定木の高さ比較（スライド 15・課題 10 対応） ========== */
function lowerBoundLab() {
  let n = 6
  const nSlider = h('input', { type: 'range', min: 2, max: 12, value: 6, 'aria-label': '要素数 n', style: { width: '180px' } })
  const nVal = h('b.mono', '6')
  const stage = h('div.stage', { style: { padding: '14px' } })
  const sts = h('div.stats'), narr = h('div.narr')

  const fact = (m) => { let r = 1; for (let i = 2; i <= m; i++) r *= i; return r }
  // マージソートの最大比較回数（番兵つき講義版では比較回数＝全mergeの right-left の合計で一定！）
  const msComps = (m) => {
    if (m <= 1) return 0
    const mid = Math.floor(m / 2)
    return msComps(mid) + msComps(m - mid) + m
  }

  const draw = () => {
    nVal.textContent = String(n)
    const f = fact(n)
    const minH = Math.ceil(Math.log2(f))
    const msH = msComps(n)
    const heapWorstApprox = Math.max(minH, Math.round(2 * n * Math.log2(n)))
    const qsWorst = (n * (n - 1)) / 2

    const bars = [
      { label: '理論下限 ⌈log₂(n!)⌉（完全2分木に近い理想の決定木）', val: minH, order: 'Ω(n log₂ n)', col: '#2fbf71' },
      { label: 'マージソートの決定木の高さ（講義の番兵版）', val: msH, order: 'O(n log₂ n)', col: '#3fa9f5' },
      { label: 'ヒープソートの決定木の高さ（最悪比較回数・目安）', val: Math.min(qsWorst, heapWorstApprox), order: 'O(n log₂ n)', col: '#9b7bff' },
      { label: 'クイックソート / バブル / 挿入ソートの決定木の高さ', val: qsWorst, order: 'O(n²) = n(n−1)/2', col: '#ff5c8a' },
    ]
    const maxV = Math.max(1, ...bars.map((b) => b.val))

    stage.innerHTML = ''
    const wrap = h('div', { style: { display: 'grid', gap: '10px' } })
    bars.forEach((b) => {
      const pct = Math.max(4, Math.round((b.val / maxV) * 100))
      wrap.appendChild(h('div',
        h('div', { style: { display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 700, marginBottom: '4px' } },
          h('span', b.label),
          h('span.mono', `高さ = ${b.val} （${b.order}）`)),
        h('div', { style: { height: '20px', background: '#f4efe8', borderRadius: '99px', border: '2px solid #3d2e54', overflow: 'hidden' } },
          h('div', { style: { width: `${pct}%`, height: '100%', background: b.col, transition: 'width .25s' } }))))
    })
    stage.appendChild(wrap)

    sts.innerHTML = ''
    sts.append(
      stat('要素数 n', String(n), 'cy'),
      stat('葉の数 n!（順列の総数）', f.toLocaleString(), 'hl'),
      stat('理論最小の高さ ⌈log₂(n!)⌉', `${minH}<small>段</small>`, 'li'),
      stat('O(n²) 組の高さ n(n−1)/2', `${qsWorst}<small>段</small>`),
    )
    narr.innerHTML = `<b>ポイント（スライド 15・課題 10）</b>：決定木は少なくとも $n!$ 個の葉を持たなければならない。高さ $h$ の 2 分木の葉の数は最大 $2^h$ 個だから $2^h \\ge n! \\implies h \\ge \\log_2(n!) = \\Omega(n \\log_2 n)$！<br>また「決定木の高さ ＝ <b>最悪の場合の比較回数</b>」なので、ヒープソート（最悪 $O(n \\log_2 n)$）・マージソート（最悪 $O(n \\log_2 n)$）・クイックソート（<b>最悪 $O(n^2)$</b>）の 3 つの中では、<b>クイックソートの決定木の高さが圧倒的に最も大きい</b>！`
  }

  nSlider.addEventListener('input', (e) => { n = +e.target.value; draw() })
  const root = lab({
    title: 'LAB 11-6 — 決定木の高さの下限 log₂(n!) と各ソートの決定木高さ比べ（スライド 15・課題 10 対応）',
    hint: 'n を増やすと n! が爆発し、どんな比較ソートでも高さ Ω(n log₂ n) 未満には絶対にできない！',
    body: h('div',
      h('div.ctrl-row',
        h('div.field', h('label', '要素数 n ='), nSlider, nVal)),
      h('div.sep'),
      stage,
      h('div', { style: { display: 'grid', gap: '10px', marginTop: '12px' } }, sts, narr)),
  })
  draw()
  return root
}

export default {
  n: 11,
  title: '整列のアルゴリズム (4)',
  sub: 'マージソート・分割統治法・比較整列アルゴリズムの計算量の下限 Ω(n log₂ n)',
  en: 'Merge Sort & Lower Bound',
  tags: ['マージソート', '安定性', '外部整列', '分割統治法', '決定木', 'Ω(n log n)'],
  mini: '<svg viewBox="0 0 120 60"><g stroke="#3d2e54" stroke-width="1.7" fill="none"><rect x="8" y="8" width="46" height="14" rx="4" fill="#d8eeff"/><rect x="66" y="8" width="46" height="14" rx="4" fill="#ffe0cc"/><path d="M31 24 L50 38 M89 24 L70 38" stroke-width="2"/><rect x="20" y="40" width="80" height="14" rx="4" fill="#d3f5e2"/></g></svg>',
  goals: [
    'マージソート（MS と merge）の分割・併合の手順と番兵（∞）の役割をトレースして説明できる',
    'マージソートの時間計算量が最悪・平均・最良すべて O(n log₂ n) となる理由を漸化式から説明できる',
    'マージソートの特性（安定性を有する・外部整列を行う・分割統治法に基づく）をヒープソートやクイックソートと比較して説明できる',
    '比較に基づく整列アルゴリズムが決定木（葉の数 n! 個、高さ＝最悪比較回数）に対応することを説明できる',
    '決定木の高さの最小値から、比較整列アルゴリズムの最悪時間計算量の下限が Ω(n log₂ n) になる理由を説明できる',
  ],
  chapters: [
    {
      id: 'intro', k: 'IDEA', title: 'マージソートの概要：分割と併合（マージ）',
      build: (el) => el.append(
        talk(`S: 第9回でヒープソート、第10回でクイックソートを学んだね。どちらも平均 $O(n \\log_2 n)$ の高速な高等整列だったけれど、スライド 2 の通り<b>共通の弱点</b>があったのを覚えているかな？
R: えっと…ヒープソートもクイックソートも<b>「安定性がない（無）」</b>んでしたっけ！ しかもクイックソートは最悪 $O(n^2)$ になることもあるんでしたよね。
S: その通り！ そこで第11回の前半では、<b>最悪・平均・最良すべて $O(n \\log_2 n)$ でありながら「安定性も有する」</b>高等整列アルゴリズム、<b>マージソート（merge sort）</b>を学ぶよ（スライド 3〜4）！
R: どんなアイデアで整列するんですか？
S: アイデアはひと言、<b>「整列済みの 2 つの数列を 1 つに併合（マージ）していく」</b>こと！
1. まず元の配列を半分、また半分…と要素数 1 になるまで<b>分割</b>する（要素 1 個だけの数列は自動的に整列済み！）
2. 次に整列済みの 2 つの部分数列の先頭同士を見比べながら、小さい順に 1 つの整列済み数列へ<b>併合（マージ）</b>していく！`),
        splitMergeIdeaLab(),
        point('<b>マージソート</b>は「配列を半分ずつ分割し、整列済みの 2 つの数列を 1 つに<b>併合（マージ）</b>していく」整列アルゴリズム。ヒープソート・クイックソートと異なり<b>安定性を有する（有）</b>！'),
      ),
    },
    {
      id: 'merge', k: 'MERGE', title: '整列結果の併合 merge(a, left, mid, right) と番兵',
      build: (el) => el.append(
        talk(`S: マージソートの心臓部である併合処理 <b><code>merge(a, left, mid, right)</code></b> の疑似コード（スライド 7〜8）を詳しく見よう！
R[think]: 引数の範囲はどういう約束になっていますか？ 第10回のクイックソートの <code>r</code> とは違うんですか？
S: ここ、超大事！！ クイックソートの <code>QS(a, l, r)</code> は右端 <code>a[r]</code> を<b>含んでいた</b>けれど、今回のマージソート <code>MS(a, left, right)</code> や <code>merge(a, left, mid, right)</code> は<b>右端 <code>a[right]</code> を含まない「半開区間」</b>になっているよ！
・左半分：<code>a[left]</code> 〜 <code>a[mid - 1]</code>（要素数 <code>n1 = mid - left</code>）
・右半分：<code>a[mid]</code> 〜 <code>a[right - 1]</code>（要素数 <code>n2 = right - mid</code>）
・併合する全要素数：$L = n_1 + n_2 = \\mathbf{\\text{right} - \\text{left}}$ 個！
R: 12 行目の <code>L[n1] = R[n2] = INFTY; // 番兵を入れる</code> というのは何をしているんですか？
S: 左半分を外部配列 <code>L</code> に、右半分を外部配列 <code>R</code> にコピーしたあと、それぞれの末尾に<b>どんな要素よりも大きい無限大 $\\infty$（番兵：sentinel）</b>を置いておくテクニックだよ！
S: もし番兵がないと「<code>L</code> と <code>R</code> の片方を全部使い切ったかどうか」を毎回チェックする分岐が必要になるけど、末尾に $\\infty$ が立っていれば、片方が使い切られて $\\infty$ になっても <b><code>if (L[i] &lt;= R[j])</code> が自動的に残っている反対側の要素を選び続けてくれる</b>んだ！`),
        callout('tip', '課題 6 対策：merge の 17行目での比較回数！', '<p>16〜21 行目のループ <code>for (k = left; k &lt; right; k++)</code> は <code>break</code> 等が一切なく、<code>k = left, left+1, …, right-1</code> まで<b>無条件にちょうど <code>L = right − left</code> 回</b>回る！<br>したがって 17 行目 <code>if (L[i] &lt;= R[j])</code> で行われる 2 要素の比較回数は、中身の値によらず<b>常に <code>right − left</code> 回</b>（例：<code>merge(a, 0, 3, 6)</code> なら $6 - 0 = 6$ 回、<code>merge(a, 25, 50, 75)</code> なら $75 - 25 = \\mathbf{50}$ 回）になるよ！</p>'),
        mergeDetailLab(),
        point('<code>merge(a, left, mid, right)</code> は外部配列 <code>L, R</code> の末尾に<b>番兵 $\\infty$</b> を置き、<code>k = left .. right-1</code> で <code>L[i] &lt;= R[j]</code> を比較して小さい方を <code>a[k]</code> に入れる。比較回数は常に <b>$L = \\text{right} - \\text{left}$ 回</b>で、計算量は <b>$O(L)$</b>。'),
      ),
    },
    {
      id: 'ms', k: 'RECURSION & COST', title: 'MS(a, left, right) の再帰動作と時間計算量',
      build: (el) => el.append(
        talk(`S: <code>merge</code> を使ってマージソート本体 <b><code>MS(a, left, right)</code></b> を書くとスライド 5 のたった 13 行になるよ！
・要素数 $n$ の配列 <code>a</code> 全体を整列するときは最初に <b><code>MS(a, 0, n)</code></b> を呼ぶ（<code>a[0]</code>〜<code>a[n-1]</code> が対象）。
・<code>if (left + 1 &lt; right)</code>（要素数が 2 以上なら）：
　1. <code>mid = (left + right) / 2</code>（小数点以下切り捨て）
　2. <b>8行目：<code>MS(a, left, mid);</code></b> → 左半分 <code>a[left..mid-1]</code> を整列
　3. <b>9行目：<code>MS(a, mid, right);</code></b> → 右半分 <code>a[mid..right-1]</code> を整列
　4. <b>11行目：<code>merge(a, left, mid, right);</code></b> → 整列済みの左半分と右半分を併合！
R[wow]: スライド 6 にある通り、<code>MS</code> が呼び出される順番は 2 分木の<b>深さ優先探索（前順）</b>と同じで、<code>merge</code> が実行されるタイミングは<b>深さ優先探索（後順・帰りがけ順）</b>と同じなんですね！
R: ちなみに課題 3・4 にあった「<b>要素数 $n$ のとき <code>MS</code> 操作が合計何回呼び出されるか</b>」はどう考えればいいですか？
S: 呼び出し二分木の節点数を数えれば一発だよ！
・葉は「要素数 1 の区間 <code>(0,1), (1,2), …, (n-1,n)</code>」だから、<b>葉の数はちょうど $n$ 個</b>。
・葉以外の内部節点はすべて左右 2 つの子を持つ（完全な分岐をする 2 分木）から、<b>内部節点の数は $n - 1$ 個</b>（＝<code>merge</code> が呼ばれる回数）。
・したがって全節点数（＝<code>MS</code> の総呼び出し回数）は、どんな分け方になっても必ず $n + (n - 1) = \\mathbf{2n - 1}$ <b>回</b>になる！（$n=1,2,3,4$ なら <b>$1, 3, 5, 7$ 回</b>！）
S: 下のトレーサで課題 1・2（8行目終了時と 9行目終了時の配列）や課題 5（$n=10$ の 6 回目の呼び出し）もすぐ確かめられるよ！`),
        msRecursionLab(),
        talk(`R: 時間計算量 $T(n)$ の導出（スライド 9）も確認したいです！
S: <code>MS(a, 0, n)</code> の時間計算量を $T(n)$ と置くと、半分ずつ 2 回の再帰呼び出し <code>2 T(⌊n/2⌋)</code> と、併合処理 <code>merge</code> の $cn$ の和で表せる：`),
        formula('T(n) = \\begin{cases} c & (n = 1) \\\\ 2\\,T(\\lfloor n/2 \\rfloor) + cn & (n > 1) \\end{cases}'),
        talk(`S: 要素数を $n = 2^k$（すなわち $k = \\log_2 n$）として漸化式を展開すると：`),
        formula('T(2^k) = 2\\,T(2^{k-1}) + c\\cdot 2^k = c\\left(2^0 2^k + 2^1 2^{k-1} + \\dots + 2^k 2^0\\right) = c\\cdot 2^k \\cdot (k + 1) \\implies O(n \\log_2 n)'),
        talk(`R[happy]: しかもマージソートは入力が昇順でも逆順でもランダムでも分割位置 <code>mid</code> も比較回数もまったく変わらないから、<b>最悪・平均・最良すべて $O(n \\log_2 n)$</b> なんですね！`),
        point('要素数 $n$ に対する <code>MS(a, 0, n)</code> の総呼び出し回数は <b>$2n - 1$ 回</b>。時間計算量は漸化式 $T(n) = 2T(\\lfloor n/2 \\rfloor) + cn$ より、<b>最悪・平均・最良すべて $O(n \\log_2 n)$</b>。'),
      ),
    },
    {
      id: 'paradigm', k: 'EXTERNAL & D&C', title: '外部整列 vs 内部整列・分割統治法',
      build: (el) => el.append(
        talk(`S: ここでスライド 10〜11 の重要な用語を 2 セット整理しよう！ 1 つ目は<b>「内部整列」と「外部整列」</b>（※講義スライドにもある通り、一般的な教科書の定義と少し意味が変わっているから講義の定義をしっかり覚えよう）。`),
        cols(2,
          card('内部整列（internal / in-place sorting）', '入力で与えられた<strong>配列内で要素の入れ替え（swap 等）を行う</strong>ことで整列する方法。追加の記憶領域をほとんど必要とせず、主記憶上で行いやすい。<br><strong>例：バブルソート、挿入ソート、選択ソート、ヒープソート、クイックソート</strong>', 'IN-PLACE — SLIDE 10'),
          card('外部整列（external / out-place sorting）', '<strong>外部の配列（L や R など）も使って</strong>整列する方法。データが大きい場合は主記憶以外の外部の補助記憶（HDD 等）も必要となる場合がある。<br><strong>例：マージソート</strong>', 'OUT-PLACE — SLIDE 10')),
        talk(`R: なるほど！ マージソートは「安定かつ最悪 $O(n \\log_2 n)$」という最強の性質を持つ代わりに、<b>外部配列 <code>L, R</code> のための追加メモリ $O(n)$ が必要（外部整列）</b>というトレードオフがあるんですね！
S: その通り！ そして 2 つ目の重要概念が<b>分割統治法（divide-and-conquer、スライド 11）</b>だよ：
・元の問題を<b>部分問題に分割（divide）</b>し、部分問題の解を<b>統合（conquer）</b>して全体の解を得る手法。
・<b>分割＋統合の例</b>：<b>マージソート</b>、ハノイの塔、フィボナッチ数の計算
・<b>統合なしの例</b>：<b>クイックソート</b>（PARTITION で分けた時点で位置が決まるので帰りがけの統合がいらない！）、二分探索
S: 分割統治法の時間計算量は一般に次の<b>マスター方程式</b>（マージソートでは $a = b = 2, d = 1, f(n) = cn$）で表されるよ：`),
        formula('T(n) = \\begin{cases} c & (n = d) \\\\ a\\,T(\\lfloor n/b \\rfloor) + f(n) & (n > d) \\end{cases}'),
        advancedSortCompareLab(),
        point('講義の定義では、配列内の入れ替えのみで整列するのが<b>内部整列</b>（ヒープ・クイック等）、外部配列 <code>L, R</code> を使うのが<b>外部整列</b>（マージソート）。マージソートは<b>分割統治法</b>の代表例。'),
      ),
    },
    {
      id: 'lowerbound', k: 'DECISION TREE', title: '決定木と比較整列アルゴリズムの計算量の下限 Ω(n log₂ n)',
      build: (el) => el.append(
        talk(`S: 第11回の後半は、アルゴリズム理論のクライマックスのひとつ、<b>「整列アルゴリズムの時間計算量の下限」</b>だよ（スライド 12〜15）！
R: ヒープソートもマージソートも最悪 $O(n \\log_2 n)$ でしたけど、もっと頭の良い人が工夫したら、<b>2 要素の比較だけで最悪 $O(n)$ とか $O(n \\log\\log n)$ で整列できる超高速アルゴリズム</b>を作れたりしないんですか？
S: 誰もが一度はそう思うよね！ でも結論から言うと<b>「絶対に不可能」</b>なんだ。どんな天才がどんな比較手順を考えたとしても、2 要素の比較を使う整列アルゴリズム（比較ソート）である限り、<b>最悪パターンの整列には少なくとも $c n \\log_2 n$ 回以上の比較が必要になる（下限は $\\Omega(n \\log_2 n)$）</b>ことが数学的に証明できる！
R[wow]: まだ見ぬ未来のアルゴリズムまでまとめて「これ以上速くならない」と言い切れるんですか！？ どうやって証明するんですか？
S: 秘密兵器が<b>「決定木（decision tree）」</b>という 2 分木だよ（スライド 13）！`),
        cols(3,
          card('節点（Node）', 'その時点で残っている<strong>整列順（順列）の候補集合</strong>を持つ。<strong>根</strong>はすべての順列（<strong>$n!$ 個</strong>）を持つ。', 'CANDIDATES'),
          card('辺（Edge）', 'ある <strong>2 要素の比較結果（yes / no）</strong>に対応。1 回比較するごとに候補集合が 2 つに絞り込まれる。', 'COMPARISON'),
          card('葉（Leaf）と高さ', '<strong>葉</strong>は 1 つに絞られた整列順のみを持ち、<strong>葉の総数は少なくとも $n!$ 個</strong>。<strong>木の高さ $h$ ＝ 最悪の場合の比較回数</strong>！', 'HEIGHT = WORST')),
        talk(`S: まずはスライド 14 の「要素数 $n=3$ のバブルソートに対応した決定木」と、課題 9 で問われる「挿入ソートの決定木」を下のラボで実際に動かしてみよう！`),
        decisionTreeLab(),
        talk(`R: なるほど！ バブルソートも挿入ソートも、最悪の場合（逆順入力など）には $\\dfrac{n(n-1)}{2}$ 回比較するから、<b>決定木の高さはどちらも $\\dfrac{n(n-1)}{2}$</b> になるんですね！
S: そう！ では「考えうる<b>あらゆる比較整列アルゴリズムの中で、決定木の高さ $h$ を一番低くしたら</b>どこまで小さくできるか？」を計算しよう（スライド 15）：
1. $n$ 個の要素の並び順（整列順）は全部で <b>$n!$ 通り</b>あるから、正しく整列できる決定木は少なくとも <b>$n!$ 個の葉</b>を持たなければならない。
2. 同じ葉の数の中で高さ $h$ が最小になるのは<b>完全 2 分木</b>のときで、高さ $h$ の 2 分木が持てる葉の数は最大 <b>$2^h$ 個</b>。
3. よって $2^h \\ge n!$（完全 2 分木でちょうど $n! = 2^h$ とおいても同じ）より、両辺の $\\log_2$ をとり<b>スターリングの近似</b>を使うと：`),
        formula('2^h \\ge n! \\implies h \\ge \\log_2(n!) > c\\,n \\log_2 n \\qquad (c > 0 \\text{ は定数})'),
        talk(`R[wow]: すごい！！ だからどんな比較整列アルゴリズムでも、最悪時間計算量 $T(n)$ の下限は <b>$\\Omega(n \\log_2 n)$</b> になるんですね！ ということは、最悪 $O(n \\log_2 n)$ を達成している<b>ヒープソートやマージソートは、オーダの意味でこれ以上改良の余地がない「漸近的最適」なアルゴリズム</b>だったんだ！
S: その通り！ そして次回（第12回）は「<b>じゃあ『2要素の比較』を使わなければ $\\Omega(n \\log_2 n)$ の壁を破って $O(n)$ にできるんじゃないか！？</b>」という発想の整列アルゴリズムが登場するよ。最後に下のラボで下限のグラフと課題 10 を確認しよう！`),
        lowerBoundLab(),
        point('比較に基づく整列アルゴリズムは葉を $n!$ 個持つ<b>決定木</b>に対応し、<b>決定木の高さ $h$ は最悪比較回数</b>に等しい。$2^h \\ge n! \\implies h \\ge \\log_2(n!) > c n \\log_2 n$ より、<b>比較整列アルゴリズムの最悪計算量の下限は $\\Omega(n \\log_2 n)$</b>！'),
      ),
    },
  ],
  quiz: [
    {
      kind: 'choice', tag: '特性比較',
      q: 'マージソートの時間計算量（最悪・平均・最良）、安定性、および内部/外部整列の区分として正しいものはどれか？',
      opts: [
        '最悪・平均・最良すべて O(n log₂ n) ／ 安定性：有 ／ 外部整列を行う',
        '最悪 O(n²)、平均・最良 O(n log₂ n) ／ 安定性：有 ／ 内部整列を行う',
        '最悪・平均・最良すべて O(n log₂ n) ／ 安定性：無 ／ 外部整列を行う',
        '最悪・平均・最良すべて O(n log₂ n) ／ 安定性：有 ／ 内部整列を行う',
      ],
      answer: 0,
      explain: 'マージソートは最悪・平均・最良ともに O(n log₂ n) であり、安定性を有し（有）、外部配列 L, R を用いて併合する外部整列を行う（スライド 4, 9, 10, 16）。',
    },
    {
      kind: 'input', tag: 'merge比較回数',
      q: '講義スライド 7 の merge(a, left, mid, right) において、merge(a, 10, 30, 50) を実行したとき、17 行目（if (L[i] <= R[j])）で行われる 2 要素の比較回数は何回か？（数字のみ）',
      answer: '40',
      explain: '番兵 ∞ が入っているため、16 行目の for ループは k = left から right − 1 まで無条件に right − left 回回る。したがって 50 − 10 = 40 回！',
    },
    {
      kind: 'input', tag: 'MS呼出回数',
      q: '要素数 n = 6 の配列に対して MS(a, 0, 6) を実行したとき、最初の MS(a, 0, 6) 自身も含めて MS 操作は合計何回呼び出されるか？（数字のみ）',
      answer: '11',
      explain: '要素数 n のマージソートにおける呼び出し二分木は葉が n 個、内部節点が n − 1 個となるため、MS の総呼び出し回数は 2n − 1 = 2×6 − 1 = 11 回。',
    },
    {
      kind: 'input', tag: '再帰トレース',
      q: '配列 a = (80, 10, 50, 30, 90, 20) に対して MS(a, 0, 6) を実行する。MS(a, 0, 6) 内の 8 行目（左半分の MS(a, 0, 3)）が終了した直後の配列 a[0]〜a[5] を空白区切りで答えよ。',
      answer: '10 50 80 30 90 20',
      explain: 'mid = (0 + 6)/2 = 3 なので、8 行目 MS(a, 0, 3) が終了した時点では左半分 a[0..2] のみが昇順 (10, 50, 80) に整列され、右半分 a[3..5] は初期状態 (30, 90, 20) のまま残る（スライド 5）。',
    },
    {
      kind: 'choice', tag: '決定木と下限',
      q: '2 要素の比較に基づく整列アルゴリズムの「決定木」と「最悪時間計算量の下限」に関する記述として正しいものはどれか？',
      opts: [
        'n 要素の決定木は少なくとも n! 個の葉を持ち、高さ h ≥ log₂(n!) より最悪計算量の下限は Ω(n log₂ n) となる',
        'n 要素の決定木は 2ⁿ 個の葉を持ち、高さ h ≥ n より最悪計算量の下限は Ω(n) となる',
        '決定木の高さはアルゴリズムの最良時間計算量を表し、挿入ソートの決定木の高さは n − 1 である',
        'クイックソートの決定木の高さはヒープソートやマージソートの決定木の高さより小さい',
      ],
      answer: 0,
      explain: '決定木の葉は n! 通りの整列順に対応し、木の高さ h は「最悪の場合の比較回数」を表す。2^h ≥ n! とスターリングの近似から h ≥ log₂(n!) > cn log₂ n となり、最悪計算量の下限は Ω(n log₂ n) となる（スライド 13, 15）。',
    },
    {
      kind: 'multi', tag: '分割統治と整列分類',
      q: '講義（第11回）の内容に照らして【正しい記述】をすべて選べ。',
      opts: [
        'マージソートは分割統治法（部分問題への分割＋部分問題の解の統合）を用いたアルゴリズムである',
        'merge 操作では MS の再帰呼び出しにおいて深さ優先探索の「後順（帰りがけ順）」と同じタイミングで併合が行われる',
        '要素数 n のバブルソートおよび挿入ソートに対応した決定木の高さは、ともに n(n − 1)/2 である',
        'ヒープソートは安定性を有する外部整列である',
      ],
      answer: [0, 1, 2],
      explain: '1・2・3 が正しい（スライド 6, 11, 14）。ヒープソートは安定性を持たず（無）、配列内で入れ替える内部整列であるため 4 は誤り。',
    },
  ],
}
