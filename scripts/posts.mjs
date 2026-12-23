/** Turns posts/*.md into pages: blog/<file name>.html, plus src/posts.json for the links on the main page. */
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { marked } from 'marked'

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const NEAR = ['about', 'work', 'gallery', 'sketches', 'listening', 'notes']

const posts = []
for (const file of (await readdir('posts')).filter((f) => f.endsWith('.md'))) {
  const text = (await readFile(`posts/${file}`, 'utf8')).replace(/\r\n/g, '\n')
  const head = text.match(/^---\n([\s\S]*?)\n---\n/)
  const f = Object.fromEntries((head?.[1] ?? '').split('\n').filter((l) => l.includes(':')).map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]))
  if (!f.title || !/^\d{4}-\d\d-\d\d$/.test(f.date ?? '')) throw new Error(`posts/${file} must start with --- and have a title and a date like 2026-12-31.`)
  if (f.near && !NEAR.includes(f.near)) throw new Error(`posts/${file}: "near" must be one of ${NEAR.join(', ')}.`)
  posts.push({ slug: file.slice(0, -3).toLowerCase().replace(/[^a-z0-9]+/g, '-'), title: f.title, date: f.date, near: f.near || 'about', link: f.link || f.title, body: text.slice(head[0].length) })
}
posts.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title))

await rm('blog', { recursive: true, force: true })
await mkdir('blog')
for (const p of posts) {
  const day = new Date(p.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  const first = p.body.trim().split(/\n\s*\n/)[0].replace(/\s+/g, ' ').replace(/[*_`]|\[([^\]]*)\]\([^)]*\)/g, '$1').slice(0, 200)
  const back = { listening: 'records', notes: 'notebook' }[p.near] ?? p.near
  const others = posts.filter((o) => o !== p).slice(0, 5)
  await writeFile(`blog/${p.slug}.html`, `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(p.title)} · Santhosh</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${esc(first)}">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:type" content="article">
<link rel="icon" href="../favicon.png" type="image/png">
</head>
<body>
<header><a href="../index.html#${back}"><img src="../logo.png" width="44" height="44" alt=""> Back to where you were</a></header>
<main>
<h1>${esc(p.title)}</h1>
<p class="day"><time datetime="${p.date}">${day}</time></p>
${await marked.parse(p.body)}
</main>
${others.length ? `<footer>${others.map((o) => `<a href="./${o.slug}.html">${esc(o.title)}</a>`).join('\n')}</footer>` : ''}
<script type="module" src="/src/blog.ts"></script>
</body>
</html>
`)
}
await writeFile('src/posts.json', JSON.stringify(posts.map(({ body, ...p }) => p)))
console.log(`Posts: ${posts.length}.`)
