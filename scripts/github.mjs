/** Saves the last year of public GitHub contributions to src/github.json. The site builds without it. */
import { rm, writeFile } from 'node:fs/promises'

const { GITHUB_TOKEN, GITHUB_REPOSITORY_OWNER: login } = process.env
const FILE = 'src/github.json'
const query = 'query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}'

await rm(FILE, { force: true })
for (let i = 1; GITHUB_TOKEN && login; i++) {
  try {
    const r = await fetch('https://api.github.com/graphql', {
      method: 'POST', headers: { authorization: `Bearer ${GITHUB_TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify({ query, variables: { login } }), signal: AbortSignal.timeout(15_000),
    })
    const cal = r.ok && (await r.json()).data?.user?.contributionsCollection.contributionCalendar
    if (!cal) throw new Error(`HTTP ${r.status}`)
    const days = cal.weeks.flatMap((w) => w.contributionDays).filter((d) => d.contributionCount).map((d) => [d.date, d.contributionCount])
    await writeFile(FILE, JSON.stringify({ total: cal.totalContributions, days }))
    console.log(`GitHub: ${cal.totalContributions} contributions on ${days.length} days.`)
    break
  } catch (e) {
    if (i === 4) { console.log(`::warning::GitHub contributions could not be read (${e.message}). Building without them.`); break }
    await new Promise((ok) => setTimeout(ok, 2000 * i))
  }
}
