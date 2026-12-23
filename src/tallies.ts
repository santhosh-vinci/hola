import { calendar, niceDay, today } from './calendar'
import { everything, openPicture, sections } from './gallery'
import { me } from './me'

export type Post = { slug: string; title: string; date: string; near: string; link: string }
export const posts = Object.values(import.meta.glob<Post[]>('./posts.json', { eager: true, import: 'default' }))[0] ?? []
const github = Object.values(import.meta.glob<{ total: number; days: [string, number][] }>('./github.json', { eager: true, import: 'default' }))[0]

const DAY = 864e5, INKS = ['var(--blue)', 'var(--red)', 'var(--green)', 'var(--gold)']
const count = (n: number, name: string) => `${n} ${n === 1 ? name.replace(/s$/i, '') : name}`.toLowerCase()
const plural = (n: number, one: string) => `${n.toLocaleString('en')} ${one}${n === 1 ? '' : 's'}`

/** Pictures by the day they were made, under the wire they hang from. */
function pictures() {
  const dated = everything.filter((p) => p.day)
  if (!dated.length) return
  const box = document.getElementById('tally')!, grid = document.createElement('div'), out = document.createElement('p'), years = document.createElement('p')
  box.hidden = false
  sections.forEach((s, i) => {
    const w = document.createElement('span'), dot = document.createElement('i')
    dot.style.background = INKS[i % INKS.length]
    w.append(dot, count(s.pictures.length, s.name)); out.append(w, ' ')
  })
  const on = (day: string) => sections.map((s) => s.pictures.filter((p) => p.day === day).length)
  const draw = (from: number, to: number) => calendar(grid, from, to, {
    label: `Calendar of when the pictures were made: ${sections.map((s) => count(s.pictures.length, s.name)).join(', ')}`, out,
    fills: (d) => on(d).flatMap((n, i) => (n ? [INKS[i % INKS.length]] : [])),
    say: (d) => { const n = on(d), some = n.flatMap((k, i) => (k ? [count(k, sections[i].name)] : [])); return `${some.join(' and ') || 'Nothing'} on ${niceDay(d)}` },
    pick: (d) => openPicture(everything.findIndex((p) => p.day === d)),
  })
  const end = today(), start = end - 364 * DAY
  // One rolling year when everything fits in it; otherwise a year at a time, newest first.
  if (dated.every((p) => Date.parse(p.day!) >= start)) draw(start, end)
  else {
    const list = [...new Set(dated.map((p) => p.day!.slice(0, 4)))].sort().reverse()
    const turn = (y: string) => {
      draw(Date.UTC(+y, 0, 1), Date.UTC(+y, 11, 31))
      for (const b of years.children) b.setAttribute('aria-pressed', String(b.textContent === y))
    }
    if (list.length > 1) for (const y of list) { const b = document.createElement('button'); b.textContent = y; b.onclick = () => turn(y); years.append(b) }
    else out.append(`in ${list[0]}`)
    turn(list[0])
  }
  box.querySelector('.grid')!.append(grid)
  box.querySelector('.words')!.prepend(out, years)
}

/** The days I committed something, under the line about building things. */
function commits() {
  if (!github?.days.length) return
  const box = document.getElementById('commits')!, grid = document.createElement('div'), a = document.createElement('a'), out = document.createElement('p')
  const days = new Map(github.days), most = Math.max(...days.values())
  a.href = me.links.find((l) => l.label === 'GitHub')?.href ?? 'https://github.com'
  a.textContent = plural(github.total, 'contribution')
  out.append(a, ' in a year')
  const end = today()
  calendar(grid, end - 364 * DAY, end, {
    label: `Calendar of GitHub contributions: ${github.total} in the last year, on ${days.size} days`, out,
    fills: (d) => { const n = days.get(d); return n ? [`color-mix(in srgb,var(--ink) ${28 + Math.ceil((n / most) * 4) * 18}%,var(--paper))`] : [] },
    say: (d) => `${plural(days.get(d) ?? 0, 'contribution')} on ${niceDay(d)}`,
  })
  box.append(grid, out)
  box.hidden = false
}

export const blog = (p: Post) => { const a = document.createElement('a'); a.href = `./blog/${p.slug}.html`; return a }
export function tallies() {
  pictures()
  commits()
  // Each post is linked from beside the thing it explains.
  for (const p of posts) { const a = blog(p); a.textContent = p.link; if (p.link !== p.title) a.title = p.title; document.querySelector(`[data-near=${p.near}]`)?.append(a) }
}
