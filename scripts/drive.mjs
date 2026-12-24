/**
 * Copies pictures and videos from one private Google Drive folder into the site at build time.
 * Each subfolder becomes a section. Needs GDRIVE_LOGIN and GDRIVE_FOLDER (see the README).
 *
 * There is no stored key. GitHub signs a short-lived token saying which repository is running, and
 * Google swaps it for an hour of read-only access as the service account the folder is shared with.
 *
 * The logs of a public repository are public, so this prints counts only: no names, IDs or addresses.
 */
import { createHash } from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { appendFile, copyFile, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import sharp from 'sharp'
import { convert, LONGEST, RECIPE } from './video.mjs'

const OUT = 'public/drive', LIST = 'src/gallery.json'
const MAX_FILES = 300, MAX_BYTES = 60e6
// GitHub Pages holds 1 GB. Converted videos are kept between runs in KEPT, so each is converted once.
const KEPT = '.cache/video', MAX_VIDEO = 2e9, MAX_ALL_VIDEO = 600e6, MINUTES = 12
const FOLDER = 'application/vnd.google-apps.folder'
class Problem extends Error {}

async function call(url, options, what, patience = 60_000) {
  for (let tries = 1; ; tries++) {
    let r
    try { r = await fetch(url, { ...options, signal: AbortSignal.timeout(patience) }) } catch { r = null }
    if (r?.ok) return r
    if (tries < 4 && (!r || r.status === 429 || r.status >= 500)) { await new Promise((ok) => setTimeout(ok, tries * 2000)); continue }
    throw new Problem(`${what} failed (${r ? `HTTP ${r.status}` : 'no answer'}).`)
  }
}

async function signIn(login) {
  const provider = login.match(/projects\/\d+\/locations\/global\/workloadIdentityPools\/[\w-]+\/providers\/[\w-]+/)?.[0]
  const robot = login.match(/[\w-]+@[\w.-]+\.iam\.gserviceaccount\.com/)?.[0]
  if (!provider || !robot) throw new Problem('GDRIVE_LOGIN is incomplete. Paste the whole line the setup printed.')
  const { ACTIONS_ID_TOKEN_REQUEST_URL: url, ACTIONS_ID_TOKEN_REQUEST_TOKEN: token } = process.env
  if (!url || !token) throw new Problem('This only works inside GitHub Actions, with id-token: write.')
  const audience = `//iam.googleapis.com/${provider}`, scope = 'https://www.googleapis.com/auth/drive.readonly'
  const json = (body, headers) => ({ method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) })

  const mine = await (await call(`${url}&audience=${encodeURIComponent(audience)}`, { headers: { authorization: `Bearer ${token}` } }, 'Asking GitHub for a token')).json()
  const swapped = await (await call('https://sts.googleapis.com/v1/token', json({
    grantType: 'urn:ietf:params:oauth:grant-type:token-exchange', requestedTokenType: 'urn:ietf:params:oauth:token-type:access_token',
    subjectTokenType: 'urn:ietf:params:oauth:token-type:jwt', scope: 'https://www.googleapis.com/auth/cloud-platform', audience, subjectToken: mine.value,
  }), 'Google recognising this repository')).json()
  const access = await (await call(`https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${robot}:generateAccessToken`,
    json({ scope: [scope], lifetime: '3600s' }, { authorization: `Bearer ${swapped.access_token}` }), 'Signing in as the service account')).json()
  return { authorization: `Bearer ${access.accessToken}` }
}

async function children(id, headers) {
  const found = []
  let pageToken = ''
  do {
    const q = new URLSearchParams({
      q: `'${id}' in parents and trashed = false`, pageSize: '1000', orderBy: 'createdTime desc', supportsAllDrives: 'true', includeItemsFromAllDrives: 'true',
      fields: 'nextPageToken,files(id,name,mimeType,description,md5Checksum,size,thumbnailLink,createdTime,modifiedTime,imageMediaMetadata/time)', ...(pageToken && { pageToken }),
    })
    const page = await (await call(`https://www.googleapis.com/drive/v3/files?${q}`, { headers }, 'Listing the folder')).json()
    found.push(...page.files)
    pageToken = page.nextPageToken
  } while (pageToken)
  return found
}

/** "blue_door-final.jpg" → "Blue door final"; a camera's own name (IMG_2041) says nothing, so it is dropped. */
export function title(name) {
  const t = name.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim()
  // Phones and apps name files with long codes: 6B1B555C-02F6-4513-…
  if (/^[\da-f]{8}( [\da-f]{4}){3} [\da-f]{12}\b/i.test(t) || /^(?=.*\d)[\da-f]{16,}$/i.test(t)) return ''
  if (/^(img|dsc[nf]?|pxl|mvimg|vid|mov|video|whatsapp video|screen ?recording|screenshot|whatsapp image|image|photo|picture)?[\s\d.()]*(wa\d+|at [\d. apm]+)?$/i.test(t)) return ''
  return t[0].toUpperCase() + t.slice(1)
}

