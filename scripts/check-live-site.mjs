// Checks a deployed frontend by content, not only status. Read-only GET requests.
//
//   node scripts/check-live-site.mjs [--base https://getakeed.com] [--attempts 8] [--delay 20]
//
// Checks every help guide in every language, every sitemap address, the home
// and login pages, /api/health and the cache header on build files. Failed
// checks are retried (a new Worker version takes a short time to reach every
// location); the script exits 1 if any still fail after the last attempt.
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import matter from 'gray-matter'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function option(name, fallback) {
  const index = process.argv.indexOf(`--${name}`)
  return index !== -1 && process.argv[index + 1]
    ? process.argv[index + 1]
    : fallback
}

const base = option('base', 'https://getakeed.com').replace(/\/$/, '')
const attempts = Number(option('attempts', '8'))
const delaySeconds = Number(option('delay', '20'))
const concurrency = 4

function decodeEntities(text) {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

function helpGuides() {
  const docsRoot = path.join(root, 'content', 'docs')
  return readdirSync(docsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap(({ name: locale }) =>
      readdirSync(path.join(docsRoot, locale))
        .filter((fileName) => fileName.endsWith('.md'))
        .map((fileName) => {
          const { data } = matter(
            readFileSync(path.join(docsRoot, locale, fileName), 'utf8')
          )
          const slug = String(data.slug ?? fileName.replace(/\.md$/, ''))
          return { locale, slug, title: String(data.title).trim() }
        })
    )
}

async function get(pathOrUrl) {
  const url = pathOrUrl.startsWith('http') ? pathOrUrl : `${base}${pathOrUrl}`
  const response = await fetch(url, {
    redirect: 'manual',
    headers: { 'user-agent': 'akeed-live-check' },
    signal: AbortSignal.timeout(30_000),
  })
  return {
    status: response.status,
    headers: response.headers,
    body: await response.text(),
  }
}

function expect(condition, message) {
  if (!condition) throw new Error(message)
}

function pageCheck(name, pathname, verify) {
  return {
    name,
    async run() {
      const page = await get(pathname)
      expect(page.status === 200, `status ${page.status}`)
      verify(decodeEntities(page.body))
    },
  }
}

function buildChecks() {
  const guides = helpGuides()
  const checks = []

  for (const locale of new Set(guides.map((guide) => guide.locale))) {
    checks.push(
      pageCheck(`home ${locale}`, `/${locale}`, (html) => {
        expect(html.includes(`lang="${locale}"`), `no lang="${locale}"`)
        expect(/<title>[^<]+<\/title>/.test(html), 'no title')
      }),
      pageCheck(`login ${locale}`, `/${locale}/login`, (html) => {
        expect(html.includes('type="password"'), 'no password field')
      })
    )
  }

  for (const guide of guides) {
    checks.push(
      pageCheck(
        `guide ${guide.locale}/${guide.slug}`,
        `/${guide.locale}/docs/${guide.slug}`,
        (html) => {
          const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? ''
          expect(title.includes(guide.title), `title is "${title}"`)
          expect(html.includes(`>${guide.title}<`), 'guide heading missing')
        }
      )
    )
  }

  checks.push({
    name: 'sitemap',
    async run() {
      const sitemap = await get('/sitemap.xml')
      expect(sitemap.status === 200, `status ${sitemap.status}`)
      const links = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
        ([, link]) => decodeEntities(link)
      )
      for (const guide of guides) {
        const address = `/${guide.locale}/docs/${guide.slug}`
        expect(
          links.some((link) => new URL(link).pathname === address),
          `missing ${address}`
        )
      }
      const failed = []
      await eachLimited(links, async (link) => {
        const target = new URL(link)
        const page = await get(`${base}${target.pathname}${target.search}`)
        if (page.status !== 200)
          failed.push(`${target.pathname} ${page.status}`)
      })
      expect(failed.length === 0, `links failing: ${failed.join(', ')}`)
    },
  })

  checks.push({
    name: 'api health',
    async run() {
      const health = await get('/api/health')
      expect(health.status === 200, `status ${health.status}`)
      expect(JSON.parse(health.body).status === 'ok', health.body.slice(0, 200))
    },
  })

  checks.push({
    name: 'build file cache header',
    async run() {
      const home = await get('/en')
      const chunk = home.body.match(/\/_next\/static\/[^"'\s]+\.js/)?.[0]
      expect(chunk, 'no build file referenced from /en')
      const file = await get(chunk)
      expect(file.status === 200, `${chunk} status ${file.status}`)
      const cacheControl = file.headers.get('cache-control') ?? ''
      expect(
        cacheControl.includes('max-age=31536000') &&
          cacheControl.includes('immutable'),
        `${chunk} cache-control "${cacheControl}"`
      )
    },
  })

  return checks
}

async function eachLimited(items, work) {
  const queue = [...items]
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (queue.length > 0) await work(queue.shift())
    })
  )
}

async function main() {
  let pending = buildChecks()
  const total = pending.length
  console.log(`Checking ${base}: ${total} checks`)

  for (
    let attempt = 1;
    attempt <= attempts && pending.length > 0;
    attempt += 1
  ) {
    if (attempt > 1) {
      console.log(
        `Retrying ${pending.length} in ${delaySeconds}s (attempt ${attempt}/${attempts})`
      )
      await new Promise((resolve) => setTimeout(resolve, delaySeconds * 1000))
    }
    const failures = []
    await eachLimited(pending, async (check) => {
      try {
        await check.run()
      } catch (error) {
        failures.push({ check, reason: error.message })
      }
    })
    pending = failures.map(({ check }) => check)
    if (attempt === attempts || pending.length === 0) {
      for (const { check, reason } of failures)
        console.log(`FAIL ${check.name}: ${reason}`)
    }
  }

  if (pending.length > 0) {
    console.log(`${pending.length} of ${total} checks failed`)
    process.exit(1)
  }
  console.log(`All ${total} checks passed`)
}

await main()
