import { me } from './me'

export type Picture = { src: string; small: string; w?: number; h?: number; title: string; note: string }
export type Section = { name: string; pictures: Picture[] }

// Written by scripts/drive.mjs during the deploy; absent on a machine without the Drive key.
const fromDrive = Object.values(import.meta.glob<Section[]>('./gallery.json', { eager: true, import: 'default' }))[0] ?? []
export const sections: Section[] = [
  ...(me.paintings.length ? [{ name: 'Paintings', pictures: me.paintings.map((p) => ({ ...p, small: p.src })) }] : []),
  ...fromDrive,
]
/** What the network may copy: the newest few from any section with "paint" in its name. */
export const paintings = sections.filter((s) => /paint/i.test(s.name)).flatMap((s) => s.pictures).slice(0, 4)

export function gallery() {
  if (!sections.length) return
  const $ = (id: string) => document.getElementById(id)!
  const tabs = $('tabs'), hang = $('hang'), box = $('viewer') as HTMLDialogElement, img = $('viewed') as HTMLImageElement
  let now = 0, at = 0
  const name = (p: Picture) => p.title || `${sections[now].name}, untitled`

  function show(i: number) {
    now = i
    ;[...tabs.children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)))
    hang.replaceChildren(...sections[i].pictures.map((p, k) => {
      const b = document.createElement('button'), pic = document.createElement('img')
      pic.src = p.small; pic.alt = name(p); pic.loading = 'lazy'
      if (p.w && p.h) { pic.width = p.w; pic.height = p.h }
      b.append(pic)
      if (p.title) { const s = document.createElement('span'); s.textContent = p.title; b.append(s) }
      b.style.animationDelay = `${Math.min(k, 12) * 0.05}s`
      b.onclick = () => { look(k); box.showModal() }
      return b
    }))
  }
  function look(k: number) {
    const all = sections[now].pictures
    at = (k + all.length) % all.length
    const p = all[at]
    img.src = p.src; img.alt = name(p)
    $('viewed-title').textContent = p.title
    $('viewed-note').textContent = p.note
    $('viewed-count').textContent = `${at + 1} of ${all.length}`
    $('earlier').hidden = $('later').hidden = all.length < 2
  }
  sections.forEach((s, i) => {
    const b = document.createElement('button')
    b.textContent = `${s.name} ${s.pictures.length}`
    b.onclick = () => show(i)
    tabs.append(b)
  })
  $('earlier').onclick = () => look(at - 1)
  $('later').onclick = () => look(at + 1)
  $('shut').onclick = () => box.close()
  box.onclick = (e) => { if (e.target === box) box.close() }
  box.onkeydown = (e) => {
    if (e.key === 'ArrowLeft') look(at - 1)
    else if (e.key === 'ArrowRight') look(at + 1)
    // Esc closes the picture, not the room.
    else if (e.key === 'Escape') e.stopPropagation()
  }
  addEventListener('hashchange', () => box.close())
  show(0)
}
