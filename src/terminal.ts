import { ascii, banner } from './ascii'
import type { Easel } from './easel'
import { me } from './me'
import { blog, posts } from './tallies'
import { vibes } from './vibe'

type Kit = { easel: Easel; setTemp: (t: number) => void; records: () => string[]; still: boolean; rooms: string[]; enter: (id: string) => void }

export function terminal({ easel, setTemp, records, still, rooms, enter }: Kit) {
  const $ = (id: string) => document.getElementById(id)!
  const log = $('log'), input = $('ask') as HTMLInputElement, form = $('term-form') as HTMLFormElement
  const mood = vibes(setTemp)
  const said: string[] = []
  let back = 0, live = 0

  const line = (text: string, cls = '') => { const p = document.createElement('p'); p.textContent = text; p.className = cls; return p }
  const lines = (...t: string[]) => t.map((x) => line(x))
  const table = (rows: [string, string][]) => {
    const dl = document.createElement('dl')
    dl.className = 'keys'
    for (const [k, v] of rows) { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = v; dl.append(a, b) }
    return dl
  }
  const vibe = (text: string) => { const r = mood.ask(text); return [...r.diff.map((d) => line(d, d[0] === '+' ? 'add' : 'del')), line(r.reply)] }

  type Command = { help?: string; run: (arg: string) => Node[] }
  const commands: Record<string, Command> = {
    help: { help: 'this list', run: () => [table(Object.entries(commands).flatMap(([k, c]): [string, string][] => (c.help ? [[k, c.help]] : [])))] },
    whoami: { help: 'who works here', run: () => [table([
      ['name', 'Santhosh Ramasubramanian'], ['day job', 'AI/ML engineer, applied AI'], ['after hours', 'vibe coding, small sketches, some painting'], ['student', easel.status()],
    ])] },
    ascii: { help: 'watch the network paint, in characters', run: () => {
      const c = document.createElement('canvas')
      c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'The network’s painting in ASCII characters')
      c.style.aspectRatio = `${easel.student.width / easel.student.height}`
      const caption = line(easel.status())
      const draw = () => { ascii(c, easel.student); caption.textContent = easel.status() }
      clearInterval(live)
      requestAnimationFrame(draw)
      if (!still) live = window.setInterval(() => { if (!c.isConnected) clearInterval(live); else if (!document.hidden) draw() }, 250)
      return [c, caption]
    } },
    listening: { help: 'what is on the turntable', run: () => lines(...records()) },
    cd: { help: `scroll to: ${rooms.filter((r) => r !== 'terminal').join(', ')}`, run: (a) => {
      const to = ['', '~', '..'].includes(a) ? 'easel' : a.toLowerCase()
      if (!rooms.includes(to)) return lines(`No such place: ${a}`)
      enter(to)
      return lines(`Off to ${to}.`)
    } },
    paint: { help: `hang a picture: ${easel.names.map((_, i) => i + 1).join(', ')}`, run: (a) => {
      const i = Number(a) - 1
      if (!easel.names[i]) return easel.names.map((n, k) => line(`paint ${k + 1}   ${n}`))
      easel.hang(i)
      return lines(`Hung “${easel.names[i]}”. The student has to start looking again.`)
    } },
    forget: { help: 'wipe the student’s memory', run: () => { easel.forget(); return lines('3,643 weights, randomised. It remembers nothing.') } },
    temp: { help: 'how loose my hand is, 0 to 2', run: (a) => {
      const t = Number(a)
      if (!a || !(t >= 0 && t <= 2)) return lines('Give me a number from 0 to 2, like: temp 1.9')
      setTemp(t)
      return lines(`Temperature ${t}. ${t < 0.35 ? 'Ruler out.' : t < 1.2 ? 'Steady enough.' : 'Count the fingers on the hand.'}`)
    } },
    notes: { help: 'the notebook, the right way round', run: () => lines(...me.notes) },
    blog: { help: 'how bits of this page work', run: () => posts.map((p) => { const a = blog(p), l = line(`${p.date}  `); a.textContent = p.title; l.append(a); return l }) },
    vibe: { help: 'restyle the page: midnight, sunset, spill, mess, calm', run: (a) => (a ? vibe(a) : lines('Tell me a mood, like: vibe midnight')) },
    clear: { help: 'wipe the screen', run: () => [] },
    ls: { run: () => lines(`${rooms.join('  ')}  brushes_i_should_wash`) },
    sudo: { run: () => lines('You are not on the list of people allowed to touch the wet paint.') },
    exit: { run: () => { enter('easel'); return lines('Back to the top.') } },
  }

  function run(raw: string) {
    const text = raw.trim()
    if (!text) return
    said.push(text); back = said.length
    const [name, ...rest] = text.split(/\s+/), key = name.toLowerCase()
    if (key === 'clear') { log.replaceChildren(); return }
    const known = Object.hasOwn(commands, key) ? commands[key] : undefined
    const out = document.createElement('div')
    out.append(line(text, 'said'))
    out.append(...(known ? known.run(rest.join(' ')) : mood.knows(text) || rest.length ? vibe(text) : lines(`command not found: ${name}. Try help, or describe a mood.`)))
    log.append(out)
    while (log.children.length > 30) log.firstChild!.remove()
    log.scrollTop = log.scrollHeight
  }

  form.onsubmit = (e) => { e.preventDefault(); run(input.value); input.value = '' }
  input.onkeydown = (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      back = Math.max(0, Math.min(said.length, back + (e.key === 'ArrowUp' ? -1 : 1)))
      input.value = said[back] ?? ''
    } else if (e.key === 'Tab' && !e.shiftKey && input.value) {
      // Completes a command; with nothing to complete, Tab moves on as usual.
      const hit = Object.keys(commands).find((c) => c.startsWith(input.value) && c !== input.value)
      if (hit) { e.preventDefault(); input.value = hit }
    }
  }
  $('screen').onclick = (e) => { if (!getSelection()?.toString() && e.target !== $('banner')) input.focus({ preventScroll: true }) }
  for (const c of ['help', 'ascii', 'listening', 'temp 1.9', 'vibe midnight', 'vibe spill some paint', 'vibe calm down']) {
    const b = document.createElement('button')
    b.type = 'button'; b.textContent = c; b.onclick = () => run(c)
    $('chips').append(b)
  }
  banner($('banner') as HTMLCanvasElement, 'sandy', still)
  run('whoami')
}
