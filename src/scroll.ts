/** One loop drives every scroll effect, from a position that trails the real one slightly. */
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
export const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** p: 0 when the section's top meets the screen's, 1 when their bottoms meet. v: speed in px a frame. */
type Effect = (p: number, v: number, near: boolean) => void
const effects: { el: HTMLElement; run: Effect; top: number; span: number; height: number }[] = []
const everyFrame: ((page: number, v: number, t: number) => void)[] = []
let y = scrollY, view = innerHeight

export const onScroll = (el: HTMLElement, run: Effect) => { effects.push({ el, run, top: 0, span: 1, height: 0 }) }
export const onFrame = (run: (page: number, v: number, t: number) => void) => { everyFrame.push(run) }

export function measure() {
  view = innerHeight
  for (const e of effects) { e.top = e.el.getBoundingClientRect().top + scrollY; e.height = e.el.offsetHeight; e.span = Math.max(1, e.height - view) }
}
export function start() {
  measure()
  new ResizeObserver(measure).observe(document.body)
  addEventListener('resize', measure)
  const tick = (ms: number) => {
    const before = y
    y = still || Math.abs(scrollY - y) > view * 3 ? scrollY : y + (scrollY - y) * 0.14
    if (Math.abs(scrollY - y) < 0.3) y = scrollY
    const v = clamp(y - before, -120, 120)
    for (const e of effects) e.run((y - e.top) / e.span, v, y + view > e.top - 100 && y < e.top + e.height + 100)
    const page = clamp(y / Math.max(1, document.documentElement.scrollHeight - view))
    for (const f of everyFrame) f(page, v, ms / 1000)
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
