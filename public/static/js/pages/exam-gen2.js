// =========================================================
// 試験対策: 図示問題ジェネレータ（追加分）と、その計算部分（純粋関数）
//   純粋関数は node で検算できるよう DOM に依存させない。
//   make(nums, opt) → { q: 問題文(html), qx?: [DOM], a: [DOM], nums?: 表示する数列 }
// =========================================================
import { h, table } from '../lib/ui.js'
import { drawGraph } from '../lib/viz.js'
import { GEN, rndDistinct, drawBin, heapTree, minHeapInsert, bstBuild, bstHeight, insertionTrace } from './exam-gen.js'

const A = (a) => a.join(' ')
const para = (htm) => h('p', { style: { margin: '8px 0' }, html: htm })
const logBox = (lines) => h('pre.exam-log', lines.join('\n'))
const log2f = (n) => Math.floor(Math.log2(n))
export const rnd = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1))
export const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }

/* =============== 純粋な計算 =============== */

/* ---- 2 分木の巡回 ---- */
export const preorder = (t) => (t ? [t.v, ...preorder(t.l), ...preorder(t.r)] : [])
export const inorder = (t) => (t ? [...inorder(t.l), t.v, ...inorder(t.r)] : [])
export const postorder = (t) => (t ? [...postorder(t.l), ...postorder(t.r), t.v] : [])
export function rebuild(pre, ino) {
  if (!pre.length) return null
  const v = pre[0], k = ino.indexOf(v)
  return { v, l: rebuild(pre.slice(1, 1 + k), ino.slice(0, k)), r: rebuild(pre.slice(1 + k), ino.slice(k + 1)) }
}
/** 前順に並べたラベル vals から、形がランダムな 2 分木をつくる */
export function randShape(vals) {
  if (!vals.length) return null
  const k = Math.floor(Math.random() * vals.length)
  return { v: vals[0], l: randShape(vals.slice(1, 1 + k)), r: randShape(vals.slice(1 + k)) }
}

/* ---- ヒープの DELETEMIN ---- */
export function heapDelMin(a0) {
  const a = a0.slice(), min = a[0], last = a.pop()
  let sw = 0
  if (a.length) {
    a[0] = last
    let i = 0
    for (;;) {
      const l = 2 * i + 1, r = l + 1
      if (l >= a.length) break
      const c = r < a.length && a[r] < a[l] ? r : l
      if (a[c] < a[i]) { [a[c], a[i]] = [a[i], a[c]]; i = c; sw++ } else break
    }
  }
  return { min, a, sw, last }
}

/* ---- 2 分探索木の DELETE（講義：子 2 つなら右部分木の最小を移す） ---- */
export function bstDel(t, x, info = {}) {
  if (!t) return null
  if (x < t.v) { t.l = bstDel(t.l, x, info); return t }
  if (x > t.v) { t.r = bstDel(t.r, x, info); return t }
  if (!t.l && !t.r) { info.kind = 'leaf'; return null }
  if (!t.l || !t.r) { info.kind = 'one'; return t.l || t.r }
  let m = t.r
  while (m.l) m = m.l
  info.kind = 'two'; info.moved = m.v
  t.v = m.v
  t.r = bstDel(t.r, m.v, {})
  return t
}
export const hasTwo = (t, x) => { while (t) { if (x === t.v) return !!(t.l && t.r); t = x < t.v ? t.l : t.r } return false }

