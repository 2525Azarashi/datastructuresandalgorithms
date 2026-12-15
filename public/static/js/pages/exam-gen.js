// =========================================================
// 試験対策: 図示問題の自動生成と模範解答（乱数の相異なる整数列でトレースする練習用）
//   各 make(nums, opt) → { q: 問題文(html), a: [解答の DOM ...] }
// =========================================================
import { h, table } from '../lib/ui.js'
import { layoutBinary, drawGraph } from '../lib/viz.js'

const A = (a) => a.join(' ')
const log2f = (n) => Math.floor(Math.log2(n))
const isPrime = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true }
const lastPrimeBelow = (n) => { for (let i = n - 1; i >= 2; i--) if (isPrime(i)) return i; return 2 }
const para = (htm) => h('p', { style: { margin: '8px 0' }, html: htm })
const logBox = (lines) => h('pre.exam-log', lines.join('\n'))

export const rndDistinct = (n, lo = 1, hi = 99) => {
  const s = new Set()
  while (s.size < n) s.add(lo + Math.floor(Math.random() * (hi - lo + 1)))
  return [...s]
}

/* ---------- 木の描画（{v,l,r} 形式の 2 分木） ---------- */
export function drawBin(root, extra) {
  if (!root) return h('div', '（空）')
  const nodes = [], L = [], R = []
  const walk = (t) => { if (!t) return -1; const id = nodes.length; nodes.push(t); L[id] = -1; R[id] = -1; L[id] = walk(t.l); R[id] = walk(t.r); return id }
  walk(root)
  const lay = layoutBinary(0, L, R, { dx: 40, dy: 54, pad: 26 })
  const edges = []
  nodes.forEach((_, i) => { if (L[i] >= 0) edges.push([i, L[i]]); if (R[i] >= 0) edges.push([i, R[i]]) })
  const g = drawGraph({ pos: lay.pos, edges, W: lay.W, H: lay.H, r: 15, labels: (i) => String(nodes[i].v) })
  return h('div.stage', { style: { padding: '10px', overflowX: 'auto' } }, g.svg, extra ? h('div.small', { style: { textAlign: 'center' } }, extra) : null)
}
export const heapTree = (a, i = 0) => (i < a.length ? { v: a[i], l: heapTree(a, 2 * i + 1), r: heapTree(a, 2 * i + 2) } : null)

/* ---------- 基本部品（問題例でも再利用） ---------- */
export function minHeapInsert(seq) {
  const a = [], rows = []
  seq.forEach((x) => {
    a.push(x)
    let i = a.length - 1, sw = 0
    while (i > 0) { const p = (i - 1) >> 1; if (a[p] > a[i]) { [a[p], a[i]] = [a[i], a[p]]; i = p; sw++ } else break }
    rows.push([String(x), A(a), String(sw)])
  })
  return { a, rows }
}
export function bstInsert(t, x) { if (!t) return { v: x }; if (x < t.v) t.l = bstInsert(t.l, x); else t.r = bstInsert(t.r, x); return t }
export const bstHeight = (t) => (t ? 1 + Math.max(bstHeight(t.l), bstHeight(t.r)) : -1)
export const bstBuild = (seq) => seq.reduce((t, x) => bstInsert(t, x), null)
export function insertionTrace(seq) {
  const a = seq.slice(), rows = []
  let cmp = 0, sh = 0
  for (let i = 1; i < a.length; i++) {
    const tmp = a[i]; let j = i - 1, c = 0, s = 0
    while (j >= 0) { c++; if (a[j] > tmp) { a[j + 1] = a[j]; s++; j-- } else break }
    a[j + 1] = tmp; cmp += c; sh += s
    rows.push([String(i), String(tmp), A(a.slice(0, i + 1)) + (i + 1 < a.length ? '　｜　' + A(a.slice(i + 1)) : ''), String(s)])
  }
  return { a, rows, cmp, sh }
}

