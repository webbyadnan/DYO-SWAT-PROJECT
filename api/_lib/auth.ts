import type { RequestHandler } from 'express'
import { getSupabaseServerClient } from './supabaseServer.js'
import { sendNotFound } from './errors.js'
import { adminAccessRoleSchema, adminPermissionSchema, type AdminAccessRole, type AdminPermission } from '../../shared/adminApi.js'

const allAdminPermissions: AdminPermission[] = ['dashboard', 'reviews', 'delivery', 'content', 'media', 'requests', 'notifications', 'logs', 'settings', 'staff']

export interface AuthenticatedAdmin {
  userId: string
  email: string | null
  displayName: string
  role: 'admin'
  accessRole: AdminAccessRole
  permissions: AdminPermission[]
  mustChangePassword: boolean
}

interface VerifiedUser {
  userId: string
  email: string | null
}

interface ActiveAdminProfile {
  userId: string
  displayName: string
  role: 'admin'
  accessRole?: AdminAccessRole
  permissions?: AdminPermission[]
  mustChangePassword?: boolean
}

export interface AdminAuthGateway {
  verifyUser(accessToken: string): Promise<VerifiedUser | null>
  findActiveAdmin(userId: string): Promise<ActiveAdminProfile | null>
}

function extractBearerToken(authorization: string | undefined): string | null {
  if (!authorization) return null
  const match = /^Bearer\s+([^\s]+)$/i.exec(authorization)
  const token = match?.[1]
  return token && token.length <= 8192 ? token : null
}

const supabaseAdminAuthGateway: AdminAuthGateway = {
  async verifyUser(accessToken) {
    const supabase = getSupabaseServerClient()
    const { data, error } = await supabase.auth.getUser(accessToken)
    if (error || !data.user) return null
    return { userId: data.user.id, email: data.user.email ?? null }
  },
  async findActiveAdmin(userId) {
    const supabase = getSupabaseServerClient()
    const { data, error } = await supabase
      .from('admin_profiles')
      .select('user_id, role, display_name, is_active')
      .eq('user_id', userId)
      .eq('role', 'admin')
      .eq('is_active', true)
      .maybeSingle()

    if (error) throw new Error(`Active administrator lookup failed: ${error.code}`)
    if (!data) return null
    const { data: settings, error: settingsError } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', `staff:${userId}`)
      .maybeSingle()
    if (settingsError) throw new Error(`Administrator access lookup failed: ${settingsError.code}`)
    const value = settings?.value && typeof settings.value === 'object' && !Array.isArray(settings.value)
      ? settings.value as Record<string, unknown>
      : {}
    const accessRole = adminAccessRoleSchema.catch('administrator').parse(value.accessRole)
    const permissions = Array.isArray(value.permissions)
      ? value.permissions.map(permission => adminPermissionSchema.safeParse(permission)).filter(result => result.success).map(result => result.data)
      : allAdminPermissions
    return {
      userId: data.user_id,
      displayName: data.display_name,
      role: data.role,
      accessRole,
      permissions: accessRole === 'administrator' || permissions.length === 0 ? allAdminPermissions : permissions,
      mustChangePassword: value.mustChangePassword === true,
    }
  },
}

export function createRequireActiveAdmin(gateway: AdminAuthGateway): RequestHandler {
  return async (request, response, next) => {
    try {
      const accessToken = extractBearerToken(request.header('authorization'))
      if (!accessToken) {
        sendNotFound(response)
        return
      }

      const user = await gateway.verifyUser(accessToken)
      if (!user) {
        sendNotFound(response)
        return
      }

      const profile = await gateway.findActiveAdmin(user.userId)
      if (!profile) {
        sendNotFound(response)
        return
      }

      const admin: AuthenticatedAdmin = {
        userId: profile.userId,
        email: user.email,
        displayName: profile.displayName,
        role: profile.role,
        accessRole: profile.accessRole ?? 'administrator',
        permissions: profile.permissions ?? allAdminPermissions,
        mustChangePassword: profile.mustChangePassword ?? false,
      }
      response.locals.admin = admin
      next()
    } catch (error: unknown) {
      next(error)
    }
  }
}

export const requireActiveAdmin = createRequireActiveAdmin(supabaseAdminAuthGateway)

export function requireAdminPermission(...permissions: AdminPermission[]): RequestHandler {
  return (_request, response, next) => {
    const admin = readAuthenticatedAdmin(response.locals)
    if (admin.accessRole === 'administrator' || permissions.some(permission => admin.permissions.includes(permission))) {
      next()
      return
    }
    sendNotFound(response)
  }
}

export function readAuthenticatedAdmin(locals: Record<string, unknown>): AuthenticatedAdmin {
  const admin = locals.admin
  if (!admin || typeof admin !== 'object') {
    throw new Error('Authenticated administrator context is missing.')
  }
  return admin as AuthenticatedAdmin
}
