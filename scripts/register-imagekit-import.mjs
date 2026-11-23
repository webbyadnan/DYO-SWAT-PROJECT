import { readFile } from 'node:fs/promises'
import { extname, resolve } from 'node:path'
import { createClient } from '@supabase/supabase-js'

function argumentsFor(name) {
  return process.argv.flatMap((value, index) => value === name ? [process.argv[index + 1]] : []).filter(Boolean)
}

function requireEnvironment(name, ...fallbacks) {
  for (const key of [name, ...fallbacks]) {
    const value = process.env[key]?.trim()
    if (value) return value
  }
  throw new Error(`Missing required server environment: ${name}`)
}

function mimeType(fileName) {
  const extension = extname(fileName).toLowerCase()
  if (extension === '.png') return 'image/png'
  if (extension === '.webp') return 'image/webp'
  return 'image/jpeg'
}

const manifestPaths = argumentsFor('--manifest')
if (manifestPaths.length === 0) {
  throw new Error('Usage: node scripts/register-imagekit-import.mjs --manifest <results.json> [--manifest <results.json>]')
}

const url = requireEnvironment('SUPABASE_URL', 'VITE_SUPABASE_URL')
const secret = requireEnvironment('SUPABASE_SECRET_KEY')
const client = createClient(url, secret, {
  auth: { autoRefreshToken: false, detectSessionInUrl: false, persistSession: false },
})

const records = []
for (const manifestPath of manifestPaths) {
  const manifest = JSON.parse(await readFile(resolve(manifestPath), 'utf8'))
  for (const result of manifest.results ?? []) {
    if (result.status !== 'uploaded_review_required' || !result.imageKit?.fileId) continue
    records.push({
      imagekit_file_id: result.imageKit.fileId,
      imagekit_path: result.imageKit.filePath,
      url: result.imageKit.url,
      file_name: result.imageKit.name ?? result.sourceName,
      mime_type: mimeType(result.imageKit.name ?? result.sourceName ?? ''),
      size_bytes: result.imageKit.size ?? null,
      width: result.imageKit.width ?? null,
      height: result.imageKit.height ?? null,
      alt_text: result.altText ?? 'Official DYO Swat activity photo; description pending review.',
      caption: null,
      credit: result.credit ?? 'District Youth Affairs Swat official Facebook page',
      status: 'draft',
    })
  }
}

if (records.length === 0) throw new Error('No successfully uploaded ImageKit assets were found.')

const { data, error } = await client
  .from('media_assets')
  .upsert(records, { onConflict: 'imagekit_file_id' })
  .select('id')

if (error) throw new Error(`Media registration failed (${error.code ?? 'provider_error'}).`)
console.log(JSON.stringify({ requested: records.length, registered: data?.length ?? 0, status: 'draft' }))
