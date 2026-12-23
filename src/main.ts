import '@fontsource-variable/shantell-sans/full.css'
import '@fontsource-variable/instrument-sans/index.css'
import '@fontsource-variable/handjet/full.css'
import '@fontsource-variable/spline-sans-mono/index.css'
import './style.css'
import { brushwork } from './brush'
import { easel } from './easel'
import { me } from './me'
import { mirror } from './mirror'
import { records } from './records'
import { rooms } from './rooms'
import { sketchbook } from './sketches'
import { depixel, icon } from './sprites'
import { studio, talk } from './studio'
import { terminal } from './terminal'

const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const $ = (id: string) => document.getElementById(id)!
const el = (tag: string, text = '', props: Record<string, string> = {}) => {
  const e = document.createElement(tag)
  if (text) e.textContent = text
  for (const k in props) e.setAttribute(k, props[k])
  return e
}

brushwork()

if (me.projects.length) {
  for (const p of me.projects) {
    const li = el('li'), h = el('h3')
    h.append(p.href ? el('a', p.title, { href: p.href }) : p.title)
    li.append(h, el('p', p.what)); $('projects').append(li)
  }
}
if (me.paintings.length) {
  for (const p of me.paintings) {
    const f = el('figure'), c = el('figcaption', p.title)
    c.append(el('span', p.note))
    f.append(el('img', '', { src: p.src, alt: p.title, loading: 'lazy' }), c); $('paintings').append(f)
  }
}
for (const l of me.links) $('links').append(el('a', l.label, { href: l.href, rel: 'me' }))

const open = ['studio', 'easel', 'sketches', 'records', 'notebook', 'terminal', ...(me.projects.length ? ['work'] : []), ...(me.paintings.length ? ['art'] : [])]
const names: Record<string, string> = { work: 'Projects', art: 'Paintings' }
$('nav').innerHTML = open.map((id) => `<a href="#${id}">${icon(id)}<span>${names[id] ?? id[0].toUpperCase() + id.slice(1)}</span></a>`).join('')

depixel($('logo') as HTMLCanvasElement, still)
depixel($('portrait') as HTMLCanvasElement, still)
mirror()
const setTemp = sketchbook(still), art = easel(still)
const enter = (id: string) => { location.hash = id }
const wander = studio(art, enter, still)
terminal({ easel: art, setTemp, records: records(), still, rooms: open, enter })
rooms(open, still, (id) => { wander(id === 'studio'); art.watch(id === 'studio' || id === 'easel') })
talk(me.lines, still)
