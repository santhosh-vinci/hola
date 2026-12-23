import { clamp, onFrame, still } from './scroll'

/** What is really after me. The first one is always first. */
const PROBLEMS = [
  'deadline', 'loss: NaN', 'one small change', 'CUDA out of memory', 'art block', 'works on my machine', 'final_v7_really_final', 'the GPU bill',
  'drawing hands', 'can AI just do it?', 'unwashed brushes', 'the demo is today', 'overfitting', 'make the logo bigger', 'prod is down', 'wet paint',
  'just fine-tune it', 'hallucinations', 'a blank canvas', 'Friday deploy', 'was that the paint water?', 'who changed the prompt?',
]

const BODY = [
  '..........######....', '.........########...', '.........##o######..', '.........#########..', '...y.....#########..', '..y#y....#####......',
  '..##.y..#########...', '#.###.y.######......', '##.###.y######......', '##..####y######.....', '.##.##########.#....', '.##############.....',
  '..#############.....', '...###########......', '....#########.......', '.....#######........',
]
const LEGS = [['.....##..##.........', '.....##..##.........', '.....##..##.........', '.....###.###........'], ['.....##...##........', '.....###...#........', '......##............', '......###...........'], ['......##.##.........', '......#..###........', '.........##.........', '.........###........']]
const GAP = 50
type Hop = { at: number; long: number } | null

/** A small dinosaur that chases me along the line. Tap it and a problem comes running up behind us both; we jump. */
export function chase() {
  const me = document.getElementById('walker')!, nav = me.parentElement!, dino = document.createElement('button'), cv = document.createElement('canvas'), said = document.createElement('span')
  dino.id = 'dino'; dino.setAttribute('aria-label', 'A small dinosaur. Tap to see what is chasing me')
  cv.width = 20; cv.height = 20
  dino.append(cv); said.className = 'sr'; said.setAttribute('role', 'status')
  nav.append(dino, said)
  const c = cv.getContext('2d')!
  const queue = [...PROBLEMS.slice(1)].sort(() => Math.random() - 0.5)
  queue.unshift(PROBLEMS[0])
  let next = 0, way = 1, x = -80, ran = 0, bite = 0, drawn = '', time = 0
  let hop: Hop = null, skip: Hop = null, own = 30
  type Runner = { el: HTMLElement; x: number; w: number; way: number; over: boolean; passed: boolean; until: number }
  let out: Runner[] = []

  const draw = (legs: number, left: boolean, open: boolean) => {
    const ink = getComputedStyle(nav).color, key = `${legs}${left}${open}${ink}`
    if (key === drawn) return
    drawn = key
    c.setTransform(left ? -1 : 1, 0, 0, 1, left ? 20 : 0, 0)
    c.clearRect(0, 0, 20, 20)
    ;[...BODY, ...LEGS[legs]].forEach((r, j) => [...r].forEach((k, i) => {
      if (k === '.' || k === 'o' || (open && j === 5 && i > 12)) return
      c.fillStyle = k === 'y' ? '#ffc21a' : ink
      c.fillRect(i, j + (open && j === 6 && i > 12 ? 1 : 0), 1, 1)
    }))
  }
  const send = (asked: boolean) => {
    const el = document.createElement('b'), text = queue[next++ % queue.length], mine = me.offsetLeft + 16
    el.className = 'problem'; el.textContent = text; el.ariaHidden = 'true'
    if (asked) said.textContent = text
    bite = time + 0.5; own = time + 45
    nav.append(el)
    const w = el.offsetWidth, dir = x + 20 < mine ? 1 : -1
    if (still || out.length > 3) { out.forEach((o) => o.el.remove()); out = [] }
    out.push({ el, w, way: dir, over: false, passed: false, until: time + 3.5, x: still ? clamp(x, 4, innerWidth - w - 4) : dir > 0 ? Math.max(-w, x - 320 - w) : Math.min(innerWidth, x + 360) })
    if (still) { el.style.transform = `translateX(${out[0].x}px)`; el.style.bottom = 'calc(100% + 60px)' }
  }
  dino.onclick = me.onclick = () => send(true)
  const lift = (h: Hop, t: number, high: number) => (h ? -high * Math.min(1, Math.max(0, Math.sin(((t - h.at) / h.long) * Math.PI)) * 1.7) : 0)

  onFrame((_, v, t) => {
    const dt = Math.min(0.05, t - time), mine = me.offsetLeft
    time = t
    if (Math.abs(v) > 0.6) way = Math.sign(v)
    // It keeps its distance behind me, whichever way I am going.
    const to = way > 0 ? mine - GAP : mine + 32 + GAP - 40, before = x
    x = still ? to : x + clamp((to - x) * 0.07, -560 * dt, 560 * dt)
    const speed = Math.abs(x - before), centre = mine + 16
    ran += speed * 0.06
    const running = speed > 0.25
    if (skip && t > skip.at + skip.long) skip = null
    dino.style.transform = `translate(${x.toFixed(1)}px,${lift(skip, t, 34).toFixed(1)}px)`
    draw(running ? 1 + (Math.floor(ran) % 2) : 0, Math.abs(x + 20 - centre) < 8 ? way < 0 : x + 20 > centre, t < bite || (running && Math.floor(ran / 3) % 2 === 0))

    if (still) { out = out.filter((o) => { if (t < o.until) return true; o.el.remove(); return false }); return }
    if (t > own && !document.hidden) send(false) // now and then one comes by itself
    // Running back the other way means going over it.
    if (!hop && running && Math.abs(x + 20 - centre) < 40 && Math.sign(x + 20 - centre) === way) hop = { at: t, long: 0.55 }
    out = out.filter((o) => {
      const pace = o.over ? 420 : 230
      o.x += o.way * pace * dt
      const front = o.way > 0 ? centre - 16 - (o.x + o.w) : o.x - (centre + 16)
      const tail = o.way > 0 ? x - (o.x + o.w) : o.x - (x + 40)
      if (!o.passed && tail < 22) { o.passed = true; skip = { at: t, long: (o.w + 40 + 60) / 300 } }
      if (!o.over && front < 22) { o.over = true; hop = { at: t, long: (o.w + 32 + 60) / 420 } }
      o.el.style.transform = `translate(${o.x.toFixed(1)}px,${(-Math.abs(Math.sin(t * 13)) * 4).toFixed(1)}px)`
      if (o.x < innerWidth + 20 && o.x + o.w > -20) return true
      o.el.remove(); return false
    })
    if (hop) {
      me.style.translate = `0 ${lift(hop, t, 46).toFixed(1)}px`
      if (t > hop.at + hop.long) { hop = null; me.style.translate = '' }
    }
  })
}