/* ---- グラフと幅優先探索 ---- */
export function randGraph(n) {
  const E = [], has = new Set()
  const add = (u, v) => { const k = u < v ? `${u}-${v}` : `${v}-${u}`; if (u === v || has.has(k)) return false; has.add(k); E.push(u < v ? [u, v] : [v, u]); return true }
  for (let i = 1; i < n; i++) add(rnd(0, i - 1), i)
  let extra = 2 + (n > 6 ? 1 : 0), guard = 0
  while (extra > 0 && guard++ < 60) if (add(rnd(0, n - 1), rnd(0, n - 1))) extra--
  return E.sort((p, q) => p[0] - q[0] || p[1] - q[1])
}
export function adjOf(n, E) {
  const adj = Array.from({ length: n }, () => [])
  E.forEach(([u, v]) => { adj[u].push(v); adj[v].push(u) })
  adj.forEach((l) => l.sort((x, y) => x - y))
  return adj
}
export function bfsTrace(n, E, s = 0) {
  const adj = adjOf(n, E), dist = Array(n).fill(null), par = Array(n).fill(null), Q = [s], out = [], rows = []
  dist[s] = 0
  while (Q.length) {
    const u = Q.shift(); out.push(u)
    const found = []
    adj[u].forEach((v) => { if (dist[v] == null) { dist[v] = dist[u] + 1; par[v] = u; Q.push(v); found.push(v) } })
    rows.push([String(u), String(dist[u]), found.length ? found.join(', ') : '—', Q.length ? Q.join(' ') : '（空）'])
  }
  return { dist, par, out, rows, adj }
}
/** 配列リスト改：a[i] = 節点 i の隣接リストの開始位置、adj = 隣接節点を並べ −1（番兵）で区切る */
export function adjArrays(n, E) {
  const adjl = adjOf(n, E), a = [], adj = []
  adjl.forEach((l) => { a.push(adj.length); l.forEach((v) => adj.push(v)); adj.push(-1) })
  const M = Array.from({ length: n }, () => Array(n).fill(0))
  E.forEach(([u, v]) => { M[u][v] = 1; M[v][u] = 1 })
  return { a, adj, M, adjl }
}

/* ---- 循環配列の待ち行列（head = tail が空、head = (tail+1) mod K が満杯） ---- */
export function ringSim(K, h0, init, ops) {
  let head = h0, tail = (h0 + init.length) % K
  const q = init.slice(), rows = []
  const n = () => (tail - head + K) % K
  ops.forEach((o) => {
    if (o.t === 'E') {
      if (head === (tail + 1) % K) rows.push([`ENQUEUE(${o.x})`, '<b>エラー</b>（満杯：head = (tail+1) mod K）', head, tail, A(q) || '（空）'])
      else { const at = tail; tail = (tail + 1) % K; q.push(o.x); rows.push([`ENQUEUE(${o.x})`, `a[${at}] ← ${o.x}${at === K - 1 ? '（K−1 の次は 0 へ）' : ''}`, head, tail, A(q)]) }
    } else if (head === tail) rows.push(['DEQUEUE', '<b>エラー</b>（空：head = tail）', head, tail, '（空）'])
    else { const at = head, v = q.shift(); head = (head + 1) % K; rows.push(['DEQUEUE', `a[${at}] の <b>${v}</b> を返す${at === K - 1 ? '（0 へ巡回）' : ''}`, head, tail, A(q) || '（空）']) }
    if (n() !== q.length) throw new Error('ring mismatch')
  })
  return { rows, head, tail, q }
}

/* ---- シェルソート ---- */
export function shellTrace(a0, hs) {
  const a = a0.slice(), steps = []
  let moves = 0
  for (const hh of hs) {
    const groups = []
    for (let g = 0; g < hh; g++) {
      const idx = []
      for (let k = g; k < a.length; k += hh) idx.push(k)
      if (idx.length < 2) continue
      const before = idx.map((k) => a[k])
      for (let p = 1; p < idx.length; p++) {
        const i = idx[p], t = a[i]
        let q = p - 1
        while (q >= 0 && a[idx[q]] > t) { a[idx[q + 1]] = a[idx[q]]; moves++; q-- }
        a[idx[q + 1]] = t
      }
      groups.push({ idx, before, after: idx.map((k) => a[k]) })
    }
    steps.push({ h: hh, groups, arr: a.slice() })
  }
  return { steps, moves, a }
}

/* ---- 基数ソート（下の桁から安定なバケットソート） ---- */
export function radixTrace(a0, B = 10) {
  const mx = Math.max(...a0)
  let k = 1
  while (B ** k <= mx) k++
  let cur = a0.slice()
  const passes = []
  for (let p = 0; p < k; p++) {
    const buckets = Array.from({ length: B }, () => [])
    cur.forEach((v) => buckets[Math.floor(v / B ** p) % B].push(v))
    cur = buckets.flat()
    passes.push({ p, buckets, arr: cur.slice() })
  }
  return { k, passes, a: cur }
}

/* ---- 互除法 ---- */
export function gcdTrace(x0, y0) {
  let x = x0, y = y0
  const rows = []
  while (y !== 0) {
    const z = x % y, q = Math.floor(x / y)
    rows.push([String(rows.length + 1), `${x} = ${q}×${y} + ${z}`, String(x), String(y), String(z)])
    x = y; y = z
  }
  return { rows, g: x, cnt: rows.length }
}

