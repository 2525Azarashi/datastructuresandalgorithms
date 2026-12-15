// Ambient: 画面の奥をゆっくり昇っていく「光の粒」。消えそうで消えない、儚さの背景。
// 負荷を抑えるため粒は少数・低 DPR。タブが非表示のときと reduced-motion のときは止める。
export function initAmbient(canvas = document.getElementById('ambient')) {
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const small = innerWidth < 700
  const N = reduce ? 0 : small ? 22 : 42
  let W = 0, H = 0, dpr = 1, raf = 0, last = 0
  const mouse = { x: -9999, y: -9999 }
  const HUES = [265, 285, 320, 18, 200] // 藤・紫・桃・橙・空
  const rnd = (a, b) => a + Math.random() * (b - a)
  const motes = Array.from({ length: N }, () => spawn(true))

  function spawn(init) {
    return {
      x: Math.random(), y: init ? Math.random() : 1.05,
      r: rnd(1.2, 4.4), vy: rnd(0.006, 0.026), sway: rnd(0.2, 1), ph: rnd(0, 6.28),
      hue: HUES[(Math.random() * HUES.length) | 0], life: rnd(0.35, 1), tw: rnd(0.4, 1.4),
    }
  }
  function resize() {
    dpr = Math.min(1.5, devicePixelRatio || 1)
    W = innerWidth; H = innerHeight
    canvas.width = W * dpr; canvas.height = H * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  function frame(now) {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now
    ctx.clearRect(0, 0, W, H)
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i]
      m.y -= m.vy * dt * 6
      m.ph += dt * m.tw
      const x = m.x * W + Math.sin(m.ph) * 18 * m.sway
      const y = m.y * H
      if (m.y < -0.06) { motes[i] = spawn(false); continue }
      // 画面の上下端でふっと消える
      const edge = Math.min(1, m.y * 5, (1.08 - m.y) * 5)
      const tw = 0.55 + 0.45 * Math.sin(m.ph * 1.7)
      // カーソルの近くで少し明るく
      const dx = x - mouse.x, dy = y - mouse.y
      const near = Math.max(0, 1 - Math.hypot(dx, dy) / 160)
      const a = Math.max(0, edge) * tw * m.life * (0.55 + near * 0.9)
      const r = m.r * (1 + near * 0.6)
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 5)
      g.addColorStop(0, `hsla(${m.hue},95%,82%,${0.55 * a})`)
      g.addColorStop(0.3, `hsla(${m.hue},90%,72%,${0.2 * a})`)
      g.addColorStop(1, `hsla(${m.hue},90%,70%,0)`)
      ctx.fillStyle = g
      ctx.beginPath(); ctx.arc(x, y, r * 5, 0, 6.2832); ctx.fill()
    }
    ctx.globalCompositeOperation = 'source-over'
  }
  resize()
  addEventListener('resize', resize)
  addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY }, { passive: true })
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf)
    if (!document.hidden && N) { last = performance.now(); raf = requestAnimationFrame(frame) }
  })
  if (N) raf = requestAnimationFrame(frame)
}

// 夜空の星: box-shadow の座標リストを作る（.hero::before / ::after が使う）
export function starField(el, w = 1600, h = 900) {
  const mk = (n, max) => Array.from({ length: n }, () => {
    const a = (0.25 + Math.random() * 0.75).toFixed(2)
    const s = Math.random() < 0.15 ? 1 : 0
    return `${(Math.random() * w) | 0}px ${(Math.random() * h) | 0}px ${s}px rgba(255,248,240,${a})`
  }).join(',')
  el.style.setProperty('--stars-a', mk(70))
  el.style.setProperty('--stars-b', mk(34))
}
