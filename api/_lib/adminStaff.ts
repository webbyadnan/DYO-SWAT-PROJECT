import { createHash, randomBytes } from 'node:crypto'
import { adminAccessRoleSchema, adminPermissionSchema, adminStaffRecordSchema, type AdminPermission, type AdminStaffRecord } from '../../shared/adminApi.js'
import { getSupabaseServerClient } from './supabaseServer.js'
import type { AuthenticatedAdmin } from './auth.js'
import { HttpError } from './errors.js'
import { writeAuditEvent } from './audit.js'
import { getTransactionalEmailService } from './emailService.js'

export interface StaffAccessInput {
  displayName: string
  accessRole: 'administrator' | 'manager' | 'content_editor' | 'support'
  permissions: AdminPermission[]
  isActive: boolean
}

export interface StaffCreateInput extends StaffAccessInput {
  email: string
  temporaryPassword: string
}

interface StaffSetting {
  accessRole: StaffAccessInput['accessRole']
  permissions: AdminPermission[]
  mustChangePassword: boolean
}

const allPermissions: AdminPermission[] = ['dashboard', 'reviews', 'delivery', 'content', 'media', 'requests', 'notifications', 'logs', 'settings', 'staff']

function settingFromValue(value: unknown): StaffSetting {
  const record = value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
  const accessRole = adminAccessRoleSchema.catch('administrator').parse(record.accessRole)
  const permissions = Array.isArray(record.permissions)
    ? record.permissions.flatMap(permission => {
      const parsed = adminPermissionSchema.safeParse(permission)
      return parsed.success ? [parsed.data] : []
    })
    : allPermissions
  return {
    accessRole,
    permissions: accessRole === 'administrator' || permissions.length === 0 ? allPermissions : permissions,
    mustChangePassword: record.mustChangePassword === true,
  }
}

async function saveSetting(userId: string, setting: StaffSetting): Promise<void> {
  const client = getSupabaseServerClient()
  const { error } = await client.from('site_settings').upsert({
    key: `staff:${userId}`,
    value: {
      accessRole: setting.accessRole,
      permissions: setting.permissions,
      mustChangePassword: setting.mustChangePassword,
    },
    description: 'Administrator access permissions',
    is_public: false,
  }, { onConflict: 'key' })
  if (error) throw new Error(`Staff access save failed: ${error.code}`)
}

export async function listStaff(): Promise<AdminStaffRecord[]> {
  const client = getSupabaseServerClient()
  const [{ data: profiles, error: profileError }, { data: settings, error: settingsError }, authUsers] = await Promise.all([
    client.from('admin_profiles').select('*').order('created_at'),
    client.from('site_settings').select('key,value').like('key', 'staff:%'),
    client.auth.admin.listUsers({ page: 1, perPage: 1000 }),
  ])
  if (profileError) throw new Error(`Staff profile list failed: ${profileError.code}`)
  if (settingsError) throw new Error(`Staff access list failed: ${settingsError.code}`)
  if (authUsers.error) throw new Error(`Staff identity list failed: ${authUsers.error.code ?? 'unknown'}`)
  const settingMap = new Map((settings ?? []).map(row => [row.key.slice(6), settingFromValue(row.value)]))
  const userMap = new Map(authUsers.data.users.map(user => [user.id, user] as const))
  return (profiles ?? []).flatMap(profile => {
    const user = userMap.get(profile.user_id)
    if (!user?.email) return []
    const access = settingMap.get(profile.user_id) ?? settingFromValue(null)
    return [adminStaffRecordSchema.parse({
      userId: profile.user_id,
      email: user.email,
      displayName: profile.display_name,
      accessRole: access.accessRole,
      permissions: access.permissions,
      isActive: profile.is_active,
      mustChangePassword: access.mustChangePassword,
      createdAt: profile.created_at,
      lastSignInAt: user.last_sign_in_at ?? null,
    })]
  })
}

export async function createStaff(input: StaffCreateInput, actor: AuthenticatedAdmin, requestId: string): Promise<AdminStaffRecord> {
  const client = getSupabaseServerClient()
  const created = await client.auth.admin.createUser({
    email: input.email,
    password: input.temporaryPassword,
    email_confirm: true,
    user_metadata: { display_name: input.displayName },
  })
  if (created.error || !created.data.user) {
    throw new HttpError(409, 'staff_create_failed', 'The staff account could not be created. The email may already be in use.')
  }
  const userId = created.data.user.id
  try {
    const { error } = await client.from('admin_profiles').insert({
      user_id: userId,
      role: 'admin',
      display_name: input.displayName,
      is_active: input.isActive,
      invited_by: actor.userId,
    })
    if (error) throw new Error(`Staff profile save failed: ${error.code}`)
    await saveSetting(userId, {
      accessRole: input.accessRole,
      permissions: input.accessRole === 'administrator' ? allPermissions : input.permissions,
      mustChangePassword: true,
    })
  } catch (error) {
    await client.auth.admin.deleteUser(userId)
    throw error
  }
  await writeAuditEvent(actor.userId, { action: 'staff.created', entityType: 'admin_profile', entityId: userId, requestId })
  const records = await listStaff()
  const record = records.find(item => item.userId === userId)
  if (!record) throw new Error('Created staff account could not be reloaded.')
  return record
}