/** The day a picture was made: from the camera, else the file name, else the oldest date Drive has. */
export function madeOn(file, now = Date.now()) {
  const name = file.name.match(/(?<!\d)((?:19|20)\d\d)[-_.]?(0[1-9]|1[0-2])[-_.]?(0[1-9]|[12]\d|3[01])(?!\d)/)
  const all = [
    ['camera', file.imageMediaMetadata?.time?.slice(0, 10).replace(/[:/]/g, '-')],
    ['name', name && name.slice(1, 4).join('-')],
    ['drive', [file.createdTime, file.modifiedTime].filter(Boolean).sort()[0]?.slice(0, 10)],
  ]
  // A camera with a flat battery says 1970 or 2000-00-00; such dates are passed over.
  return all.find(([, d]) => /^\d{4}-\d\d-\d\d$/.test(d ?? '') && Date.parse(d) > Date.UTC(1990) && Date.parse(d) < now + 864e5) ?? ['none', '']
}

const dated = { camera: 0, name: 0, drive: 0, none: 0 }

async function picture(file, headers) {
  let data
  // Phones save HEIC, which sharp cannot open; Drive's own JPEG preview stands in for it.
  if (/hei[cf]/.test(file.mimeType) || Number(file.size) > MAX_BYTES) {
    if (!file.thumbnailLink) return null
    const link = new URL(file.thumbnailLink.replace(/=s\d+$/, '=s1600'))
    if (link.protocol !== 'https:' || !link.hostname.endsWith('.googleusercontent.com')) return null
    data = await call(link, { headers }, 'Reading a preview')
  } else data = await call(`https://www.googleapis.com/drive/v3/files/${file.id}?alt=media&supportsAllDrives=true`, { headers }, 'Reading a picture')
  const buf = Buffer.from(await data.arrayBuffer())
  // The public name is a hash, so the Drive ID stays private.
  const name = createHash('sha256').update(`${file.id}${file.md5Checksum}`).digest('hex').slice(0, 16)
  try {
    // rotate() turns the picture upright; sharp then leaves out all metadata, GPS included.
    const img = sharp(buf, { limitInputPixels: 120e6 }).rotate()
    const big = await img.clone().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toFile(`${OUT}/${name}.webp`)
    await img.clone().resize(640, 960, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 76 }).toFile(`${OUT}/${name}-s.webp`)
    const [how, day] = madeOn(file)
    dated[how]++
    return { day, src: `./drive/${name}.webp`, small: `./drive/${name}-s.webp`, w: big.width, h: big.height, title: title(file.name), note: (file.description ?? '').trim().slice(0, 300) }
  } catch { return null }
}

const isVideo = (f) => f.mimeType.startsWith('video/') || (f.mimeType === 'application/octet-stream' && /\.(mp4|mov|m4v|webm|mkv|avi|3gp)$/i.test(f.name))
const films = { ok: 0, bytes: 0, cut: 0, later: 0, full: 0, used: new Set(), began: Date.now() }
let queue = Promise.resolve()
/** One at a time: a single conversion already uses the whole machine. */
const video = (file, headers) => (queue = queue.then(() => film(file, headers)))

async function film(file, headers) {
  const name = createHash('sha256').update(`${RECIPE}${file.id}${file.md5Checksum}`).digest('hex').slice(0, 16), base = `${KEPT}/${name}`
  let made = await readFile(`${base}.json`, 'utf8').then(JSON.parse, () => null)
  if (!made) {
    if (Number(file.size) > MAX_VIDEO) return null
    if (Date.now() - films.began > MINUTES * 60e3) { films.later++; return undefined }
    const raw = `${tmpdir()}/${name}`
    const data = await call(`https://www.googleapis.com/drive/v3/files/${file.id}?alt=media&supportsAllDrives=true`, { headers }, 'Reading a video', 600_000)
    try {
      await pipeline(Readable.fromWeb(data.body), createWriteStream(raw))
      made = await convert(raw, base)
    } catch { return null } finally { await rm(raw, { force: true }); await rm(`${base}.png`, { force: true }) }
  }
  films.used.add(name)
  const { size } = await stat(`${base}.mp4`)
  if (films.bytes + size > MAX_ALL_VIDEO) { films.full++; return undefined }
  films.bytes += size; films.ok++; films.cut += made.cut ? 1 : 0
  await Promise.all(['.mp4', '-l.mp4', '.webp', '-s.webp'].map((end) => copyFile(base + end, `${OUT}/${name}${end}`)))
  const [how, day] = madeOn({ ...file, imageMediaMetadata: { time: made.time } })
  dated[how]++
  return { day, src: `./drive/${name}.webp`, small: `./drive/${name}-s.webp`, video: `./drive/${name}.mp4`, loop: `./drive/${name}-l.mp4`, w: made.w, h: made.h, title: title(file.name), note: (file.description ?? '').trim().slice(0, 300) }
}

