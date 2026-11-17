import type { RequestHandler } from 'express'
import { getSupabaseServerClient } from './supabaseServer.js'
import { sendNotFound } from './errors.js'

export interface AuthenticatedAdmin {
  userId: string
  email: string | null
  displayName: string
  role: 'admin'
}

interface VerifiedUser {
  userId: string
  email: string | null
}

interface ActiveAdminProfile {
  userId: string
  displayName: string
  role: 'admin'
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
    return { userId: data.user_id, displayName: data.display_name, role: data.role }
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
      }
      response.locals.admin = admin
      next()
    } catch (error: unknown) {
      next(error)
    }
  }
}

export const requireActiveAdmin = createRequireActiveAdmin(supabaseAdminAuthGateway)

export function readAuthenticatedAdmin(locals: Record<string, unknown>): AuthenticatedAdmin {
  const admin = locals.admin
  if (!admin || typeof admin !== 'object') {
    throw new Error('Authenticated administrator context is missing.')
  }
  return admin as AuthenticatedAdmin
}