/* ---------- AVL ---------- */
const H = (t) => (t ? t.h : 0)
const upd = (t) => { t.h = 1 + Math.max(H(t.l), H(t.r)) }
const rotR = (t) => { const l = t.l; t.l = l.r; l.r = t; upd(t); upd(l); return l }
const rotL = (t) => { const r = t.r; t.r = r.l; r.l = t; upd(t); upd(r); return r }
function avlIns(t, x, log) {
  if (!t) return { v: x, h: 1 }
  if (x < t.v) t.l = avlIns(t.l, x, log); else t.r = avlIns(t.r, x, log)
  upd(t)
  const b = H(t.l) - H(t.r)
  if (b > 1) {
    if (H(t.l.l) >= H(t.l.r)) { log.push(`${x} の挿入で節点 ${t.v} が不均衡（左の左が深い）→ ${t.v} を軸に右回転`); return rotR(t) }
    log.push(`${x} の挿入で節点 ${t.v} が不均衡（左の右が深い）→ ${t.l.v} を左回転、続けて ${t.v} を右回転`); t.l = rotL(t.l); return rotR(t)
  }
  if (b < -1) {
    if (H(t.r.r) >= H(t.r.l)) { log.push(`${x} の挿入で節点 ${t.v} が不均衡（右の右が深い）→ ${t.v} を軸に左回転`); return rotL(t) }
    log.push(`${x} の挿入で節点 ${t.v} が不均衡（右の左が深い）→ ${t.r.v} を右回転、続けて ${t.v} を左回転`); t.r = rotR(t.r); return rotL(t)
  }
  return t
}

/* ---------- 整列（講義 8〜12 の疑似コードどおりの動き） ---------- */
function bubbleRows(seq) {
  const a = seq.slice(), n = a.length, rows = []
  let cmp = 0, sw = 0
  for (let i = 0; i <= n - 2; i++) {
    let c = 0
    for (let j = n - 1; j >= i + 1; j--) { c++; if (a[j - 1] > a[j]) { [a[j - 1], a[j]] = [a[j], a[j - 1]]; sw++ } }
    cmp += c
    rows.push([`i=${i}`, A(a.slice(0, i + 1)) + '　｜　' + A(a.slice(i + 1)), String(c)])
  }
  return { rows, cmp, sw, a }
}
function selectionRows(seq) {
  const a = seq.slice(), n = a.length, rows = []
  for (let i = 0; i <= n - 2; i++) {
    let m = i
    for (let j = i + 1; j < n; j++) if (a[m] > a[j]) m = j
    const note = m === i ? '（交換なし）' : `a[${i}] と a[${m}] を交換`
    ;[a[i], a[m]] = [a[m], a[i]]
    rows.push([`i=${i}`, `最小 = ${a[i]}　${note}`, A(a.slice(0, i + 1)) + '　｜　' + A(a.slice(i + 1))])
  }
  return { rows, a }
}
function mergeLog(seq) {
  const a = seq.slice(), lines = []
  const ms = (l, r) => {
    if (r - l <= 1) return
    const m = (l + r) >> 1
    ms(l, m); ms(m, r)
    const L = a.slice(l, m), R = a.slice(m, r), out = []
    let i = 0, j = 0
    while (i < L.length || j < R.length) { if (j >= R.length || (i < L.length && L[i] <= R[j])) out.push(L[i++]); else out.push(R[j++]) }
    out.forEach((v, k) => { a[l + k] = v })
    lines.push(`merge [${l},${m}) と [${m},${r})：(${A(L)}) と (${A(R)}) → (${A(out)})`)
  }
  ms(0, a.length)
  return { lines, a }
}
function quickLog(seq) {
  const a = seq.slice(), lines = []
  let depth = 0, maxD = 0
  const qs = (l, r) => {
    if (l >= r) return
    const p = a[r]; let i = l - 1
    for (let j = l; j < r; j++) if (a[j] < p) { i++; [a[i], a[j]] = [a[j], a[i]] }
    const q = i + 1; [a[q], a[r]] = [a[r], a[q]]
    lines.push(`${'　'.repeat(depth)}partition(l=${l}, r=${r})：ピボット ${p} → ${A(a)}　（q = ${q}）`)
    depth++; maxD = Math.max(maxD, depth)
    qs(l, q - 1); qs(q + 1, r)
    depth--
  }
  qs(0, a.length - 1)
  return { lines, a, maxD }
}
function heapsortLog(seq) {
  const a = seq.slice(), n = a.length, lines = []
  const down = (i, size) => {
    for (;;) {
      const l = 2 * i + 1, r = l + 1
      if (l >= size) return
      const c = r < size && a[r] > a[l] ? r : l
      if (a[c] > a[i]) { [a[c], a[i]] = [a[i], a[c]]; i = c } else return
    }
  }
  for (let i = (n >> 1) - 1; i >= 0; i--) down(i, n)
  const built = a.slice()
  for (let e = n - 1; e >= 1; e--) {
    ;[a[0], a[e]] = [a[e], a[0]]
    down(0, e)
    lines.push(`最大 ${a[e]} を末尾へ：${A(a.slice(0, e))}　｜　${A(a.slice(e))}`)
  }
  return { built, lines, a }
}

