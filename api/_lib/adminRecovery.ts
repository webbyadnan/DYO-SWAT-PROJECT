import { createHash } from 'node:crypto'
import type { Request } from 'express'
import { z } from 'zod'
import { HttpError } from './errors.js'
import { readAdminRecoveryEnvironment } from './serverEnv.js'
import { getSupabaseServerClient } from './supabaseServer.js'

export interface AdminRecoveryRateLimiter {
  check(request: Request, invalidAttempt: boolean, policy: AdminRecoveryPolicy): Promise<{ allowed: boolean; retryAfterSeconds: number }>
}

export interface AdminRecoverySender {
  send(email: string): Promise<void>
}

export interface AdminRecoveryPolicy {
  recoveryEmail: string
  maxIncorrectAttempts: number
  lockSeconds: number
}

export interface AdminRecoveryPolicyProvider {
  get(): Promise<AdminRecoveryPolicy>
}

const storedPolicySchema = z.object({
  recoveryEmail: z.string().trim().email().max(254),
  maxIncorrectAttempts: z.coerce.number().int().min(2).max(10),
  lockHours: z.coerce.number().int().min(1).max(168),
})

function clientAddress(request: Request): string {
  const forwarded = request.headers['x-forwarded-for']
  const firstForwarded = Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0]
  return firstForwarded?.trim() || request.headers['x-real-ip']?.toString().trim() || request.ip || 'unknown'
}

export const supabaseAdminRecoveryPolicyProvider: AdminRecoveryPolicyProvider = {
  async get() {
    const environment = readAdminRecoveryEnvironment()
    const { data, error } = await getSupabaseServerClient().from('site_settings')
      .select('value').eq('key', 'security').eq('is_public', false).maybeSingle()
    if (error) throw new HttpError(503, 'recovery_policy_unavailable', 'Password recovery is temporarily unavailable.')
    const candidate = data?.value && typeof data.value === 'object' && !Array.isArray(data.value)
      ? data.value
      : { recoveryEmail: environment.ADMIN_RECOVERY_EMAIL, maxIncorrectAttempts: 3, lockHours: 24 }
    const policy = storedPolicySchema.safeParse(candidate)
    if (!policy.success) throw new HttpError(503, 'recovery_policy_unavailable', 'Password recovery is temporarily unavailable.')
    return {
      recoveryEmail: policy.data.recoveryEmail,
      maxIncorrectAttempts: policy.data.maxIncorrectAttempts,
      lockSeconds: policy.data.lockHours * 3600,
    }
  },
}

export const supabaseInvalidRecoveryLimiter: AdminRecoveryRateLimiter = {
  async check(request, invalidAttempt, policy) {
    const environment = readAdminRecoveryEnvironment()
    const keyHash = createHash('sha256')
      .update(`${environment.PUBLIC_RATE_LIMIT_SECRET}:admin-recovery:${clientAddress(request)}`)
      .digest('hex')
    const client = getSupabaseServerClient()
    if (!invalidAttempt) {
      const { data, error } = await client.from('public_request_limits')
        .select('window_started_at,request_count')
        .eq('scope', 'admin-recovery-invalid-email')
        .eq('key_hash', keyHash)
        .maybeSingle()
      if (error) throw new HttpError(503, 'rate_limit_unavailable', 'Password recovery is temporarily unavailable.')
      if (!data || data.request_count < policy.maxIncorrectAttempts) return { allowed: true, retryAfterSeconds: 0 }
      const retryAfterSeconds = Math.max(0, Math.ceil((Date.parse(data.window_started_at) + policy.lockSeconds * 1000 - Date.now()) / 1000))
      return { allowed: retryAfterSeconds === 0, retryAfterSeconds }
    }

    const { data, error } = await client.rpc('consume_public_rate_limit', {
      p_scope: 'admin-recovery-invalid-email',
      p_key_hash: keyHash,
      p_window_seconds: policy.lockSeconds,
      // The configured final invalid attempt is rejected and starts the lock.
      p_request_limit: policy.maxIncorrectAttempts - 1,
    })
    if (error || !data?.[0]) {
      throw new HttpError(503, 'rate_limit_unavailable', 'Password recovery is temporarily unavailable.')
    }
    return { allowed: data[0].allowed, retryAfterSeconds: data[0].retry_after_seconds }
  },
}

export const supabaseAdminRecoverySender: AdminRecoverySender = {
  async send(email) {
    const { error } = await getSupabaseServerClient().auth.resetPasswordForEmail(email)
    if (error) throw new HttpError(503, 'recovery_unavailable', 'Password recovery is temporarily unavailable.')
  },
}
