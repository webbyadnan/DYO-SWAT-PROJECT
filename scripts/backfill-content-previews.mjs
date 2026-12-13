import { createClient } from '@supabase/supabase-js'

/**
 * Repairs list-card summaries that were stored with the old hard character
 * slice. Run with --apply to write; the default is a dry run.
 *
 * Keep buildTextPreview in sync with api/_lib/textPreview.ts.
 */
const CARD_PREVIEW_LENGTH = 240

function buildTextPreview(value, maxLength = CARD_PREVIEW_LENGTH) {
  const normalized = value.replace(/\s+/g, ' ').trim()
  if (normalized.length <= maxLength) return normalized

  const window = normalized.slice(0, maxLength)
  const lastSpace = window.lastIndexOf(' ')
  const boundary = lastSpace >= Math.floor(maxLength * 0.6) ? lastSpace : maxLength
  const trimmed = window.slice(0, boundary).replace(/[\s,;:.!?\-–—]+$/u, '')
  return `${trimmed}…`
}

function requireSetting(name, value) {
  if (!value) throw new Error(`${name} is required.`)
  return value
}

const url = requireSetting('SUPABASE_URL or VITE_SUPABASE_URL', process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL)
const secretKey = requireSetting('SUPABASE_SECRET_KEY', process.env.SUPABASE_SECRET_KEY)
const apply = process.argv.includes('--apply')

const supabase = createClient(url, secretKey, {
  auth: { autoRefreshToken: false, detectSessionInUrl: false, persistSession: false },
})

let repaired = 0
let inspected = 0

for (const table of ['events', 'opportunities', 'programs']) {
  const { data, error } = await supabase.from(table).select('id,title,summary,description').limit(1000)
  if (error) throw new Error(`${table}: ${error.message}`)

  for (const row of data ?? []) {
    inspected += 1
    const summary = row.summary ?? ''
    const description = row.description ?? ''
    const truncated = description.length > summary.length && description.startsWith(summary)
    if (!truncated) continue

    const preview = buildTextPreview(description)
    repaired += 1
    console.log(`${apply ? 'UPDATE' : 'WOULD UPDATE'} ${table} ${row.id} | ${row.title}`)
    console.log(`  summary ${summary.length} -> ${preview.length} chars`)
    console.log(`  ${preview}`)

    if (!apply) continue
    const { error: updateError } = await supabase.from(table).update({ summary: preview }).eq('id', row.id)
    if (updateError) throw new Error(`${table} ${row.id}: ${updateError.message}`)
  }
}

console.log(`${apply ? 'Updated' : 'Would update'} ${repaired} of ${inspected} records.`)
if (!apply && repaired > 0) console.log('Re-run with --apply to write the previews.')
