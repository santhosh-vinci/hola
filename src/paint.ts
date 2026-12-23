export type Ctx = CanvasRenderingContext2D
// Pictures match the way the screen is turned, since one of them fills it.
export const TALL = innerHeight > innerWidth
export const W = TALL ? 480 : 640
export const H = TALL ? 640 : 480

/** One loaded bristle stroke, centred on x, y. */
export function dab(c: Ctx, x: number, y: number, angle: number, len: number, wide: number, r: number, g: number, b: number) {
  const dx = Math.cos(angle), dy = Math.sin(angle)
  const hairs = wide > 14 ? 5 : 3
  c.lineCap = 'round'
  c.lineWidth = (wide / hairs) * 1.7
  for (let i = 0; i < hairs; i++) {
    const o = ((i + 0.5) / hairs - 0.5) * wide
    const l = (len / 2) * (0.75 + Math.random() * 0.4)
    const s = (Math.random() - 0.5) * 20
    c.strokeStyle = `rgb(${(r + s) | 0},${(g + s) | 0},${(b + s) | 0})`
    const ox = x - dy * o, oy = y + dx * o, bend = (Math.random() - 0.5) * wide * 0.4
    c.beginPath()
    c.moveTo(ox - dx * l, oy - dy * l)
    c.quadraticCurveTo(ox - dy * bend, oy + dx * bend, ox + dx * l, oy + dy * l)
    c.stroke()
  }
}

const shape = (c: Ctx, fill: string | CanvasGradient, d: string) => { c.fillStyle = fill; c.fill(new Path2D(d)) }
const box = (c: Ctx, fill: string | CanvasGradient, x: number, y: number, w: number, h: number) => { c.fillStyle = fill; c.fillRect(x, y, w, h) }
const disc = (c: Ctx, fill: string | CanvasGradient, x: number, y: number, rx: number, ry = rx) => {
  c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill()
}
const fade = (c: Ctx, y0: number, y1: number, ...stops: string[]) => {
  const g = c.createLinearGradient(0, y0, 0, y1)
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s))
  return g
}

function pear(c: Ctx, x: number, y: number, s: number, [base, dark, light]: string[]) {
  const body = 'M0-120C26-122 34-92 38-62 42-34 78-14 78 34 78 78 44 100 0 100-44 100-78 78-78 34-78-14-42-34-38-62-34-92-26-122 0-120Z'
  c.save(); c.translate(x, y); c.scale(s, s)
  disc(c, '#7c2438', 62, 92, 112, 20)
  shape(c, base, body)
  c.save(); c.clip(new Path2D(body))
  disc(c, dark, 72, 40, 66, 120)
  disc(c, light, -34, 18, 24, 42); disc(c, light, -14, -78, 11, 24)
  c.restore()
  c.strokeStyle = '#4a2a20'; c.lineWidth = 9; c.lineCap = 'round'
  c.stroke(new Path2D('M0-116C2-136 10-146 20-154'))
  c.restore()
}

export type Study = { name: string; draw: (c: Ctx) => void; painted?: boolean }

