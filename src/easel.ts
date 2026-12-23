import { paintings } from './gallery'
import { Net } from './net'
import { brushOver, dab, H, studies, W, type Study } from './paint'

const PAINTS = [
  ['Yellow', '#ffcb3d'], ['Vermilion', '#f0442c'], ['Rose', '#ff9db4'],
  ['Ultramarine', '#2334c4'], ['Sap green', '#5b8c3a'], ['White', '#ffffff'], ['Ink', '#14164a'],
] as const
const ENOUGH = 5000 // steps after the last change before the student puts the brush down

export function easel(still: boolean) {
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
  const teacher = $<HTMLCanvasElement>('teacher'), student = $<HTMLCanvasElement>('student')
  const t = teacher.getContext('2d', { willReadFrequently: true })!, s = student.getContext('2d')!
  const chart = $<HTMLCanvasElement>('loss'), read = $('reading'), pause = $<HTMLButtonElement>('pause')
  const small = document.createElement('canvas')
  small.width = 160; small.height = 120
  const sm = small.getContext('2d', { willReadFrequently: true })!

  let net = new Net(), lesson: ImageData, losses: number[] = [], avg = 0
  let fresh = 0 // steps since the picture last changed
  let running = !still, seen = false, frame = 0

  const look = () => { sm.drawImage(teacher, 0, 0, 160, 120); lesson = sm.getImageData(0, 0, 160, 120); fresh = 0 }

  function paintSome(n: number) {
    const size = Math.max(7, 44 / (1 + net.steps / 90))
    for (let i = 0; i < n; i++) {
      const x = Math.random(), y = Math.random(), e = 0.012
      const [r, g, b] = net.see(x, y)
      const o = r + g + b
      const px = net.see(x + e, y), gx = px[0] + px[1] + px[2] - o
      const py = net.see(x, y + e), gy = py[0] + py[1] + py[2] - o
      dab(s, x * W, y * H, Math.atan2(gx, -gy), size * 2.1, size, r * 255, g * 255, b * 255)
    }
  }

  function study(n: number) {
    for (let i = 0; i < n; i++) {
      const l = net.study(lesson)
      avg = avg ? avg * 0.95 + l * 0.05 : l
      if (net.steps % 5 === 0) losses.push(avg)
      fresh++
    }
    if (losses.length > 600) losses = losses.filter((_, i) => i % 2)
  }

  function report() {
    const w = (chart.width = chart.clientWidth * 2), h = (chart.height = chart.clientHeight * 2), c = chart.getContext('2d')!
    c.strokeStyle = getComputedStyle(chart).color; c.lineWidth = 5; c.lineJoin = c.lineCap = 'round'
    c.beginPath()
    losses.forEach((l, i) => {
      const y = (Math.log10(l) + 3.2) / 2.4 // about 0.0006 to 0.16
      c.lineTo(4 + (i / Math.max(60, losses.length - 1)) * (w - 8), h - 4 - Math.min(1, Math.max(0, y)) * (h - 8))
    })
    c.stroke()
    const mood = avg > 0.045 ? 'Mud, mostly.' : avg > 0.016 ? 'Finding the big shapes.' : avg > 0.007 ? 'Getting somewhere.' : 'Nearly fooled me.'
    read.textContent = `${mood} Step ${net.steps.toLocaleString('en')}, loss ${avg.toFixed(4)}.`
  }

  function tick() {
    frame = 0
    if (!running || !seen || document.hidden) return
    if (fresh > ENOUGH) { setRunning(false); return }
    const end = performance.now() + 7
    do study(1); while (performance.now() < end)
    paintSome(70)
    if (losses.length % 3 === 0) report()
    wake()
  }
  const wake = () => { if (!frame && running && seen) frame = requestAnimationFrame(tick) }
  function setRunning(on: boolean) {
    running = on
    pause.textContent = on ? 'Pause' : 'Keep learning'
    wake()
  }
  /** For reduced motion: learn out of sight, then show one finished copy. */
  function learnQuietly() {
    read.textContent = 'Studying…'
    const mine = net
    const go = () => {
      if (mine !== net) return
      const end = performance.now() + 25
      while (performance.now() < end) study(1)
      if (net.steps < 1500) setTimeout(go)
      else { const n = net.steps; net.steps = 300; paintSome(2500); net.steps = n; paintSome(9000); report() }
    }
    go()
  }
  function forget() {
    net = new Net(); losses = []; avg = 0; fresh = 0
    s.fillStyle = '#8d8a92'; s.fillRect(0, 0, W, H)
    if (still) learnQuietly()
    else { paintSome(500); setRunning(true) }
  }

  // Real paintings come first when there are any; the studies drawn in code stay after them.
  const list: Study[] = [
    ...paintings.map((p, i) => ({ name: p.title || `Painting ${i + 1}`, painted: true, draw: () => {}, src: p.src })),
    ...studies,
  ]
  const picks = $('picks')
  async function hang(i: number) {
    const it = list[i] as Study & { src?: string }
    ;[...picks.children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)))
    if (it.src) {
      const img = new Image()
      img.src = it.src
      try { await img.decode() } catch { return }
      const k = Math.max(W / img.width, H / img.height)
      t.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k)
    } else { it.draw(t); brushOver(t) }
    look()
    if (still) forget()
    else setRunning(true)
  }
  list.forEach((it, i) => {
    const b = document.createElement('button')
    b.textContent = it.name
    b.onclick = () => void hang(i)
    picks.append(b)
  })

  // Painting. A mouse always paints; a finger scrolls until a colour is picked up.
  let colour: string = PAINTS[0][1], armed = false, last: [number, number] | null = null
  const box = $('paints')
  for (const [name, hex] of PAINTS) {
    const b = document.createElement('button')
    b.style.setProperty('--c', hex)
    b.setAttribute('aria-label', name)
    b.title = name
    b.setAttribute('aria-pressed', 'false')
    b.onclick = () => {
      armed = !(armed && colour === hex)
      colour = hex
      teacher.classList.toggle('armed', armed)
      for (const o of box.children) o.setAttribute('aria-pressed', String(armed && o === b))
    }
    box.append(b)
  }
  const at = (e: PointerEvent): [number, number] => {
    const r = teacher.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]
  }
  const stroke = (x: number, y: number) => {
    const [px, py] = last ?? [x - 1, y]
    const n = parseInt(colour.slice(1), 16), d = Math.hypot(x - px, y - py), a = Math.atan2(y - py, x - px)
    for (let i = 0; i <= d; i += 9) dab(t, px + Math.cos(a) * i, py + Math.sin(a) * i, a, 30, 30, n >> 16, (n >> 8) & 255, n & 255)
    last = [x, y]
  }
  teacher.onpointerdown = (e) => {
    if (e.pointerType !== 'mouse' && !armed) return
    teacher.setPointerCapture(e.pointerId)
    last = null
    stroke(...at(e))
  }
  teacher.onpointermove = (e) => { if (last) stroke(...at(e)) }
  teacher.onpointerup = teacher.onpointercancel = () => {
    if (!last) return
    last = null
    look()
    if (still) learnMore()
    else setRunning(true)
  }
  function learnMore() { net.steps > 0 ? forget() : learnQuietly() }

  pause.onclick = () => { fresh = 0; setRunning(!running) }
  pause.hidden = still
  $('forget').onclick = forget
  document.addEventListener('visibilitychange', wake)

  look()
  s.fillStyle = '#8d8a92'; s.fillRect(0, 0, W, H)
  if (!still) paintSome(500)
  void hang(0)
  return {
    student,
    names: list.map((l) => l.name),
    hang: (i: number) => void hang(i),
    forget,
    /** Learns only while someone can see it: in the studio or at the easel. */
    watch: (on: boolean) => { seen = on; wake() },
    status: () => !net.steps ? 'picking up a brush' : `step ${net.steps.toLocaleString('en')}, loss ${avg.toFixed(4)}, ${still || !running ? 'resting' : 'learning'}`,
  }
}
export type Easel = ReturnType<typeof easel>
