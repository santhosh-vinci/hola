import { calendar, ink, niceDay, plural, today } from './calendar'

const DAY = 864e5
// Written by scripts/listens.mjs during the deploy.
const saved = Object.values(import.meta.glob<{ newest: number; quarters: [number, number][] }>('./listens.json', { eager: true, import: 'default' }))[0]

/** Songs per day, under the record. Returns a function that adds what was played since the deploy. */
export function heard() {
  const box = document.getElementById('heard')!, grid = document.createElement('div'), out = document.createElement('p')
  box.append(grid, out)
  let shown = ''
  return (times: number[]) => {
    if (!saved) return
    const days = new Map<string, number>(), end = today(), start = end - 364 * DAY
    let total = 0, first = ''
    const add = (seconds: number, n: number) => {
      const d = new Date(seconds * 1000), t = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
      if (t < start || t > end) return
      const day = new Date(t).toISOString().slice(0, 10)
      days.set(day, (days.get(day) ?? 0) + n); total += n
      if (!first || day < first) first = day
    }
    for (const [q, n] of saved.quarters) add(q * 900, n)
    for (const t of times) if (t > saved.newest) add(t, 1)
    const key = `${total} ${end}`
    if (!total || key === shown) return
    grid.classList.toggle('drawn', !!shown) // the squares drop in once, not at every new song
    shown = key
    box.hidden = false
    const most = Math.max(...days.values())
    // Until there is a year of it, say when it starts.
    out.textContent = `${plural(total, 'song')} ${Date.parse(first) > start + 14 * DAY ? `since ${niceDay(first)}` : 'in a year'}`
    calendar(grid, start, end, {
      label: `Calendar of songs played: ${out.textContent}`, out,
      fills: (d) => { const n = days.get(d); return n ? [ink(n, most)] : [] },
      say: (d) => `${plural(days.get(d) ?? 0, 'song')} on ${niceDay(d)}`,
    })
  }
}
