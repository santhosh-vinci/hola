/**
 * Line drawings with a temperature. At 0 every point snaps to a grid; as it rises the hand
 * loosens, and past 1.2 the drawings start to grow parts they should not have.
 */
type Sketch = { says: [string, string, string]; lines: string[]; extra: [number, string][] }

const sketches: Sketch[] = [
  {
    says: ['Hand', 'My left hand', 'Hand, 98% confident'],
    lines: [
      'M60 192C58 165 52 150 44 138L22 108C16 98 28 90 36 98L60 122L52 58C50 44 66 42 69 56L78 104L80 34C80 20 97 20 97 34L99 102L112 44C115 31 131 34 128 48L119 106L142 68C149 57 162 64 156 77L134 128C130 150 130 170 132 192',
      'M66 142C80 130 104 128 122 136', 'M70 150C78 160 80 172 78 184',
    ],
    extra: [[1.2, 'M134 128L170 104C182 97 190 110 179 118L133 148'], [1.55, 'M36 98L14 60C8 48 22 42 28 53L54 92'], [1.8, 'M97 34L112 8C119-2 129 6 124 16L112 44']],
  },
  {
    says: ['Mug', 'Mug, half full', 'Teapot'],
    lines: ['M46 72C46 58 138 58 138 72C138 86 46 86 46 72', 'M46 72L52 164C54 180 130 180 132 164L138 72', 'M137 92C178 84 176 148 134 144', 'M78 46C68 34 90 28 80 12', 'M104 46C94 34 116 28 106 12'],
    extra: [[1.2, 'M47 92C6 84 8 148 50 144'], [1.6, 'M60 180C40 196 66 200 72 180M112 180C116 200 144 196 126 178']],
  },
  {
    says: ['Laptop', 'Laptop, 2 am', 'Accordion'],
    lines: ['M44 40H156V126H44Z', 'M44 126L22 158H178L156 126', 'M60 62L74 72L60 82', 'M84 84H112', 'M50 138H150M44 146H156', 'M84 158H116'],
    extra: [[1.2, 'M52 32H164V40M60 24H172V118L156 122'], [1.6, 'M178 158L190 176H14L22 158M30 167H176']],
  },
  {
    says: ['Cat', 'Cat, would not pose', 'Cat (or loaf)'],
    lines: ['M58 84L52 40L78 60C90 55 104 55 116 60L142 40L136 84C140 112 120 124 97 124C74 124 54 112 58 84', 'M76 86V94M118 86V94', 'M92 102H102L97 108ZM97 108C96 116 86 116 84 112M97 108C98 116 108 116 110 112', 'M70 120C50 146 50 170 58 184H138C148 164 142 140 124 120', 'M140 176C176 184 190 150 168 134', 'M50 98L26 92M50 106L28 110M144 98L168 92M144 106L166 110'],
    extra: [[1.2, 'M97 70V78M88 72L86 78M106 72L108 78'], [1.5, 'M52 176C16 184 4 150 26 134'], [1.8, 'M78 60L96 26L116 60']],
  },
  {
    says: ['Brushes', 'Brushes I should wash', 'Bouquet'],
    lines: ['M58 108H142L134 186H66Z', 'M56 108C56 100 144 100 144 108', 'M84 102L66 48M92 102L76 44M66 48C52 34 58 18 62 8C74 18 80 32 76 44Z', 'M102 102V40M110 102V40M100 40H112V14H100Z', 'M122 102L146 56M130 104L154 60M146 56C146 40 160 32 170 28C172 42 168 56 154 60Z', 'M62 132C84 140 116 124 139 134'],
    extra: [[1.2, 'M62 8C46-2 38 12 50 20C34 24 42 40 56 34'], [1.5, 'M170 28C188 18 194 36 180 40C194 48 182 62 168 52M100 14C90 0 104-6 106 6C110-6 124 0 112 14']],
  },
  {
    says: ['Network', 'Network, by hand', 'Spaghetti'],
    lines: ['M30 60C30 48 50 48 50 60C50 72 30 72 30 60', 'M30 140C30 128 50 128 50 140C50 152 30 152 30 140', 'M90 36C90 24 110 24 110 36C110 48 90 48 90 36', 'M90 100C90 88 110 88 110 100C110 112 90 112 90 100', 'M90 164C90 152 110 152 110 164C110 176 90 176 90 164', 'M150 100C150 88 170 88 170 100C170 112 150 112 150 100', 'M50 56L90 38M50 64L90 96M48 68L92 158M48 132L92 42M50 136L90 104M50 144L90 162M110 40L152 94M110 100H150M110 160L152 106'],
    extra: [[1.2, 'M170 100C200 60 120 0 40 50M40 150C60 210 160 190 160 110'], [1.6, 'M10 100C60 20 130 190 190 90C160 60 60 180 30 60']],
  },
]

