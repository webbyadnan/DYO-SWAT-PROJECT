import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { readSupabaseServerEnvironment } from './serverEnv.js'
import type { Database } from './database.types.js'

let serverClient: SupabaseClient<Database> | undefined

export function getSupabaseServerClient(): SupabaseClient<Database> {
  if (serverClient) return serverClient

  const environment = readSupabaseServerEnvironment()
  serverClient = createClient<Database>(environment.SUPABASE_URL, environment.SUPABASE_SECRET_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
    global: { headers: { 'X-Client-Info': 'dyo-swat-api' } },
  })

  return serverClient
}
