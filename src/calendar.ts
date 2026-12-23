/** A year of small squares, one per day, like the one on GitHub. */
const DAY = 864e5, SVG = 'http://www.w3.org/2000/svg'
const iso = (t: number) => new Date(t).toISOString().slice(0, 10)
export const niceDay = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
/** The visitor's own today, as a UTC midnight so that day arithmetic is safe. */
export const today = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) }

type Plan = {
  label: string
  /** Fills for a day, side by side when there are several; empty for a day with nothing. */
  fills: (day: string) => string[]
  say: (day: string) => string
  /** Where the words go while a square is pointed at, and what stands there otherwise. */
  out: HTMLElement
  pick?: (day: string) => void
}

/** A square's fill for a count: four steps of ink, the darkest for the busiest day. */
export const ink = (n: number, most: number) => `color-mix(in srgb,var(--ink) ${28 + Math.ceil((n / most) * 4) * 18}%,var(--paper))`
export const plural = (n: number, one: string) => `${n.toLocaleString('en')} ${one}${n === 1 ? '' : 's'}`

/** Draws from one day to another, both UTC midnights. */
export function calendar(into: Element, from: number, to: number, plan: Plan) {
  const start = from - new Date(from).getUTCDay() * DAY, weeks = Math.floor((to - start) / DAY / 7) + 1
  const svg = document.createElementNS(SVG, 'svg')
  svg.setAttribute('viewBox', `0 0 ${weeks * 10 - 2} 68`); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', plan.label)
  svg.classList.add('days')
  for (let w = 0; w < weeks; w++) {
    const g = document.createElementNS(SVG, 'g')
    g.style.setProperty('--w', String(w))
    for (let d = 0; d < 7; d++) {
      const t = start + (w * 7 + d) * DAY
      if (t < from || t > to) continue
      const day = iso(t), fills = plan.fills(day)
      ;(fills.length ? fills : ['']).forEach((f, i, all) => {
        const r = document.createElementNS(SVG, 'rect')
        r.setAttribute('x', String(w * 10 + (8 / all.length) * i)); r.setAttribute('y', String(d * 10)); r.setAttribute('width', String(8 / all.length)); r.setAttribute('height', '8')
        if (f) r.setAttribute('style', `fill:${f}`)
        r.dataset.day = day
        if (f && plan.pick) r.classList.add('open')
        g.append(r)
      })
    }
    svg.append(g)
  }
  const rest = [...plan.out.childNodes]
  const point = (e: Event) => { const d = (e.target as SVGElement).dataset?.day; if (d) plan.out.textContent = plan.say(d) }
  svg.addEventListener('pointerover', point)
  svg.addEventListener('pointerleave', () => plan.out.replaceChildren(...rest))
  svg.addEventListener('click', (e) => { const t = e.target as SVGElement; if (t.classList.contains('open')) plan.pick?.(t.dataset.day!) })
  into.replaceChildren(svg)
}