/* ---------- ハッシュ ---------- */
const probeFn = (mode, B) => {
  const C = lastPrimeBelow(B)
  return (x, k) => (mode === 'lin' ? (x + k) % B : mode === 'quad' ? (x + k + k * k) % B : ((x % B) + k * (C - (x % C))) % B)
}
const MODE_NAME = { lin: '線形探査 h_k(x) = (x + k) mod B', quad: '2 次探査 h_k(x) = (x + k + k²) mod B', dbl: '2 重ハッシュ h_k(x) = (x mod B + k·(C − x mod C)) mod B（C は B 未満の最大の素数）' }

/* ---------- 二分探索・DP ---------- */
function bsLog(sorted, x) {
  let l = 0, r = sorted.length
  const rows = []
  for (;;) {
    if (l === r) { rows.push([`[${l}, ${r})`, '—', '—', '範囲が空 → <b>NO</b>']); break }
    const m = l + ((r - l) >> 1)
    const v = sorted[m]
    if (v === x) { rows.push([`[${l}, ${r})`, String(m), String(v), `a[m] = x → <b>YES</b>`]); break }
    rows.push([`[${l}, ${r})`, String(m), String(v), v > x ? `a[m] &gt; x → 左半分 [${l}, ${m})` : `a[m] &lt; x → 右半分 [${m + 1}, ${r})`])
    if (v > x) r = m; else l = m + 1
  }
  return rows
}
function dpTable(a, b) {
  const n = a.length
  const y = Array.from({ length: n }, () => Array(b + 1).fill(0))
  y[0][0] = 1; if (a[0] <= b) y[0][a[0]] = 1
  for (let k = 1; k < n; k++) for (let p = 0; p <= b; p++) y[k][p] = y[k - 1][p] === 1 || (p - a[k] >= 0 && y[k - 1][p - a[k]] === 1) ? 1 : 0
  return y
}

/* =========================================================
   問題の種類
   ========================================================= */
