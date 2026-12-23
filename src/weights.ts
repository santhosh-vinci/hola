import type { Easel } from './easel'
import { onFrame, still } from './scroll'

/** Every weight in the network as one square, live: blue below zero, yellow above, brighter the further from it. */
export function weights(art: Easel) {
  const el = document.getElementById('weights') as HTMLCanvasElement, end = document.getElementById('end')!, c = el.getContext('2d')!
  const words = end.textContent!, total = art.weights().reduce((n, l) => n + l.length, 0)
  let rows = 0, cols = 0, image: ImageData, seen = false, last = -1
  const size = () => {
    const r = innerWidth < 760 ? 30 : 12
    if (r === rows) return
    rows = r; cols = Math.ceil(total / rows); last = -1
    el.width = cols; el.height = rows; image = c.createImageData(cols, rows)
  }
  const draw = () => {
    let i = 0
    for (const layer of art.weights()) {
      let mean = 0
      for (const w of layer) mean += Math.abs(w)
      mean = mean / layer.length || 1
      for (const w of layer) {
        const k = (((i % rows) * cols) + Math.floor(i / rows)) * 4, a = Math.min(1, Math.abs(w) / mean / 2.6), d = image.data
        const [r, g, b] = w < 0 ? [92, 110, 255] : [255, 203, 61]
        d[k] = 24 + (r - 24) * a; d[k + 1] = 27 + (g - 27) * a; d[k + 2] = 44 + (b - 44) * a; d[k + 3] = 255
        i++
      }
    }
    c.putImageData(image, 0, 0)
  }
  size(); draw()
  addEventListener('resize', () => { size(); draw() })
  const point = (e: PointerEvent) => {
    const r = el.getBoundingClientRect(), x = Math.floor(((e.clientX - r.left) / r.width) * cols), y = Math.floor(((e.clientY - r.top) / r.height) * rows)
    let i = x * rows + y, n = i
    for (const l of art.weights()) { if (i < l.length) { end.textContent = `Weight ${(n + 1).toLocaleString('en')} is ${l[i].toFixed(3).replace('-', '−')}.`; return } i -= l.length }
  }
  el.addEventListener('pointermove', point)
  el.addEventListener('pointerdown', point)
  el.addEventListener('pointerleave', () => { end.textContent = words })
  // While it is on screen the network carries on learning, so the squares are seen to change.
  new IntersectionObserver((all) => { seen = all[all.length - 1].isIntersecting; art.watch(seen, 'weights'); if (seen) draw() }).observe(el)
  if (!still) onFrame((_, __, t) => { const n = Math.floor(t * 12); if (seen && n !== last) { last = n; draw() } })
}
