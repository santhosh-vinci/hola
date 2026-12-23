import { me } from './me'
import { still } from './scroll'

/** Work projects, each beside a toy version of its idea. The toys are written for this page and share nothing with the real systems. */
const NS = 'http://www.w3.org/2000/svg'
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e }
type Toy = { el: HTMLElement; start: () => void }

/** Retrieval: finds the lines on this page that share the most telling words with the question. */
function ask(): Toy {
  const el = make('div', 'ask'), form = make('form'), box = make('input'), go = make('button', '', 'Ask'), sheets = make('div', 'sheets'), said = make('p', 'reply'), from = make('p', 'from')
  const lines = [...me.notes, ...me.projects.map((p) => p.what), ...document.getElementById('statement')!.textContent!.trim().split(/(?<=\.)\s+/)]
  const DULL = new Set('a an and are as at be but by can do does did for from has have how i if in is it its me my of on one or so that the them then this to up was what when where which who why will with you your'.split(' '))
  const terms = (s: string) => new Set((s.toLowerCase().match(/[a-z]+/g) ?? []).filter((w) => !DULL.has(w)).map((w) => w.replace(/(ing|ed|es|s|e)$/, '')).filter((w) => w.length > 1))
  const pages = lines.map(terms)
  const rare = (w: string) => Math.log(1 + pages.length / (1 + pages.filter((p) => p.has(w)).length))
  for (const l of lines) { const i = make('i'); i.title = l; sheets.append(i) }
  sheets.style.setProperty('--n', String(lines.length))
  box.setAttribute('aria-label', 'Ask this page something'); box.maxLength = 80; box.autocomplete = 'off'; box.placeholder = 'Ask this page something'
  said.setAttribute('aria-live', 'polite')
  form.append(box, go); el.append(form, sheets, said, from)
  const answer = () => {
    const q = terms(box.value)
    const marks = pages.map((p, i) => ({ i, score: [...q].reduce((n, w) => n + (p.has(w) ? rare(w) : 0), 0) }))
    const best = marks.filter((m) => m.score > 0).sort((a, b) => b.score - a.score).slice(0, 3)
    marks.forEach(({ i }) => (sheets.children[i] as HTMLElement).style.setProperty('--hit', String(best.find((b) => b.i === i) ? marks[i].score / best[0].score : 0)))
    said.textContent = !q.size ? 'Ask me something first.' : best.length ? lines[best[0].i] : 'That is not in my pages, so I will not make it up.'
    from.textContent = best.length ? `From page ${best[0].i + 1} of ${lines.length}` : `Looked through ${lines.length} pages`
  }
  let timer = 0
  form.onsubmit = (e) => { e.preventDefault(); clearInterval(timer); answer() }
  box.onfocus = () => { if (timer) { clearInterval(timer); timer = 0; box.value = '' } }
  return { el, start: () => {
    const q = 'When should I stop?'
    if (still) { box.value = q; return answer() }
    timer = window.setInterval(() => { box.value = q.slice(0, box.value.length + 1); if (box.value === q) { clearInterval(timer); answer() } }, 55)
  } }
}

