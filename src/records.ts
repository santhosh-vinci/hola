import { heard } from './heard'
import { me } from './me'

/** What I am listening to, from ListenBrainz's public API: https://listenbrainz.readthedocs.io */
type Listen = {
  listened_at?: number
  track_metadata: {
    track_name: string; artist_name: string; release_name?: string
    mbid_mapping?: { caa_id?: number; caa_release_mbid?: string }
  }
}
const API = 'https://api.listenbrainz.org/1/user/'
const EVERY = 45_000

export function ago(at: number, now = Date.now() / 1000) {
  const m = Math.max(0, Math.round((now - at) / 60))
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`
}

export function records() {
  const $ = (id: string) => document.getElementById(id)!
  const title = $('song').firstChild as Text
  const deck = $('turntable'), cover = $('cover'), user = me.listenbrainz.trim()
  let now: Listen | undefined, recent: Listen[] = [], problem = '', loaded = 0, busy = false

  const squares = heard()

  /** Tries three times: a single dropped connection should not empty the turntable. */
  const get = async (what: string, tries = 3): Promise<Listen[]> => {
    try {
      const r = await fetch(`${API}${encodeURIComponent(user)}/${what}`, { signal: AbortSignal.timeout(10_000) })
      if (!r.ok) throw new Error(String(r.status))
      return (await r.json()).payload.listens
    } catch (e) {
      if (tries <= 1) throw e
      await new Promise((ok) => setTimeout(ok, 1500))
      return get(what, tries - 1)
    }
  }

  function show() {
    const top = now ?? recent[0]
    deck.classList.toggle('on', !!now)
    if (!top) {
      title.data = 'Quiet for now'
      $('artist').textContent = problem || 'When I put something on, it shows up here.'
      return
    }
    const t = top.track_metadata
    title.data = t.track_name
    $('artist').textContent = t.release_name ? `${t.artist_name}, from ${t.release_name}` : t.artist_name
    $('when').textContent = now ? 'Playing right now' : `Last played ${ago(top.listened_at ?? 0)}`
    // "Now playing" has no artwork of its own, so borrow it from a past listen of the same record.
    const art = [top, ...recent].find((l) => l.track_metadata.mbid_mapping?.caa_id && l.track_metadata.release_name === t.release_name && l.track_metadata.artist_name === t.artist_name)?.track_metadata.mbid_mapping
    if (art?.caa_id && art.caa_release_mbid) cover.setAttribute('href', `https://coverartarchive.org/release/${encodeURIComponent(art.caa_release_mbid)}/${Number(art.caa_id)}-250.jpg`)
    else cover.removeAttribute('href')
    $('recent').replaceChildren(...recent.slice(now ? 0 : 1, now ? 4 : 5).map((l) => {
      const li = document.createElement('li'), what = document.createElement('span'), b = document.createElement('b'), when = document.createElement('time')
      b.textContent = l.track_metadata.track_name
      what.append(b, l.track_metadata.artist_name)
      when.textContent = ago(l.listened_at ?? 0)
      li.append(what, when)
      return li
    }))
  }

  async function load() {
    if (!user || busy || Date.now() - loaded < EVERY - 1000) return
    busy = true
    const [playing, past] = await Promise.allSettled([get('playing-now'), get('listens?count=25')])
    // Keep the last songs on show, but never claim a stale one is still playing.
    now = playing.status === 'fulfilled' ? playing.value[0] : undefined
    if (past.status === 'fulfilled') recent = past.value
    problem = past.status === 'rejected' ? 'I could not reach ListenBrainz. It will try again in a minute.' : ''
    loaded = Date.now(); busy = false
    show()
    squares(recent.map((l) => l.listened_at ?? 0))
  }

  if (user) {
    const a = document.createElement('a')
    a.href = `https://listenbrainz.org/user/${encodeURIComponent(user)}/`
    a.textContent = 'All my listens on ListenBrainz'
    $('lb').append(a)
    void load()
    setInterval(() => { if (!document.hidden) void load() }, EVERY)
    document.addEventListener('visibilitychange', () => { if (!document.hidden) void load() })
  }
  return () => {
    const line = (l: Listen) => `${l.track_metadata.track_name} / ${l.track_metadata.artist_name}`
    if (!now && !recent.length) return [problem || 'The turntable is quiet.']
    return [...(now ? [`now      ${line(now)}`] : []), ...recent.slice(0, 5).map((l) => `${ago(l.listened_at ?? 0).padEnd(10)} ${line(l)}`)]
  }
}