export const GEN = [
  {
    id: 'heap', label: 'ヒープ：最小ヒープへの INSERT（図示）',
    make(nums) {
      const { a, rows } = minHeapInsert(nums)
      return {
        q: `空の<b>最小ヒープ</b>（根が最小）に <code>${A(nums)}</code> を<b>左から順に</b> INSERT したときの木を図示し、高さを答えよ。`,
        a: [table(['挿入', '挿入後の配列', '上へ交換した回数'], rows), drawBin(heapTree(a), '最終的な木'), para(`配列：<code>${A(a)}</code>　／　高さ = ⌊log₂ ${a.length}⌋ = <b>${log2f(a.length)}</b>（根の深さを 0 とする）`)],
      }
    },
  },
  {
    id: 'bst', label: '2 分探索木：挿入（図示）と高さ',
    make(nums) {
      const t = bstBuild(nums), s = [...nums].sort((x, y) => x - y)
      const o = []
      const bal = (l, r) => { if (l > r) return; const m = (l + r) >> 1; o.push(s[m]); bal(l, m - 1); bal(m + 1, r) }
      bal(0, s.length - 1)
      return {
        q: `空の 2 分探索木に <code>${A(nums)}</code> を左から順に挿入したときの木を図示し、高さを答えよ。また、高さが<b>最小</b>・<b>最大</b>になる挿入順を 1 つずつ挙げよ。`,
        a: [drawBin(t, '最終的な木'), para(`高さ = <b>${bstHeight(t)}</b>　／　中間順（inorder）に巡回すると整列済み：<code>${A(s)}</code>（<b>O(n)</b>）`),
          para(`高さ最小の挿入順の例（真ん中の値を先に入れる）：<code>${A(o)}</code> → 高さ ${log2f(nums.length)} = ⌊log₂ ${nums.length}⌋`),
          para(`高さ最大の挿入順の例（昇順または降順）：<code>${A(s)}</code> → 高さ ${nums.length - 1} = n − 1（リスト状に偏る）`)],
      }
    },
  },
  {
    id: 'avl', label: 'AVL 木：挿入と回転（図示）',
    make(nums) {
      let t = null; const log = []
      nums.forEach((x) => { t = avlIns(t, x, log) })
      return {
        q: `空の <b>AVL 木</b>に <code>${A(nums)}</code> を左から順に挿入したときの最終的な木を図示せよ（不均衡になったら回転で直す）。`,
        a: [logBox(log.length ? log : ['回転は一度も起きなかった']), drawBin(t, '最終的な AVL 木'), para(`高さ = <b>${H(t) - 1}</b>（どの節点も左右の部分木の高さの差が 1 以下）`)],
      }
    },
  },
  {
    id: 'hchain', label: 'ハッシュ：チェイン法（外部ハッシュ）', needB: true,
    make(nums, o) {
      const B = o.B, bk = Array.from({ length: B }, () => [])
      nums.forEach((x) => bk[x % B].push(x))
      return {
        q: `ハッシュ関数 <code>h(x) = x mod ${B}</code>（B = ${B}）のチェイン法で、<code>${A(nums)}</code> を左から順に挿入した結果を図示せよ（同じバケットでは<b>末尾</b>に追加する）。`,
        a: [table(['バケット', '連結リスト（先頭 → 末尾）'], bk.map((l, i) => [String(i), l.length ? l.join(' → ') : '—'])), para(`最長の連結リストの長さ = <b>${Math.max(...bk.map((l) => l.length))}</b>　／　負荷率 α = ${nums.length}/${B} = ${(nums.length / B).toFixed(2)}`)],
      }
    },
  },
  {
    id: 'hopen', label: 'ハッシュ：開番地法（内部ハッシュ）', needB: true, needMode: true,
    make(nums, o) {
      const B = Math.max(o.B, 5), f = probeFn(o.mode, B), tb = Array(B).fill(null), lines = []
      nums.forEach((x) => {
        let k = 0, path = []
        for (; k < B; k++) { const p = f(x, k); path.push(p); if (tb[p] == null) { tb[p] = x; break } }
        if (k >= B) lines.push(`${x}：B = ${B} 回探してもあきが見つからず挿入に失敗`)
        else lines.push(`${x}：${path.length === 1 ? `h₀ = ${path[0]} → あき、${path[0]} に格納` : `${path.map((p, i) => `h${i} = ${p}`).join(' → ')}（${path.length - 1} 回衝突）→ ${path[path.length - 1]} に格納`}`)
      })
      return {
        q: `<code>B = ${B}</code> の開番地法（${MODE_NAME[o.mode]}）で、<code>${A(nums)}</code> を左から順に挿入した結果の表を示せ。${nums.length > B ? '<br>（要素数が B を超えるので途中で失敗するはず）' : ''}`,
        a: [logBox(lines), table(['添字', ...tb.map((_, i) => String(i))], [['値', ...tb.map((v) => (v == null ? '·' : String(v)))]])],
      }
    },
  },
  {
    id: 'ins', label: '整列：挿入ソートの実行順', make(nums) {
      const t = insertionTrace(nums)
      return {
        q: `<code>${A(nums)}</code> を<b>挿入ソート</b>で整列するとき、各回（i = 1 〜 n−1）の終了時点の配列を順に書け。`,
        a: [table(['i', '挿入する値', '整列済み部分 ｜ 未整列部分', '後ろへずらした個数'], t.rows), para(`ずらした合計 = <b>${t.sh}</b>（＝ 逆順の対の数）　／　比較の合計 = ${t.cmp}`)],
      }
    },
  },
  {
    id: 'bub', label: '整列：バブルソート', make(nums) {
      const t = bubbleRows(nums), n = nums.length
      return {
        q: `<code>${A(nums)}</code> を<b>バブルソート</b>（右端から左へ隣同士を比べ、小さい値を前へ運ぶ）で整列するとき、各 i の終了時点の配列を書け。比較は全部で何回か。`,
        a: [table(['外側', '確定部分 ｜ 残り', '比較回数'], t.rows), para(`比較の合計 = (n−1)+…+1 = n(n−1)/2 = ${n}·${n - 1}/2 = <b>${t.cmp}</b>（入力によらず一定）　／　交換 ${t.sw} 回`)],
      }
    },
  },
  {
    id: 'sel', label: '整列：選択ソート', make(nums) {
      const t = selectionRows(nums), n = nums.length
      return { q: `<code>${A(nums)}</code> を<b>選択ソート</b>で整列するとき、各 i の終了時点の配列を書け。`, a: [table(['外側', '最小の選択と交換', '確定部分 ｜ 残り'], t.rows), para(`比較は常に n(n−1)/2 = <b>${(n * (n - 1)) / 2}</b> 回、交換は高々 n−1 回。`)] }
    },
  },
  {
    id: 'merge', label: '整列：マージソート（併合の順序）', make(nums) {
      const t = mergeLog(nums)
      return { q: `<code>${A(nums)}</code> を<b>マージソート</b>（半開区間 [left, right)、mid = ⌊(left+right)/2⌋）で整列するとき、併合が行われる順序と、各併合の結果を書け。`, a: [logBox(t.lines), para(`併合は n−1 = <b>${nums.length - 1}</b> 回。再帰の深さは ⌈log₂ n⌉ = ${Math.ceil(Math.log2(nums.length))}。`)] }
    },
  },
  {
    id: 'quick', label: '整列：クイックソート（Lomuto 法）', make(nums) {
      const t = quickLog(nums)
      return { q: `<code>${A(nums)}</code> を<b>クイックソート</b>（ピボットは右端 a[r]、Lomuto 法の PARTITION）で整列するとき、PARTITION のたびの配列とピボットの位置 q を書け。`, a: [logBox(t.lines), para(`再帰の深さ（入れ子）は ${t.maxD}。最悪は毎回ピボットが最小・最大のときで O(n²)、平均は O(n log n)。`)] }
    },
  },
  {
    id: 'heapsort', label: '整列：ヒープソート（最大ヒープ・Heapify）', make(nums) {
      const t = heapsortLog(nums)
      return {
        q: `<code>${A(nums)}</code> を<b>ヒープソート</b>で整列する。まず Heapify（逆順に DOWNMAX）で最大ヒープをつくり、その配列と木を示せ。続いて「最大を末尾と交換 → ヒープを 1 つ縮める → DOWNMAX」の各回の配列を書け。`,
        a: [para(`Heapify 後の配列：<code>${A(t.built)}</code>`), drawBin(heapTree(t.built), 'Heapify 後の最大ヒープ'), logBox(t.lines), para('Heapify は O(n)、取り出しは n−1 回 × O(log n) → 全体 <b>O(n log n)</b>。')],
      }
    },
  },
  {
    id: 'bs', label: '二分探索：探索の軌跡', make(nums) {
      const s = [...nums].sort((x, y) => x - y)
      const x = Math.random() < 0.6 ? s[Math.floor(Math.random() * s.length)] : s[Math.floor(Math.random() * s.length)] + 1
      return {
        q: `整列済み配列 <code>${A(s)}</code> に対して、x = <b>${x}</b> を二分探索（半開区間 [l, r)、m = l + ⌊(r−l)/2⌋）で探すときの l, r, m の変化を書け。`,
        a: [table(['探索範囲 [l, r)', 'm', 'a[m]', '判定'], bsLog(s, x)), para(`比較回数は高々 ⌊log₂ n⌋ + 1 = ${log2f(s.length) + 1} 回。`)],
      }
    },
  },
  {
    id: 'dp', label: '動的計画法：部分和 y[k][p] の表', make(nums) {
      const a = nums.slice(0, 5).map((v) => 1 + (v % 9)), sum = a.reduce((p, q) => p + q, 0), b = Math.max(3, Math.min(20, Math.floor(sum * 0.6)))
      const y = dpTable(a, b)
      return {
        q: `a = <code>(${a.join(', ')})</code>、b = <b>${b}</b> の部分和問題について、動的計画法の表 <code>y[k][p]</code>（k = 0〜${a.length - 1}、p = 0〜${b}）を完成させ、答え（YES/NO）を示せ。`,
        a: [table(['k ＼ p', ...Array.from({ length: b + 1 }, (_, p) => String(p))], y.map((row, k) => [`k=${k}（a=${a[k]}）`, ...row.map(String)]), (c, ri, ci) => (ci > 0 && c === '1' ? 'o1' : '')),
          para(`<code>y[${a.length - 1}][${b}] = ${y[a.length - 1][b]}</code> → <b>${y[a.length - 1][b] ? 'YES' : 'NO'}</b>。漸化式：<code>y[k][p] = y[k−1][p] OR y[k−1][p−a[k]]</code>。時間・空間とも O(nb)。`)],
      }
    },
  },
]
