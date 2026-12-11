import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import type { Request, RequestHandler } from 'express'
import { getSupabaseServerClient } from './supabaseServer.js'
import type { ProgramInterviewer } from '../../shared/yndsedp.js'

export interface InterviewerTokenPayload {
  sub: string
  role: 'interviewer'
  email: string
  full_name: string
  role_title: string
  iat: number
  exp: number
}

export interface InterviewActor {
  kind: 'admin' | 'interviewer'
  id: number | null
  claimKey: string
  name: string
  email: string | null
  roleTitle: string
  mustChangePassword: boolean
}

export function hashInterviewerPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const derived = scryptSync(password, salt, 64).toString('hex')
  return `scrypt$${salt}$${derived}`
}

export function verifyInterviewerPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$')
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false
  const [, salt, expectedHex] = parts
  if (!salt || !expectedHex) return false
  const expected = Buffer.from(expectedHex, 'hex')
  const actual = scryptSync(password, salt, 64)
  if (expected.length !== actual.length) return false
  return timingSafeEqual(expected, actual)
}

function getSigningSecret(): string {
  const secret = process.env.INTERVIEWER_JWT_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('INTERVIEWER_JWT_SECRET must be configured with at least 32 characters.')
  }
  return secret
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
}

function base64UrlDecode(input: string): Buffer {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/')
  const padLen = (4 - (padded.length % 4)) % 4
  return Buffer.from(padded + '='.repeat(padLen), 'base64')
}

export function signInterviewerJwt(
  interviewer: Pick<ProgramInterviewer, 'id' | 'email' | 'full_name' | 'role_title'>,
  ttlSeconds = 12 * 60 * 60,
): string {
  const now = Math.floor(Date.now() / 1000)
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload: InterviewerTokenPayload = {
    sub: String(interviewer.id),
    role: 'interviewer',
    email: interviewer.email,
    full_name: interviewer.full_name,
    role_title: interviewer.role_title,
    iat: now,
    exp: now + ttlSeconds,
  }
  const encodedPayload = base64UrlEncode(JSON.stringify(payload))
  const data = `${header}.${encodedPayload}`
  const signature = base64UrlEncode(createHmac('sha256', getSigningSecret()).update(data).digest())
  return `${data}.${signature}`
}

export function verifyInterviewerJwt(token: string): InterviewerTokenPayload | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const [header, payloadB64, sigB64] = parts
    if (!header || !payloadB64 || !sigB64) return null

    const data = `${header}.${payloadB64}`
    const expectedSig = base64UrlEncode(createHmac('sha256', getSigningSecret()).update(data).digest())
    const expectedBuf = Buffer.from(expectedSig)
    const actualBuf = Buffer.from(sigB64)
    if (expectedBuf.length !== actualBuf.length || !timingSafeEqual(expectedBuf, actualBuf)) {
      return null
    }

    const decoded = JSON.parse(base64UrlDecode(payloadB64).toString('utf8')) as Partial<InterviewerTokenPayload>
    if (
      decoded.role !== 'interviewer' ||
      typeof decoded.sub !== 'string' ||
      typeof decoded.exp !== 'number' ||
      decoded.exp < Math.floor(Date.now() / 1000)
    ) {
      return null
    }
    return decoded as InterviewerTokenPayload
  } catch {
    return null
  }
}

export function extractBearerToken(authorization: string | undefined): string | null {
  if (!authorization) return null
  const match = /^Bearer\s+([^\s]+)$/i.exec(authorization)
  const token = match?.[1]
  return token && token.length <= 8192 ? token : null
}

export const INTERVIEWER_SESSION_COOKIE = 'dyo_interviewer_session'

function readCookie(request: Request, name: string): string | null {
  const cookieHeader = request.header('cookie')
  if (!cookieHeader) return null
  for (const item of cookieHeader.split(';')) {
    const separator = item.indexOf('=')
    if (separator < 0) continue
    const key = item.slice(0, separator).trim()
    if (key !== name) continue
    try {
      return decodeURIComponent(item.slice(separator + 1).trim())
    } catch {
      return null
    }
  }
  return null
}

export function extractInterviewerToken(request: Request): string | null {
  return readCookie(request, INTERVIEWER_SESSION_COOKIE)
    ?? extractBearerToken(request.header('authorization'))
}