export async function updateStaff(userId: string, input: StaffAccessInput, actor: AuthenticatedAdmin, requestId: string): Promise<AdminStaffRecord> {
  if (userId === actor.userId && (!input.isActive || input.accessRole !== 'administrator')) {
    throw new HttpError(409, 'self_lockout', 'You cannot remove your own active administrator access.')
  }
  const client = getSupabaseServerClient()
  const { error } = await client.from('admin_profiles').update({ display_name: input.displayName, is_active: input.isActive }).eq('user_id', userId)
  if (error) throw new Error(`Staff profile update failed: ${error.code}`)
  const current = (await listStaff()).find(item => item.userId === userId)
  await saveSetting(userId, {
    accessRole: input.accessRole,
    permissions: input.accessRole === 'administrator' ? allPermissions : input.permissions,
    mustChangePassword: current?.mustChangePassword ?? false,
  })
  await writeAuditEvent(actor.userId, { action: 'staff.updated', entityType: 'admin_profile', entityId: userId, requestId })
  const updated = (await listStaff()).find(item => item.userId === userId)
  if (!updated) throw new HttpError(404, 'not_found', 'Staff account was not found.')
  return updated
}

const resetLinkTtlMs = 30 * 60 * 1000

function resetTokenKey(token: string): string {
  const hash = createHash('sha256').update(token.trim()).digest('hex')
  return `staff-reset:${hash}`
}

interface StoredResetToken {
  userId: string
  expiresAt: number
  usedAt: string | null
}

function readStoredResetToken(value: unknown): StoredResetToken | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const record = value as Record<string, unknown>
  if (typeof record.userId !== 'string' || typeof record.expiresAt !== 'number') return null
  return {
    userId: record.userId,
    expiresAt: record.expiresAt,
    usedAt: typeof record.usedAt === 'string' ? record.usedAt : null,
  }
}

export async function changeOwnPassword(
  actor: AuthenticatedAdmin,
  newPassword: string,
  requestId: string,
): Promise<void> {
  const client = getSupabaseServerClient()
  const { error } = await client.auth.admin.updateUserById(actor.userId, { password: newPassword })
  if (error) throw new HttpError(400, 'password_update_failed', 'The password could not be updated. Choose a stronger password and try again.')
  const { data: settings } = await client.from('site_settings').select('value').eq('key', `staff:${actor.userId}`).maybeSingle()
  const current = settingFromValue(settings?.value)
  await saveSetting(actor.userId, { ...current, mustChangePassword: false })
  await writeAuditEvent(actor.userId, { action: 'staff.password_changed', entityType: 'admin_profile', entityId: actor.userId, requestId })
}

export async function sendStaffRecovery(userId: string, actor: AuthenticatedAdmin, requestId: string): Promise<void> {
  const record = (await listStaff()).find(item => item.userId === userId)
  if (!record) throw new HttpError(404, 'not_found', 'Staff account was not found.')
  const token = randomBytes(32).toString('hex')
  const key = resetTokenKey(token)
  const expiresAt = Date.now() + resetLinkTtlMs
  const client = getSupabaseServerClient()
  const { error } = await client.from('site_settings').upsert({
    key,
    value: { userId, expiresAt, usedAt: null },
    description: 'Single-use 30-minute staff password reset token',
    is_public: false,
  }, { onConflict: 'key' })
  if (error) throw new Error(`Password reset token save failed: ${error.code}`)

  const result = await getTransactionalEmailService().send({
    to: record.email,
    idempotencyKey: `staff-reset-${userId}-${expiresAt}`,
    template: {
      kind: 'staff_password_reset',
      recipientName: record.displayName,
      referenceNumber: '30-min link',
      actionPath: `/admin-password-reset?token=${encodeURIComponent(token)}`,
    },
  })
  if (result.status !== 'sent') {
    throw new HttpError(503, 'recovery_unavailable', 'The password reset email could not be sent.')
  }
  await writeAuditEvent(actor.userId, { action: 'staff.recovery_sent', entityType: 'admin_profile', entityId: userId, requestId })
}

export async function verifyStaffResetToken(token: string): Promise<{ valid: true; expiresAt: string }> {
  const client = getSupabaseServerClient()
  const { data, error } = await client.from('site_settings').select('value').eq('key', resetTokenKey(token)).maybeSingle()
  if (error) throw new Error(`Password reset lookup failed: ${error.code}`)
  const stored = readStoredResetToken(data?.value)
  if (!stored || stored.usedAt || Date.now() >= stored.expiresAt) {
    throw new HttpError(410, 'reset_token_invalid', 'This password reset link is invalid, already used, or expired.')
  }
  return { valid: true, expiresAt: new Date(stored.expiresAt).toISOString() }
}

export async function completeStaffPasswordReset(token: string, newPassword: string, requestId: string): Promise<void> {
  const client = getSupabaseServerClient()
  const key = resetTokenKey(token)
  const { data, error } = await client.from('site_settings').select('value').eq('key', key).maybeSingle()
  if (error) throw new Error(`Password reset lookup failed: ${error.code}`)
  const stored = readStoredResetToken(data?.value)
  if (!stored || stored.usedAt || Date.now() >= stored.expiresAt) {
    throw new HttpError(410, 'reset_token_invalid', 'This password reset link is invalid, already used, or expired.')
  }
  const { error: markError } = await client.from('site_settings').update({
    value: { userId: stored.userId, expiresAt: stored.expiresAt, usedAt: new Date().toISOString() },
  }).eq('key', key)
  if (markError) throw new Error(`Password reset token update failed: ${markError.code}`)

  const { error: authError } = await client.auth.admin.updateUserById(stored.userId, { password: newPassword })
  if (authError) throw new HttpError(400, 'password_update_failed', 'The password could not be updated. Choose a stronger password and try again.')
  const { data: settings } = await client.from('site_settings').select('value').eq('key', `staff:${stored.userId}`).maybeSingle()
  const current = settingFromValue(settings?.value)
  await saveSetting(stored.userId, { ...current, mustChangePassword: false })
  await writeAuditEvent(stored.userId, { action: 'staff.password_reset_completed', entityType: 'admin_profile', entityId: stored.userId, requestId })
}

