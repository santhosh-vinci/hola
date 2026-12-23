import '@fontsource-variable/shantell-sans/full.css'
import '@fontsource-variable/instrument-sans/index.css'
import '@fontsource-variable/spline-sans-mono/index.css'
import './style.css'
import { brushwork } from './brush'
import { easel } from './easel'
import { me } from './me'
import { mirror } from './mirror'
import { records } from './records'
import { sketchbook } from './sketches'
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
  $('work').hidden = false
  for (const p of me.projects) {
    const li = el('li'), h = el('h3')
    h.append(p.href ? el('a', p.title, { href: p.href }) : p.title)
    li.append(h, el('p', p.what)); $('projects').append(li)
  }
}
if (me.paintings.length) {
  $('art').hidden = false
  for (const p of me.paintings) {
    const f = el('figure'), c = el('figcaption', p.title)
    c.append(el('span', p.note))
    f.append(el('img', '', { src: p.src, alt: p.title, loading: 'lazy' }), c); $('paintings').append(f)
  }
}
for (const l of me.links) $('links').append(el('a', l.label, { href: l.href, rel: 'me' }))

mirror()
const setTemp = sketchbook(still)
terminal({ easel: easel(still), setTemp, records: records(), still })
