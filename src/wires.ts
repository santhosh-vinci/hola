import { clamp, still } from './scroll'

/** Birds on a wire, from my painting. Come close and they leave; cross a wire and it hums. */
type Bird = { wire: number; at: number; x: number; y: number; vx: number; vy: number; flying: boolean; home: number; phase: number; face: number }
const WIRES = [[0.505, 0.475, 0.05], [0.55, 0.485, 0.045], [0.6, 0.497, 0.035]]

export function wires(stage: HTMLElement) {
  const el = document.getElementById('wires') as HTMLCanvasElement, c = el.getContext('2d')!
  let w = 0, h = 0, mx = -999, my = -999, drawn = still ? 1 : 0
  const hum = WIRES.map(() => ({ a: 0, since: 0 }))
  const birds: Bird[] = [[0, 0.09], [0, 0.125], [0, 0.31], [1, 0.2], [1, 0.42], [1, 0.445], [1, 0.72], [2, 0.36], [2, 0.6], [2, 0.86], [0, 0.8], [0, 0.835]].map(([wire, at], i) =>
    ({ wire, at, x: -60 - i * 40, y: 0, vx: 0, vy: 0, flying: !still, home: still ? 0 : 0.9 + i * 0.13, phase: i * 1.7, face: i % 3 ? 1 : -1 }))
  const height = (i: number, u: number, t: number) => {
    const [l, r, sag] = WIRES[i], n = hum[i], d = t - n.since
    return (l - (h > w ? 0.12 : -0.125) + (r - l) * u + sag * 4 * u * (1 - u)) * h + n.a * Math.exp(-d * 2.6) * Math.sin(d * 38) * Math.sin(u * Math.PI * 3) + (still ? 0 : Math.sin(t * 0.9 + i + u * 3) * 1.5)
  }
  const size = () => {
    const d = Math.min(2, devicePixelRatio || 1)
    w = stage.clientWidth; h = stage.clientHeight
    el.width = w * d; el.height = h * d
    c.setTransform(d, 0, 0, d, 0, 0)
  }
  new ResizeObserver(size).observe(stage)
  size()
  let last = 0
  stage.addEventListener('pointermove', (e) => {
    if (still) return
    const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top
    WIRES.forEach((_, i) => {
      const at = height(i, clamp(x / w), last)
      if (my > -900 && (my - at) * (y - at) < 0) hum[i] = { a: clamp((y - my) * 0.5, -14, 14), since: last }
    })
    mx = x; my = y
  })
  stage.addEventListener('pointerleave', () => { mx = my = -999 })

  function bird(b: Bird, t: number, k: number) {
    c.save()
    c.translate(b.x, b.y)
    if (b.flying) {
      const flap = Math.sin(t * 17 + b.phase), dir = b.vx < 0 ? -1 : 1
      c.scale(dir * k, k)
      c.beginPath(); c.ellipse(0, 0, 6.5, 2.4, -0.15, 0, 7); c.fill()
      c.beginPath(); c.moveTo(3, -1); c.quadraticCurveTo(0, -9 * flap - 3, -8, -13 * flap); c.quadraticCurveTo(-3, -3 * flap, -4, 1); c.fill()
      c.beginPath(); c.moveTo(-6, 0); c.lineTo(-11, -2); c.lineTo(-10, 2); c.fill()
    } else {
      const look = still ? 1 : Math.sin(t * 0.7 + b.phase) > 0 ? 1 : -1
      c.scale(b.face * k, k)
      c.beginPath(); c.ellipse(0, -5.5, 3.6, 6, 0.42, 0, 7); c.fill()
      c.beginPath(); c.arc(2.4, -11.5, 2.9, 0, 7); c.fill()
      c.beginPath(); c.moveTo(2.4 + look * 2, -12.6); c.lineTo(2.4 + look * 6, -11.3); c.lineTo(2.4 + look * 2, -10.4); c.fill()
      c.beginPath(); c.moveTo(-3, -4); c.lineTo(-5.6, 6); c.lineTo(-2.4, 5.4); c.lineTo(-0.4, -1); c.fill()
    }
    c.restore()
  }

  /** away: 0 while the top of the page is on screen, rising to 1 as the painting opens. */
  return (t: number, away: number) => {
    const dt = clamp(t - last, 0, 0.05)
    last = t
    c.clearRect(0, 0, w, h)
    if (away >= 1) return
    c.globalAlpha = 1 - away
    c.strokeStyle = c.fillStyle = getComputedStyle(el).color
    drawn = Math.min(1, drawn + dt * 0.75)
    const reach = 1 - (1 - drawn) ** 3
    c.lineWidth = 1.1
    WIRES.forEach((_, i) => {
      c.beginPath()
      for (let x = 0; x <= w * reach; x += 6) c.lineTo(x, height(i, x / w, t))
      c.stroke()
    })
    const k = clamp(w / 900, 0.8, 1.35)
    for (const b of birds) {
      const bx = b.at * w, by = height(b.wire, b.at, t)
      if (!b.flying) {
        b.x = bx; b.y = by
        if (!still && (Math.hypot(mx - b.x, my - b.y + 6) < 74 || away > 0.05)) {
          b.flying = true; b.home = t + 3.5 + Math.random() * 3
          const s = mx > -900 ? Math.sign(b.x - mx) || 1 : Math.random() < 0.5 ? -1 : 1
          b.vx = s * (120 + Math.random() * 160); b.vy = -(170 + Math.random() * 130)
          hum[b.wire] = { a: 4, since: t }
        }
      } else {
        if (t > b.home && away < 0.02) {
          const dx = bx - b.x, dy = by - b.y - 3, d = Math.hypot(dx, dy)
          if (d < 7) { b.flying = false; b.face = b.vx < 0 ? -1 : 1; hum[b.wire] = { a: 3, since: t }; continue }
          const v = clamp(d * 2.1, 70, 420)
          b.vx += ((dx / d) * v - b.vx) * 0.09; b.vy += ((dy / d) * v - b.vy) * 0.09
        } else { b.vy += (-70 - b.vy) * 0.01; b.vx += Math.sin(t * 2 + b.phase) * 3 }
        b.x += b.vx * dt; b.y += b.vy * dt
        b.x = clamp(b.x, -260, w + 260); b.y = clamp(b.y, -200, h + 100)
      }
      if (!b.flying && bx > w * reach) continue
      bird(b, t, k)
    }
    c.globalAlpha = 1
  }
}
