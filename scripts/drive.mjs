/**
 * Copies pictures from one private Google Drive folder into the site at build time.
 * Each subfolder becomes a section. Needs GDRIVE_KEY (a service account's JSON key) and GDRIVE_FOLDER.
 *
 * The logs of a public repository are public, so this prints counts only: no names, IDs or addresses.
 */
import { createHash, createSign } from 'node:crypto'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const OUT = 'public/drive', LIST = 'src/gallery.json'
const MAX_FILES = 300, MAX_BYTES = 60e6
const FOLDER = 'application/vnd.google-apps.folder'
class Problem extends Error {}

async function call(url, options, what) {
  for (let tries = 1; ; tries++) {
    let r
    try { r = await fetch(url, { ...options, signal: AbortSignal.timeout(60_000) }) } catch { r = null }
    if (r?.ok) return r
    if (tries < 4 && (!r || r.status === 429 || r.status >= 500)) { await new Promise((ok) => setTimeout(ok, tries * 2000)); continue }
    throw new Problem(`${what} failed (${r ? `HTTP ${r.status}` : 'no answer'}).`)
  }
}

async function signIn(raw) {
  let key
  try { key = JSON.parse(raw) } catch { throw new Problem('GDRIVE_KEY is not valid JSON. Paste the whole key file, from { to }.') }
  if (!key.client_email || !key.private_key) throw new Problem('GDRIVE_KEY is not a service account key.')
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), now = Math.floor(Date.now() / 1000)
  const aud = 'https://oauth2.googleapis.com/token'
  const claim = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: key.client_email, scope: 'https://www.googleapis.com/auth/drive.readonly', aud, iat: now, exp: now + 3600 })}`
  let signed
  try { signed = createSign('RSA-SHA256').update(claim).sign(key.private_key, 'base64url') } catch { throw new Problem('The private key in GDRIVE_KEY could not be used. Paste the file again, unchanged.') }
  const r = await call(aud, { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${claim}.${signed}` }) }, 'Signing in to Google')
  return { authorization: `Bearer ${(await r.json()).access_token}` }
}

async function children(id, headers) {
  const found = []
  let pageToken = ''
  do {
    const q = new URLSearchParams({
      q: `'${id}' in parents and trashed = false`, pageSize: '1000', orderBy: 'createdTime desc', supportsAllDrives: 'true', includeItemsFromAllDrives: 'true',
      fields: 'nextPageToken,files(id,name,mimeType,description,md5Checksum,size,thumbnailLink)', ...(pageToken && { pageToken }),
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
  if (/^(img|dsc[nf]?|pxl|mvimg|screenshot|whatsapp image|image|photo|picture)?[\s\d.()]*(wa\d+|at [\d. apm]+)?$/i.test(t)) return ''
  return t[0].toUpperCase() + t.slice(1)
}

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
    return { src: `./drive/${name}.webp`, small: `./drive/${name}-s.webp`, w: big.width, h: big.height, title: title(file.name), note: (file.description ?? '').trim().slice(0, 300) }
  } catch { return null }
}

async function main() {
  const { GDRIVE_KEY, GDRIVE_FOLDER } = process.env
  await rm(OUT, { recursive: true, force: true })
  await rm(LIST, { force: true })
  if (!GDRIVE_KEY && !GDRIVE_FOLDER) return console.log('Drive is not set up yet: building without the gallery.')
  if (!GDRIVE_KEY || !GDRIVE_FOLDER) throw new Problem(`${GDRIVE_KEY ? 'GDRIVE_FOLDER' : 'GDRIVE_KEY'} is missing.`)
  // Accepts the folder's link as well as its bare ID.
  const root = GDRIVE_FOLDER.trim().match(/(?:folders\/|^)([\w-]{10,})/)?.[1]
  if (!root) throw new Problem('GDRIVE_FOLDER is not a Drive folder link or ID.')

  const headers = await signIn(GDRIVE_KEY)
  try { await call(`https://www.googleapis.com/drive/v3/files/${root}?fields=id&supportsAllDrives=true`, { headers }, 'Opening the folder') } catch (e) {
    throw new Problem(`${e.message} Share the folder with the service account's address as Viewer, and check the Drive API is turned on.`)
  }
  await mkdir(OUT, { recursive: true })

  const sections = []
  let left = MAX_FILES, skipped = 0
  const folders = (await children(root, headers)).filter((f) => f.mimeType === FOLDER).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))
  for (const folder of folders) {
    const files = (await children(folder.id, headers)).filter((f) => f.mimeType.startsWith('image/') && f.mimeType !== 'image/svg+xml').slice(0, left)
    left -= files.length
    const done = new Array(files.length)
    let next = 0
    await Promise.all(Array.from({ length: 4 }, async () => { while (next < files.length) { const i = next++; done[i] = await picture(files[i], headers) } }))
    const pictures = done.filter(Boolean)
    skipped += files.length - pictures.length
    // "1 Paintings" sorts first and shows as "Paintings".
    if (pictures.length) sections.push({ name: folder.name.replace(/^\d+[\s.)_-]+/, '').trim() || folder.name, pictures })
  }
  await writeFile(LIST, JSON.stringify(sections))
  console.log(`Gallery: ${sections.length} sections, ${MAX_FILES - left - skipped} pictures${skipped ? `, ${skipped} skipped (could not be read)` : ''}.`)
  if (!sections.length) console.log('::warning::No pictures found. Put them in subfolders of the shared folder, such as Paintings.')
  if (!left) console.log(`::warning::Stopped at ${MAX_FILES} pictures.`)
}

if (process.argv[1]?.endsWith('drive.mjs')) {
  // A failure stops the deploy, so the last good site stays up. Only our own messages are printed.
  main().catch((e) => { console.log(`::error::${e instanceof Problem ? e.message : `Unexpected ${e?.name ?? 'error'} while reading Drive.`}`); process.exit(1) })
}