/* ---- フィボナッチ（呼出回数） ---- */
export const fibVal = (n) => { let a = 0, b = 1; for (let i = 0; i < n; i++) [a, b] = [b, a + b]; return a }
export const fibNaiveCalls = (n) => (n <= 1 ? 1 : 1 + fibNaiveCalls(n - 1) + fibNaiveCalls(n - 2))
export function fibMemoCalls(n) {
  const memo = []
  let calls = 0
  const f = (m) => { calls++; if (m <= 1) return m; if (memo[m] != null) return memo[m]; return (memo[m] = f(m - 1) + f(m - 2)) }
  f(n)
  return calls
}
/** AVL 木：高さ h の最小節点数（1 + 左 + 右） */
export const nL = (k) => (k < 0 ? 0 : k === 0 ? 1 : 1 + nL(k - 1) + nL(k - 2))
export const nU = (k) => 2 ** (k + 1) - 1

/* =============== 描画の部品 =============== */
const circle = (n, W, H, r) => Object.fromEntries(Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2 - Math.PI / 2; return [i, { x: W / 2 + Math.cos(t) * r, y: H / 2 + Math.sin(t) * r }] }))
function graphFig(n, E, W = 330, H = 290) {
  const g = drawGraph({ pos: circle(n, W, H, 108), edges: E.map(([u, v]) => [u, v]), W, H, r: 17 })
  return h('div.stage', { style: { padding: '8px', display: 'grid', placeItems: 'center' } }, g.svg)
}
const edgeText = (E) => E.map(([u, v]) => `(${u}, ${v})`).join(' ')

