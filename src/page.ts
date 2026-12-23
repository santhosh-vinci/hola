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
  // As wide as the page, whatever the letters measure.
  const fit = () => { name.style.fontSize = '100px'; const w = letters.reduce((a, l) => a + l.s.offsetWidth, 0); name.style.fontSize = `${Math.min((100 * (stage.clientWidth * 0.94)) / w, stage.clientHeight * 0.62)}px` }
  fit(); void document.fonts.load('800 100px "Handjet Variable"', 'Santhosh').then(fit)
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
    const [top, side, bottom] = tall ? [35, 13, 20] : [57, 34, 7]
    frame.style.clipPath = `inset(${mix(top, 0, open)}% ${mix(side, 0, open)}% ${mix(bottom, 0, open)}%)`
    frame.style.setProperty('--zoom', String(mix(0.72, 1, open)))
    // Until it opens, the picture sits small and whole-ish behind its window.
    frame.style.setProperty('--drop', `${mix(tall ? 7 : 25, 0, open)}%`)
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
  if (still) return
  onFrame(() => {
    const r = p.getBoundingClientRect()
    if (r.bottom < 0 || r.top > innerHeight) return
    const done = clamp((innerHeight * 0.86 - r.top) / (r.height + innerHeight * 0.32)) * (words.length + 3)
    words.forEach((s, i) => { s.style.opacity = String(0.13 + 0.87 * clamp((done - i) / 3)) })
  })
}

/** Notes in mirror writing. Each turns round as it reaches the middle of the screen. */
export function notebook() {
  const box = $('notes')
  for (const n of me.notes) { const p = document.createElement('p'); p.textContent = n; if (still) p.className = 'read'; box.append(p) }
  if (still) return
  const seen = new IntersectionObserver((all) => all.forEach((e) => e.target.classList.toggle('read', e.isIntersecting)), { rootMargin: '-22% 0px -34% 0px' })
  for (const p of box.children) seen.observe(p)
}

/** The thin line at the foot of the page. I walk along it as you read; its stops are the menu. */
export function walker(stops: [string, string][]) {
  const el = $('walker') as HTMLCanvasElement, c = el.getContext('2d')!, box = $('stops')
  const links = stops.map(([id, label]) => { const a = document.createElement('a'); a.href = `#${id}`; a.textContent = label; box.append(a); return { a, el: $(id) } })
  const place = () => { const all = document.documentElement.scrollHeight - innerHeight; for (const l of links) l.a.style.left = `${clamp((l.el.getBoundingClientRect().top + scrollY) / all) * 100}%` }
  new ResizeObserver(place).observe(document.body)
  let left = false, stride = 0, shown = '', here: Element | null = null
  onFrame((page, v, t) => {
    if (Math.abs(v) > 0.4) { left = v < 0; stride += Math.abs(v) * 0.02 }
    const walking = Math.abs(v) > 0.4, step = Math.floor(stride) % 2, blink = !still && t % 3.7 < 0.13, bob = walking ? step : !still && Math.sin(t * 2.4) > 0.6 ? 1 : 0
    el.style.setProperty('--at', String(page))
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
  document.querySelectorAll('#sketches h2,#wall figure,#records>*,#recent li,#notebook h2,#terminal>*').forEach((e) => { e.classList.add('arrives'); seen.observe(e) })
}
