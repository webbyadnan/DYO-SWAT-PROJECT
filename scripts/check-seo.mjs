import { readFile } from 'node:fs/promises'

const origin = 'https://youthaffairsswat.com'
const [robots, sitemapIndex, pageSitemap, html, routesSource, vercelSource] = await Promise.all([
  readFile(new URL('../public/robots.txt', import.meta.url), 'utf8'),
  readFile(new URL('../public/sitemap.xml', import.meta.url), 'utf8'),
  readFile(new URL('../public/sitemap-pages.xml', import.meta.url), 'utf8'),
  readFile(new URL('../index.html', import.meta.url), 'utf8'),
  readFile(new URL('../src/routes/routeDefinitions.ts', import.meta.url), 'utf8'),
  readFile(new URL('../vercel.json', import.meta.url), 'utf8'),
])

function assert(condition, message) {
  if (!condition) throw new Error(`SEO check failed: ${message}`)
}

assert(robots.includes(`Sitemap: ${origin}/sitemap.xml`), 'robots.txt must advertise the root sitemap')
assert(robots.includes('Allow: /api/public/sitemap.xml'), 'robots.txt must allow the dynamic sitemap')
assert(sitemapIndex.includes(`${origin}/sitemap-pages.xml`), 'sitemap index must include static pages')
assert(sitemapIndex.includes(`${origin}/api/public/sitemap.xml`), 'sitemap index must include managed detail pages')

const privatePaths = ['/apply', '/register', '/volunteer', '/application-status', '/mentor-booking', '/dyo-admin']
for (const path of privatePaths) {
  assert(!pageSitemap.includes(`<loc>${origin}${path}</loc>`), `${path} must not be in the public sitemap`)
}

const routePaths = [...routesSource.matchAll(/\{ path: '([^']+)'/g)].map((match) => match[1])
const transactional = new Set(privatePaths.map((path) => path.slice(1)))
for (const path of routePaths.filter((path) => !path.includes(':') && !transactional.has(path))) {
  assert(pageSitemap.includes(`<loc>${origin}/${path}</loc>`), `/${path} is missing from sitemap-pages.xml`)
}

assert(html.includes(`<link rel="canonical" href="${origin}/"`), 'homepage canonical URL is missing')
assert(html.includes('id="dyo-structured-data"'), 'initial organization structured data is missing')
assert(html.includes('property="og:image:alt"'), 'Open Graph image alt text is missing')
assert(html.includes('name="googlebot"'), 'Googlebot directives are missing')

const structuredMatch = html.match(/<script id="dyo-structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/)
assert(structuredMatch, 'structured data script cannot be read')
JSON.parse(structuredMatch[1])

const vercel = JSON.parse(vercelSource)
assert(Array.isArray(vercel.headers), 'Vercel headers are invalid')
assert(vercel.headers.some((entry) => entry.source.includes('dyo-admin') && entry.headers?.some((header) => header.key === 'X-Robots-Tag')), 'administrator routes need an X-Robots-Tag header')

console.log('SEO files, sitemap coverage, structured data and private-route rules are valid.')