/* =============== 問題の種類（追加分） =============== */
export const GEN2 = [
  {
    id: 'trav', lec: 4, tag: '木の巡回', label: '2 分木：前順・中順・後順（深さ優先探索）',
    make(nums) {
      const t = bstBuild(nums)
      return {
        q: `空の 2 分探索木に <code>${A(nums)}</code> を左から順に挿入してできる木の<b>前順</b>・<b>中順</b>・<b>後順</b>の出力を書け。`,
        a: [drawBin(t, '完成した木'),
          table(['巡回', '出力', '訪問の規則'], [
            ['前順（行きがけ）', `<code>${A(preorder(t))}</code>`, '自分 → 左 → 右（最初に通ったとき出力）'],
            ['中順（通りがけ）', `<code>${A(inorder(t))}</code>`, '左 → 自分 → 右（2 回目に通ったとき）。<b>2 分探索木なら昇順</b>'],
            ['後順（帰りがけ）', `<code>${A(postorder(t))}</code>`, '左 → 右 → 自分（最後に通ったとき）'],
          ])],
      }
    },
  },
  {
    id: 'recon', lec: 4, tag: '木の巡回', label: '前順＋中順から 2 分木を復元して後順を答える',
    make(nums) {
      const k = Math.min(nums.length, 8)
      let t, tries = 0
      do { t = randShape(shuffle(nums).slice(0, k)); tries++ } while (tries < 30 && (bstHeight(t) < 3 || bstHeight(t) > 4))
      const pre = preorder(t), ino = inorder(t)
      const lines = []
      const rec = (p, i, d) => {
        if (!p.length) return
        const r = p[0], q = i.indexOf(r)
        lines.push(`${'　'.repeat(d)}根 ${r}（前順の先頭）。中順で左 [${A(i.slice(0, q)) || '∅'}] ／ 右 [${A(i.slice(q + 1)) || '∅'}]`)
        rec(p.slice(1, 1 + q), i.slice(0, q), d + 1); rec(p.slice(1 + q), i.slice(q + 1), d + 1)
      }
      rec(pre, ino, 0)
      return {
        nums: pre,
        q: `ある 2 分木の<b>前順</b>が <code>${A(pre)}</code>、<b>中順</b>が <code>${A(ino)}</code> である。この木を復元して図示し、<b>後順</b>を答えよ。`,
        a: [logBox(lines), drawBin(t, '復元した木'), para(`後順 = <code>${A(postorder(t))}</code>　（前順の先頭は必ず根。中順では根の左に左部分木、右に右部分木が並ぶ）`)],
      }
    },
  },
  {
    id: 'bfs', lec: 4, tag: 'グラフ・BFS', label: 'グラフ：幅優先探索（待ち行列の変化と最短距離）',
    make() {
      const n = rnd(6, 7), E = randGraph(n), r = bfsTrace(n, E, 0)
      const far = r.dist.reduce((b, d, i) => (d > r.dist[b] ? i : b), 0)
      const path = []; for (let v = far; v != null; v = r.par[v]) path.unshift(v)
      return {
        nums: [n, E.length],
        q: `無向グラフ（節点 0〜${n - 1}、辺 ${E.length} 本）の辺は <code>${edgeText(E)}</code> である。節点 <b>0</b> から<b>幅優先探索</b>（隣接節点は<b>番号の小さい順</b>に調べる）を行い、訪問順・待ち行列の変化・0 からの最短距離を示せ。`,
        qx: [graphFig(n, E)],
        a: [table(['DEQUEUE した u', '距離 d(u)', '新たに見つけた節点', 'ENQUEUE 後の待ち行列'], r.rows),
          para(`訪問順：<code>${A(r.out)}</code>　／　最短距離：${r.dist.map((d, i) => `d(${i})=${d}`).join('、')}`),
          para(`最も遠い節点 ${far} への最短路（辺 ${r.dist[far]} 本）：<code>${path.join(' → ')}</code>。計算量は <b>O(n + m)</b>（隣接リストの場合）。重みなしグラフなので、先に見つけた路が最短になる。`)],
      }
    },
  },
  {
    id: 'adjarr', lec: 4, tag: 'グラフ・実現方法', label: 'グラフ：隣接行列と配列リスト改（a, adj）で表す',
    make() {
      const n = rnd(5, 6), E = randGraph(n), { a, adj, M } = adjArrays(n, E)
      const dmax = Math.max(...M.map((row) => row.reduce((p, q) => p + q, 0)))
      return {
        nums: [n, E.length],
        q: `無向グラフ（節点 0〜${n - 1}）の辺が <code>${edgeText(E)}</code> のとき、(1) <b>隣接行列</b>、(2) <b>配列リスト改</b>（配列 a と配列 adj。隣接節点は番号の小さい順に並べ、各リストの終わりに番兵 −1）を書け。また空間計算量を求めよ。`,
        qx: [graphFig(n, E, 300, 260)],
        a: [table(['', ...Array.from({ length: n }, (_, j) => String(j))], M.map((row, i) => [`<b>${i}</b>`, ...row.map(String)]), (c, ri, ci) => (ci > 0 && c === '1' ? 'o1' : '')),
          para(`a = <code>(${a.join(', ')})</code>（a[i] = 節点 i の隣接リストの開始位置）`),
          table(['k', ...adj.map((_, k) => String(k))], [['adj[k]', ...adj.map((v) => (v === -1 ? '−1' : String(v)))]]),
          para(`空間：隣接行列 <b>n² = ${n * n}</b>、配列リスト改 <b>m + n = ${adj.length}</b>（無向の辺は両向きに 1 回ずつ＝ ${2 * E.length}、番兵 ${n}）。辺 (i, j) の有無は行列なら O(1)、リスト改なら最大 d<sub>max</sub> = ${dmax} 回（O(d<sub>max</sub>)）。`)],
      }
    },
  },
  {
    id: 'ring', lec: 3, tag: '待ち行列', label: '循環配列の待ち行列：head・tail の変化（満杯・空のエラー）',
    make() {
      const K = rnd(5, 6), h0 = rnd(K - 3, K - 2), init = [rnd(1, 9), rnd(1, 9)]
      let ops = [], cnt = init.length, x = 1
      for (let i = 0; i < 9; i++) {
        const wantE = cnt === 0 ? true : cnt >= K - 1 ? Math.random() < 0.3 : Math.random() < 0.55
        if (wantE) { ops.push({ t: 'E', x: rnd(1, 9) }); if (cnt < K - 1) cnt++ } else { ops.push({ t: 'D' }); if (cnt > 0) cnt-- }
        x++
      }
      const s = ringSim(K, h0, init, ops)
      return {
        nums: init,
        q: `大きさ <b>K = ${K}</b> の循環配列で待ち行列をつくる（<code>head = tail</code> のとき空、<code>head = (tail+1) mod K</code> のとき満杯。ENQUEUE は a[tail] に入れて tail を進め、DEQUEUE は a[head] を返して head を進める）。最初 <b>head = ${h0}、tail = ${(h0 + init.length) % K}</b> で、先頭から <code>${A(init)}</code> が入っている。次の操作を順に行ったときの <b>head・tail</b> を各操作のあとについて書け。<br><code>${ops.map((o) => (o.t === 'E' ? `ENQUEUE(${o.x})` : 'DEQUEUE')).join(' → ')}</code>`,
        a: [table(['操作', '結果', 'head', 'tail', '待ち行列の中身（先頭 → 末尾）'], s.rows.map((r) => [r[0], r[1], String(r[2]), String(r[3]), r[4]])),
          para(`K = ${K} の循環配列に入れられるのは<b>最大 K − 1 = ${K - 1} 個</b>（満杯と空を head・tail で区別するため）。`)],
      }
    },
  },
  {
    id: 'delmin', lec: 6, tag: 'ヒープ', label: 'ヒープ：DELETEMIN を 2 回（根の取り出しと DOWN）',
    make(nums) {
      const { a } = minHeapInsert(nums)
      const d1 = heapDelMin(a), d2 = heapDelMin(d1.a)
      return {
        q: `<code>${A(nums)}</code> を空の最小ヒープへ左から順に INSERT した後、<b>DELETEMIN を 2 回</b>続けて行う。各回の返り値と、そのあとの配列・木を示せ。`,
        a: [para(`INSERT 後の配列：<code>${A(a)}</code>`), drawBin(heapTree(a), 'INSERT 後のヒープ'),
          table(['操作', '返り値', '手順', '操作後の配列', '下へ交換した回数'], [
            ['DELETEMIN ①', String(d1.min), `最後の要素 ${d1.last} を根へ移す → 子の小さい方と比べて下へ`, A(d1.a), String(d1.sw)],
            ['DELETEMIN ②', String(d2.min), `最後の要素 ${d2.last} を根へ移す → 子の小さい方と比べて下へ`, A(d2.a), String(d2.sw)],
          ]),
          drawBin(heapTree(d2.a), '2 回後のヒープ'), para('DELETEMIN は <b>O(log n)</b>（高さ ⌊log₂ n⌋ に比例）。続けて取り出すと小さい順に出てくる（＝ヒープソート）。')],
      }
    },
  },
  {
    id: 'bstdel', lec: 7, tag: '2分探索木', label: '2 分探索木：DELETE（葉・子 1 つ・子 2 つ）',
    make(nums) {
      const t0 = bstBuild(nums), two = nums.filter((x) => hasTwo(t0, x))
      const x = two.length ? two[rnd(0, two.length - 1)] : nums[rnd(0, nums.length - 1)]
      const info = {}, t1 = bstDel(bstBuild(nums), x, info)
      const how = { leaf: '<b>葉</b>なので、そのまま削除する。', one: '<b>子が 1 つ</b>なので、元の親と元の子を直接つなぐ。', two: `<b>子が 2 つ</b>なので、<b>右部分木の最小要素 ${info.moved}</b> をこの節点に移し、右部分木から ${info.moved} の節点を削除する。` }[info.kind]
      return {
        q: `空の 2 分探索木に <code>${A(nums)}</code> を左から順に挿入した。続けて <b>DELETE(${x})</b> を行った後の木を図示せよ。`,
        a: [drawBin(t0, `削除前（高さ ${bstHeight(t0)}）`), para(`${x} の節点：${how}`), drawBin(t1, `削除後（高さ ${bstHeight(t1)}）`), para(`中順：<code>${A(inorder(t1))}</code>（${x} が抜けた昇順になっている）。計算量は O(h)。`)],
      }
    },
  },
  {
    id: 'shell', lec: 8, tag: '整列', label: '整列：シェルソート（間隔 h ごとの挿入ソート）',
    make(nums) {
      const hs = nums.length >= 8 ? [4, 1] : [2, 1], r = shellTrace(nums, hs), ins = insertionTrace(nums)
      const lines = []
      r.steps.forEach((st) => {
        st.groups.forEach((g) => lines.push(`h = ${st.h}：添字 ${g.idx.join(', ')} の集合 (${A(g.before)}) → (${A(g.after)})`))
        lines.push(`　→ h = ${st.h} が終わった配列：${A(st.arr)}`)
      })
      return {
        q: `<code>${A(nums)}</code> を<b>シェルソート</b>（間隔 h = ${hs.join(' → ')}。各 h で、間隔 h ごとの要素の集合を挿入ソートで整列）で整列するとき、各 h が終わった時点の配列を書け。要素を動かした回数も数えよ。`,
        a: [logBox(lines), para(`動かした回数の合計 = <b>${r.moves}</b>（最初から h = 1 の挿入ソートなら <b>${ins.sh}</b>）。最後は h = 1 の挿入ソートだが、すでに大まかに整っているのでほとんど動かない。`)],
      }
    },
  },
  {
    id: 'radix', lec: 12, tag: '整列', label: '整列：基数ソート（B = 10、下の桁から）',
    make() {
      const nums = shuffle([...new Set(Array.from({ length: 12 }, () => rnd(100, 999)))]).slice(0, 7)
      const r = radixTrace(nums, 10)
      return {
        nums,
        q: `<code>${A(nums)}</code> を<b>基数ソート</b>（基数 B = 10、<b>下の桁から</b>、各桁は<b>安定な</b>バケットソート）で整列するとき、各桁の処理が終わったあとの配列とバケットの様子を書け。`,
        a: [...r.passes.map((ps) => h('div', { style: { margin: '10px 0' } },
          h('div.arr-name', { style: { marginTop: 0 }, html: `${ps.p + 1} 桁目（10<sup>${ps.p}</sup> の位）で仕分け` }),
          table(['バケット', '入った値（入力順）'], ps.buckets.map((b, d) => [String(d), b.length ? A(b) : '—']).filter((row) => row[1] !== '—')),
          para(`回収後：<code>${A(ps.arr)}</code>`))),
          para(`k = ${r.k} 桁なので k 回の安定なバケットソート。時間は <b>O(k(n + B))</b>。同じ桁の値は<b>入力の順</b>を保つので、上の桁の処理後も下の桁の順が生きる。`)],
      }
    },
  },
  {
    id: 'gcd', lec: 1, tag: '互除法', label: '互除法：gcd(x, y) の手順と z = x % y の実行回数',
    make() {
      const y = rnd(12, 120), x = y + rnd(10, 200), r = gcdTrace(x, y)
      return {
        nums: [x, y],
        q: `ユークリッドの互除法（<code>while (y != 0) { z = x % y; x = y; y = z; }</code>）で <b>gcd(${x}, ${y})</b> を求める。各繰り返しの x, y, z と、<code>z = x % y</code> が<b>実行される回数</b>、最大公約数を答えよ。`,
        a: [table(['回', '式 x = m·y + z', 'x', 'y', 'z'], r.rows), para(`z = 0 になったときの x が答え → <b>gcd = ${r.g}</b>、<code>z = x % y</code> は <b>${r.cnt} 回</b>。`)],
      }
    },
  },
  {
    id: 'fib', lec: 13, tag: '動的計画法', label: 'フィボナッチ：呼出回数（素朴・メモ化）と繰り返し回数',
    make() {
      const n = rnd(5, 9)
      const vals = Array.from({ length: n + 2 }, (_, i) => fibVal(i))
      return {
        nums: [n],
        q: `フィボナッチ数 <code>f(0)=0, f(1)=1, f(n)=f(n−1)+f(n−2)</code> を求める。<b>fib(${n})</b> について、(1) 素朴な再帰、(2) 改 1（メモ化＝トップダウン）、(3) 改 2（ボトムアップ）の<b>関数呼出回数／繰り返し回数</b>を答えよ。`,
        a: [table(['n', ...vals.map((_, i) => String(i))], [['f(n)', ...vals.map(String)]]),
          table(['方法', '回数', '式', '時間'], [
            ['素朴な再帰', `<b>${fibNaiveCalls(n)}</b> 回`, `C(n) = 2f(n+1) − 1 = 2·${vals[n + 1]} − 1`, 'O(2ⁿ)'],
            ['改 1（メモ化）', `<b>${fibMemoCalls(n)}</b> 回`, `2n − 1 = 2·${n} − 1`, 'O(n)'],
            ['改 2（ボトムアップ）', `<b>${n - 1}</b> 回（繰り返し）`, 'n − 1', 'O(n)（3 変数なら空間 O(1)）'],
          ])],
      }
    },
  },
  {
    id: 'avlmin', lec: 7, tag: 'AVL', label: 'AVL 木：高さ h の節点数の最小・最大と高さの範囲',
    make() {
      const H = rnd(4, 8), n = rnd(nL(H - 1) + 1, nL(H))
      const rows = Array.from({ length: H + 1 }, (_, k) => [String(k), `<b>${nL(k)}</b>`, String(nU(k))])
      let hmax = 0; while (nL(hmax + 1) <= n) hmax++
      const lg = Math.log2(n + 1)
      return {
        nums: [H, n],
        q: `(1) 高さ（根の深さ 0）が h = ${H} の AVL 木がもつ節点数の<b>最小値 n<sub>L</sub>(${H})</b> と<b>最大値 n<sub>U</sub>(${H})</b> を求めよ（n<sub>L</sub>(0)=1, n<sub>L</sub>(1)=2）。<br>(2) 節点数 n = ${n} の AVL 木の高さ h がとりうる最大値を求めよ。`,
        a: [table(['h', '最小 n<sub>L</sub>(h) = 1 + n<sub>L</sub>(h−1) + n<sub>L</sub>(h−2)', '最大 n<sub>U</sub>(h) = 2<sup>h+1</sup> − 1'], rows),
          para(`(1) n<sub>L</sub>(${H}) = <b>${nL(H)}</b>、n<sub>U</sub>(${H}) = <b>${nU(H)}</b>。n<sub>L</sub>(h) は<b>フィボナッチ数 − 1</b>。`),
          para(`(2) n<sub>L</sub>(${hmax}) = ${nL(hmax)} ≦ ${n} &lt; n<sub>L</sub>(${hmax + 1}) = ${nL(hmax + 1)} なので、最大の高さは <b>${hmax}</b>。（講義の不等式：${(lg - 1).toFixed(2)} &lt; h &lt; ${(2 * lg - 2).toFixed(2)}）。普通の 2 分探索木なら最悪 ${n - 1}。`)],
      }
    },
  },
]

