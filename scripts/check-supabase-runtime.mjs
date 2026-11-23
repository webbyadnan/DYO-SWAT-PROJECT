import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY
  ?? process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const secretKey = process.env.SUPABASE_SECRET_KEY

function requireSetting(name, value) {
  if (!value) throw new Error(`${name} is required for the hosted runtime check.`)
  return value
}

const url = requireSetting('SUPABASE_URL or VITE_SUPABASE_URL', supabaseUrl)
const publicKey = requireSetting(
  'SUPABASE_PUBLISHABLE_KEY or VITE_SUPABASE_PUBLISHABLE_KEY',
  publishableKey,
)
const serverKey = requireSetting('SUPABASE_SECRET_KEY', secretKey)

const clientOptions = {
  auth: {
    autoRefreshToken: false,
    detectSessionInUrl: false,
    persistSession: false,
  },
}

const publicClient = createClient(url, publicKey, clientOptions)
const serverClient = createClient(url, serverKey, clientOptions)

const results = []
let failed = false

function pass(check, detail) {
  results.push({ check, status: 'pass', detail })
}

function pending(check, detail) {
  results.push({ check, status: 'pending', detail })
}

function fail(check, error) {
  failed = true
  results.push({
    check,
    status: 'fail',
    detail: error?.code ? `Provider error ${error.code}.` : 'Provider request failed.',
  })
}

async function checkTable(table) {
  // A normal limited read is intentional. Some hosted PostgREST responses can make
  // HEAD-only checks appear successful even while a table is absent from the schema cache.
  const { error } = await serverClient.from(table).select('*').limit(1)
  if (error) fail(`schema:${table}`, error)
  else pass(`schema:${table}`, 'Table is reachable through the server client.')
}

for (const table of [
  'admin_profiles',
  'opportunities',
  'applications',
  'youth_profiles',
  'volunteer_registrations',
  'appointments',
  'facility_requests',
  'contact_messages',
  'audit_logs',
]) {
  await checkTable(table)
}

const { error: authError } = await serverClient.auth.admin.listUsers({ page: 1, perPage: 1 })
if (authError) fail('auth:admin-api', authError)
else pass('auth:admin-api', 'Server credentials can access the Auth administration API.')

const { data: activeAdmins, error: activeAdminError } = await serverClient
  .from('admin_profiles')
  .select('user_id')
  .eq('is_active', true)
  .limit(2)

if (activeAdminError) {
  fail('auth:active-admin', activeAdminError)
} else if ((activeAdmins?.length ?? 0) === 0) {
  pending('auth:active-admin', 'No active administrator profile exists yet.')
} else {
  pass('auth:active-admin', `${activeAdmins?.length ?? 0} active administrator profile(s) found.`)
}

const { data: buckets, error: bucketError } = await serverClient.storage.listBuckets()
if (bucketError) {
  fail('storage:application-documents', bucketError)
} else {
  const applicationBucket = buckets.find((bucket) => bucket.id === 'application-documents')
  if (!applicationBucket) fail('storage:application-documents')
  else if (applicationBucket.public) fail('storage:application-documents')
  else pass('storage:application-documents', 'Private application-document bucket is available.')
}

const { data: publicOpportunities, error: publicOpportunityError } = await publicClient
  .from('opportunities')
  .select('id')
  .limit(100)

if (publicOpportunityError) fail('rls:published-content', publicOpportunityError)
else pass('rls:published-content', `${publicOpportunities?.length ?? 0} opportunity record(s) visible anonymously.`)

const { data: publicApplications, error: publicApplicationError } = await publicClient
  .from('applications')
  .select('id')
  .limit(1)

if (publicApplicationError?.code === '42501') {
  pass('rls:private-submissions', 'Anonymous access to private applications is denied by database privileges.')
} else if (publicApplicationError) fail('rls:private-submissions', publicApplicationError)
else if ((publicApplications?.length ?? 0) > 0) fail('rls:private-submissions')
else pass('rls:private-submissions', 'No application records are visible anonymously.')

for (const result of results) {
  console.log(`${result.status.toUpperCase()} ${result.check} - ${result.detail}`)
}

if (failed) process.exitCode = 1
