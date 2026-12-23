import '@fontsource-variable/shantell-sans/full.css'
import '@fontsource-variable/instrument-sans/index.css'
import './style.css'
import { easel } from './easel'
import { me } from './me'
import { mirror } from './mirror'
import { sketchbook } from './sketches'
import { vibe } from './vibe'

const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const $ = (id: string) => document.getElementById(id)!
const el = (tag: string, text = '', props: Record<string, string> = {}) => {
  const e = document.createElement(tag)
  if (text) e.textContent = text
  for (const k in props) e.setAttribute(k, props[k])
  return e
}

// Wet paint running off the bottom of the first section.
{
  let d = 'M0 0H1200V8', x = 1200
  const drips = [34, 90, 18, 52, 130, 26, 70, 40, 108, 20, 60, 84, 30, 116, 44, 22, 76, 36, 58, 24]
  for (const h of drips) {
    const w = 24, gap = 36
    d += `C${x - 8} 8 ${x - 6} 14 ${x - 6} 22V${h}C${x - 6} ${h + 16} ${x - w} ${h + 16} ${x - w} ${h}V22C${x - w} 14 ${x - w - 4} 8 ${x - w - gap} 8`
    x -= w + gap
  }
  $('drips').setAttribute('d', d + 'Z')
}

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
vibe(sketchbook(still), still)
easel(still)
