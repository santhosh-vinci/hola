import { paintings } from './gallery'
import { Net } from './net'
import { brushOver, dab, H, studies, study as scene, W, type Study } from './paint'

const PAINTS = [['Ink', '#111216'], ['Ultramarine', '#2334c4'], ['Vermilion', '#f0442c'], ['Yellow', '#ffcb3d'], ['White', '#ffffff']] as const
const ENOUGH = 5000 // steps after the last change before the student puts the brush down
const SHARP = 2 // the copy fills the screen, so it is painted at twice the size

export function easel(still: boolean) {
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
  const teacher = $<HTMLCanvasElement>('teacher'), student = $<HTMLCanvasElement>('student'), read = $('reading')
  teacher.width = W; teacher.height = H; student.width = W * SHARP; student.height = H * SHARP
  const t = teacher.getContext('2d', { willReadFrequently: true })!, s = student.getContext('2d')!
  s.scale(SHARP, SHARP)
  const small = document.createElement('canvas')
  small.width = W / 4; small.height = H / 4
  const sm = small.getContext('2d', { willReadFrequently: true })!

  let net = new Net(), lesson: ImageData, avg = 0
  let fresh = 0 // steps since the picture last changed
  let seen = false, frame = 0
  const eyes = new Set<string>() // the places it can be watched from
  let past: number[] = [], every = 8 // the loss so far, thinned as it grows

  const look = () => { sm.drawImage(teacher, 0, 0, small.width, small.height); lesson = sm.getImageData(0, 0, small.width, small.height); fresh = 0; wake() }

  function paintSome(n: number) {
    const size = Math.max(6, 44 / (1 + net.steps / 90))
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
      fresh++
      if (net.steps % every === 0) { past.push(avg); if (past.length > 120) { past = past.filter((_, i) => i % 2); every *= 2 } }
    }
  }
  /** The top edge of the caption is torn along the loss curve, on a log scale. */
  const tear = () => {
    if (past.length < 3) return
    const top = Math.log(Math.max(...past)), low = Math.log(0.003)
    $('loss').style.clipPath = `polygon(0 100%,${past.map((l, i) => `${((i / (past.length - 1)) * 100).toFixed(1)}% ${(100 - Math.max(0, (Math.log(l) - low) / (top - low)) * 100).toFixed(1)}%`).join()},100% 100%)`
  }
  const report = () => {
    tear()
    const mood = avg > 0.045 ? 'Mud, mostly' : avg > 0.016 ? 'Finding the big shapes' : avg > 0.007 ? 'Getting somewhere' : 'Nearly fooled me'
    read.textContent = `${mood}, after ${net.steps.toLocaleString('en')} tries`
  }

  let ticks = 0
  function tick() {
    frame = 0
    if (!seen || document.hidden || fresh > ENOUGH) return
    const end = performance.now() + 6
    do study(1); while (performance.now() < end)
    paintSome(70)
    if (++ticks % 12 === 0) report()
    wake()
  }
  const wake = () => { if (!still && !frame && seen && fresh <= ENOUGH) frame = requestAnimationFrame(tick) }
  /** For reduced motion: learn out of sight, then show one finished copy. */
  function learnQuietly() {
    read.textContent = 'Studying'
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
    net = new Net(); avg = 0; fresh = 0; past = []; every = 8
    s.fillStyle = '#c9ccd2'; s.fillRect(0, 0, W, H)
    if (still) learnQuietly()
    else { paintSome(500); wake() }
  }

  // Real paintings come first when there are any; the studies drawn in code stay after them.
  const list: (Study & { src?: string })[] = [...paintings.map((p, i) => ({ name: p.title || `Painting ${i + 1}`, draw: () => {}, src: p.src })), ...studies]
  let at = 0
  async function hang(i: number) {
    at = i
    const it = list[i]
    $('original').textContent = it.src ? 'My painting' : `${it.name}, drawn in code`
    if (it.src) {
      const img = new Image()
      img.src = it.src
      try { await img.decode() } catch { return }
      if (at !== i) return
      const k = Math.max(W / img.width, H / img.height)
      t.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k)
    } else { scene(t, it); brushOver(t) }
    look()
    if (still) forget()
  }
  $('another').onclick = () => void hang((at + 1) % list.length)
  $('forget').onclick = forget

  // Painting on it: an explicit mode, so a finger still scrolls the page the rest of the time.
  let colour: string = PAINTS[0][1], last: [number, number] | null = null
  const brush = $('brush'), box = $('paints')
  const armed = () => teacher.classList.contains('armed')
  brush.onclick = () => {
    const on = teacher.classList.toggle('armed')
    brush.setAttribute('aria-pressed', String(on))
    brush.textContent = on ? 'Done' : 'Paint on it'
    box.hidden = !on
  }
  for (const [name, hex] of PAINTS) {
    const b = document.createElement('button')
    b.style.setProperty('--c', hex)
    b.setAttribute('aria-label', name)
    b.setAttribute('aria-pressed', String(hex === colour))
    b.onclick = () => { colour = hex; for (const o of box.children) o.setAttribute('aria-pressed', String(o === b)) }
    box.append(b)
  }
  const point = (e: PointerEvent): [number, number] => {
    const r = teacher.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]
  }
  const stroke = (x: number, y: number) => {
    const [px, py] = last ?? [x - 1, y]
    const n = parseInt(colour.slice(1), 16), d = Math.hypot(x - px, y - py), a = Math.atan2(y - py, x - px)
    for (let i = 0; i <= d; i += 6) dab(t, px + Math.cos(a) * i, py + Math.sin(a) * i, a, 20, 18, n >> 16, (n >> 8) & 255, n & 255)
    last = [x, y]
  }
  teacher.onpointerdown = (e) => { if (!armed()) return; teacher.setPointerCapture(e.pointerId); last = null; stroke(...point(e)) }
  teacher.onpointermove = (e) => { if (last) stroke(...point(e)) }
  teacher.onpointerup = teacher.onpointercancel = () => { if (!last) return; last = null; look(); if (still) forget() }

  document.addEventListener('visibilitychange', wake)
  look()
  s.fillStyle = '#c9ccd2'; s.fillRect(0, 0, W, H)
  if (!still) paintSome(500)
  void hang(0)
  return {
    student, armed, forget,
    names: list.map((l) => l.name),
    hang: (i: number) => void hang(i),
    /** Learns only while someone can see it. */
    watch: (on: boolean, from = 'easel') => { eyes[on ? 'add' : 'delete'](from); if (eyes.size > 0 !== seen) { seen = !seen; wake() } },
    weights: () => net.weights,
    status: () => (!net.steps ? 'picking up a brush' : `step ${net.steps.toLocaleString('en')}, loss ${avg.toFixed(4)}, ${still || fresh > ENOUGH ? 'resting' : 'learning'}`),
  }
}
export type Easel = ReturnType<typeof easel>
