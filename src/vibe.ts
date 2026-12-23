/** "Vibe code this page": no model behind it, only a list of words and some CSS variables. */
type Vibe = { chip: string; words: RegExp; diff: string[]; run: () => void }

export function vibe(setTemp: (t: number) => void, still: boolean) {
  const root = document.documentElement, log = document.getElementById('log')!, chips = document.getElementById('chips')!
  const input = document.getElementById('ask') as HTMLInputElement, form = document.getElementById('vibe-form') as HTMLFormElement
  const splats = document.getElementById('splats')!

  function splat() {
    const cols = ['--blue', '--yellow', '--red', '--ink']
    for (let i = 0; i < 9; i++) {
      const R = 24 + Math.random() * 70, n = 11
      const pts = Array.from({ length: n }, (_, k) => {
        const a = (k / n) * 6.283, r = R * (0.6 + Math.random() * 0.5)
        return [100 + Math.cos(a) * r, 100 + Math.sin(a) * r]
      })
      const mid = (a: number[], b: number[]) => `${((a[0] + b[0]) / 2).toFixed(0)} ${((a[1] + b[1]) / 2).toFixed(0)}`
      const d = `M${mid(pts[n - 1], pts[0])}` + pts.map((p, k) => `Q${p[0].toFixed(0)} ${p[1].toFixed(0)} ${mid(p, pts[(k + 1) % n])}`).join('')
      const drops = Array.from({ length: 5 }, () => { const a = Math.random() * 6.283, r = R * (1.2 + Math.random() * 0.5); return `<circle cx="${100 + Math.cos(a) * r}" cy="${100 + Math.sin(a) * r}" r="${2 + Math.random() * 6}"/>` }).join('')
      splats.insertAdjacentHTML('beforeend', `<svg viewBox="-60 -60 320 320" style="left:${Math.random() * 92}%;top:${Math.random() * 88}%;fill:var(${cols[i % 4]})"><path d="${d}"/>${drops}</svg>`)
    }
  }

  const theme = (name: string) => { root.dataset.vibe = name }
  const vibes: Vibe[] = [
    { chip: 'make it midnight', words: /night|dark|moon|late/, diff: ['- --paper: white', '+ --paper: 2 am'], run: () => theme('midnight') },
    { chip: 'more sunset', words: /sunset|warm|pink|beach|summer/, diff: ['- --blue: ultramarine', '+ --blue: that one evening'], run: () => theme('sunset') },
    { chip: 'spill some paint', words: /spill|splat|splash|paint|colou?r/, diff: ['+ 9 accidents', '+ // TODO: clean the floor'], run: splat },
    { chip: 'let it drip', words: /drip|wet|rain|melt/, diff: ['- drip: scaleY(1)', '+ drip: scaleY(2.6)'], run: () => root.classList.add('dripping') },
    { chip: 'be messier', words: /mess|chaos|wild|crazy|weird|fun/, diff: ['- rotate: 0deg', '+ rotate: whatever', '+ temperature: 1.9'], run: () => { root.classList.add('messy'); setTemp(1.9) } },
    { chip: 'make it pop', words: /pop|loud|big|bold/, diff: ['- --loud: 1', '+ --loud: 1.35', '+ // the client asked'], run: () => root.classList.add('loud') },
    { chip: 'calm down', words: /calm|quiet|tidy|clean|undo|reset|back|normal|simple/, diff: ['- everything I just did'], run: reset },
  ]
  function reset() {
    delete root.dataset.vibe
    root.classList.remove('dripping', 'messy', 'loud')
    splats.replaceChildren()
    setTemp(0.7)
  }

  function say(ask: string, reply: string, diff: string[]) {
    const li = document.createElement('li'), q = document.createElement('p'), pre = document.createElement('pre'), r = document.createElement('p')
    q.textContent = ask; r.textContent = reply
    for (const l of diff) { const s = document.createElement('span'); s.className = l[0] === '+' ? 'add' : 'del'; s.textContent = l; pre.append(s) }
    li.append(q, pre, r); log.prepend(li)
    while (log.children.length > 3) log.lastChild!.remove()
  }
  const sure = ['Looks good to me. I did not run it.', 'Done. All tests I did not write are passing.', 'Fixed. Please do not scroll up.', 'Works on my canvas.']
  let n = 0
  function ask(text: string) {
    const hit = vibes.find((v) => v.words.test(text.toLowerCase()))
    const v = hit ?? vibes[(Math.random() * (vibes.length - 1)) | 0]
    v.run()
    say(text, hit ? sure[n++ % sure.length] : `I did not understand that, so I confidently did “${v.chip}”.`, v.diff)
  }
  for (const v of vibes) {
    const b = document.createElement('button')
    b.type = 'button'; b.textContent = v.chip; b.onclick = () => ask(v.chip)
    chips.append(b)
  }
  form.onsubmit = (e) => { e.preventDefault(); const t = input.value.trim(); if (t) ask(t); input.value = '' }
  if (still) root.classList.add('still')
  say('make the whole page feel like my desk', sure[0], ['- 14 identical cards', '+ paint', '+ one opinionated neural network'])
}
