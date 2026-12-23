/**
 * The way in: a pixel-art studio drawn at low resolution and scaled up.
 * The little easel shows the real network's canvas, and the record only spins if I am listening.
 */
import { HERO, hero } from './sprites'
import { sections } from './gallery'
import type { Easel } from './easel'

type Ctx = CanvasRenderingContext2D
type Thing = { id: string; label: string; w: number; h: number; x: number; y: number; draw: (c: Ctx, x: number, y: number, t: number) => void }

const box = (c: Ctx, f: string, x: number, y: number, w: number, h: number) => { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), w, h) }
const disc = (c: Ctx, f: string, cx: number, cy: number, r: number) => {
  c.fillStyle = f
  for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r + r * 0.8 - y * y)); c.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2 + 1, 1) }
}
const line = (c: Ctx, f: string, x0: number, y0: number, x1: number, y1: number, w = 2) => {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
  for (let i = 0; i <= n; i++) box(c, f, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, w, 1)
}
const INK = '#14164a', WOOD = '#b5563c', WOOD2 = '#7d3345', PALE = '#fff4e4'

export function studio(easel: Easel, open: (id: string) => void, still: boolean) {
  const el = document.getElementById('room') as HTMLCanvasElement, holder = document.getElementById('hotspots')!, stage = document.getElementById('stage')!
  const c = el.getContext('2d')!, deck = document.getElementById('turntable')!
  let W = 320, H = 150, F = 92, live = false, frame = 0, last = 0
  const me = { x: 60, y: 130, to: 60, ty: 130, flip: false, then: '' }
  let idle = 0, hot = ''

  const things: Thing[] = [
    { id: 'sketches', label: 'Sketches', w: 52, h: 36, x: 0, y: 0, draw(c, x, y, t) {
      const pins = [[-24, -34, '#fff'], [-5, -36, '#ffcb3d'], [11, -31, '#fff'], [-20, -16, '#ff9db4'], [2, -17, '#fff']] as const
      pins.forEach(([dx, dy, f], i) => {
        const lift = !still && Math.sin(t * 2 + i * 1.7) > 0.86 ? 1 : 0
        box(c, '#14164a55', x + dx + 1, y + dy + 1, 15, 15); box(c, f, x + dx, y + dy, 15, 15 - lift); box(c, '#ff6d4d', x + dx + 7, y + dy, 2, 2)
        if (i === 0) { box(c, INK, x + dx + 4, y + dy + 6, 6, 5); box(c, INK, x + dx + 10, y + dy + 7, 2, 1); box(c, INK, x + dx + 11, y + dy + 8, 1, 2) }
        if (i === 1) { line(c, INK, x + dx + 3, y + dy + 11, x + dx + 7, y + dy + 5, 1); line(c, INK, x + dx + 7, y + dy + 5, x + dx + 12, y + dy + 11, 1) }
        if (i === 2) { disc(c, INK, x + dx + 7, y + dy + 8, 3); disc(c, f, x + dx + 7, y + dy + 8, 2) }
        if (i === 3) { box(c, INK, x + dx + 3, y + dy + 5, 9, 1); box(c, INK, x + dx + 3, y + dy + 8, 7, 1); box(c, INK, x + dx + 3, y + dy + 11, 8, 1) }
        if (i === 4) { box(c, INK, x + dx + 4, y + dy + 4, 1, 3); box(c, INK, x + dx + 9, y + dy + 4, 1, 3); box(c, INK, x + dx + 4, y + dy + 10, 6, 1) }
      })
    } },
    { id: 'easel', label: 'Easel', w: 50, h: 66, x: 0, y: 0, draw(c, x, y) {
      line(c, WOOD2, x, y - 62, x + 3, y - 6, 2)
      line(c, WOOD, x - 3, y - 64, x - 19, y, 3); line(c, WOOD, x + 1, y - 64, x + 17, y, 3)
      box(c, '#14164a55', x - 21, y - 53, 46, 35); box(c, '#fff', x - 23, y - 56, 46, 36)
      c.imageSmoothingEnabled = true; c.drawImage(easel.student, Math.round(x) - 21, Math.round(y) - 54, 42, 32); c.imageSmoothingEnabled = false
      box(c, WOOD, x - 24, y - 20, 48, 3); box(c, '#ff6d4d', x + 10, y - 23, 4, 3); box(c, '#ffcb3d', x + 15, y - 22, 4, 2)
    } },
    { id: 'records', label: 'Records', w: 50, h: 50, x: 0, y: 0, draw(c, x, y, t) {
      const on = deck.classList.contains('on'), a = on && !still ? t * 5 : 0.6
      box(c, WOOD2, x - 24, y - 24, 48, 24); box(c, WOOD, x - 24, y - 26, 48, 3); box(c, INK, x - 21, y - 20, 42, 17)
      ;['#ff6d4d', '#ffcb3d', '#ff9db4', '#fff', '#5b8c3a', '#8f9bff', '#ffcb3d', '#ff6d4d', '#fff', '#ff9db4'].forEach((f, i) => box(c, f, x - 20 + i * 4, y - 18 + (i % 3), 3, 15 - (i % 3)))
      box(c, '#dfe2f7', x - 19, y - 31, 38, 5); box(c, INK, x - 16, y - 47, 32, 16)
      disc(c, '#3d4192', x - 4, y - 39, 7); disc(c, '#0b0c2c', x - 4, y - 39, 6); disc(c, '#ffcb3d', x - 4, y - 39, 2)
      box(c, '#fff', x - 4 + Math.cos(a) * 5, y - 39 + Math.sin(a) * 5, 1, 1); box(c, '#fff', x - 4 - Math.cos(a) * 5, y - 39 - Math.sin(a) * 5, 1, 1)
      line(c, '#fff', x + 11, y - 45, on ? x + 3 : x + 10, y - 36, 1)
      if (on) for (let i = 0; i < 3; i++) {
        const k = still ? i / 3 : (t * 0.35 + i / 3) % 1, nx = x + 8 + i * 5 + Math.sin(k * 9 + i) * 3, ny = y - 50 - k * 26
        box(c, '#fff', nx, ny, 1, 5); box(c, '#fff', nx - 2, ny + 4, 2, 2); box(c, '#fff', nx, ny, 3, 1)
      }
    } },
    { id: 'notebook', label: 'Notebook', w: 52, h: 48, x: 0, y: 0, draw(c, x, y, t) {
      box(c, WOOD2, x - 22, y - 20, 3, 20); box(c, WOOD2, x + 19, y - 20, 3, 20); box(c, WOOD, x - 26, y - 24, 52, 5)
      box(c, '#5b2436', x - 15, y - 29, 26, 5); box(c, PALE, x - 14, y - 32, 12, 7); box(c, '#fff', x - 2, y - 32, 12, 7)
      for (let i = 0; i < 3; i++) { box(c, INK, x - 12, y - 30 + i * 2, 8 - i, 1); box(c, INK, x + (i % 2), y - 30 + i * 2, 7, 1) }
      line(c, INK, x + 20, y - 25, x + 22, y - 40, 1); line(c, INK, x + 22, y - 40, x + 13, y - 45, 1); box(c, '#ffcb3d', x + 6, y - 47, 9, 4)
      c.globalAlpha = still || Math.sin(t * 13) + Math.sin(t * 3.1) > -1.85 ? 0.28 : 0.1
      for (let i = 0; i < 12; i++) box(c, '#ffcb3d', x + 6 - i, y - 43 + i, 9 + i, 1)
      c.globalAlpha = 1
    } },
    { id: 'terminal', label: 'Terminal', w: 50, h: 54, x: 0, y: 0, draw(c, x, y, t) {
      box(c, WOOD2, x - 21, y - 20, 3, 20); box(c, WOOD2, x + 18, y - 20, 3, 20); box(c, WOOD, x - 25, y - 24, 50, 5)
      box(c, '#dfe2f7', x - 17, y - 53, 34, 25); box(c, '#a9afdd', x - 17, y - 30, 34, 2); box(c, INK, x - 14, y - 50, 28, 18)
      box(c, '#a9afdd', x - 6, y - 28, 12, 2); box(c, '#dfe2f7', x - 14, y - 26, 26, 2)
      const n = still ? 9 : Math.floor(t * 3) % 14
      ;[9, 15, 6, 12, 18].forEach((w, i) => { if (n > i * 2) box(c, ['#ffcb3d', '#fff', '#ff9db4', '#fff', '#8f9bff'][i], x - 12, y - 48 + i * 3, w, 1) })
      if (still || t % 1 < 0.5) box(c, '#ffcb3d', x - 12, y - 34, 3, 1)
      box(c, '#ff6d4d', x + 18, y - 30, 5, 6); box(c, '#ff6d4d', x + 23, y - 28, 1, 3)
    } },
  ]
  // A framed picture joins the wall once the gallery has something in it. It is the newest one.
  if (sections.length) {
    const pic = new Image()
    pic.src = sections[0].pictures[0].small
    things.push({ id: 'gallery', label: 'Gallery', w: 38, h: 30, x: 0, y: 0, draw(c, x, y) {
      box(c, '#14164a55', x - 17, y - 28, 38, 30); box(c, '#ffcb3d', x - 19, y - 30, 38, 30); box(c, '#c98a1d', x - 17, y - 28, 34, 26); box(c, '#fff', x - 16, y - 27, 32, 24)
      if (!pic.complete || !pic.naturalWidth) return
      const k = Math.max(32 / pic.naturalWidth, 24 / pic.naturalHeight), w = 32 / k, h = 24 / k
      c.imageSmoothingEnabled = true; c.drawImage(pic, (pic.naturalWidth - w) / 2, (pic.naturalHeight - h) / 2, w, h, Math.round(x) - 16, Math.round(y) - 27, 32, 24); c.imageSmoothingEnabled = false
    } })
  }
  const onWall = (id: string) => id === 'sketches' || id === 'gallery'
  const thing = (id: string) => things.find((t) => t.id === id)!

  for (const t of things) {
    const a = document.createElement('a')
    a.href = `#${t.id}`
    a.innerHTML = `<span>${t.label}</span>`
    a.onpointerenter = a.onfocus = () => { hot = t.id }
    a.onpointerleave = a.onblur = () => { hot = '' }
    a.onclick = (e) => {
      if (still || e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault()
      walk(t.id)
    }
    holder.append(a)
  }

  function layout() {
    const w = stage.clientWidth, h = stage.clientHeight
    if (!w || !h) return
    const tall = w / h < 1.25
    // Enough low-res pixels for the furniture, whichever way the screen is turned.
    const px = tall ? Math.min(w / 124, h / 220) : Math.min(w / 262, h / 138)
    W = Math.ceil(w / px); H = Math.ceil(h / px)
    el.width = W; el.height = H
    F = Math.round(H * (tall ? 0.545 : 0.66))
    const set = (id: string, x: number, y: number) => { const t = thing(id); t.x = Math.round(x); t.y = Math.round(y) }
    if (tall) {
      set('sketches', W * 0.27, F - 57); set('terminal', W * 0.26, F + 10); set('records', W * 0.76, F + 10)
      set('easel', W * 0.27, H * 0.9); set('notebook', W * 0.75, H * 0.88)
      if (sections.length) set('gallery', W * 0.75, F - 60)
    } else {
      set('sketches', W * 0.12, F - 34); set('easel', W * 0.33, F + 22); set('records', W * 0.525, F + 9)
      set('notebook', W * 0.71, F + 22); set('terminal', W * 0.895, F + 9)
      if (sections.length) set('gallery', W * 0.72, F - 42)
    }
    things.forEach((t, i) => {
      Object.assign((holder.children[i] as HTMLElement).style, {
        left: `${((t.x - t.w / 2) / W) * 100}%`, top: `${((t.y - t.h) / H) * 100}%`, width: `${(t.w / W) * 100}%`, height: `${(t.h / H) * 100}%`,
      })
    })
    me.x = me.to = W * (tall ? 0.5 : 0.21); me.y = me.ty = tall ? H * 0.8 : F + 34
    draw(performance.now() / 1000)
  }

  function walk(id: string) {
    const t = thing(id)
    me.then = id
    me.to = t.x + (t.x > me.x ? -1 : 1) * Math.min(22, t.w * 0.45); me.ty = Math.min(H - 4, Math.max(F + 12, t.y + 5))
  }

  function room(t: number) {
    const mood = document.documentElement.dataset.vibe, tall = W < 200
    const [wall, stripe, base, floor, gap] = mood === 'midnight' ? ['#171a55', '#1c2063', '#0d0f38', '#4a2456', '#3a1b47'] : mood === 'sunset' ? ['#c23a76', '#cc487f', '#8e1f56', '#ffb887', '#f3a072'] : ['#2d40cf', '#364ad8', '#1b289c', '#ff9f80', '#f28a6c']
    box(c, wall, 0, 0, W, F)
    for (let x = 0; x < W; x += 16) box(c, stripe, x, 0, 8, F)
    box(c, base, 0, F - 7, W, 7); box(c, '#ffffff30', 0, F - 8, W, 1)
    box(c, floor, 0, F, W, H - F)
    for (let y = F, i = 0; y < H; y += 7 + i, i++) { box(c, gap, 0, y, W, 1); for (let x = (i * 37) % 61; x < W; x += 61) box(c, gap, x, y, 1, 7 + i) }

    // On a phone the gallery hangs where the window would be.
    if (!(tall && sections.length)) sill(t, mood, tall)

    // Rug, spilled paint, and a plant that leans about.
    const rx = W * 0.5, ry = tall ? H * 0.78 : F + 30
    for (let i = -7; i <= 7; i++) { const w = Math.round(Math.sqrt(1 - (i / 7.6) ** 2) * (tall ? 40 : 56)); box(c, Math.abs(i) > 5 ? '#ffcb3d' : Math.abs(i) % 4 === 2 ? '#ff9db4' : '#fff4e4', rx - w, ry + i, w * 2, 1) }
    ;[[0.41, 0.8, '#2334c4'], [0.44, 0.86, '#ffcb3d'], [0.24, 0.92, '#ff4d6d'], [0.62, 0.93, '#2334c4'], [0.93, 0.9, '#ffcb3d']].forEach(([a, b, f]) => { const x = W * (a as number), y = F + (H - F) * (b as number); box(c, f as string, x, y, 5, 2); box(c, f as string, x + 1, y - 1, 3, 4); box(c, f as string, x + 7, y + 1, 1, 1) })
    const px = tall ? W * 0.5 : W * 0.795, py = F + 5, sway = still ? 0 : Math.round(Math.sin(t * 1.3))
    ;[[-7, -22], [-3, -28], [3, -27], [7, -20], [0, -24]].forEach(([a, b], i) => { line(c, i % 2 ? '#3f6f35' : '#5b8c3a', px, py - 9, px + a + sway, py + b, 3) })
    box(c, '#ff6d4d', px - 5, py - 10, 12, 10); box(c, '#c9482f', px - 5, py - 10, 12, 2)
  }

  /** The window keeps the visitor's own hours. */
  function sill(t: number, mood: string | undefined, tall: boolean) {
    const hour = new Date().getHours(), night = mood === 'midnight' || hour < 6 || hour >= 19, dusk = !night && (mood === 'sunset' || hour < 8 || hour >= 17)
    const wx = Math.round(tall ? W * 0.75 : W * 0.525) - 24, wy = Math.round(tall ? F - 100 : Math.max(5, F - 86)), sky = night ? ['#0f1346', '#26307f'] : dusk ? ['#f28fa0', '#ffd27a'] : ['#7cc4ff', '#c9e9ff']
    box(c, INK, wx - 1, wy - 1, 50, 32); box(c, PALE, wx, wy, 48, 30)
    c.save(); c.beginPath(); c.rect(wx + 2, wy + 2, 44, 26); c.clip()
    box(c, sky[0], wx, wy, 48, 16); box(c, sky[1], wx, wy + 16, 48, 14)
    if (night) { disc(c, '#fff3c4', wx + 34, wy + 9, 4); disc(c, sky[0], wx + 32, wy + 8, 3); [[6, 6], [14, 11], [20, 5], [26, 13], [41, 17], [9, 17]].forEach(([a, b], i) => { if (still || Math.sin(t * 2 + i * 2) > -0.6) box(c, '#fff', wx + a, wy + b, 1, 1) }) }
    else { disc(c, '#fff2b8', wx + 34, wy + (dusk ? 16 : 9), 5); for (let i = 0; i < 2; i++) { const cx = wx - 14 + ((t * 2.4 + i * 34) % 74); box(c, '#fff', cx, wy + 8 + i * 6, 12, 3); box(c, '#fff', cx + 3, wy + 6 + i * 6, 6, 2) } }
    ;[7, 11, 5, 9, 13, 6, 10].forEach((h, i) => { box(c, night ? '#0a0c30' : '#5b6fc4', wx + i * 7, wy + 29 - h, 6, h); if (night) box(c, '#ffcb3d', wx + i * 7 + 2, wy + 31 - h, 1, 1) })
    c.restore()
    box(c, PALE, wx + 23, wy, 2, 30); box(c, '#dfc9b0', wx - 2, wy + 30, 52, 2)
  }

  function person(t: number, moving: boolean) {
    const x = Math.round(me.x) - 7, bob = still ? 0 : moving ? Math.floor(t * 9) % 2 : Math.sin(t * 2.4) > 0.6 ? 1 : 0, y = Math.round(me.y) - 26 + bob
    c.fillStyle = '#14164a44'; c.fillRect(x + 1, Math.round(me.y) - 1, 12, 2)
    const blink = !still && t % 3.7 < 0.13
    hero.forEach((row, j) => [...row].forEach((k, i) => {
      if (k === '.') return
      c.fillStyle = HERO[blink && k === 'w' && j === 8 ? 's' : k]
      c.fillRect(me.flip ? x + 14 - i : x + i, y + j, 1, 1)
    }))
    const step = moving && !still ? Math.floor(t * 9) % 2 : -1, lx = me.flip ? x + 2 : x + 3
    ;[0, 5].forEach((o, i) => { const up = step === i ? 2 : 0; box(c, INK, lx + o, y + 20, 4, 5 - bob - up); box(c, '#ff6d4d', lx + o - (me.flip ? 1 : 0), Math.round(me.y) - 2 - up, 5, 2) })
  }

  function draw(t: number) {
    c.imageSmoothingEnabled = false
    room(t)
    const dx = me.to - me.x, dy = me.ty - me.y, moving = Math.hypot(dx, dy) > 1.5
    const order = [...things.filter((x) => !onWall(x.id)).map((x) => ({ y: x.y, go: () => one(x, t) })), { y: me.y, go: () => person(t, moving) }].sort((a, b) => a.y - b.y)
    things.filter((x) => onWall(x.id)).forEach((x) => one(x, t))
    order.forEach((o) => o.go())
  }
  function one(x: Thing, t: number) {
    const up = hot === x.id && !still ? Math.round(Math.abs(Math.sin(t * 7)) * 2) : 0
    if (!onWall(x.id)) box(c, '#14164a33', x.x - x.w / 2 + 2, x.y - 1, x.w - 2, 3)
    x.draw(c, x.x, x.y - up, t)
  }

  function tick(ms: number) {
    frame = 0
    if (!live || document.hidden) return
    const t = ms / 1000, dt = Math.min(0.05, t - last)
    if (t - last > 0.03) {
      last = t
      const dx = me.to - me.x, dy = me.ty - me.y, d = Math.hypot(dx, dy)
      if (d > 1.5) {
        const v = Math.min(d, (me.then ? Math.max(120, d * 3) : 26) * dt)
        me.x += (dx / d) * v; me.y += (dy / d) * v
        if (Math.abs(dx) > 1) me.flip = dx < 0
        idle = t + 2 + Math.random() * 4
      } else if (me.then) { const id = me.then; me.then = ''; open(id) }
      else if (t > idle) { me.to = W * (0.15 + Math.random() * 0.7); me.ty = F + 14 + Math.random() * (H - F - 20); idle = t + 5 }
      draw(t)
    }
    wake()
  }
  const wake = () => { if (!frame && live) frame = requestAnimationFrame(tick) }
  const size = new ResizeObserver(layout)
  size.observe(stage)
  document.addEventListener('visibilitychange', wake)
  return (on: boolean) => {
    live = on && !still
    if (!on) { me.then = ''; hot = '' }
    if (on) draw(performance.now() / 1000)
    if (on && still) setTimeout(() => draw(0), 4000)
    wake()
  }
}

/** The dialogue box: types a line at a time, and any press finishes or moves on. */
export function talk(lines: string[], still: boolean) {
  const out = document.getElementById('line')!, next = document.getElementById('next')!
  let i = 0, n = 0, timer = 0
  const finish = () => { clearInterval(timer); n = lines[i].length; out.textContent = lines[i]; next.classList.add('ready') }
  const say = () => {
    clearInterval(timer); n = 0; next.classList.remove('ready')
    if (still) return finish()
    timer = window.setInterval(() => { out.textContent = lines[i].slice(0, ++n); if (n >= lines[i].length) finish() }, 24)
  }
  next.onclick = () => { if (n < lines[i].length) finish(); else { i = (i + 1) % lines.length; say() } }
  say()
}
