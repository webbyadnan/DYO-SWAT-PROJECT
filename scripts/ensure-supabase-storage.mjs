import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL
const secretKey = process.env.SUPABASE_SECRET_KEY

if (!supabaseUrl || !secretKey) {
  throw new Error('Supabase URL and server secret are required to verify hosted storage.')
}

const client = createClient(supabaseUrl, secretKey, {
  auth: {
    autoRefreshToken: false,
    detectSessionInUrl: false,
    persistSession: false,
  },
})

const bucketId = 'application-documents'
const allowedMimeTypes = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]
const fileSizeLimit = 10 * 1024 * 1024
const { data: buckets, error: listError } = await client.storage.listBuckets()

if (listError) throw new Error(`Unable to inspect hosted storage (${listError.name}).`)

const existing = buckets.find((bucket) => bucket.id === bucketId)

if (existing?.public) {
  throw new Error('The application-documents bucket exists but is public; refusing to continue.')
}

if (existing) {
  const { error: updateError } = await client.storage.updateBucket(bucketId, {
    public: false,
    fileSizeLimit,
    allowedMimeTypes,
  })
  if (updateError) throw new Error(`Unable to update the private document bucket (${updateError.name}).`)
  console.log('Updated private application-documents bucket restrictions.')
  process.exit(0)
}

const { error: createError } = await client.storage.createBucket(bucketId, {
  public: false,
  fileSizeLimit,
  allowedMimeTypes,
})

if (createError) throw new Error(`Unable to create the private document bucket (${createError.name}).`)

console.log('Created private application-documents bucket with the approved restrictions.')
