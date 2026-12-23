/** One room at a time. The address (#easel, #records…) says which; pixels cover the change. */
export function rooms(ids: string[], still: boolean, entered: (id: string) => void) {
  const wipe = document.getElementById('wipe') as HTMLCanvasElement, c = wipe.getContext('2d')!
  const wanted = () => { const h = location.hash.slice(1); return ids.includes(h) ? h : 'studio' }
  let at = '', busy = false

  function swap() {
    at = wanted()
    for (const id of ids) document.getElementById(id)!.hidden = id !== at
    for (const a of document.querySelectorAll('nav a')) a.toggleAttribute('data-here', a.getAttribute('href') === `#${at}`), a.getAttribute('href') === `#${at}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')
    const el = document.getElementById(at)!
    document.body.dataset.room = at
    el.scrollTop = 0
    entered(at)
    return el
  }
  function go() {
    if (busy || wanted() === at) return
    if (still) { swap().focus({ preventScroll: true }); return }
    busy = true
    const size = Math.ceil(Math.max(innerWidth, innerHeight) / 22), cols = Math.ceil(innerWidth / size), rows = Math.ceil(innerHeight / size)
    wipe.width = innerWidth; wipe.height = innerHeight; wipe.hidden = false
    const next = document.getElementById(wanted())!, paint = ['#ffcb3d', '#ff6d4d', '#ff9db4', '#2334c4', '#fff']
    const cells = Array.from({ length: cols * rows }, (_, i) => {
      const x = i % cols, y = (i / cols) | 0
      return { x, y, when: (x / cols + (1 - y / rows)) * 0.3 + Math.random() * 0.4, f: Math.random() < 0.16 ? paint[(Math.random() * 5) | 0] : '' }
    })
    const main = getComputedStyle(next).getPropertyValue('--room').trim() || '#2334c4'
    const start = performance.now(), T = 340
    let swapped = false
    const step = () => {
      const k = (performance.now() - start) / T
      if (k >= 1 && !swapped) { swapped = true; swap().focus({ preventScroll: true }) }
      c.clearRect(0, 0, wipe.width, wipe.height)
      for (const p of cells) {
        if (k < 1 ? p.when > k : p.when < k - 1.15) continue
        c.fillStyle = p.f || main
        c.fillRect(p.x * size, p.y * size, size + 1, size + 1)
      }
      if (k < 2.2) requestAnimationFrame(step)
      else { wipe.hidden = true; busy = false; go() }
    }
    step()
  }
  addEventListener('hashchange', go)
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && at !== 'studio') location.hash = 'studio' })
  swap()
  return () => at
}
