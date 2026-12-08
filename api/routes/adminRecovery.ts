import { Router } from 'express'
import { z } from 'zod'
import type { ApiSuccess } from '../_lib/contracts.js'
import { HttpError } from '../_lib/errors.js'
import {
  supabaseAdminRecoveryPolicyProvider,
  supabaseAdminRecoverySender,
  supabaseInvalidRecoveryLimiter,
  type AdminRecoveryRateLimiter,
  type AdminRecoveryPolicyProvider,
  type AdminRecoverySender,
} from '../_lib/adminRecovery.js'
import { completeStaffPasswordReset, verifyStaffResetToken } from '../_lib/adminStaff.js'

const requestSchema = z.object({ email: z.string().trim().email().max(254) }).strict()
const resetTokenQuerySchema = z.object({ token: z.string().trim().min(16).max(256) })
const resetCompleteSchema = z.object({
  token: z.string().trim().min(16).max(256),
  newPassword: z.string().min(12).max(128),
}).strict()

interface RecoveryResponse {
  accepted: true
}

export function createAdminRecoveryRouter(
  sender: AdminRecoverySender = supabaseAdminRecoverySender,
  invalidLimiter: AdminRecoveryRateLimiter = supabaseInvalidRecoveryLimiter,
  policyProvider: AdminRecoveryPolicyProvider = supabaseAdminRecoveryPolicyProvider,
) {
  const router = Router()

  router.post('/recovery', async (request, response, next) => {
    try {
      const { email } = requestSchema.parse(request.body)
      const policy = await policyProvider.get()
      const isConfiguredEmail = email.trim().toLowerCase() === policy.recoveryEmail.toLowerCase()
      const result = await invalidLimiter.check(request, !isConfiguredEmail, policy)
      if (!result.allowed) {
        response.setHeader('retry-after', String(result.retryAfterSeconds))
        throw new HttpError(429, 'recovery_locked', 'Too many incorrect recovery attempts.')
      }
      if (isConfiguredEmail) {
        await sender.send(email)
      }

      const body: ApiSuccess<RecoveryResponse> = {
        data: { accepted: true },
        meta: { requestId: response.locals.requestId as string },
      }
      response.status(202).json(body)
    } catch (error) {
      next(error)
    }
  })

  router.get('/staff-reset', async (request, response, next) => {
    try {
      const { token } = resetTokenQuerySchema.parse(request.query)
      const data = await verifyStaffResetToken(token)
      const body: ApiSuccess<typeof data> = {
        data,
        meta: { requestId: response.locals.requestId as string },
      }
      response.status(200).json(body)
    } catch (error) {
      next(error)
    }
  })

  router.post('/staff-reset', async (request, response, next) => {
    try {
      const { token, newPassword } = resetCompleteSchema.parse(request.body)
      const requestId = typeof response.locals.requestId === 'string' ? response.locals.requestId : 'staff-reset'
      await completeStaffPasswordReset(token, newPassword, requestId)
      const body: ApiSuccess<{ status: 'updated' }> = {
        data: { status: 'updated' },
        meta: { requestId },
      }
      response.status(200).json(body)
    } catch (error) {
      next(error)
    }
  })

  return router
}
