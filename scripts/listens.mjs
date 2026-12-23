/**
 * Counts the last year of public ListenBrainz listens into src/listens.json. The site builds without it.
 * Counts are per quarter hour, not per day, so that each visitor's own midnight decides the day.
 */
import { rm, writeFile } from 'node:fs/promises'
import { me } from '../src/me.ts'

const FILE = 'src/listens.json', QUARTER = 900, PAGES = 60
const from = Math.floor(Date.now() / 1000) - 367 * 86400
const user = me.listenbrainz.trim()

async function page(before) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(`https://api.listenbrainz.org/1/user/${encodeURIComponent(user)}/listens?count=1000${before ? `&max_ts=${before}` : ''}`, { signal: AbortSignal.timeout(30_000) })
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return (await r.json()).payload.listens.map((l) => l.listened_at)
    } catch (e) {
      if (i === 4) throw e
      await new Promise((ok) => setTimeout(ok, 3000 * i))
    }
  }
}

await rm(FILE, { force: true })
if (user) try {
  const counts = new Map()
  let before = 0, newest = 0, total = 0
  for (let i = 0; i < PAGES; i++) {
    const times = await page(before)
    if (!times.length) break
    newest ||= times[0]
    for (const t of times) if (t >= from) { const q = Math.floor(t / QUARTER); counts.set(q, (counts.get(q) ?? 0) + 1); total++ }
    before = times.at(-1)
    if (before < from) break
  }
  await writeFile(FILE, JSON.stringify({ newest, quarters: [...counts].sort((a, b) => a[0] - b[0]) }))
  console.log(`Listens: ${total} in the last year.`)
} catch (e) { console.log(`::warning::ListenBrainz could not be read (${e.message}). Building without the listening calendar.`) }
