import type { RequestHandler } from 'express'
import { getSupabaseServerClient } from './supabaseServer.js'
import { sendNotFound } from './errors.js'

export interface AuthenticatedAdmin {
  userId: string
  email: string | null
  displayName: string
  role: 'admin'
}

function extractBearerToken(authorization: string | undefined): string | null {
  if (!authorization) return null
  const match = /^Bearer\s+([^\s]+)$/i.exec(authorization)
  const token = match?.[1]
  return token && token.length <= 8192 ? token : null
}

export const requireActiveAdmin: RequestHandler = async (request, response, next) => {
  try {
    const accessToken = extractBearerToken(request.header('authorization'))
    if (!accessToken) {
      sendNotFound(response)
      return
    }

    const supabase = getSupabaseServerClient()
    const { data: userData, error: userError } = await supabase.auth.getUser(accessToken)
    if (userError || !userData.user) {
      sendNotFound(response)
      return
    }

    const { data: profile, error: profileError } = await supabase
      .from('admin_profiles')
      .select('user_id, role, display_name, is_active')
      .eq('user_id', userData.user.id)
      .eq('role', 'admin')
      .eq('is_active', true)
      .maybeSingle()

    if (profileError || !profile) {
      sendNotFound(response)
      return
    }

    const admin: AuthenticatedAdmin = {
      userId: profile.user_id,
      email: userData.user.email ?? null,
      displayName: profile.display_name,
      role: profile.role,
    }
    response.locals.admin = admin
    next()
  } catch (error: unknown) {
    next(error)
  }
}

export function readAuthenticatedAdmin(locals: Record<string, unknown>): AuthenticatedAdmin {
  const admin = locals.admin
  if (!admin || typeof admin !== 'object') {
    throw new Error('Authenticated administrator context is missing.')
  }
  return admin as AuthenticatedAdmin
}
