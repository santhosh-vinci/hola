/** Draws any canvas as coloured characters. Dark cells get light characters, bright cells get heavy ones. */
const RAMP = ' .,:;-~=+*ox%#@'

export function ascii(to: HTMLCanvasElement, from: CanvasImageSource, colour?: (x: number, y: number) => string, wobble?: (x: number, y: number) => number) {
  const w = to.clientWidth, h = to.clientHeight
  if (!w || !h) return
  const dpr = Math.min(2, devicePixelRatio || 1)
  if (to.width !== Math.round(w * dpr) || to.height !== Math.round(h * dpr)) { to.width = Math.round(w * dpr); to.height = Math.round(h * dpr) }
  const cw = Math.max(3.6, Math.min(8, w / 100)), ch = cw * 1.7, cols = Math.floor(w / cw), rows = Math.floor(h / ch)
  tiny.width = cols; tiny.height = rows
  const t = tiny.getContext('2d', { willReadFrequently: true })!
  t.imageSmoothingQuality = 'high'
  t.drawImage(from, 0, 0, cols, rows)
  const px = t.getImageData(0, 0, cols, rows).data, c = to.getContext('2d')!
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.clearRect(0, 0, w, h)
  c.font = `600 ${cw * 1.62}px "Spline Sans Mono Variable", monospace`
  c.textBaseline = 'top'
  // Pictures are stretched to the full range of characters; lettering already uses it.
  const lum = (k: number) => (px[k] * 0.3 + px[k + 1] * 0.59 + px[k + 2] * 0.11) / 255
  let lo = 0, hi = 1
  if (!wobble) { lo = 1; hi = 0; for (let k = 0; k < px.length; k += 4) { const l = lum(k); if (l < lo) lo = l; if (l > hi) hi = l } }
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const k = (y * cols + x) * 4, a = px[k + 3] / 255
    const v = Math.max(0, (lum(k) - lo) / (hi - lo || 1)) * a + (wobble && a > 0.15 ? wobble(x / cols, y / rows) : 0)
    const s = RAMP[Math.max(wobble ? 0 : 1, Math.min(RAMP.length - 1, Math.round(v ** (wobble ? 0.75 : 1.15) * (RAMP.length - 1) || 0)))]
    if (s === ' ') continue
    c.fillStyle = colour ? colour(x / cols, y / rows) : `rgb(${px[k] + 30},${px[k + 1] + 30},${px[k + 2] + 30})`
    c.fillText(s, x * cw, y * ch)
  }
}
const tiny = document.createElement('canvas')

/** My name, hand-lettered, turned into characters, with paint running through it. */
export function banner(el: HTMLCanvasElement, word: string, still: boolean) {
  const src = document.createElement('canvas'), c = src.getContext('2d')!
  const letter = () => {
    const font = '800 200px "Shantell Sans Variable", cursive'
    c.font = font
    const m = c.measureText(word)
    src.width = m.width + 24; src.height = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent + 16
    c.font = font; c.fillStyle = '#fff'
    c.fillText(word, 12, m.actualBoundingBoxAscent + 8)
    el.style.setProperty('--ar', String(src.width / src.height))
  }
  const paints = ['#ffcb3d', '#ff6d4d', '#ff9db4', '#fff', '#8f9bff']
  let mx = -9, my = -9, t = 0, seen = true
  const draw = () => ascii(el, src,
    (x, y) => paints[Math.floor((((x * 2.2 + Math.sin(y * 5 + t) * 0.16 - t * 0.22) % 5) + 5) % 5)],
    (x, y) => -0.22 + Math.sin(x * 26 + t * 2) * 0.14 - Math.max(0, 1 - Math.hypot((x - mx) * 5, y - my) / 0.55) * (0.5 + Math.random() * 0.4))
  el.onpointermove = (e) => { const r = el.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height; if (still) draw() }
  el.onpointerleave = () => { mx = my = -9; if (still) draw() }
  letter(); draw()
  void Promise.all([document.fonts.load('800 200px "Shantell Sans Variable"', word), document.fonts.load('600 12px "Spline Sans Mono Variable"')]).then(() => { letter(); draw() })
  const size = new ResizeObserver(draw)
  size.observe(el)
  if (still) return
  const watch = new IntersectionObserver(([e]) => (seen = e.isIntersecting))
  watch.observe(el)
  setInterval(() => { if (seen && !document.hidden) { t += 0.08; draw() } }, 80)
}
