import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL
const serviceKey = process.env.SUPABASE_SECRET_KEY

if (!supabaseUrl || !serviceKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SECRET_KEY in environment.')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const backupPath = join(process.cwd(), 'supabase', 'seed', 'yndsedp_batches_1_to_4_backup.json')
const raw = await readFile(backupPath, 'utf8')
const backup = JSON.parse(raw)

console.log(`Loaded backup: ${backup.program_applications.length} applications, ${backup.program_batches.length} batches`)

const batches = backup.program_batches.map((b) => ({
  program_slug: b.program_slug || 'yndsedp-2026',
  batch_number: b.batch_number,
  created_at: b.created_at,
}))

const { error: batchError } = await supabase
  .from('yndsedp_batches')
  .upsert(batches, { onConflict: 'program_slug,batch_number', ignoreDuplicates: true })

if (batchError) {
  console.error('Failed to upsert yndsedp_batches:', batchError)
  process.exit(1)
}
console.log(`Seeded ${batches.length} batches.`)

const applications = backup.program_applications.map((a) => ({
  registration_id: a.registration_id,
  program_slug: a.program_slug || 'yndsedp-2026',
  program_title: a.program_title || 'Youth NexGen Digital Skills & Entrepreneurship Development Program (YNDSEDP)',
  course_applied: a.course_applied,
  full_name: a.full_name,
  father_name: a.father_name,
  email: a.email ?? null,
  cnic: a.cnic ?? null,
  gender: a.gender ?? null,
  qualification: a.qualification ?? null,
  whatsapp: a.whatsapp ?? null,
  domicile_url: a.domicile_url ?? null,
  domicile_filename: a.domicile_filename ?? null,
  status: a.status || 'Applied',
  batch_number: a.batch_number ?? 1,
  interview_date: a.interview_date ? String(a.interview_date).slice(0, 10) : '2026-09-29',
  interview_status: a.interview_status || 'Pending',
  interview_score: a.interview_score ?? null,
  interview_rubric: a.interview_rubric ?? {},
  interview_notes: a.interview_notes ?? null,
  interviewer_name: a.interviewer_name ?? null,
  interviewer_id: a.interviewer_id ?? null,
  interviewer_email: a.interviewer_email ?? null,
  interview_claimed_by: a.interview_claimed_by ?? null,
  interview_claimed_by_name: a.interview_claimed_by_name ?? null,
  interview_claimed_at: a.interview_claimed_at ?? null,
  confirmation: a.confirmation ?? true,
  created_at: a.created_at,
  updated_at: a.updated_at,
}))

for (let i = 0; i < applications.length; i += 100) {
  const chunk = applications.slice(i, i + 100)
  const { error } = await supabase
    .from('program_applications')
    .upsert(chunk, { onConflict: 'registration_id', ignoreDuplicates: true })
  if (error) {
    console.error(`Failed seeding applications chunk ${i}:`, error)
    process.exit(1)
  }
}
console.log(`Seeded ${applications.length} applications.`)

if (Array.isArray(backup.program_content) && backup.program_content.length > 0) {
  for (const row of backup.program_content) {
    const { error } = await supabase
      .from('program_content')
      .upsert(
        {
          program_slug: row.program_slug,
          content: row.content,
          updated_at: row.updated_at ?? new Date().toISOString(),
          updated_by: row.updated_by ?? null,
        },
        { onConflict: 'program_slug', ignoreDuplicates: true },
      )
    if (error) {
      console.error('Failed seeding program_content:', error)
      process.exit(1)
    }
  }
  console.log(`Seeded ${backup.program_content.length} program_content records.`)
}

const formSetting = Array.isArray(backup.site_settings)
  ? backup.site_settings.find((s) => s.setting_key === 'yndsedp_form_status')
  : null

const { error: settingError } = await supabase.from('site_settings').upsert(
  {
    key: 'yndsedp_form_status',
    value: formSetting?.setting_value || 'closed',
    description: 'YNDSEDP public registration form status (open or closed)',
    is_public: true,
  },
  { onConflict: 'key', ignoreDuplicates: true },
)

if (settingError) {
  console.error('Failed seeding site_settings:', settingError)
  process.exit(1)
}
console.log('YNDSEDP seed completed successfully.')