/** Duplicates: 32 made-up pixel people, one of whom applied twice with a new shirt and backdrop. */
function match(): Toy {
  const COLS = 8, ROWS = 4, CELL = 12
  const el = make('div', 'match'), pic = make('div', 'faces'), cv = make('canvas'), wire = document.createElementNS(NS, 'svg'), words = make('p'), again = make('button', '', 'New batch')
  cv.width = COLS * CELL - 2; cv.height = ROWS * CELL - 2
  cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'A batch of made-up pixel faces with one pair of duplicates')
  wire.setAttribute('viewBox', `0 0 ${cv.width} ${cv.height}`)
  const row = make('div', 'row'); row.append(words, again)
  pic.append(cv, wire); el.append(pic, row)
  const c = cv.getContext('2d')!
  const any = (n: number) => Math.floor(Math.random() * n)
  const SKIN = ['#f3cfb3', '#dcae95', '#b97f5c', '#8d5a3b', '#5e3a28'], HAIR = ['#1d1a18', '#5b3621', '#a8552f', '#d9b45b', '#8a8d96'], BACK = ['#dfe4ee', '#cfe0f5', '#f5e2c4', '#e9d5e3', '#d3e8da'], SHIRT = ['#2334c4', '#f0442c', '#ffcb3d', '#1f8a55', '#111216']
  type Face = { who: number[]; back: number; shirt: number }
  const face = (f: Face, x: number, y: number) => {
    const [skin, hair, cut, beard, brow] = f.who
    const r = (colour: string, a: number, b: number, w: number, h: number) => { c.fillStyle = colour; c.fillRect(x + a, y + b, w, h) }
    r(BACK[f.back], 0, 0, 10, 10); r(SHIRT[f.shirt], 1, 9, 8, 1); r(SKIN[skin], 4, 8, 2, 1); r(SKIN[skin], 2, 2, 6, 6)
    const H = HAIR[hair]
    r(H, 2, 1, 6, 1)
    if (cut === 0) r(H, 2, 2, 6, 1)
    if (cut === 1) { r(H, 1, 2, 1, 7); r(H, 8, 2, 1, 7); r(H, 2, 2, 6, 1) }
    if (cut === 2) { r(H, 2, 0, 6, 1); r(H, 1, 1, 1, 3); r(H, 8, 1, 1, 3) }
    if (cut === 3) { r(H, 2, 2, 3, 1); r(H, 1, 2, 1, 2) }
    if (brow) { r(H, 3, 3, 2, 1); r(H, 6, 3, 1, 1) }
    r('#111216', 3, 4, 1, 1); r('#111216', 6, 4, 1, 1)
    if (beard) { r(H, 2, 6, 6, 2); r(SKIN[skin], 4, 6, 2, 1) } else r('#a14a3d', 4, 6, 2, 1)
  }
  let run = 0
  const batch = () => {
    const mine = ++run, people: Face[] = [], known = new Set<string>()
    while (people.length < COLS * ROWS - 1) { const who = [any(5), any(5), any(4), any(2), any(2)]; if (!known.has(who.join())) { known.add(who.join()); people.push({ who, back: any(5), shirt: any(5) }) } }
    const twin = people[any(people.length)]
    people.splice(any(people.length + 1), 0, { who: twin.who, back: (twin.back + 1 + any(4)) % 5, shirt: (twin.shirt + 1 + any(4)) % 5 })
    // Clothes and backdrop are ignored; only the face is compared.
    const first = new Map<string, number>()
    let pair: [number, number] = [0, 0]
    people.forEach((p, i) => { const k = p.who.join(); if (first.has(k)) pair = [first.get(k)!, i]; else first.set(k, i) })
    const at = (i: number) => [(i % COLS) * CELL, Math.floor(i / COLS) * CELL]
    wire.replaceChildren(); words.textContent = `Checking ${people.length} photos`
    const began = performance.now(), last = COLS * ROWS
    const draw = (now: number) => {
      if (mine !== run) return
      const n = still ? last : Math.min(last, Math.floor((now - began) / 42)), done = n >= last
      c.clearRect(0, 0, cv.width, cv.height)
      people.forEach((p, i) => { c.globalAlpha = done ? (pair.includes(i) ? 1 : 0.22) : i <= n ? 1 : 0.35; face(p, ...(at(i) as [number, number])) })
      c.globalAlpha = 1
      if (!done) { requestAnimationFrame(draw); return }
      const [[x, y], [a, b]] = pair.map(at)
      for (const [u, v] of [[x, y], [a, b]]) { const r = document.createElementNS(NS, 'rect'); for (const [k, s] of Object.entries({ x: u - 0.5, y: v - 0.5, width: 11, height: 11 })) r.setAttribute(k, String(s)); wire.append(r) }
      const p = document.createElementNS(NS, 'path')
      p.setAttribute('d', `M${x + 5} ${y + 10.5}Q${(x + a) / 2 + 5} ${Math.max(y, b) + 16} ${a + 5} ${b + 10.5}`)
      wire.append(p)
      words.textContent = `${people.length} photos, one person twice`
    }
    requestAnimationFrame(draw)
  }
  again.onclick = batch
  return { el, start: batch }
}

