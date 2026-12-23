/** Pixel art written as text: one letter is one pixel. */
export const HERO = {
  h: '#8f4d38', d: '#3b2c1d', s: '#dcae95', g: '#2a1f16', w: '#ffffff', b: '#3b2c1d', c: '#f4efe6', r: '#8f4d38',
} as Record<string, string>

export const hero = [
  '...d..hhhhh.....',
  '....hhhhhhhhh...',
  '..hhhhhhhhhhhh..',
  '.hhhhhddddhhhhh.',
  '.hhhddddddddhh..',
  '.hhdssdddddddd..',
  '.hhssssssssddd..',
  '.sggggssgggggs..',
  '.sgwwgggwwggss..',
  '..ggggssgggg....',
  '..bssssssssb....',
  '..bbbbbbbbbb....',
  '..bbbwwwwbbb....',
  '...bbbbbbbb.....',
  '....bbbbbb......',
  '...rcssssccr....',
  '..ccrcssccrcc...',
  '..cccrccrcccc...',
  '..ccccccccccc...',
  '..sccccccccds...',
]

const ICONS: Record<string, string[]> = {
  studio: ['....#.....', '...###....', '..#####...', '.#######..', '#########.', '.#######..', '.##...##..', '.##...##..', '.##...##..'],
  easel: ['....##....', '#########.', '#.......#.', '#..##...#.', '#.####..#.', '#######.#.', '#########.', '..#.#.#...', '.#..#..#..', '#...#...#.'],
  sketches: ['.......##.', '......####', '.....####.', '....####..', '...####...', '..####....', '.#.##.....', '.##.......', '##........'],
  records: ['...####...', '.########.', '.###..###.', '###....###', '##..##..##', '##..##..##', '###....###', '.###..###.', '.########.', '...####...'],
  notebook: ['.########.', '.#......#.', '##.####.#.', '.#......#.', '##.###..#.', '.#......#.', '##.####.#.', '.#......#.', '.########.'],
  terminal: ['##########', '#........#', '#.#......#', '#..#.....#', '#.#......#', '#...###..#', '#........#', '##########', '...####...', '..######..'],
  work: ['...####...', '...#..#...', '##########', '##########', '####..####', '##########', '##########', '##########'],
  gallery: ['##########', '#........#', '#.....##.#', '#.....##.#', '#..#.....#', '#.###.#..#', '##########', '##########'],
}

export function icon(name: string) {
  const px = ICONS[name].flatMap((row, y) => [...row].map((c, x) => (c === '#' ? `M${x} ${y}h1v1h-1z` : ''))).join('')
  return `<svg viewBox="0 0 10 10" aria-hidden="true" shape-rendering="crispEdges"><path d="${px}"/></svg>`
}

/** My logo, arriving as big pixels and sharpening. Hover to scatter it again. */
export function depixel(to: HTMLCanvasElement, still: boolean) {
  const img = new Image(), c = to.getContext('2d')!, tiny = document.createElement('canvas'), t = tiny.getContext('2d')!
  let timer = 0
  const at = (n: number) => {
    tiny.width = tiny.height = n
    t.drawImage(img, 0, 0, n, n)
    c.imageSmoothingEnabled = n > 90
    c.drawImage(tiny, 0, 0, to.width, to.height)
  }
  const play = () => {
    clearInterval(timer)
    const steps = [5, 8, 11, 16, 22, 32, 48, to.width]
    if (still) return at(to.width)
    at(steps.shift()!)
    timer = window.setInterval(() => { at(steps.shift()!); if (!steps.length) clearInterval(timer) }, 110)
  }
  img.onload = play
  img.src = './logo.png'
  to.onpointerenter = () => { if (img.complete) play() }
}
