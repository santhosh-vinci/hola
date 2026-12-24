/**
 * Turns whatever a phone records into something every browser plays: H.264 in an MP4, at most 1280 px,
 * with no metadata (so no GPS), plus a still and a small silent copy for the wall.
 */
import { execFile } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { promisify } from 'node:util'
import sharp from 'sharp'

const run = promisify(execFile)
export const LONGEST = 180
/** The wall plays a video whole, at its own speed, up to this many seconds. */
const ON_THE_WALL = 60
/** Change this when the settings below change, so old copies are not reused. */
export const RECIPE = 'v2'
let ready

/** GitHub's machines come without ffmpeg. It is fetched only when there is something new to convert. */
export const tools = () => (ready ??= run('ffmpeg', ['-version']).catch(async () => {
  if (!process.env.CI) throw new Error('ffmpeg is not installed')
  await run('sudo', ['apt-get', 'update', '-qq'])
  await run('sudo', ['apt-get', 'install', '-y', '-qq', '--no-install-recommends', 'ffmpeg'], { maxBuffer: 1e8 })
}))

const probe = async (file) => JSON.parse((await run('ffprobe', ['-v', 'error', '-of', 'json', '-show_format', '-show_streams', file], { maxBuffer: 1e8 })).stdout)

/** Writes `${base}.mp4`, `${base}-l.mp4`, `${base}.webp`, `${base}-s.webp` and `${base}.json`. */
export async function convert(input, base, minutes = 8) {
  await tools()
  const info = await probe(input), film = info.streams.find((s) => s.codec_type === 'video' && !s.disposition?.attached_pic)
  if (!film) throw new Error('no picture in it')
  const long = Number(info.format.duration) || 0, tags = { ...film.tags, ...info.format.tags }
  const bright = /arib-std-b67|smpte2084/.test(film.color_transfer ?? '')
  // Phones film in HDR; without this the colours come out grey.
  const flat = bright ? 'zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,' : ''
  const fit = (n) => `${flat}scale='if(gt(iw,ih),min(${n},iw),-2)':'if(gt(iw,ih),-2,min(${n},ih))',scale=trunc(iw/2)*2:trunc(ih/2)*2,setsar=1,format=yuv420p`
  const clean = ['-map_metadata', '-1', '-map_chapters', '-1', '-fflags', '+bitexact', '-sn', '-dn', '-movflags', '+faststart']
  const ff = (args) => run('ffmpeg', ['-v', 'error', '-nostdin', '-y', ...args], { timeout: minutes * 60e3, maxBuffer: 1e8 })
  const h264 = (crf, most) => ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(crf), '-maxrate', most, '-bufsize', '5M', '-fpsmax', '30']

  await ff(['-i', input, '-map', `0:${film.index}`, '-map', '0:a:0?', '-t', String(LONGEST), '-vf', fit(1280), ...h264(25, '2500k'), '-c:a', 'aac', '-b:a', '112k', '-ac', '2', ...clean, `${base}.mp4`])
  // A second in, where phones have usually found their focus.
  const at = String(Math.min(1, long / 3))
  await ff(['-i', `${base}.mp4`, '-t', String(ON_THE_WALL), '-an', '-vf', "scale='if(gt(iw,ih),-2,480)':'if(gt(iw,ih),480,-2)'", ...h264(29, '900k'), ...clean, `${base}-l.mp4`])
  await ff(['-ss', at, '-i', `${base}.mp4`, '-frames:v', '1', '-update', '1', `${base}.png`])
  const still = sharp(await readFile(`${base}.png`)), big = await still.clone().webp({ quality: 82 }).toFile(`${base}.webp`)
  await still.clone().resize(640, 960, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 76 }).toFile(`${base}-s.webp`)
  const time = tags['com.apple.quicktime.creationdate'] ?? tags.creation_time ?? ''
  const made = { w: big.width, h: big.height, time: time.slice(0, 10), cut: long > LONGEST + 1 }
  await writeFile(`${base}.json`, JSON.stringify(made))
  return made
}
