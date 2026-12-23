/** Dry-brush strokes as SVG: many thin bristles following one line, each running out of paint on its own. */
type P = [number, number]

function bristles(line: P[], wide: number, colour: string, hairs = Math.round(wide / 3.2)) {
  let out = ''
  for (let i = 0; i < hairs; i++) {
    const o = ((i + 0.5) / hairs - 0.5) * wide, edge = Math.abs(o) / (wide / 2)
    const from = Math.floor(Math.random() ** 2 * line.length * 0.07), to = line.length - Math.floor(Math.random() ** 1.6 * line.length * (0.1 + edge * 0.22))
    const pts = line.slice(from, to).map(([x, y], k, a): P => {
      const [px, py] = a[Math.max(0, k - 1)], [nx, ny] = a[Math.min(a.length - 1, k + 1)], l = Math.hypot(nx - px, ny - py) || 1
      const w = o + Math.sin(k / 7 + i) * 1.2
      return [x - ((ny - py) / l) * w, y + ((nx - px) / l) * w]
    })
    if (pts.length < 2) continue
    // Loaded in the middle, streaky at the edges and towards the end.
    const dry = Math.random() < 0.25 + edge * 0.3 ? ` stroke-dasharray="${200 + Math.random() * 500} ${6 + Math.random() * 40}"` : ''
    out += `<path d="M${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}" style="stroke:${colour}" stroke-width="${(2.4 + Math.random() * 2.6).toFixed(1)}"${dry}/>`
  }
  return out
}

const curve = (n: number, f: (t: number) => P) => Array.from({ length: n + 1 }, (_, i) => f(i / n))
const NS = 'http://www.w3.org/2000/svg'

export function brushwork() {
  // One big gesture behind the two canvases.
  document.getElementById('sweep')!.innerHTML =
    bristles(curve(70, (t) => [-60 + t * 1560, 640 - Math.sin(t * 5.4) * 190 - t * 190]), 210, 'color-mix(in srgb, var(--blue) 80%, #ff9db4)', 80) +
    bristles(curve(60, (t) => [1460 - t * 800, 40 + Math.sin(t * 3.4) * 90]), 90, 'color-mix(in srgb, var(--blue) 72%, #14164a)', 34)

  // Wet paint running down from the bar at the top.
  let d = 'M0 0H1200V8', x = 1200
  for (const h of [34, 90, 18, 52, 130, 26, 70, 40, 108, 20, 60, 84, 30, 116, 44, 22, 76, 36, 58, 24]) {
    d += `C${x - 8} 8 ${x - 6} 14 ${x - 6} 22V${h}C${x - 6} ${h + 16} ${x - 24} ${h + 16} ${x - 24} ${h}V22C${x - 24} 14 ${x - 28} 8 ${x - 60} 8`
    x -= 60
  }
  document.getElementById('drips')!.setAttribute('d', d + 'Z')

  document.querySelectorAll('main h2:not(.sr)').forEach((h, i) => {
    const svg = document.createElementNS(NS, 'svg')
    svg.setAttribute('class', 'under'); svg.setAttribute('viewBox', '0 0 300 20'); svg.setAttribute('aria-hidden', 'true')
    const colour = h.closest('.yellow') ? 'var(--paper)' : h.closest('.rose') ? 'var(--red)' : 'var(--yellow)'
    svg.innerHTML = bristles(curve(30, (t) => [4 + t * 290, 10 + Math.sin(t * 4 + i) * 4]), 13, colour, 7)
    h.append(svg)
  })
}