/** Forgets videos that left the folder, and tells the workflow which set it has now. */
async function tidy() {
  for (const f of await readdir(KEPT)) if (!films.used.has(f.slice(0, 16))) await rm(`${KEPT}/${f}`)
  const key = films.used.size ? createHash('sha256').update([...films.used].sort().join()).digest('hex').slice(0, 20) : ''
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `videos=${key}\n`)
}

async function main() {
  const { GDRIVE_LOGIN, GDRIVE_FOLDER } = process.env
  await rm(OUT, { recursive: true, force: true })
  await rm(LIST, { force: true })
  if (!GDRIVE_LOGIN && !GDRIVE_FOLDER) return console.log('Drive is not set up yet: building without the gallery.')
  if (!GDRIVE_LOGIN || !GDRIVE_FOLDER) throw new Problem(`${GDRIVE_LOGIN ? 'GDRIVE_FOLDER' : 'GDRIVE_LOGIN'} is missing.`)
  // Accepts the folder's link as well as its bare ID.
  const root = GDRIVE_FOLDER.trim().match(/(?:folders\/|^)([\w-]{10,})/)?.[1]
  if (!root) throw new Problem('GDRIVE_FOLDER is not a Drive folder link or ID.')

  const headers = await signIn(GDRIVE_LOGIN)
  try { await call(`https://www.googleapis.com/drive/v3/files/${root}?fields=id&supportsAllDrives=true`, { headers }, 'Opening the folder') } catch (e) {
    throw new Problem(`${e.message} Share the folder with the service account's address as Viewer, and check the Drive API is turned on.`)
  }
  await mkdir(OUT, { recursive: true })
  await mkdir(KEPT, { recursive: true })

  const sections = []
  let left = MAX_FILES, skipped = 0, shown = 0
  const folders = (await children(root, headers)).filter((f) => f.mimeType === FOLDER).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))
  for (const folder of folders) {
    const files = (await children(folder.id, headers)).filter((f) => isVideo(f) || (f.mimeType.startsWith('image/') && f.mimeType !== 'image/svg+xml')).slice(0, left)
    left -= files.length
    const done = new Array(files.length)
    let next = 0
    await Promise.all(Array.from({ length: 4 }, async () => { while (next < files.length) { const i = next++; done[i] = await (isVideo(files[i]) ? video : picture)(files[i], headers) } }))
    const pictures = done.filter(Boolean)
    skipped += done.filter((d) => d === null).length; shown += pictures.length
    // "1 Paintings" sorts first and shows as "Paintings".
    if (pictures.length) sections.push({ name: folder.name.replace(/^\d+[\s.)_-]+/, '').trim() || folder.name, pictures })
  }
  await writeFile(LIST, JSON.stringify(sections))
  await tidy()
  console.log(`Gallery: ${sections.length} sections, ${shown - films.ok} pictures, ${films.ok} videos${skipped ? `, ${skipped} skipped (could not be read)` : ''}.`)
  if (sections.length) console.log(`Dates: ${dated.camera} from the camera, ${dated.name} from the file name, ${dated.drive} from Drive.`)
  if (films.ok) console.log(`Videos: ${Math.round(films.bytes / 1e6)} MB${films.cut ? `, ${films.cut} cut to the first ${LONGEST / 60} minutes` : ''}.`)
  if (films.later) console.log(`::warning::${films.later} videos are left for the next run, to keep this one short.`)
  if (films.full) console.log(`::warning::${films.full} videos left out: together they are too big for GitHub Pages.`)
  if (!sections.length) console.log('::warning::No pictures or videos found. Put them in subfolders of the shared folder, such as Paintings.')
  if (!left) console.log(`::warning::Stopped at ${MAX_FILES} files.`)
}

if (process.argv[1]?.endsWith('drive.mjs')) {
  // A failure stops the deploy, so the last good site stays up. Only our own messages are printed.
  main().catch((e) => { console.log(`::error::${e instanceof Problem ? e.message : `Unexpected ${e?.name ?? 'error'} while reading Drive.`}`); process.exit(1) })
}
