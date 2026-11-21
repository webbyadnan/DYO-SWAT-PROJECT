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
const { data: buckets, error: listError } = await client.storage.listBuckets()

if (listError) throw new Error(`Unable to inspect hosted storage (${listError.name}).`)

const existing = buckets.find((bucket) => bucket.id === bucketId)

if (existing?.public) {
  throw new Error('The application-documents bucket exists but is public; refusing to continue.')
}

if (existing) {
  console.log('Private application-documents bucket already exists; no change required.')
  process.exit(0)
}

const { error: createError } = await client.storage.createBucket(bucketId, {
  public: false,
  fileSizeLimit: 10 * 1024 * 1024,
  allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
})

if (createError) throw new Error(`Unable to create the private document bucket (${createError.name}).`)

console.log('Created private application-documents bucket with the approved restrictions.')