export const studies: Study[] = [
  {
    name: 'Two pears',
    draw(c) {
      box(c, fade(c, 0, 330, '#f7a29a', '#ffd3a8'), 0, 0, 640, 330)
      shape(c, '#f47f6b', 'M430 0H640V330H520C500 220 480 100 430 0Z')
      box(c, fade(c, 310, 480, '#d8405a', '#b92c50'), 0, 310, 640, 170)
      shape(c, '#fff0dc', 'M0 372C160 340 300 420 420 392L520 480H0Z')
      shape(c, '#e9c7c9', 'M0 430C140 396 250 452 360 480H0Z')
      pear(c, 250, 290, 1.28, ['#f2c12e', '#c97c1d', '#fff0a0'])
      pear(c, 432, 316, 0.98, ['#a9bf3a', '#5c7f34', '#e8efa0'])
    },
  },
  {
    name: 'Night shift',
    draw(c) {
      box(c, fade(c, 0, 360, '#26206b', '#4a2f86'), 0, 0, 640, 480)
      box(c, '#c9b6e8', 60, 40, 232, 236)
      box(c, fade(c, 50, 266, '#101a52', '#3464a8'), 72, 52, 208, 212)
      disc(c, '#fff3c4', 214, 108, 30); disc(c, '#1c2f6d', 202, 100, 25)
      shape(c, '#0c143f', 'M72 264V206H104V178H142V220H176V190H206V232H246V204H280V264Z')
      box(c, '#c9b6e8', 171, 52, 10, 212)
      shape(c, '#8a5a96', 'M500 118L330 372H640V300Z')
      box(c, fade(c, 366, 480, '#c0623f', '#7d3345'), 0, 366, 640, 114)
      shape(c, '#ffb03b', 'M462 120L536 84L566 146L486 168Z')
      c.strokeStyle = '#ffb03b'; c.lineWidth = 11; c.stroke(new Path2D('M548 112L602 206L576 366')); disc(c, '#ffb03b', 576, 370, 46, 11)
      shape(c, '#e6e9f5', 'M222 222H424L432 366H214Z'); shape(c, '#58e0cf', 'M236 236H411L417 350H230Z')
      c.strokeStyle = '#17605f'; c.lineWidth = 9; c.stroke(new Path2D('M256 262H330M274 286H384M274 310H350M256 332H300'))
      shape(c, '#b7bfdc', 'M196 366H450L480 398H168Z')
      box(c, '#ef4f4a', 76, 320, 66, 78); c.strokeStyle = '#ef4f4a'; c.lineWidth = 13; c.stroke(new Path2D('M142 336C176 334 174 382 142 380'))
      box(c, '#a92f49', 120, 320, 22, 78); disc(c, '#3b1c26', 109, 321, 33, 9)
    },
  },
  {
    name: 'Low tide',
    draw(c) {
      box(c, fade(c, 0, 250, '#3b62c9', '#f28fa0', '#ffd27a'), 0, 0, 640, 252)
      disc(c, '#fff2b8', 408, 208, 44)
      shape(c, '#6f6bb4', 'M0 252V196C70 160 120 214 200 212 240 212 270 240 310 252Z')
      box(c, fade(c, 250, 400, '#ef9a86', '#2f7fa8', '#1d5b94'), 0, 250, 640, 150)
      c.strokeStyle = '#fff0b0'; c.lineWidth = 8; c.lineCap = 'round'
      c.stroke(new Path2D('M350 266H468M372 288H446M340 312H430M384 338H470'))
      shape(c, '#e8b878', 'M0 400C180 356 380 420 640 368V480H0Z'); shape(c, '#fff4dc', 'M0 392C180 348 380 412 640 360V374C380 426 180 364 0 408Z')
      shape(c, '#a8323e', 'M118 330C170 350 240 350 292 326L268 376H146Z'); shape(c, '#fff4e4', 'M204 322V168C250 214 268 268 272 312Z')
      shape(c, '#f5c9a8', 'M196 318V196C164 244 148 284 142 314Z'); box(c, '#4a2438', 197, 160, 7, 176)
    },
  },
]

/** The studies are composed at 640 × 480; on a tall screen this crops to the middle of them. */
export function study(c: Ctx, s: Study) {
  const k = Math.max(W / 640, H / 480)
  c.save(); c.translate((W - 640 * k) / 2, (H - 480 * k) / 2); c.scale(k, k)
  s.draw(c)
  c.restore()
}

/** Repaints a flat drawing with a few thousand strokes, big ones first. */
export function brushOver(c: Ctx) {
  const src = c.getImageData(0, 0, W, H).data
  const lum = (x: number, y: number) => {
    const k = ((Math.min(H - 1, Math.max(0, y)) | 0) * W + (Math.min(W - 1, Math.max(0, x)) | 0)) * 4
    return src[k] + src[k + 1] + src[k + 2]
  }
  for (const [n, size] of [[900, 22], [2600, 11], [5200, 6]]) {
    for (let i = 0; i < n; i++) {
      const x = Math.random() * W, y = Math.random() * H
      const gx = lum(x + 5, y) - lum(x - 5, y), gy = lum(x, y + 5) - lum(x, y - 5)
      const flat = Math.abs(gx) + Math.abs(gy) < 14
      if (size < 8 && flat && Math.random() < 0.7) continue
      const k = ((y | 0) * W + (x | 0)) * 4
      dab(c, x, y, flat ? 0.35 + Math.sin(x / 90) * 0.5 : Math.atan2(gx, -gy), size * 2, size, src[k], src[k + 1], src[k + 2])
    }
  }
}
