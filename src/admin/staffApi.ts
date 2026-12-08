import { z } from 'zod'
import {
  adminStaffCreateSchema,
  adminStaffListSchema,
  adminStaffRecordSchema,
  adminStaffUpdateSchema,
  type AdminStaffRecord,
} from '../../shared/adminApi'
import { clearAdminApiCache, requestAdminApi } from '../lib/adminApiClient'

export async function listAdminStaff(): Promise<AdminStaffRecord[]> {
  return (await requestAdminApi('/staff', adminStaffListSchema)).items
}

export async function createAdminStaff(input: z.input<typeof adminStaffCreateSchema>): Promise<AdminStaffRecord> {
  const saved = await requestAdminApi('/staff', adminStaffRecordSchema, { method: 'POST', body: adminStaffCreateSchema.parse(input), feedback: false })
  clearAdminApiCache()
  return saved
}

export async function updateAdminStaff(userId: string, input: z.input<typeof adminStaffUpdateSchema>): Promise<AdminStaffRecord> {
  const saved = await requestAdminApi(`/staff/${encodeURIComponent(userId)}`, adminStaffRecordSchema, { method: 'PATCH', body: adminStaffUpdateSchema.parse(input), feedback: false })
  clearAdminApiCache()
  return saved
}

export async function sendAdminStaffRecovery(userId: string): Promise<void> {
  await requestAdminApi(`/staff/${encodeURIComponent(userId)}/recovery`, z.object({ status: z.literal('sent') }), { method: 'POST', feedback: false })
}

export async function changeOwnAdminPassword(newPassword: string): Promise<void> {
  await requestAdminApi('/account/change-password', z.object({ status: z.literal('updated') }), {
    method: 'POST',
    body: { newPassword },
    feedback: false,
  })
  clearAdminApiCache()
}

export async function recordAdminLoginAudit(): Promise<void> {
  await requestAdminApi('/session/login-audit', z.object({ recorded: z.literal(true) }), {
    method: 'POST',
    feedback: false,
  })
}
