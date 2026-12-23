import { attention } from './attention'
import type { Easel } from './easel'
import { me } from './me'
import { clamp, ease, mix, onFrame, onScroll, still } from './scroll'
import { HERO, hero } from './sprites'
import { wires } from './wires'

const $ = (id: string) => document.getElementById(id)!

/** The opening: my name, the wires, and a window onto the painting that widens to fill the screen. */
export function opening(art: Easel) {
  const section = $('easel'), stage = section.querySelector<HTMLElement>('.stage')!, name = $('name'), frame = $('frame'), caption = $('caption')
  const letters = [...'Santhosh'].map((ch, i) => {
    const s = document.createElement('span')
    s.textContent = ch; s.ariaHidden = 'true'
    s.style.setProperty('--i', String(i))
    name.append(s)
    return { s, near: 0 }
  })
  const family = document.createElement('div')
  family.append(...[...'Ramasubramanian'].map((ch, i) => { const s = document.createElement('span'); s.textContent = ch; s.ariaHidden = 'true'; s.style.setProperty('--i', String(8 + i * 0.6)); return s }))
  name.append(family)
  // As wide as the page, whatever the letters measure. The family name lines up with the edges of the first.
  const wide = (of: Iterable<HTMLElement>) => [...of].reduce((a, s) => a + s.offsetWidth, 0)
  const fit = () => {
    const w = stage.clientWidth, h = stage.clientHeight, all = [...family.children] as HTMLElement[]
    name.style.fontSize = family.style.fontSize = '100px'
    const one = wide(letters.map((l) => l.s)), two = wide(all), size = Math.min((94 * w) / one, h * (w > h ? 0.52 : 0.62))
    name.style.fontSize = `${size}px`
    const room = (size * one) / 100
    family.style.fontSize = `${Math.min((100 * room) / two, h * (w > h ? 0.15 : 0.2))}px`
    family.style.width = `${room}px`
  }
  fit(); void document.fonts.load('800 100px "Handjet Variable"', 'Santhosh Ramubin').then(fit)
  addEventListener('resize', fit)

  const fly = wires(stage)
  let mx = -9999, my = 0, cut = 0.5, at = 0.5
  stage.addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; if (e.pointerType === 'mouse' && !art.armed()) cut = clamp(e.clientX / innerWidth, 0.02, 0.98) })
  stage.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && !art.armed() && !(e.target as Element).closest('#caption')) cut = clamp(e.clientX / innerWidth, 0.02, 0.98) })
  if (still) { frame.style.setProperty('--cut', '50%'); art.watch(true); requestAnimationFrame(function once(ms) { fly(ms / 1000, 0) }); setTimeout(() => fly(1, 0), 300); return }

  let time = 0
  onFrame((_, __, t) => { time = t })
  onScroll(section, (p, _, near) => {
    art.watch(near)
    if (!near) return
    const open = ease(clamp(p / 0.55)), tall = innerHeight > innerWidth
    const [top, side, bottom] = tall ? [38, 13, 20] : [66, 34, 7]
    frame.style.clipPath = `inset(${mix(top, 0, open)}% ${mix(side, 0, open)}% ${mix(bottom, 0, open)}%)`
    frame.style.setProperty('--zoom', String(mix(0.72, 1, open)))
    // Until it opens, the picture sits small and whole-ish behind its window.
    frame.style.setProperty('--drop', `${mix(tall ? 8 : 29, 0, open)}%`)
    if (art.armed()) cut = 0.5
    at += (cut - at) * 0.13
    frame.style.setProperty('--cut', `${ease(clamp((p - 0.55) / 0.2)) * at * 100}%`)
    name.style.transform = `translateY(${-open * 70}%)`
    name.style.opacity = String(1 - clamp(open * 1.6))
    stage.style.setProperty('--gone', String(clamp(open * 3)))
    const on = p > 0.68
    caption.classList.toggle('on', on); caption.inert = !on
    if (open < 0.6) for (const l of letters) {
      const r = l.s.getBoundingClientRect(), d = Math.hypot(mx - (r.left + r.width / 2), (my - (r.top + r.height / 2)) * 0.8)
      const to = clamp(1 - d / (innerWidth * 0.2))
      if (Math.abs(to - l.near) > 0.004) { l.near += (to - l.near) * 0.12; l.s.style.fontVariationSettings = `'ELGR' ${(1 + l.near * 0.7).toFixed(2)},'ELSH' ${(2 + l.near * 12).toFixed(1)}` }
    }
    fly(time, clamp(open * 2.2))
  })
}

