/** The terminal's moods: no model behind it, only a list of words and some CSS variables. */
type Vibe = { chip: string; words: RegExp; diff: string[]; run: () => void }

export function vibes(setTemp: (t: number) => void) {
  const root = document.documentElement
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
  const list: Vibe[] = [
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

  const sure = ['Looks good to me. I did not run it.', 'Done. All tests I did not write are passing.', 'Fixed. Please do not scroll up.', 'Works on my canvas.']
  let n = 0
  return {
    knows: (text: string) => list.some((v) => v.words.test(text.toLowerCase())),
    ask(text: string) {
      const hit = list.find((v) => v.words.test(text.toLowerCase()))
      const v = hit ?? list[(Math.random() * (list.length - 1)) | 0]
      v.run()
      return { diff: v.diff, reply: hit ? sure[n++ % sure.length] : `I did not understand that, so I confidently did “${v.chip}”.` }
    },
  }
}
