import { niceDay } from './calendar'
import { me } from './me'
import { clamp, onScroll, still } from './scroll'

export type Picture = { src: string; small: string; w?: number; h?: number; title: string; note: string; day?: string; video?: string; loop?: string }
export type Section = { name: string; pictures: Picture[] }

// Written by scripts/drive.mjs during the deploy; absent on a machine without the Drive key.
const fromDrive = Object.values(import.meta.glob<Section[]>('./gallery.json', { eager: true, import: 'default' }))[0] ?? []
export const sections: Section[] = [
  ...(me.paintings.length ? [{ name: 'Paintings', pictures: me.paintings.map((p) => ({ ...p, small: p.src })) }] : []),
  ...fromDrive,
]
/** What the network may copy: the newest few from any section with "paint" in its name. */
export const paintings = sections.filter((s) => /paint/i.test(s.name)).flatMap((s) => s.pictures).filter((p) => !p.video).slice(0, 4)

type Hung = { b: HTMLElement; x: number; w: number }
export const everything = sections.flatMap((s) => s.pictures.map((p) => ({ ...p, alt: p.title || `${s.name}, untitled${p.video ? ' video' : ''}` })))

/** Opens one in the viewer, by its place in `everything`. */
export let openPicture = (_: number) => {}

/** Pictures pegged to one long wire. Scrolling pulls it past, and they swing. */
export function gallery() {
  if (!everything.length) return
  const $ = (id: string) => document.getElementById(id)!
  const room = $('gallery'), hang = $('hang'), wire = document.querySelector('#line path')!, stage = hang.parentElement!
  room.hidden = false
  let k = 0
  // Videos play a few silent seconds while they are on screen.
  const seen = new IntersectionObserver((es) => es.forEach(({ target, isIntersecting }) => {
    const v = target as HTMLVideoElement
    if (isIntersecting) v.play().catch(() => {}); else v.pause()
  }))
  for (const s of sections) {
    const h = document.createElement('h3')
    h.textContent = s.name[0].toUpperCase() + s.name.slice(1)
    hang.append(h)
    for (const p of s.pictures) {
      const i = k++, b = document.createElement('button'), pic = document.createElement(p.loop ? 'video' : 'img')
      if (pic instanceof HTMLVideoElement) {
        pic.muted = pic.loop = pic.playsInline = true; pic.preload = 'none'; pic.poster = p.small; pic.src = p.loop!
        b.className = 'film'; b.setAttribute('aria-label', `Play ${everything[i].alt}`)
        if (!still) seen.observe(pic)
      } else { pic.src = p.small; pic.alt = everything[i].alt }
      if (p.w && p.h) { pic.width = p.w; pic.height = p.h; b.style.setProperty('--ratio', String(p.w / p.h)) }
      b.append(pic)
      if (p.title) { const t = document.createElement('span'); t.textContent = p.title; b.append(t) }
      b.onclick = () => openPicture(i)
      hang.append(b)
    }
  }

  let hung: Hung[] = [], far = 0, w = 1, sag = 0, swing = 0, pull = 0
  const lay = () => {
    w = stage.clientWidth
    sag = Math.min(70, w * 0.05)
    hung = ([...hang.children] as HTMLElement[]).map((b) => ({ b, x: b.offsetLeft + b.offsetWidth / 2, w: b.offsetWidth }))
    far = Math.max(0, hang.scrollWidth - w)
    wire.setAttribute('d', `M0 2Q${w / 2} ${2 + sag * 2} ${w} 2`)
    if (!still) room.style.height = `${stage.clientHeight + far * 1.1}px`
  }
  new ResizeObserver(lay).observe(hang)
  lay()
  if (!still) {
    onScroll(room, (p, v, near) => {
      if (!near) return
      const x = clamp(p) * far
      pull += (v * 0.13 - swing) * 0.07; pull *= 0.9; swing += pull
      hang.style.transform = `translate3d(${-x}px,0,0)`
      hung.forEach((h, i) => {
        const u = clamp((h.x - x) / w)
        h.b.style.transform = `translateY(${4 * sag * u * (1 - u)}px) rotate(${(swing * (0.8 + (i % 3) * 0.2)).toFixed(2)}deg)`
      })
    })
    // Tabbing to a picture off to the side scrolls the page to where it is in view.
    hang.addEventListener('focusin', (e) => {
      const h = hung.find((o) => o.b === e.target)
      if (h && h.b.matches(':focus-visible')) scrollTo({ top: room.getBoundingClientRect().top + scrollY + clamp((h.x - w / 2) / Math.max(1, far)) * (room.offsetHeight - innerHeight) })
    })
  }

  const box = $('viewer') as HTMLDialogElement, img = $('viewed') as HTMLImageElement, film = $('played') as HTMLVideoElement
  const stop = () => { film.pause(); film.removeAttribute('src'); film.load() }
  let at = 0
  function look(i: number) {
    at = (i + everything.length) % everything.length
    const p = everything[at]
    img.hidden = !!p.video; film.hidden = !p.video
    if (p.video) { film.poster = p.src; film.src = p.video; film.setAttribute('aria-label', p.alt); film.play().catch(() => {}) }
    else { if (film.src) stop(); img.src = p.src; img.alt = p.alt }
    $('viewed-title').textContent = p.title
    $('viewed-note').textContent = p.note
    $('viewed-count').textContent = `${p.day ? `${niceDay(p.day)}, ` : ''}${at + 1} of ${everything.length}`
    $('earlier').hidden = $('later').hidden = everything.length < 2
  }
  openPicture = (i) => { box.showModal(); look(i) }
  box.onclose = () => { if (film.src) stop() }
  $('earlier').onclick = () => look(at - 1)
  $('later').onclick = () => look(at + 1)
  $('shut').onclick = () => box.close()
  box.onclick = (e) => { if (e.target === box) box.close() }
  // Inside the video the arrows move through the video.
  box.onkeydown = (e) => { if (e.target === film) return; if (e.key === 'ArrowLeft') look(at - 1); else if (e.key === 'ArrowRight') look(at + 1) }
}