/** 既存ジェネレータ（exam-gen.js）の対応する回と分野 */
export const GEN_META = {
  heap: { lec: 6, tag: 'ヒープ' }, bst: { lec: 7, tag: '2分探索木' }, avl: { lec: 7, tag: 'AVL' },
  hchain: { lec: 5, tag: 'ハッシュ' }, hopen: { lec: 5, tag: 'ハッシュ' },
  ins: { lec: 8, tag: '整列' }, bub: { lec: 8, tag: '整列' }, sel: { lec: 8, tag: '整列' },
  merge: { lec: 11, tag: '整列' }, quick: { lec: 10, tag: '整列' }, heapsort: { lec: 9, tag: '整列' },
  bs: { lec: 12, tag: '二分探索' }, dp: { lec: 13, tag: '動的計画法' },
}
GEN2.forEach((g) => { GEN_META[g.id] = { lec: g.lec, tag: g.tag } })

/** 模擬試験の出題プール */
export const MOCK_POOL = {
  structure: ['heap', 'bst', 'avl', 'hchain', 'hopen', 'delmin', 'bstdel', 'trav', 'recon', 'ring', 'bfs', 'adjarr'],
  sort: ['ins', 'bub', 'sel', 'merge', 'quick', 'heapsort', 'shell', 'radix'],
  algo: ['bs', 'dp', 'fib', 'gcd', 'avlmin'],
}

/** 旧 + 新ジェネレータをまとめたもの */
export const ALL_GEN = [...GEN, ...GEN2]
export const FIELDS = [
  ['structure', 'データ構造・グラフ（第3〜7回）'],
  ['sort', '整列（第8〜12回）'],
  ['algo', '探索・設計・計算量（第1・2・12・13回ほか）'],
]
export const fieldOf = (id) => (FIELDS.find(([k]) => MOCK_POOL[k].includes(id)) || [])[0] || 'algo'

/** 1 問つくる。{ id, g, nums, showNums, q, qx, a } */
export function makeProblem(id, n = 8, opt = {}) {
  const g = ALL_GEN.find((x) => x.id === id)
  const nums = rndDistinct(n, 1, id === 'bs' ? 60 : 99)
  const cur = g.make(nums, { B: opt.B || 7, mode: opt.mode || 'lin' })
  return { id, g, nums, showNums: !cur.nums, ...cur }
}