export function sanitizeInterviewerRow(row: {
  id: number
  full_name: string
  email: string
  role_title: string
  active: boolean
  must_change_password: boolean
  last_login_at: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}): ProgramInterviewer {
  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    role_title: row.role_title,
    active: row.active,
    must_change_password: row.must_change_password,
    last_login_at: row.last_login_at,
    created_by: row.created_by,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

export const requireInterviewerAuth: RequestHandler = async (request, response, next) => {
  try {
    const token = extractInterviewerToken(request)
    if (!token) {
      response.status(401).json({ error: 'Authentication required' })
      return
    }
    const payload = verifyInterviewerJwt(token)
    if (!payload) {
      response.status(401).json({ error: 'Invalid or expired interviewer token' })
      return
    }
    const interviewerId = Number(payload.sub)
    if (!Number.isInteger(interviewerId) || interviewerId <= 0) {
      response.status(401).json({ error: 'Invalid interviewer token subject' })
      return
    }

    const supabase = getSupabaseServerClient()
    const { data, error } = await supabase
      .from('program_interviewers')
      .select('id, full_name, email, role_title, active, must_change_password, last_login_at, created_by, created_at, updated_at')
      .eq('id', interviewerId)
      .maybeSingle()

    if (error) throw new Error(`Interviewer lookup failed: ${error.code}`)
    if (!data || !data.active) {
      response.status(401).json({ error: 'Interviewer account is inactive or unavailable' })
      return
    }

    response.locals.interviewer = sanitizeInterviewerRow(data)
    next()
  } catch (error) {
    next(error)
  }
}

export const requireInterviewAccess: RequestHandler = async (request, response, next) => {
  try {
    const bearerToken = extractBearerToken(request.header('authorization'))
    const token = bearerToken ?? extractInterviewerToken(request)
    if (!token) {
      response.status(401).json({ error: 'Authentication required' })
      return
    }

    const interviewerPayload = verifyInterviewerJwt(token)
    const supabase = getSupabaseServerClient()

    if (interviewerPayload) {
      const interviewerId = Number(interviewerPayload.sub)
      const { data, error } = await supabase
        .from('program_interviewers')
        .select('id, full_name, email, role_title, active, must_change_password')
        .eq('id', interviewerId)
        .maybeSingle()

      if (error) throw new Error(`Interviewer lookup failed: ${error.code}`)
      if (!data || !data.active) {
        response.status(401).json({ error: 'Interviewer account is inactive or unavailable' })
        return
      }
      if (data.must_change_password) {
        response.status(403).json({
          error: 'You must change your temporary password before accessing the interview desk.',
          code: 'MUST_CHANGE_PASSWORD',
        })
        return
      }

      const actor: InterviewActor = {
        kind: 'interviewer',
        id: data.id,
        claimKey: `interviewer:${data.id}`,
        name: data.full_name,
        email: data.email,
        roleTitle: data.role_title,
        mustChangePassword: false,
      }
      response.locals.interviewActor = actor
      next()
      return
    }

    if (!bearerToken) {
      response.status(401).json({ error: 'Authentication required' })
      return
    }

    const { data: authData, error: authError } = await supabase.auth.getUser(bearerToken)
    if (authError || !authData.user) {
      response.status(401).json({ error: 'Unauthorized' })
      return
    }

    const { data: profile, error: profileError } = await supabase
      .from('admin_profiles')
      .select('user_id, display_name, role, is_active')
      .eq('user_id', authData.user.id)
      .eq('role', 'admin')
      .eq('is_active', true)
      .maybeSingle()

    if (profileError) throw new Error(`Admin lookup failed: ${profileError.code}`)
    if (!profile) {
      response.status(401).json({ error: 'Unauthorized' })
      return
    }

    const actor: InterviewActor = {
      kind: 'admin',
      id: null,
      claimKey: `admin:${profile.user_id}`,
      name: profile.display_name,
      email: authData.user.email ?? null,
      roleTitle: 'Administrator',
      mustChangePassword: false,
    }
    response.locals.interviewActor = actor
    next()
  } catch (error) {
    next(error)
  }
}

export function readInterviewActor(locals: Record<string, unknown>): InterviewActor {
  const actor = locals.interviewActor
  if (!actor || typeof actor !== 'object') {
    throw new Error('Interview actor context is missing.')
  }
  return actor as InterviewActor
}

export function readAuthenticatedInterviewer(locals: Record<string, unknown>): ProgramInterviewer {
  const interviewer = locals.interviewer
  if (!interviewer || typeof interviewer !== 'object') {
    throw new Error('Authenticated interviewer context is missing.')
  }
  return interviewer as ProgramInterviewer
}
