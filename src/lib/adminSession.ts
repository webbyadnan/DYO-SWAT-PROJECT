import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'

const adminBrowserEnvironmentSchema = z.object({
  VITE_SUPABASE_URL: z.url(),
  VITE_SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
})

export type AdminSessionFailureReason =
  | 'configuration'
  | 'no_session'
  | 'expired'
  | 'refresh_failed'
  | 'invalid_credentials'
  | 'network_error'
  | 'unknown'

export class AdminSessionError extends Error {
  readonly code = 'permission_denied'
  readonly reason: AdminSessionFailureReason

  constructor(reason: AdminSessionFailureReason, message: string) {
    super(message)
    this.name = 'AdminSessionError'
    this.reason = reason
  }
}

export interface AdminSessionSnapshot {
  accessToken: string
  /** Session expiry as Unix epoch milliseconds. */
  expiresAt: number | null
}

let browserClient: SupabaseClient | undefined

export function isAdminAuthConfigured(): boolean {
  return adminBrowserEnvironmentSchema.safeParse(import.meta.env).success
}

export function getAdminBrowserClient(): SupabaseClient {
  if (browserClient) return browserClient

  const environment = adminBrowserEnvironmentSchema.safeParse(import.meta.env)
  if (!environment.success) {
    throw new AdminSessionError('configuration', 'Admin API configuration is unavailable in this browser build.')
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

function snapshotFromSession(session: Session | null): AdminSessionSnapshot | null {
  if (!session?.access_token) return null
  return {
    accessToken: session.access_token,
    expiresAt: typeof session.expires_at === 'number' ? session.expires_at * 1000 : null,
  }
}

function isRetryableError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const candidate = error as { name?: unknown; status?: unknown }
  return typeof candidate.name === 'string'
    && /(retry|fetch|network|timeout|offline)/i.test(candidate.name)
    || candidate.status === 0
}

export async function getAdminSessionSnapshot(): Promise<AdminSessionSnapshot | null> {
  try {
    const { data, error } = await getAdminBrowserClient().auth.getSession()
    if (error) {
      throw new AdminSessionError('refresh_failed', 'The administrator session could not be verified.')
    }
    return snapshotFromSession(data.session)
  } catch (error) {
    if (error instanceof AdminSessionError) throw error
    throw new AdminSessionError('unknown', 'The administrator session could not be verified.')
  }
}

export async function refreshAdminSessionSnapshot(): Promise<AdminSessionSnapshot | null> {
  try {
    const { data, error } = await getAdminBrowserClient().auth.refreshSession()
    if (error) return null
    return snapshotFromSession(data.session)
  } catch {
    return null
  }
}

/** Returns the current Supabase access token for the protected internal API. */
export async function getAdminAccessToken(): Promise<string> {
  try {
    const snapshot = await getAdminSessionSnapshot()
    if (!snapshot) {
      throw new AdminSessionError('no_session', 'Sign in with an active administrator account to continue.')
    }

    if (snapshot.expiresAt !== null && snapshot.expiresAt <= Date.now() + 30_000) {
      const refreshed = await refreshAdminSessionSnapshot()
      if (!refreshed) {
        throw new AdminSessionError('expired', 'The administrator session has expired. Sign in again.')
      }
      return refreshed.accessToken
    }

    return snapshot.accessToken
  } catch (error) {
    if (error instanceof AdminSessionError) throw error
    throw new AdminSessionError('unknown', 'The administrator session could not be verified.')
  }
}

export async function signInAdmin(email: string, password: string): Promise<void> {
  try {
    const { error } = await getAdminBrowserClient().auth.signInWithPassword({ email, password })
    if (error) {
      throw new AdminSessionError(
        isRetryableError(error) ? 'network_error' : 'invalid_credentials',
        'The email or password was not accepted.',
      )
    }
  } catch (error) {
    if (error instanceof AdminSessionError) throw error
    throw new AdminSessionError('unknown', 'Sign-in is temporarily unavailable. Try again.')
  }
}

export async function signOutAdmin(): Promise<void> {
  try {
    const { error } = await getAdminBrowserClient().auth.signOut({ scope: 'local' })
    if (error) {
      throw new AdminSessionError('unknown', 'Sign-out is temporarily unavailable. Try again.')
    }
  } catch (error) {
    if (error instanceof AdminSessionError) throw error
    throw new AdminSessionError('unknown', 'Sign-out is temporarily unavailable. Try again.')
  }
}

/**
 * Supabase deliberately returns the same result for eligible and unknown addresses.
 * The browser adds no account-specific feedback and never exposes upstream error text.
 */
export async function requestAdminPasswordRecovery(email: string): Promise<void> {
  try {
    const { error } = await getAdminBrowserClient().auth.resetPasswordForEmail(email)
    if (error) {
      throw new AdminSessionError(
        isRetryableError(error) ? 'network_error' : 'unknown',
        'Recovery is temporarily unavailable. Try again.',
      )
    }
  } catch (error) {
    if (error instanceof AdminSessionError) throw error
    throw new AdminSessionError('unknown', 'Recovery is temporarily unavailable. Try again.')
  }
}

export function resetAdminBrowserClient(): void {
  browserClient = undefined
}