/** Forms: a small sheet becomes JSON, and the form is built from that JSON alone. */
function forms(): Toy {
  const TYPES = ['text', 'date', 'choice', 'yes/no'] as const
  type Field = { label: string; type: (typeof TYPES)[number]; options?: string[] }
  const rows: [string, (typeof TYPES)[number]][] = [['Full name', 'text'], ['Start date', 'date'], ['Team size', 'choice'], ['On site', 'yes/no']]
  const el = make('div', 'forms'), sheet = make('div', 'sheet'), json = make('pre'), form = make('form')
  form.onsubmit = (e) => e.preventDefault()
  json.tabIndex = 0; json.setAttribute('aria-label', 'The JSON made from the sheet'); form.setAttribute('aria-label', 'The form made from the JSON')
  const build = (text: string) => form.replaceChildren(...(JSON.parse(text) as Field[]).map((f, i) => {
    const l = make('label', '', f.label || 'Untitled')
    l.style.setProperty('--i', String(i))
    if (f.options) { const s = make('select'); for (const o of f.options) s.append(make('option', '', o)); l.append(s) } else { const n = make('input'); n.type = f.type === 'yes/no' ? 'checkbox' : f.type; n.autocomplete = 'off'; l.append(n) }
    return l
  }))
  const update = () => {
    const fields = rows.map(([label, type]): Field => (type === 'choice' ? { label, type, options: ['Small', 'Large'] } : { label, type }))
    json.textContent = `[\n${fields.map((f) => `  { "label": ${JSON.stringify(f.label)},\n    "type": "${f.type}"${f.options ? `,\n    "options": ${JSON.stringify(f.options)}` : ''} }`).join(',\n')}\n]`
    build(json.textContent)
  }
  rows.forEach((r, i) => {
    const name = make('input'), type = make('button', '', r[1])
    name.value = r[0]; name.maxLength = 18; name.autocomplete = 'off'; name.setAttribute('aria-label', `Row ${i + 1}, field name`)
    const label = () => type.setAttribute('aria-label', `Row ${i + 1}, type: ${r[1]}. Change it`)
    name.oninput = () => { r[0] = name.value; update() }
    type.type = 'button'
    type.onclick = () => { r[1] = TYPES[(TYPES.indexOf(r[1]) + 1) % TYPES.length]; type.textContent = r[1]; label(); update() }
    label(); sheet.append(make('span', '', String(i + 1)), name, type)
  })
  el.append(sheet, json, form)
  update()
  return { el, start: () => el.classList.add('go') }
}

const TOYS = { ask, match, forms }

export function work() {
  const list = document.getElementById('projects')!
  document.getElementById('work')!.hidden = !me.projects.length
  const starts = new Map<Element, () => void>()
  const seen = new IntersectionObserver((all) => all.forEach((e) => { if (e.isIntersecting) { starts.get(e.target)?.(); seen.unobserve(e.target) } }), { threshold: 0.45 })
  for (const p of me.projects) {
    const li = make('li'), about = make('div'), h = make('h3'), what = make('p', '', p.what)
    if (p.href) { const a = make('a', '', p.title); a.href = p.href; h.append(a) } else h.textContent = p.title
    about.append(h, what); li.append(about); list.append(li)
    if (!p.toy) continue
    const toy = TOYS[p.toy]()
    about.append(make('p', 'hint', p.hint ?? '')); li.append(toy.el)
    starts.set(toy.el, toy.start); seen.observe(toy.el)
  }
}
