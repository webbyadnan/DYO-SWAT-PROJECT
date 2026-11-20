import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'

const adminBrowserEnvironmentSchema = z.object({
  VITE_SUPABASE_URL: z.url(),
  VITE_SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
})

let browserClient: SupabaseClient | undefined

export class AdminSessionError extends Error {
  readonly code = 'permission_denied'

  constructor(message: string) {
    super(message)
    this.name = 'AdminSessionError'
  }
}

function getBrowserClient(): SupabaseClient {
  if (browserClient) return browserClient

  const environment = adminBrowserEnvironmentSchema.safeParse(import.meta.env)
  if (!environment.success) {
    throw new AdminSessionError('Admin API configuration is unavailable in this browser build.')
  }

  browserClient = createClient(
    environment.data.VITE_SUPABASE_URL,
    environment.data.VITE_SUPABASE_PUBLISHABLE_KEY,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
      global: { headers: { 'X-Client-Info': 'dyo-swat-admin' } },
    },
  )

  return browserClient
}

/** Returns the current Supabase access token for the protected internal API. */
export async function getAdminAccessToken(): Promise<string> {
  try {
    const { data, error } = await getBrowserClient().auth.getSession()
    if (error || !data.session?.access_token) {
      throw new AdminSessionError('Sign in with an active administrator account to continue.')
    }
    return data.session.access_token
  } catch (error) {
    if (error instanceof AdminSessionError) throw error
    throw new AdminSessionError('The administrator session could not be verified.')
  }
}