/** What I do, inked in word by word. */
export function statement() {
  const p = $('statement'), words = p.textContent!.split(' ').map((w) => { const s = document.createElement('span'); s.textContent = w; return s })
  p.replaceChildren(...words.flatMap((s) => [s, ' ']))
  const lean = attention(p, words)
  if (still) return
  onFrame(() => {
    const r = p.getBoundingClientRect()
    if (r.bottom < 0 || r.top > innerHeight) return
    const done = clamp((innerHeight * 0.86 - r.top) / (r.height + innerHeight * 0.32)) * (words.length + 3)
    words.forEach((s, i) => { s.style.setProperty('--ink-in', String(0.13 + 0.87 * clamp((done - i) / 3))) })
    if (done >= words.length + 3) lean()
  })
}

/** The Mona Lisa at a mirror. Sliding across walks her into it, so she can be made perfectly symmetrical. */
function mona() {
  const el = $('mona') as HTMLCanvasElement, c = el.getContext('2d')!, W = el.width / 2, H = el.height
  const img = new Image(), tiny = document.createElement('canvas'), t = tiny.getContext('2d')!
  let in_ = W, to = W, sharp = still ? 1 : 0, seen = still, shown = ''
  c.imageSmoothingEnabled = false
  const draw = (blink: boolean) => {
    const n = Math.round(in_), grain = sharp >= 1 ? W : Math.max(4, Math.round(W * sharp ** 2)), key = `${n} ${grain} ${blink}`
    if (key === shown || !img.naturalWidth) return
    shown = key
    tiny.width = grain; tiny.height = Math.round((grain * H) / W)
    t.imageSmoothingEnabled = grain < W
    c.clearRect(0, 0, W * 2, H)
    const half = (shut: boolean) => {
      t.drawImage(img, 0, 0, tiny.width, tiny.height)
      // Closed eyes are the row of cheek below them, pulled up.
      if (shut && grain === W) for (const [x, y, w] of EYES) t.drawImage(img, x, y + 3, w, 1, x, y, w, 2)
      c.drawImage(tiny, 0, 0, (n / W) * grain, tiny.height, W - n, 0, n, H)
    }
    half(false)
    c.save(); c.translate(W * 2, 0); c.scale(-1, 1); half(blink); c.restore()
  }
  img.onload = () => { shown = ''; draw(false) }
  img.src = './mona.png'
  if (still) return
  const slide = (e: PointerEvent) => { const r = el.getBoundingClientRect(); to = W * mix(0.3, 1, clamp(Math.abs((e.clientX - r.left) / r.width - 0.5) * 2)) }
  el.addEventListener('pointermove', slide)
  el.addEventListener('pointerdown', slide)
  el.addEventListener('pointerleave', () => { to = W })
  new IntersectionObserver((all, o) => { if (all.some((e) => e.isIntersecting)) { seen = true; o.disconnect() } }, { threshold: 0.35 }).observe(el)
  onFrame((_, __, time) => {
    if (!seen) return
    sharp = Math.min(1, sharp + 0.011)
    in_ += (to - in_) * 0.1
    draw(time % 5.3 < 0.16) // only the one in the mirror blinks
  })
}
const EYES = [[27, 22, 5], [36, 22, 8]] as const

