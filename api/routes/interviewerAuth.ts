import { Router } from 'express'
import { requireActiveAdmin, readAuthenticatedAdmin } from '../_lib/auth.js'
import { getSupabaseServerClient } from '../_lib/supabaseServer.js'
import {
  hashInterviewerPassword,
  verifyInterviewerPassword,
  signInterviewerJwt,
  sanitizeInterviewerRow,
  requireInterviewerAuth,
  readAuthenticatedInterviewer,
} from '../_lib/interviewerAuth.js'
import {
  createInterviewerSchema,
  updateInterviewerSchema,
  resetInterviewerPasswordSchema,
  interviewerLoginSchema,
  interviewerChangePasswordSchema,
} from '../../shared/yndsedp.js'

const loginAttempts = new Map<string, { count: number; resetAt: number }>()
const LOGIN_WINDOW_MS = 15 * 60 * 1000
const LOGIN_MAX_ATTEMPTS = 10

function checkLoginRateLimit(key: string): boolean {
  const now = Date.now()
  const entry = loginAttempts.get(key)
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS })
    return true
  }
  if (entry.count >= LOGIN_MAX_ATTEMPTS) {
    return false
  }
  entry.count += 1
  return true
}

export function createInterviewerAuthRouter(): Router {
  const router = Router()

  router.post('/login', async (request, response, next) => {
    try {
      const parsed = interviewerLoginSchema.safeParse(request.body)
      if (!parsed.success) {
        response.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials format' })
        return
      }

      const { email, password } = parsed.data
      const clientIp = request.ip || 'unknown'
      if (!checkLoginRateLimit(`${clientIp}:${email}`)) {
        response.status(429).json({ error: 'Too many login attempts. Please try again in 15 minutes.' })
        return
      }

      const supabase = getSupabaseServerClient()
      const { data: row, error } = await supabase
        .from('program_interviewers')
        .select('*')
        .eq('email', email)
        .maybeSingle()

      if (error) throw new Error(`Interviewer login query failed: ${error.code}`)
      if (!row || !verifyInterviewerPassword(password, row.password_hash)) {
        response.status(401).json({ error: 'Invalid email or password.' })
        return
      }

      if (!row.active) {
        response.status(403).json({ error: 'Your interviewer account has been deactivated. Contact an administrator.' })
        return
      }

      const nowIso = new Date().toISOString()
      await supabase
        .from('program_interviewers')
        .update({ last_login_at: nowIso, updated_at: nowIso })
        .eq('id', row.id)

      const interviewer = sanitizeInterviewerRow({ ...row, last_login_at: nowIso })
      const token = signInterviewerJwt(interviewer)
      response.json({ token, interviewer })
    } catch (error) {
      next(error)
    }
  })

  router.get('/me', requireInterviewerAuth, (request, response) => {
    void request
    const interviewer = readAuthenticatedInterviewer(response.locals)
    response.json({ interviewer })
  })

  router.post('/change-password', requireInterviewerAuth, async (request, response, next) => {
    try {
      const parsed = interviewerChangePasswordSchema.safeParse(request.body)
      if (!parsed.success) {
        response.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password input' })
        return
      }

      const interviewer = readAuthenticatedInterviewer(response.locals)
      const { currentPassword, newPassword } = parsed.data

      if (currentPassword === newPassword) {
        response.status(400).json({ error: 'New password must be different from your current password.' })
        return
      }

      const supabase = getSupabaseServerClient()
      const { data: row, error } = await supabase
        .from('program_interviewers')
        .select('*')
        .eq('id', interviewer.id)
        .maybeSingle()

      if (error) throw new Error(`Interviewer lookup failed: ${error.code}`)
      if (!row || !verifyInterviewerPassword(currentPassword, row.password_hash)) {
        response.status(401).json({ error: 'Current password is incorrect.' })
        return
      }

      const nowIso = new Date().toISOString()
      const { data: updated, error: updateError } = await supabase
        .from('program_interviewers')
        .update({
          password_hash: hashInterviewerPassword(newPassword),
          must_change_password: false,
          updated_at: nowIso,
        })
        .eq('id', interviewer.id)
        .select('*')
        .single()

      if (updateError) throw new Error(`Password update failed: ${updateError.code}`)
      const safeUser = sanitizeInterviewerRow(updated)
      const token = signInterviewerJwt(safeUser)
      response.json({ token, interviewer: safeUser })
    } catch (error) {
      next(error)
    }
  })

  // Admin-only interviewer account management
  router.get('/accounts', requireActiveAdmin, async (_request, response, next) => {
    try {
      const supabase = getSupabaseServerClient()
      const { data, error } = await supabase
        .from('program_interviewers')
        .select('id, full_name, email, role_title, active, must_change_password, last_login_at, created_by, created_at, updated_at')
        .order('id', { ascending: true })

      if (error) throw new Error(`Failed to list interviewers: ${error.code}`)
      response.json({ accounts: (data ?? []).map(sanitizeInterviewerRow) })
    } catch (error) {
      next(error)
    }
  })

  router.post('/accounts', requireActiveAdmin, async (request, response, next) => {
    try {
      const parsed = createInterviewerSchema.safeParse(request.body)
      if (!parsed.success) {
        response.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid interviewer details' })
        return
      }

      const admin = readAuthenticatedAdmin(response.locals)
      const supabase = getSupabaseServerClient()
      const { full_name, email, role_title, password } = parsed.data

      const { data: existing } = await supabase
        .from('program_interviewers')
        .select('id')
        .eq('email', email)
        .maybeSingle()

      if (existing) {
        response.status(409).json({ error: 'An interviewer account with this email already exists.' })
        return
      }

      const { data: created, error } = await supabase
        .from('program_interviewers')
        .insert({
          full_name,
          email,
          role_title,
          password_hash: hashInterviewerPassword(password),
          active: true,
          must_change_password: true,
          last_login_at: null,
          created_by: admin.userId,
        })
        .select('id, full_name, email, role_title, active, must_change_password, last_login_at, created_by, created_at, updated_at')
        .single()

      if (error) throw new Error(`Failed to create interviewer: ${error.code}`)
      response.status(201).json({ account: sanitizeInterviewerRow(created) })
    } catch (error) {
      next(error)
    }
  })

  router.patch('/accounts/:id', requireActiveAdmin, async (request, response, next) => {
    try {
      const id = Number(request.params.id)
      if (!Number.isInteger(id) || id <= 0) {
        response.status(400).json({ error: 'Invalid interviewer ID' })
        return
      }
      const parsed = updateInterviewerSchema.safeParse(request.body)
      if (!parsed.success) {
        response.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update payload' })
        return
      }

      const supabase = getSupabaseServerClient()
      const { data: updated, error } = await supabase
        .from('program_interviewers')
        .update({
          ...parsed.data,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select('id, full_name, email, role_title, active, must_change_password, last_login_at, created_by, created_at, updated_at')
        .maybeSingle()

      if (error) throw new Error(`Failed to update interviewer: ${error.code}`)
      if (!updated) {
        response.status(404).json({ error: 'Interviewer account not found' })
        return
      }
      response.json({ account: sanitizeInterviewerRow(updated) })
    } catch (error) {
      next(error)
    }
  })

  router.post('/accounts/:id/reset-password', requireActiveAdmin, async (request, response, next) => {
    try {
      const id = Number(request.params.id)
      if (!Number.isInteger(id) || id <= 0) {
        response.status(400).json({ error: 'Invalid interviewer ID' })
        return
      }
      const parsed = resetInterviewerPasswordSchema.safeParse(request.body)
      if (!parsed.success) {
        response.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password' })
        return
      }

      const supabase = getSupabaseServerClient()
      const { data: updated, error } = await supabase
        .from('program_interviewers')
        .update({
          password_hash: hashInterviewerPassword(parsed.data.password),
          must_change_password: true,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select('id, full_name, email, role_title, active, must_change_password, last_login_at, created_by, created_at, updated_at')
        .maybeSingle()

      if (error) throw new Error(`Failed to reset interviewer password: ${error.code}`)
      if (!updated) {
        response.status(404).json({ error: 'Interviewer account not found' })
        return
      }
      response.json({ account: sanitizeInterviewerRow(updated) })
    } catch (error) {
      next(error)
    }
  })

  router.delete('/accounts/:id', requireActiveAdmin, async (request, response, next) => {
    try {
      const id = Number(request.params.id)
      if (!Number.isInteger(id) || id <= 0) {
        response.status(400).json({ error: 'Invalid interviewer ID' })
        return
      }
      const supabase = getSupabaseServerClient()
      const { error } = await supabase.from('program_interviewers').delete().eq('id', id)
      if (error) throw new Error(`Failed to delete interviewer: ${error.code}`)
      response.json({ ok: true })
    } catch (error) {
      next(error)
    }
  })

  return router
}
