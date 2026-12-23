import '@fontsource-variable/handjet/full.css'
import '@fontsource-variable/instrument-sans/index.css'
import '@fontsource-variable/shantell-sans/wght.css'
import '@fontsource-variable/spline-sans-mono/index.css'
import './style.css'
import { easel } from './easel'
import { gallery, sections } from './gallery'
import { me } from './me'
import { arrivals, notebook, opening, statement, walker } from './page'
import { records } from './records'
import { start, still } from './scroll'
import { sketchbook } from './sketches'
import { depixel } from './sprites'
import { tallies } from './tallies'
import { terminal } from './terminal'
import { weights } from './weights'

const $ = (id: string) => document.getElementById(id)!
document.documentElement.classList.toggle('still', still)

for (const l of me.links) { const a = document.createElement('a'); a.href = l.href; a.rel = 'me'; a.textContent = l.label; $('links').append(a) }
for (const p of me.projects) {
  const li = document.createElement('li'), t = document.createElement(p.href ? 'a' : 'b'), what = document.createElement('span')
  t.textContent = p.title; what.textContent = p.what
  if (p.href) t.setAttribute('href', p.href)
  li.append(t, what); $('projects').append(li); $('projects').hidden = false
}

const stops: [string, string][] = [['easel', 'Painting'], ['about', 'About'], ...(sections.length ? [['gallery', 'Gallery'] as [string, string]] : []), ['sketches', 'Sketches'], ['records', 'Listening'], ['notebook', 'Notes'], ['terminal', 'Terminal']]
depixel($('logo') as HTMLCanvasElement, still)
const art = easel(still)
opening(art)
statement()
gallery()
tallies()
const setTemp = sketchbook(still)
const listening = records()
notebook()
terminal({ easel: art, setTemp, records: listening, still, rooms: stops.map((s) => s[0]), enter: (id) => $(id).scrollIntoView() })
weights(art)
walker(stops)
arrivals()
start()
// The page grows once pictures are hung, so a link to a section is followed again here.
if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