/** The mirror, and one note at a time beside it. */
export function notebook() {
  mona()
  const box = $('notes'), next = $('next-note')
  const notes = me.notes.map((n) => { const p = document.createElement('p'); p.textContent = n; box.append(p); return p })
  let at = 0
  const show = () => { notes.forEach((p, i) => { p.ariaHidden = String(i !== at); p.classList.toggle('open', i === at) }); $('which').textContent = `${at + 1} of ${notes.length}` }
  show()
  next.hidden = notes.length < 2
  next.onclick = () => { at = (at + 1) % notes.length; show() }
}

/** The thin line at the foot of the page. I walk along it as you read; its stops are the menu. */
export function walker(stops: [string, string][]) {
  const el = $('walker') as HTMLCanvasElement, c = el.getContext('2d')!, box = $('stops')
  const links = stops.map(([id, label]) => { const a = document.createElement('a'); a.href = `#${id}`; a.textContent = label; box.append(a); return { a, el: $(id) } })
  // Marks are evenly spaced whatever the sections' lengths, and the walk between two marks is stretched to fit.
  const last = links.length - 1
  let tops: number[] = [], all = 1
  links.forEach((l, i) => { l.a.style.left = `${(i / last) * 100}%` })
  const place = () => { all = Math.max(1, document.documentElement.scrollHeight - innerHeight); tops = links.map((l, i) => (i === last ? all : Math.min(all, l.el.getBoundingClientRect().top + scrollY))) }
  const along = (y: number) => { let i = 0; while (i < last - 1 && y >= tops[i + 1]) i++; return clamp((i + clamp((y - tops[i]) / Math.max(1, tops[i + 1] - tops[i]))) / last) }
  place()
  new ResizeObserver(place).observe(document.body)
  let left = false, stride = 0, shown = '', here: Element | null = null
  onFrame((page, v, t) => {
    if (Math.abs(v) > 0.4) { left = v < 0; stride += Math.abs(v) * 0.02 }
    const walking = Math.abs(v) > 0.4, step = Math.floor(stride) % 2, blink = !still && t % 3.7 < 0.13, bob = walking ? step : !still && Math.sin(t * 2.4) > 0.6 ? 1 : 0
    el.style.setProperty('--at', String(along(page * all)))
    const key = `${left}${walking}${step}${blink}${bob}`
    if (key !== shown) {
      shown = key
      c.clearRect(0, 0, 16, 27)
      hero.forEach((row, j) => [...row].forEach((k, i) => { if (k !== '.') { c.fillStyle = HERO[blink && k === 'w' && j === 8 ? 's' : k]; c.fillRect(left ? 15 - i : i, j + bob, 1, 1) } }))
      ;[0, 5].forEach((o, i) => { const up = walking && step === i ? 2 : 0; c.fillStyle = '#2b2f55'; c.fillRect((left ? 4 : 3) + o, 20 + bob, 4, 6 - bob - up); c.fillStyle = '#ff6d4d'; c.fillRect((left ? 3 : 3) + o, 25 - up, 5, 2) })
    }
    const mid = innerHeight * 0.55
    let now: Element | null = null
    for (const l of links) if (l.el.getBoundingClientRect().top <= mid) now = l.a
    if (now !== here) { here?.removeAttribute('aria-current'); now?.setAttribute('aria-current', 'true'); here = now }
  })
  // The page's light changes with the section in the middle of the screen: day, blue hour, night.
  const tones = [...document.querySelectorAll<HTMLElement>('main>section:not([hidden])')]
  onFrame(() => {
    const mid = innerHeight * 0.55
    const s = tones.filter((x) => x.getBoundingClientRect().top <= mid).pop()
    if (s && document.body.dataset.tone !== s.dataset.tone) document.body.dataset.tone = s.dataset.tone
  })
}

/** Headings and drawings that arrive once, when first seen. */
export function arrivals() {
  const seen = new IntersectionObserver((all) => all.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('here'); seen.unobserve(e.target) } }), { rootMargin: '0px 0px -12% 0px' })
  document.querySelectorAll('#sketches h2,#work h2,#stack,#tools-strip,#projects li>div:first-child,#wall figure,#records>*,#recent li,#notebook h2,#terminal>*:not(#end)').forEach((e) => { e.classList.add('arrives'); seen.observe(e) })
}
