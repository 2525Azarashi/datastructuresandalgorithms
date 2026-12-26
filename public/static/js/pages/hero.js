// Hero: 16 個のノードが「配列 → スタック → 循環キュー → 2分木 → グラフ」へと
// 形を変え続ける。ひとつのデータが「規則（組織化）」によって姿を変える＝データ構造。
export function heroCanvas(canvas, onShape) {
  const ctx = canvas.getContext('2d')
  const N = 15
  let W = 0, H = 0, dpr = 1
  const mouse = { x: -9999, y: -9999 }
  let wide = false
  const nodes = Array.from({ length: N }, (_, i) => ({ x: 0, y: 0, tx: 0, ty: 0, v: [3, 8, 43, 15, 6, 12, 5, 9, 21, 2, 17, 11, 30, 7, 1][i] }))
  const SHAPES = ['ARRAY', 'STACK', 'QUEUE', 'TREE', 'GRAPH']
  let shape = 0, edges = [], t0 = performance.now(), raf, scanT = 0

  function layout() {
    wide = W > 1000
    const cx = wide ? W * 0.75 : W * 0.5
    const cy = wide ? H * 0.5 : H * 0.22
    const S = wide ? Math.min(W * 0.17, H * 0.32) : Math.min(W * 0.4, H * 0.15)
    const name = SHAPES[shape]
    edges = []
    if (name === 'ARRAY') {
      const gap = wide ? Math.min(42, (W * 0.4) / (N - 1)) : Math.min(30, (W * 0.9) / (N - 1))
      nodes.forEach((n, i) => { n.tx = cx + (i - (N - 1) / 2) * gap; n.ty = cy })
      for (let i = 0; i < N - 1; i++) edges.push([i, i + 1, 'line'])
    } else if (name === 'STACK') {
      const gap = Math.min(wide ? 36 : 24, S * 2.1 / N)
      nodes.forEach((n, i) => { n.tx = cx + Math.sin(i * 0.5) * 2; n.ty = cy + (N - 1) * gap / 2 - i * gap })
      for (let i = 0; i < N - 1; i++) edges.push([i, i + 1, 'line'])
    } else if (name === 'QUEUE') {
      nodes.forEach((n, i) => { const a = (i / N) * Math.PI * 2 - Math.PI / 2; n.tx = cx + Math.cos(a) * S * 0.72; n.ty = cy + Math.sin(a) * S * 0.72 })
      for (let i = 0; i < N; i++) edges.push([i, (i + 1) % N, 'arc'])
    } else if (name === 'TREE') {
      nodes.forEach((n, i) => {
        const d = Math.floor(Math.log2(i + 1)), first = 2 ** d - 1, cnt = 2 ** d
        const k = i - first
        n.tx = cx + ((k + 0.5) / cnt - 0.5) * S * 2.1
        n.ty = cy - S * 0.75 + d * S * 0.5
        if (i > 0) edges.push([Math.floor((i - 1) / 2), i, 'line'])
      })
    } else {
      // graph: 5 inner + 10 outer (fullerene-like), with chords
      nodes.forEach((n, i) => {
        if (i < 5) { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; n.tx = cx + Math.cos(a) * S * 0.38; n.ty = cy + Math.sin(a) * S * 0.38 }
        else { const k = i - 5, a = (k / 10) * Math.PI * 2 - Math.PI / 2 - Math.PI / 10; const r = S * (k % 2 ? 0.95 : 0.8); n.tx = cx + Math.cos(a) * r; n.ty = cy + Math.sin(a) * r }
      })
      for (let i = 0; i < 5; i++) { edges.push([i, (i + 1) % 5, 'line']); edges.push([i, 5 + 2 * i + 1, 'line']) }
      for (let k = 0; k < 10; k++) edges.push([5 + k, 5 + ((k + 1) % 10), 'line'])
    }
    onShape?.(name, shape)
  }
  function resize() {
    dpr = Math.min(2, devicePixelRatio || 1)
    W = canvas.clientWidth; H = canvas.clientHeight
    canvas.width = W * dpr; canvas.height = H * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    layout()
  }
  function first() { resize(); nodes.forEach((n) => { n.x = n.tx + (Math.random() - .5) * 40; n.y = n.ty + (Math.random() - .5) * 40 }) }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  function frame(now) {
    if (!started) { raf = requestAnimationFrame(frame); return }
    if (!reduce && now - t0 > 3600) { shape = (shape + 1) % SHAPES.length; t0 = now; layout(); scanT = 0 }
    scanT += 0.016
    ctx.clearRect(0, 0, W, H)
    for (const n of nodes) {
      let fx = (n.tx - n.x) * 0.075, fy = (n.ty - n.y) * 0.075
      const dx = n.x - mouse.x, dy = n.y - mouse.y, d2 = dx * dx + dy * dy
      if (d2 < 140 * 140) { const f = (1 - Math.sqrt(d2) / 140) * 6; const d = Math.sqrt(d2) || 1; fx += (dx / d) * f; fy += (dy / d) * f }
      n.x += fx; n.y += fy
    }
    // 光の線: 細く、淡く
    ctx.lineCap = 'round'
    ctx.globalCompositeOperation = 'lighter'
    edges.forEach(([a, b]) => {
      const A = nodes[a], B = nodes[b]
      ctx.strokeStyle = 'rgba(205,190,255,.32)'; ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke()
    })
    // 辿る光（= アルゴリズムがデータ構造を辿る）。通った道は余韻として残る
    const speed = 2.0
    const pi = Math.floor(scanT * speed) % Math.max(1, edges.length)
    const pf = (scanT * speed) % 1
    const visited = new Set(); for (let k = 0; k <= pi && k < edges.length; k++) { visited.add(edges[k][0]); visited.add(edges[k][1]) }
    for (let k = 0; k < pi && k < edges.length; k++) {
      const A = nodes[edges[k][0]], B = nodes[edges[k][1]]
      const age = Math.max(0, 1 - (pi - k) / 7)
      ctx.strokeStyle = `rgba(255,170,120,${0.5 * age})`; ctx.lineWidth = 1.6
      ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke()
    }
    let hx = -1, hy = -1
    if (edges[pi]) {
      const [a, b] = edges[pi], A = nodes[a], B = nodes[b]
      hx = A.x + (B.x - A.x) * pf; hy = A.y + (B.y - A.y) * pf
      const g = ctx.createLinearGradient(A.x, A.y, hx, hy)
      g.addColorStop(0, 'rgba(255,170,120,0)'); g.addColorStop(1, 'rgba(255,214,170,.95)')
      ctx.strokeStyle = g; ctx.lineWidth = wide ? 2.6 : 2
      ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(hx, hy); ctx.stroke()
    }
    // ノード = 呼吸する光の玉
    const R = wide ? Math.min(17, W * 0.4 / (N - 1) * 0.42) : Math.min(12.5, W * 0.9 / (N - 1) * 0.4)
    const HUE = [268, 290, 320, 205, 245, 335]
    nodes.forEach((n, i) => {
      const isCur = edges[pi] && edges[pi][0] === i
      const vis = visited.has(i)
      const breathe = 1 + Math.sin(now / 900 + i * 0.9) * 0.08
      const r = (isCur ? R * 1.3 : R) * breathe
      const hue = isCur ? 22 : vis ? 28 : HUE[i % HUE.length]
      const sat = isCur ? 100 : vis ? 95 : 85
      const lum = isCur ? 78 : vis ? 72 : 78
      const halo = r * (isCur ? 4.4 : vis ? 3.2 : 2.6)
      const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, halo)
      g.addColorStop(0, `hsla(${hue},${sat}%,${lum}%,${isCur ? .85 : vis ? .5 : .34})`)
      g.addColorStop(0.35, `hsla(${hue},${sat}%,${lum - 8}%,${isCur ? .3 : .15})`)
      g.addColorStop(1, `hsla(${hue},${sat}%,${lum - 10}%,0)`)
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(n.x, n.y, halo, 0, 6.2832); ctx.fill()
      // 芯
      const c = ctx.createRadialGradient(n.x - r * .25, n.y - r * .3, 0, n.x, n.y, r)
      c.addColorStop(0, `hsla(${hue},100%,96%,.98)`)
      c.addColorStop(0.55, `hsla(${hue},${sat}%,${lum}%,.9)`)
      c.addColorStop(1, `hsla(${hue},${sat}%,${lum - 14}%,.55)`)
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, 6.2832); ctx.fill()
    })
    // 先頭の光
    if (hx >= 0) {
      const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, 26)
      g.addColorStop(0, 'rgba(255,244,225,.95)'); g.addColorStop(0.2, 'rgba(255,190,140,.55)'); g.addColorStop(1, 'rgba(255,150,110,0)')
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx, hy, 26, 0, 6.2832); ctx.fill()
    }
    ctx.globalCompositeOperation = 'source-over'
    // 数値は soft な白で
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.font = `600 ${wide ? 12 : 9.5}px "Cormorant Garamond", "Fredoka", serif`
    nodes.forEach((n, i) => {
      const isCur = edges[pi] && edges[pi][0] === i
      ctx.fillStyle = isCur ? 'rgba(90,40,30,.9)' : visited.has(i) ? 'rgba(70,40,60,.85)' : 'rgba(50,30,90,.8)'
      ctx.fillText(n.v, n.x, n.y + 0.5)
    })
    raf = requestAnimationFrame(frame)
  }
  const mm = (e) => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top }
  const ml = () => { mouse.x = mouse.y = -9999 }
  const click = () => { shape = (shape + 1) % SHAPES.length; t0 = performance.now(); layout(); scanT = 0 }
  canvas.addEventListener('pointermove', mm)
  canvas.addEventListener('pointerleave', ml)
  canvas.addEventListener('click', click)
  let started = false
  const ro = new ResizeObserver(() => { if (!canvas.clientWidth) return; if (!started) { started = true; first() } else resize() })
  ro.observe(canvas)
  raf = requestAnimationFrame(frame)
  return {
    set(i) { shape = i; t0 = performance.now(); layout(); scanT = 0 },
    destroy() { cancelAnimationFrame(raf); ro.disconnect() },
  }
}
