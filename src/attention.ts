import { still } from './scroll'

/**
 * Point at a word and thin wires run to the words it leans on, the way attention is usually drawn.
 * These weights are my own opinion, set by hand; no model was asked.
 */
const LEANS: Record<string, [string, number][]> = {
  build: [['applied', 0.5], ['ai', 0.8], ['code', 0.4]], applied: [['ai', 0.9], ['work', 0.5]], ai: [['applied', 0.8], ['build', 0.5], ['code', 0.4]],
  work: [['applied', 0.6], ['fun', 0.5]], vibe: [['code', 0.9], ['fun', 0.5]], code: [['vibe', 0.8], ['build', 0.5], ['ai', 0.4]],
  fun: [['vibe', 0.5], ['work', 0.4], ['paint', 0.7]], between: [['work', 0.6], ['fun', 0.6]], fill: [['pages', 0.9], ['sketches', 0.5]],
  pages: [['fill', 0.6], ['sketches', 0.8]], small: [['sketches', 0.9]], sketches: [['pages', 0.6], ['small', 0.5], ['paint', 0.8]],
  now: [['then', 0.7], ['paint', 0.6]], then: [['now', 0.7], ['paint', 0.6]], paint: [['sketches', 0.9], ['fun', 0.6], ['build', 0.4]],
}
const NS = 'http://www.w3.org/2000/svg'

export function attention(p: HTMLElement, words: HTMLElement[]) {
  const svg = document.createElementNS(NS, 'svg'), keys = words.map((w) => w.textContent!.toLowerCase().replace(/[^a-z]/g, ''))
  svg.setAttribute('aria-hidden', 'true')
  p.append(svg)
  let on = -1, timer = 0
  const look = (i: number) => {
    if (i === on) return
    on = i
    svg.replaceChildren()
    p.classList.toggle('attending', i >= 0)
    if (i < 0) { words.forEach((w) => w.style.removeProperty('--lean')); return }
    // A word with no opinion of its own leans on its neighbours.
    const leans = new Map<number, number>()
    for (const [k, v] of LEANS[keys[i]] ?? []) {
      const near = keys.map((x, j) => [x, j] as const).filter(([x, j]) => x === k && j !== i).sort((a, b) => Math.abs(a[1] - i) - Math.abs(b[1] - i))[0]
      if (near) leans.set(near[1], v)
    }
    if (!leans.size) for (const j of [i - 1, i + 1]) if (words[j]) leans.set(j, 0.5)
    words.forEach((w, j) => w.style.setProperty('--lean', String(j === i ? 1 : 0.16 + 0.84 * (leans.get(j) ?? 0))))
    const foot = (w: HTMLElement) => [w.offsetLeft + w.offsetWidth / 2, w.offsetTop + w.offsetHeight * 0.93]
    const [x, y] = foot(words[i])
    for (const [j, v] of leans) {
      const [a, b] = foot(words[j]), line = document.createElementNS(NS, 'path')
      line.setAttribute('d', `M${x} ${y}Q${(x + a) / 2} ${Math.max(y, b) + 14 + Math.abs(a - x) * 0.12} ${a} ${b}`)
      line.setAttribute('pathLength', '1')
      line.style.strokeWidth = String(0.6 + v * 2.2)
      svg.append(line)
    }
  }
  const at = (e: Event) => words.indexOf(e.target as HTMLElement)
  p.addEventListener('pointerover', (e) => { clearTimeout(timer); const i = at(e); if (i >= 0) look(i) })
  p.addEventListener('pointerleave', (e) => { clearTimeout(timer); if (e.pointerType === 'mouse') look(-1); else timer = window.setTimeout(() => look(-1), 2500) })
  addEventListener('resize', () => look(-1))
  let shown = still
  /** Shows itself once, on its last word, the first time the sentence has been read through. */
  return () => { if (shown) return; shown = true; if (on < 0) { look(words.length - 1); timer = window.setTimeout(() => look(-1), 2600) } }
}
