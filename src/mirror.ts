import { me } from './me'

/** Notes written backwards, word by word, with a round glass that shows them the right way. */
export function mirror() {
  const page = document.getElementById('page')!, back = document.getElementById('back')!, front = document.getElementById('front')!
  const ring = document.getElementById('ring')!, flip = document.getElementById('flip')!
  for (const note of me.notes) {
    const a = document.createElement('p'), b = document.createElement('p')
    note.split(' ').forEach((w) => {
      for (const p of [a, b]) { const s = document.createElement('span'); s.textContent = w; p.append(s, ' ') }
    })
    back.append(a); front.append(b)
  }
  const place = (x: number, y: number) => { page.style.setProperty('--x', `${x}px`); page.style.setProperty('--y', `${y}px`) }
  const rest = () => place(page.clientWidth * 0.3, Math.min(150, page.clientHeight * 0.25))
  rest()
  const size = new ResizeObserver(rest)
  size.observe(page)
  const move = (e: PointerEvent) => { const r = page.getBoundingClientRect(); place(e.clientX - r.left, e.clientY - r.top) }
  page.onpointermove = (e) => { if (e.pointerType === 'mouse' || ring.hasPointerCapture(e.pointerId)) move(e) }
  // A finger drags the glass itself, so the page still scrolls everywhere else.
  ring.onpointerdown = (e) => ring.setPointerCapture(e.pointerId)
  flip.onclick = () => {
    const on = page.classList.toggle('plain')
    flip.setAttribute('aria-pressed', String(on))
    flip.textContent = on ? 'Write it backwards again' : 'Just let me read it'
  }
}
