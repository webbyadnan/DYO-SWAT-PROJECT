import { readFile, writeFile } from 'node:fs/promises'
import { basename, extname, resolve } from 'node:path'

const allowedExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp'])
const maximumBytes = 15 * 1024 * 1024
// Some official Facebook JPEGs are aggressively compressed even at 1280px.
// Reject tiny thumbnails while allowing legitimate high-resolution source files.
const minimumBytes = 50 * 1024

function argument(name) {
  const index = process.argv.indexOf(name)
  return index === -1 ? undefined : process.argv[index + 1]
}

function requiredEnvironment(name) {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(`Missing required server environment: ${name}`)
  return value
}

function safeFileName(value) {
  return value.replace(/[^A-Za-z0-9._-]/g, '-').replace(/-+/g, '-')
}

const manifestPath = argument('--manifest')
const outputPath = argument('--output')
const folder = argument('--folder') ?? '/dyo-swat/facebook-import'
if (!manifestPath || !outputPath) {
  throw new Error('Usage: node scripts/import-media-to-imagekit.mjs --manifest <path> --output <path> [--folder <folder>]')
}

const privateKey = requiredEnvironment('IMAGEKIT_PRIVATE_KEY')
const source = JSON.parse(await readFile(resolve(manifestPath), 'utf8'))
if (!Array.isArray(source.items) || source.items.length === 0) {
  throw new Error('The import manifest must contain a non-empty items array.')
}

const results = []
for (const item of source.items) {
  const filePath = resolve(String(item.path ?? ''))
  const extension = extname(filePath).toLowerCase()
  if (!allowedExtensions.has(extension)) {
    results.push({ sourceUrl: item.sourceUrl, status: 'rejected', reason: 'unsupported_file_type' })
    continue
  }

  const content = await readFile(filePath)
  if (content.byteLength < minimumBytes || content.byteLength > maximumBytes) {
    results.push({ sourceUrl: item.sourceUrl, status: 'rejected', reason: 'file_size_outside_limits' })
    continue
  }

  const form = new FormData()
  form.set('file', new Blob([content]), safeFileName(basename(filePath)))
  form.set('fileName', safeFileName(basename(filePath)))
  form.set('folder', folder)
  form.set('useUniqueFileName', 'false')
  form.set('overwriteFile', 'false')
  form.set('tags', ['dyo-swat', 'facebook-import', 'review-required'].join(','))

  try {
    const response = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
      method: 'POST',
      headers: {
        authorization: `Basic ${Buffer.from(`${privateKey}:`).toString('base64')}`,
      },
      body: form,
      signal: AbortSignal.timeout(60_000),
    })
    const body = await response.json().catch(() => null)
    if (!response.ok || !body?.fileId || !body?.url) {
      results.push({ sourceUrl: item.sourceUrl, status: 'failed', reason: `provider_http_${response.status}` })
      continue
    }
    results.push({
      sourceUrl: item.sourceUrl,
      sourceName: basename(filePath),
      altText: String(item.altText ?? 'Official DYO Swat activity photo; description pending review.'),
      credit: 'District Youth Affairs Swat official Facebook page',
      status: 'uploaded_review_required',
      imageKit: {
        fileId: body.fileId,
        name: body.name,
        url: body.url,
        filePath: body.filePath,
        width: body.width ?? null,
        height: body.height ?? null,
        size: body.size ?? content.byteLength,
      },
    })
  } catch {
    results.push({ sourceUrl: item.sourceUrl, status: 'failed', reason: 'provider_unreachable' })
  }
}

const summary = {
  requested: source.items.length,
  uploaded: results.filter((item) => item.status === 'uploaded_review_required').length,
  rejected: results.filter((item) => item.status === 'rejected').length,
  failed: results.filter((item) => item.status === 'failed').length,
}
await writeFile(resolve(outputPath), `${JSON.stringify({ generatedAt: new Date().toISOString(), folder, summary, results }, null, 2)}\n`)
console.log(JSON.stringify(summary))
