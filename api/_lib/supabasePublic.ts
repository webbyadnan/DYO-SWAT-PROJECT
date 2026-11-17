import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { readSupabasePublicEnvironment } from './serverEnv.js'
import type { Database } from './database.types.js'

let publicClient: SupabaseClient<Database> | undefined

export function getSupabasePublicClient(): SupabaseClient<Database> {
  if (publicClient) return publicClient

  const environment = readSupabasePublicEnvironment()
  publicClient = createClient<Database>(environment.SUPABASE_URL, environment.SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
    global: { headers: { 'X-Client-Info': 'dyo-swat-public-api' } },
  })

  return publicClient
}