const NS = 'http://www.w3.org/2000/svg'

export function sketchbook(still: boolean) {
  const wall = document.getElementById('wall')!, slider = document.getElementById('temp') as HTMLInputElement
  const out = document.getElementById('temp-says')!, section = document.getElementById('sketches')!
  const drawn: { pts: [number, number][][]; path: SVGPathElement; from: number; on: number }[] = []
  const captions: HTMLElement[] = []
  const probe = document.createElementNS(NS, 'path')

  for (const s of sketches) {
    const fig = document.createElement('figure'), svg = document.createElementNS(NS, 'svg'), cap = document.createElement('figcaption')
    svg.setAttribute('viewBox', '-6 -12 212 216')
    svg.setAttribute('aria-hidden', 'true')
    for (const [from, d] of [...s.lines.map((l) => [-1, l] as [number, string]), ...s.extra]) {
      const path = document.createElementNS(NS, 'path')
      // Each M starts its own pen line.
      const pts = d.split(/(?=M)/).map((sub) => {
        probe.setAttribute('d', sub)
        const len = probe.getTotalLength(), n = Math.max(2, Math.ceil(len / 4))
        return Array.from({ length: n + 1 }, (_, i): [number, number] => { const p = probe.getPointAtLength((len * i) / n); return [p.x, p.y] })
      })
      svg.append(path)
      drawn.push({ pts, path, from, on: -1 })
    }
    fig.append(svg, cap); wall.append(fig); captions.push(cap)
  }

  let seed = 1, visible = false
  const temp = () => Number(slider.value)

  function draw() {
    const T = temp()
    drawn.forEach(({ pts, path, from }, k) => {
      if (T < from) { path.setAttribute('d', ''); return }
      let d = ''
      // Two passes of the pen once the hand loosens, as in a real sketch.
      for (let pass = 0; pass < (T > 0.25 ? 2 : 1); pass++) {
        pts.forEach((line, l) => {
          const a = seed * 1.7 + k * 2.3 + pass * 4.1 + l, amp = T * (pass ? 3.4 : 2) * (T > 1.2 ? 1 + (T - 1.2) * 1.3 : 1)
          line.forEach(([x, y], i) => {
            let X = x + amp * (Math.sin(y / 19 + a) * 0.6 + Math.sin(i / 4.3 + a * 1.9) * 0.4)
            let Y = y + amp * (Math.cos(x / 23 + a * 1.3) * 0.6 + Math.sin(i / 5.1 + a * 0.7) * 0.4)
            if (T < 0.12) { X = Math.round(x / 9) * 9; Y = Math.round(y / 9) * 9 }
            d += `${i ? 'L' : 'M'}${X.toFixed(1)} ${Y.toFixed(1)}`
          })
        })
      }
      path.setAttribute('d', d)
    })
  }
  function change() {
    const T = temp(), k = T < 0.35 ? 0 : T < 1.2 ? 1 : 2
    sketches.forEach((s, i) => (captions[i].textContent = s.says[k]))
    out.textContent = `${T.toFixed(2)}: ${['traced off a ruler', 'me, on a good day', 'hallucinating'][k]}`
    section.style.setProperty('--bounce', String(Math.min(100, T * 50)))
    section.style.setProperty('--loose', String(Math.min(100, T * 50)))
    draw()
  }
  slider.oninput = change
  change()

  const watch = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
  watch.observe(section)
  // The lines "boil", like hand-drawn animation held on twos.
  if (!still) setInterval(() => { if (visible && !document.hidden && temp() >= 0.12) { seed++; draw() } }, 170)
  return (t: number) => { slider.value = String(t); change() }
}
