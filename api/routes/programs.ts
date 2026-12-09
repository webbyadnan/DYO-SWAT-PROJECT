import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { requireActiveAdmin, readAuthenticatedAdmin } from '../_lib/auth.js'
import { requireInterviewAccess, readInterviewActor } from '../_lib/interviewerAuth.js'
import { getSupabaseServerClient } from '../_lib/supabaseServer.js'
import { createResendTransport } from '../_lib/resend.js'
import {
  YNDSEDP_PROGRAM_SLUG,
  YNDSEDP_PROGRAM_TITLE,
  YNDSEDP_STATUSES,
  adminUpdateApplicationSchema,
  interviewSubmissionSchema,
  publicApplySchema,
  sanitizeWhatsapp,
  type ProgramApplication,
  type YndsedpProgramContent,
} from '../../shared/yndsedp.js'
import {
  addDaysIso,
  applyApplicationFilters,
  buildMeritListWorkbookBuffer,
  computeStatsFromRows,
  fetchAllFilteredApplications,
  getBatchesWithCounts,
  getFormStatus,
  getLatestBatchMeta,
  getLatestBatchNumber,
  getNextRegistrationId,
  getProgramContent,
  mapApplicationRow,
  saveProgramContent,
  setFormStatus,
} from '../_lib/yndsedp.js'
import type { Json } from '../_lib/database.types.js'

const ALLOWED_DOMICILE_MIMES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
  'image/webp',
])

const DOMICILE_MIME_EXT: Record<string, string> = {
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

const CLAIM_TTL_MS = 15 * 60 * 1000

function isClaimActive(row: { interview_claimed_by: string | null; interview_claimed_at: string | null }): boolean {
  if (!row.interview_claimed_by || !row.interview_claimed_at) return false
  const claimedAtMs = new Date(row.interview_claimed_at).getTime()
  if (!Number.isFinite(claimedAtMs)) return false
  return Date.now() - claimedAtMs < CLAIM_TTL_MS
}

async function cleanupUnreferencedDomicileFiles(urls: Array<string | null>): Promise<void> {
  const uniqueUrls = Array.from(new Set(urls.filter((u): u is string => Boolean(u && u.startsWith('storage://application-documents/')))))
  if (uniqueUrls.length === 0) return

  const supabase = getSupabaseServerClient()
  const pathsToRemove: string[] = []
  for (const url of uniqueUrls) {
    const { count, error } = await supabase
      .from('program_applications')
      .select('id', { count: 'exact', head: true })
      .eq('domicile_url', url)

    if (!error && (count ?? 0) === 0) {
      pathsToRemove.push(url.replace(/^storage:\/\/application-documents\//, ''))
    }
  }

  if (pathsToRemove.length > 0) {
    await supabase.storage.from('application-documents').remove(pathsToRemove)
  }
}

export function createProgramsRouter(): Router {
  const router = Router()

  // =========================================================================
  // PUBLIC ENDPOINTS
  // =========================================================================

  router.get('/config', async (request, response, next) => {
    try {
      const slug = typeof request.query.program_slug === 'string' && request.query.program_slug.trim()
        ? request.query.program_slug.trim()
        : YNDSEDP_PROGRAM_SLUG

      const [form_status, content, batchMeta] = await Promise.all([
        getFormStatus(slug),
        getProgramContent(slug),
        getLatestBatchMeta(slug),
      ])

      response.json({
        form_status,
        content,
        latest_batch: batchMeta.batch_number,
        deadline: batchMeta.deadline,
        interview_date: batchMeta.interview_date || content.interviewDate,
      })
    } catch (error) {
      next(error)
    }
  })

  router.post('/domicile-upload-auth', async (request, response, next) => {
    try {
      const schema = z.object({
        filename: z.string().trim().min(1).max(255),
        mimeType: z.string().trim(),
        sizeBytes: z.number().int().min(1).max(10 * 1024 * 1024),
      })

      const parsed = schema.safeParse(request.body)
      if (!parsed.success) {
        response.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid file metadata (max 10 MB).' })
        return
      }

      if (!ALLOWED_DOMICILE_MIMES.has(parsed.data.mimeType)) {
        response.status(400).json({ error: 'Allowed file types: PDF, DOC, DOCX, JPG, PNG, WebP.' })
        return
      }

      const ext = DOMICILE_MIME_EXT[parsed.data.mimeType] || 'bin'
      const storagePath = `yndsedp/${randomUUID()}.${ext}`
      const supabase = getSupabaseServerClient()
      const { data, error } = await supabase.storage
        .from('application-documents')
        .createSignedUploadUrl(storagePath, { upsert: false })

      if (error || !data?.token) {
        throw new Error('Failed to create domicile upload authorization.')
      }

      response.json({
        storagePath,
        token: data.token,
        signedUrl: data.signedUrl,
        domicileUrl: `storage://application-documents/${storagePath}`,
      })
    } catch (error) {
      next(error)
    }
  })

  router.post('/apply', async (request, response, next) => {
    try {
      const parsed = publicApplySchema.safeParse(request.body)
      if (!parsed.success) {
        response.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid application input' })
        return
      }

      const input = parsed.data
      const programSlug = input.program_slug || YNDSEDP_PROGRAM_SLUG
      const formStatus = await getFormStatus(programSlug)
      if (formStatus !== 'open') {
        response.status(403).json({ error: 'Registration form is currently closed.' })
        return
      }
      const supabase = getSupabaseServerClient()

      const [{ data: cnicMatch, error: cnicErr }, { data: waMatch, error: waErr }] = await Promise.all([
        supabase
          .from('program_applications')
          .select('registration_id')
          .eq('program_slug', programSlug)
          .eq('cnic', input.cnic)
          .limit(1)
          .maybeSingle(),
        supabase
          .from('program_applications')
          .select('registration_id')
          .eq('program_slug', programSlug)
          .eq('whatsapp', input.whatsapp)
          .limit(1)
          .maybeSingle(),
      ])

      if (cnicErr) throw new Error(`Duplicate CNIC check failed: ${cnicErr.code}`)
      if (waErr) throw new Error(`Duplicate WhatsApp check failed: ${waErr.code}`)

      if (cnicMatch) {
        response.status(409).json({
          error: `An application with this CNIC already exists (${cnicMatch.registration_id}).`,
          existing_registration_id: cnicMatch.registration_id,
        })
        return
      }

      if (waMatch) {
        response.status(409).json({
          error: `An application with this WhatsApp number already exists (${waMatch.registration_id}).`,
          existing_registration_id: waMatch.registration_id,
        })
        return
      }

      const [batchMeta, content] = await Promise.all([
        getLatestBatchMeta(programSlug),
        getProgramContent(programSlug),
      ])
      const latestBatch = batchMeta.batch_number
      const assignedInterviewDate = batchMeta.interview_date || content.interviewDate || '2026-09-29'

      let createdRow: ProgramApplication | null = null
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const registrationId = await getNextRegistrationId(programSlug)
        const { data, error } = await supabase
          .from('program_applications')
          .insert({
            registration_id: registrationId,
            program_slug: programSlug,
            program_title: content.title || YNDSEDP_PROGRAM_TITLE,
            course_applied: input.course_applied,
            full_name: input.full_name,
            father_name: input.father_name,
            email: input.email,
            cnic: input.cnic,
            gender: input.gender,
            qualification: input.qualification,
            whatsapp: input.whatsapp,
            domicile_url: input.domicile_url ?? null,
            domicile_filename: input.domicile_filename ?? null,
            status: 'Applied',
            batch_number: latestBatch,
            interview_date: assignedInterviewDate,
            interview_status: 'Pending',
            interview_score: null,
            interview_rubric: {},
            interview_notes: null,
            interviewer_name: null,
            interviewer_id: null,
            interviewer_email: null,
            interview_claimed_by: null,
            interview_claimed_by_name: null,
            interview_claimed_at: null,
            confirmation: true,
          })
          .select('*')
          .single()

        if (!error && data) {
          createdRow = mapApplicationRow(data)
          break
        }
        if (error?.code === '23505') {
          continue
        }
        throw new Error(`Application submission failed: ${error?.code || 'unknown'}`)
      }

      if (!createdRow) {
        throw new Error('Could not generate a unique registration ID after multiple attempts.')
      }

      response.status(201).json({ application: createdRow })
    } catch (error) {
      next(error)
    }
  })

  router.get('/status-check/:query', async (request, response, next) => {
    try {
      const raw = decodeURIComponent(request.params.query || '').trim()
      if (raw.length < 3) {
        response.status(400).json({ error: 'Please enter at least 3 characters (Registration ID, CNIC, WhatsApp, or Email).' })
        return
      }

      const cleanTerm = raw.replace(/[,%()]/g, '')
      const cleanWa = sanitizeWhatsapp(cleanTerm)
      const supabase = getSupabaseServerClient()

      const orParts = [
        `registration_id.ilike.${cleanTerm}`,
        `cnic.eq.${cleanTerm}`,
        `email.ilike.${cleanTerm}`,
        `whatsapp.eq.${cleanTerm}`,
      ]
      if (cleanWa && cleanWa !== cleanTerm) {
        orParts.push(`whatsapp.eq.${cleanWa}`)
      }

      const slug = typeof request.query.program_slug === 'string' && request.query.program_slug.trim()
        ? request.query.program_slug.trim()
        : YNDSEDP_PROGRAM_SLUG

      const { data, error } = await supabase
        .from('program_applications')
        .select('registration_id, full_name, course_applied, status, batch_number, interview_date, interview_status, created_at')
        .eq('program_slug', slug)
        .or(orParts.join(','))
        .order('id', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (error) throw new Error(`Status check query failed: ${error.code}`)
      if (!data) {
        response.status(404).json({ error: 'No matching application found.' })
        return
      }

      response.json({ application: data })
    } catch (error) {
      next(error)
    }
  })

  // =========================================================================
  // ADMIN-ONLY CONFIGURATION & MANAGEMENT ROUTES
  // (Placed before parameterized /applications/:id routes)
  // =========================================================================

  router.get('/list-admin', requireInterviewAccess, async (_request, response, next) => {
    try {
      const supabase = getSupabaseServerClient()
      const { data, error } = await supabase
        .from('programs')
        .select('id, slug, title, category, publication_status')
        .order('created_at', { ascending: false })

      if (error) throw new Error(`Failed to list training programs: ${error.code}`)
      const list = data ?? []
      if (!list.some((p) => p.slug === YNDSEDP_PROGRAM_SLUG)) {
        list.unshift({
          id: YNDSEDP_PROGRAM_SLUG,
          slug: YNDSEDP_PROGRAM_SLUG,
          title: YNDSEDP_PROGRAM_TITLE,
          category: 'Courses',
          publication_status: 'published',
        })
      }
      response.json({ programs: list })
    } catch (error) {
      next(error)
    }
  })

  router.get('/config/status', requireActiveAdmin, async (request, response, next) => {
    try {
      const slug = typeof request.query.program_slug === 'string' && request.query.program_slug.trim()
        ? request.query.program_slug.trim()
        : YNDSEDP_PROGRAM_SLUG
      const form_status = await getFormStatus(slug)
      response.json({ form_status })
    } catch (error) {
      next(error)
    }
  })

  router.patch('/config/status', requireActiveAdmin, async (request, response, next) => {
    try {
      const parsed = z
        .object({
          form_status: z.enum(['open', 'closed']),
          program_slug: z.string().trim().min(1).optional(),
        })
        .safeParse(request.body)
      if (!parsed.success) {
        response.status(400).json({ error: 'form_status must be open or closed' })
        return
      }
      const admin = readAuthenticatedAdmin(response.locals)
      const slug = parsed.data.program_slug || YNDSEDP_PROGRAM_SLUG
      const form_status = await setFormStatus(parsed.data.form_status, admin.userId, slug)
      response.json({ form_status })
    } catch (error) {
      next(error)
    }
  })

  router.put('/content', requireActiveAdmin, async (request, response, next) => {
    try {
      const contentSchema = z.object({
        badge: z.string().trim().min(1),
        title: z.string().trim().min(1),
        subtitle: z.string().trim().min(1),
        interviewDate: z.string().trim().min(1),
        whatsappGroupUrl: z.string().trim().min(1),
        courses: z.array(
          z.object({
            title: z.string().trim().min(1),
            code: z.string().trim().min(1),
            timing: z.string().trim().min(1),
            focus: z.string().trim().min(1),
            topics: z.array(z.string().trim().min(1)).min(1),
            eligibility: z.string().trim().min(1),
          }),
        ).min(1),
        closedNotice: z.object({
          badge: z.string().trim().min(1),
          title: z.string().trim().min(1),
          message: z.string().trim().min(1),
          bullets: z.array(z.string().trim().min(1)),
          whatsappUrl: z.string().trim().min(1),
          whatsappLabel: z.string().trim().min(1),
        }),
        duration: z.string().trim().optional(),
        startDate: z.string().trim().optional(),
        endDate: z.string().trim().optional(),
        location: z.string().trim().optional(),
        organizer: z.string().trim().optional(),
        fee: z.string().trim().optional(),
        classesSchedule: z.string().trim().optional(),
        description: z.string().trim().optional(),
        importantNotice: z.string().trim().optional(),
      })

      const parsed = contentSchema.safeParse(request.body)
      if (!parsed.success) {
        response.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid program content' })
        return
      }
      const admin = readAuthenticatedAdmin(response.locals)
      const slug = typeof request.query.program_slug === 'string' && request.query.program_slug.trim()
        ? request.query.program_slug.trim()
        : YNDSEDP_PROGRAM_SLUG
      const content = await saveProgramContent(parsed.data as YndsedpProgramContent, admin.displayName, slug)
      response.json({ content })
    } catch (error) {
      next(error)
    }
  })

  router.get('/applications/stats', requireActiveAdmin, async (request, response, next) => {
    try {
      const batchParam = typeof request.query.batch === 'string' && request.query.batch !== 'All'
        ? Number.parseInt(request.query.batch, 10)
        : null
      const batch = batchParam && Number.isInteger(batchParam) && batchParam > 0 ? batchParam : null

      const search = typeof request.query.search === 'string' ? request.query.search : undefined
      const course = typeof request.query.course === 'string' ? request.query.course : undefined
      const status = typeof request.query.status === 'string' ? request.query.status : undefined
      const interviewStatus = typeof request.query.interview_status === 'string' ? request.query.interview_status : undefined
      const gender = typeof request.query.gender === 'string' ? request.query.gender : undefined
      const qualification = typeof request.query.qualification === 'string' ? request.query.qualification : undefined

      const filtered = Boolean(
        (search && search.trim()) ||
        (course && course !== 'All') ||
        (status && status !== 'All') ||
        (interviewStatus && interviewStatus !== 'All') ||
        (gender && gender !== 'All') ||
        (qualification && qualification !== 'All'),
      )

      const programSlug = typeof request.query.program_slug === 'string' && request.query.program_slug.trim()
        ? request.query.program_slug.trim()
        : YNDSEDP_PROGRAM_SLUG

      const rows = await fetchAllFilteredApplications({
        programSlug,
        batch,
        search,
        course,
        status,
        interviewStatus,
        gender,
        qualification,
      })

      response.json(computeStatsFromRows(rows, batch, filtered))
    } catch (error) {
      next(error)
    }
  })

  router.get('/applications/export', requireActiveAdmin, async (request, response, next) => {
    try {
      const batchParam = typeof request.query.batch === 'string' && request.query.batch !== 'All'
        ? Number.parseInt(request.query.batch, 10)
        : null
      const batch = batchParam && Number.isInteger(batchParam) && batchParam > 0 ? batchParam : null

      const programSlug = typeof request.query.program_slug === 'string' && request.query.program_slug.trim()
        ? request.query.program_slug.trim()
        : YNDSEDP_PROGRAM_SLUG

      const rows = await fetchAllFilteredApplications({
        programSlug,
        batch,
        search: typeof request.query.search === 'string' ? request.query.search : undefined,
        course: typeof request.query.course === 'string' ? request.query.course : undefined,
        status: typeof request.query.status === 'string' ? request.query.status : undefined,
        interviewStatus: typeof request.query.interview_status === 'string' ? request.query.interview_status : undefined,
        gender: typeof request.query.gender === 'string' ? request.query.gender : undefined,
        qualification: typeof request.query.qualification === 'string' ? request.query.qualification : undefined,
      })

      const buffer = buildMeritListWorkbookBuffer(rows, batch)
      const filename = batch ? `YNDSEDP-Batch-${batch}-Merit-List.xlsx` : 'YNDSEDP-All-Batches-Merit-List.xlsx'

      response.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
      response.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
      response.send(buffer)
    } catch (error) {
      next(error)
    }
  })

  router.post('/batch/create', requireActiveAdmin, async (request, response, next) => {
    try {
      const programSlug = typeof request.body?.program_slug === 'string' && request.body.program_slug.trim()
        ? request.body.program_slug.trim()
        : YNDSEDP_PROGRAM_SLUG
      const deadline = typeof request.body?.deadline === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(request.body.deadline.trim())
        ? request.body.deadline.trim()
        : null
      const requestedInterviewDate =
        typeof request.body?.interview_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(request.body.interview_date.trim())
          ? request.body.interview_date.trim()
          : null
      const interviewDate = requestedInterviewDate || (deadline ? addDaysIso(deadline, 1) : null)

      const latest = await getLatestBatchNumber(programSlug)
      const nextBatch = latest + 1
      const supabase = getSupabaseServerClient()

      const { data, error } = await supabase
        .from('yndsedp_batches')
        .insert({
          program_slug: programSlug,
          batch_number: nextBatch,
          deadline,
          interview_date: interviewDate,
        })
        .select('*')
        .single()

      if (error) throw new Error(`Failed to create Batch ${nextBatch}: ${error.code}`)
      response.status(201).json({ batch: data, latest_batch: nextBatch })
    } catch (error) {
      next(error)
    }
  })

  router.post('/batch/import', requireActiveAdmin, async (request, response, next) => {
    try {
      const importRowSchema = z.object({
        registration_id: z.string().trim().optional(),
        full_name: z.string().trim().min(1),
        father_name: z.string().trim().min(1),
        course_applied: z.string().trim().min(1),
        email: z.string().trim().nullable().optional(),
        cnic: z.string().trim().nullable().optional(),
        whatsapp: z.string().trim().nullable().optional(),
        gender: z.string().trim().nullable().optional(),
        qualification: z.string().trim().nullable().optional(),
        status: z.enum(YNDSEDP_STATUSES).optional(),
        interview_date: z.string().trim().nullable().optional(),
      })

      const schema = z.object({
        program_slug: z.string().trim().min(1).optional(),
        program_title: z.string().trim().min(1).optional(),
        batch_number: z.number().int().min(1),
        rows: z.array(importRowSchema).min(1).max(1000),
      })

      const parsed = schema.safeParse(request.body)
      if (!parsed.success) {
        response.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid batch import payload' })
        return
      }

      const { batch_number, rows } = parsed.data
      const programSlug = parsed.data.program_slug || YNDSEDP_PROGRAM_SLUG
      const programTitle = parsed.data.program_title || YNDSEDP_PROGRAM_TITLE
      const supabase = getSupabaseServerClient()

      await supabase
        .from('yndsedp_batches')
        .upsert({ program_slug: programSlug, batch_number }, { onConflict: 'program_slug,batch_number', ignoreDuplicates: true })

      let imported = 0
      let skipped = 0
      const errors: string[] = []

      for (let i = 0; i < rows.length; i += 1) {
        const row = rows[i]
        const regId = row.registration_id?.trim() || (await getNextRegistrationId(programSlug))
        const { error } = await supabase.from('program_applications').insert({
          registration_id: regId,
          program_slug: programSlug,
          program_title: programTitle,
          course_applied: row.course_applied,
          full_name: row.full_name,
          father_name: row.father_name,
          email: row.email ? row.email.toLowerCase() : null,
          cnic: row.cnic ?? null,
          whatsapp: row.whatsapp ? sanitizeWhatsapp(row.whatsapp) : null,
          gender: row.gender ?? null,
          qualification: row.qualification ?? null,
          domicile_url: null,
          domicile_filename: null,
          status: row.status || 'Applied',
          batch_number,
          interview_date: row.interview_date ?? '2026-09-29',
          interview_status: 'Pending',
          interview_score: null,
          interview_rubric: {},
          interview_notes: null,
          interviewer_name: null,
          interviewer_id: null,
          interviewer_email: null,
          interview_claimed_by: null,
          interview_claimed_by_name: null,
          interview_claimed_at: null,
          confirmation: true,
        })

        if (error) {
          if (error.code === '23505') {
            skipped += 1
          } else {
            errors.push(`Row ${i + 1} (${row.full_name}): ${error.message}`)
          }
        } else {
          imported += 1
        }
      }

      response.json({ imported, skipped, errors })
    } catch (error) {
      next(error)
    }
  })

  router.post('/applications/batch-message', requireActiveAdmin, async (request, response, next) => {
    try {
      const schema = z.object({
        program_slug: z.string().trim().min(1).optional(),
        dry_run: z.boolean().default(true),
        channel: z.enum(['email', 'whatsapp']).default('email'),
        subject: z.string().trim().min(1).max(200),
        message: z.string().trim().min(1).max(5000),
        batch: z.number().int().min(1).nullable().optional(),
        status: z.string().trim().optional(),
        course: z.string().trim().optional(),
        selected_ids: z.array(z.number().int().positive()).optional(),
      })

      const parsed = schema.safeParse(request.body)
      if (!parsed.success) {
        response.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid batch message payload' })
        return
      }

      const { program_slug, dry_run, channel, subject, message, batch, status, course, selected_ids } = parsed.data
      let recipients = await fetchAllFilteredApplications({
        programSlug: program_slug || YNDSEDP_PROGRAM_SLUG,
        batch: batch ?? null,
        status,
        course,
      })

      if (selected_ids && selected_ids.length > 0) {
        const idSet = new Set(selected_ids)
        recipients = recipients.filter((r) => idSet.has(r.id))
      }

      const eligible = recipients.filter((r) =>
        channel === 'email' ? Boolean(r.email && r.email.includes('@')) : Boolean(r.whatsapp && r.whatsapp.replace(/\D/g, '').length >= 10),
      )

      if (dry_run) {
        response.json({
          dry_run: true,
          channel,
          total_matched: recipients.length,
          eligible_count: eligible.length,
          skipped_count: recipients.length - eligible.length,
          sample: eligible.slice(0, 10).map((r) => ({
            id: r.id,
            registration_id: r.registration_id,
            full_name: r.full_name,
            target: channel === 'email' ? r.email : r.whatsapp,
          })),
        })
        return
      }

      if (channel === 'whatsapp') {
        const links = eligible.map((r) => {
          const personalized = message
            .replace(/\{\{full_name\}\}/gi, r.full_name)
            .replace(/\{\{registration_id\}\}/gi, r.registration_id)
            .replace(/\{\{course_applied\}\}/gi, r.course_applied)
            .replace(/\{\{interview_date\}\}/gi, r.interview_date || 'TBA')
          const digits = (r.whatsapp || '').replace(/\D/g, '')
          const intl = digits.startsWith('0') ? `92${digits.slice(1)}` : digits
          return {
            id: r.id,
            registration_id: r.registration_id,
            full_name: r.full_name,
            whatsapp: r.whatsapp,
            url: `https://wa.me/${intl}?text=${encodeURIComponent(personalized)}`,
          }
        })
        response.json({ dry_run: false, channel: 'whatsapp', sent_count: links.length, failed_count: 0, links })
        return
      }

      let sent_count = 0
      let failed_count = 0
      const resendApiKey = process.env.RESEND_API_KEY
      const fromEmail = process.env.RESEND_FROM_EMAIL || 'DYO Swat <no-reply@dyoswat.pk>'
      const transport = resendApiKey ? createResendTransport(resendApiKey) : null
      for (const r of eligible) {
        if (!transport) {
          failed_count += 1
          continue
        }
        const personalized = message
          .replace(/\{\{full_name\}\}/gi, r.full_name)
          .replace(/\{\{registration_id\}\}/gi, r.registration_id)
          .replace(/\{\{course_applied\}\}/gi, r.course_applied)
          .replace(/\{\{interview_date\}\}/gi, r.interview_date || 'TBA')
        try {
          await transport.send({
            from: fromEmail,
            to: r.email!,
            subject,
            text: personalized,
            html: `<div style="font-family:sans-serif;line-height:1.6">${personalized.replace(/\n/g, '<br/>')}</div>`,
            idempotencyKey: `yndsedp-${r.id}-${Date.now()}`,
          })
          sent_count += 1
        } catch {
          failed_count += 1
        }
      }

      response.json({ dry_run: false, channel: 'email', sent_count, failed_count })
    } catch (error) {
      next(error)
    }
  })

  router.patch('/applications/bulk-status', requireActiveAdmin, async (request, response, next) => {
    try {
      const schema = z.object({
        ids: z.array(z.number().int().positive()).min(1).max(500),
        status: z.enum(YNDSEDP_STATUSES),
      })
      const parsed = schema.safeParse(request.body)
      if (!parsed.success) {
        response.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid bulk status payload' })
        return
      }

      const supabase = getSupabaseServerClient()
      const { error } = await supabase
        .from('program_applications')
        .update({ status: parsed.data.status, updated_at: new Date().toISOString() })
        .in('id', parsed.data.ids)

      if (error) throw new Error(`Bulk status update failed: ${error.code}`)
      response.json({ ok: true, updated_count: parsed.data.ids.length })
    } catch (error) {
      next(error)
    }
  })

  router.post('/applications/bulk-delete', requireActiveAdmin, async (request, response, next) => {
    try {
      const schema = z.object({
        ids: z.array(z.number().int().positive()).min(1).max(500),
      })
      const parsed = schema.safeParse(request.body)
      if (!parsed.success) {
        response.status(400).json({ error: 'ids array is required' })
        return
      }

      const supabase = getSupabaseServerClient()
      const { data: rowsToDelete } = await supabase
        .from('program_applications')
        .select('id, domicile_url')
        .in('id', parsed.data.ids)

      const { error } = await supabase.from('program_applications').delete().in('id', parsed.data.ids)
      if (error) throw new Error(`Bulk delete failed: ${error.code}`)

      await cleanupUnreferencedDomicileFiles((rowsToDelete ?? []).map((r) => r.domicile_url))
      response.json({ ok: true, deleted_count: parsed.data.ids.length })
    } catch (error) {
      next(error)
    }
  })

  // =========================================================================
  // SHARED INTERVIEW ACCESS ROUTES (Admin + Active Interviewers)
  // =========================================================================

  router.get('/batches', requireInterviewAccess, async (request, response, next) => {
    try {
      const slug = typeof request.query.program_slug === 'string' && request.query.program_slug.trim()
        ? request.query.program_slug.trim()
        : YNDSEDP_PROGRAM_SLUG
      const result = await getBatchesWithCounts(slug)
      response.json(result)
    } catch (error) {
      next(error)
    }
  })

  router.get('/courses', requireInterviewAccess, async (request, response, next) => {
    try {
      const actor = readInterviewActor(response.locals)
      const slug = typeof request.query.program_slug === 'string' && request.query.program_slug.trim()
        ? request.query.program_slug.trim()
        : YNDSEDP_PROGRAM_SLUG

      let batch: number | null = null
      if (actor.kind === 'interviewer') {
        batch = await getLatestBatchNumber(slug)
      } else if (typeof request.query.batch === 'string' && request.query.batch !== 'All') {
        const parsed = Number.parseInt(request.query.batch, 10)
        if (Number.isInteger(parsed) && parsed > 0) batch = parsed
      }

      const rows = await fetchAllFilteredApplications({ programSlug: slug, batch })
      const courses = Array.from(new Set(rows.map((r) => r.course_applied).filter(Boolean))).sort((a, b) =>
        a.localeCompare(b),
      )

      response.json({ courses, batch })
    } catch (error) {
      next(error)
    }
  })

  router.get('/applications', requireInterviewAccess, async (request, response, next) => {
    try {
      const actor = readInterviewActor(response.locals)
      const slug = typeof request.query.program_slug === 'string' && request.query.program_slug.trim()
        ? request.query.program_slug.trim()
        : YNDSEDP_PROGRAM_SLUG

      const latestBatch = await getLatestBatchNumber(slug)
      let batch: number | null = null
      if (actor.kind === 'interviewer') {
        batch = latestBatch
      } else if (typeof request.query.batch === 'string' && request.query.batch !== 'All') {
        const parsed = Number.parseInt(request.query.batch, 10)
        if (Number.isInteger(parsed) && parsed > 0) batch = parsed
      }

      const page = Math.max(1, Number.parseInt(String(request.query.page || '1'), 10) || 1)
      const limit = Math.min(100, Math.max(1, Number.parseInt(String(request.query.limit || '25'), 10) || 25))
      const sort = typeof request.query.sort === 'string' ? request.query.sort : 'id'
      const ascending = String(request.query.order || 'desc').toLowerCase() === 'asc'

      const allowedSortColumns = new Set([
        'id',
        'registration_id',
        'full_name',
        'course_applied',
        'status',
        'interview_status',
        'interview_score',
        'batch_number',
        'created_at',
      ])
      const sortColumn = allowedSortColumns.has(sort) ? sort : 'id'

      const supabase = getSupabaseServerClient()
      let query = supabase
        .from('program_applications')
        .select('*', { count: 'exact' })
        .order(sortColumn, { ascending })
        .range((page - 1) * limit, page * limit - 1)

      query = applyApplicationFilters(query, {
        programSlug: slug,
        batch,
        search: typeof request.query.search === 'string' ? request.query.search : undefined,
        course: typeof request.query.course === 'string' ? request.query.course : undefined,
        status: typeof request.query.status === 'string' ? request.query.status : undefined,
        interviewStatus: typeof request.query.interview_status === 'string' ? request.query.interview_status : undefined,
        gender: typeof request.query.gender === 'string' ? request.query.gender : undefined,
        qualification: typeof request.query.qualification === 'string' ? request.query.qualification : undefined,
      })

      const { data, count, error } = await query
      if (error) throw new Error(`Failed to list applications: ${error.code}`)

      const total = count ?? 0
      response.json({
        applications: (data ?? []).map(mapApplicationRow),
        total,
        page,
        limit,
        total_pages: Math.max(1, Math.ceil(total / limit)),
        latest_batch: latestBatch,
      })
    } catch (error) {
      next(error)
    }
  })

  router.post('/applications/:id/interview-claim', requireInterviewAccess, async (request, response, next) => {
    try {
      const id = Number(request.params.id)
      if (!Number.isInteger(id) || id <= 0) {
        response.status(400).json({ error: 'Invalid application ID' })
        return
      }

      const actor = readInterviewActor(response.locals)
      const supabase = getSupabaseServerClient()
      const { data: existing, error: fetchError } = await supabase
        .from('program_applications')
        .select('*')
        .eq('id', id)
        .maybeSingle()

      if (fetchError) throw new Error(`Failed to load application: ${fetchError.code}`)
      if (!existing) {
        response.status(404).json({ error: 'Application not found' })
        return
      }

      if (actor.kind === 'interviewer') {
        const latestBatch = await getLatestBatchNumber(existing.program_slug)
        if (existing.batch_number !== latestBatch) {
          response.status(403).json({ error: `Interviewers can only access the latest batch (Batch ${latestBatch}).` })
          return
        }
      }

      if (
        isClaimActive(existing) &&
        existing.interview_claimed_by !== actor.claimKey
      ) {
        response.status(409).json({
          error: `This applicant is currently claimed by ${existing.interview_claimed_by_name || 'another interviewer'}.`,
          claimed_by_name: existing.interview_claimed_by_name,
          claimed_at: existing.interview_claimed_at,
        })
        return
      }

      const nowIso = new Date().toISOString()
      const expiryCutoffIso = new Date(Date.now() - CLAIM_TTL_MS).toISOString()

      const { data: updated, error: updateError } = await supabase
        .from('program_applications')
        .update({
          interview_claimed_by: actor.claimKey,
          interview_claimed_by_name: actor.name,
          interview_claimed_at: nowIso,
          updated_at: nowIso,
        })
        .eq('id', id)
        .or(
          `interview_claimed_by.is.null,interview_claimed_by.eq.${actor.claimKey},interview_claimed_at.lt.${expiryCutoffIso}`,
        )
        .select('*')
        .maybeSingle()

      if (updateError) throw new Error(`Failed to claim interview: ${updateError.code}`)
      if (!updated) {
        response.status(409).json({ error: 'Applicant was just claimed by another interviewer.' })
        return
      }

      response.json({ application: mapApplicationRow(updated) })
    } catch (error) {
      next(error)
    }
  })

  router.delete('/applications/:id/interview-claim', requireInterviewAccess, async (request, response, next) => {
    try {
      const id = Number(request.params.id)
      if (!Number.isInteger(id) || id <= 0) {
        response.status(400).json({ error: 'Invalid application ID' })
        return
      }

      const actor = readInterviewActor(response.locals)
      const supabase = getSupabaseServerClient()
      const { data: existing, error: fetchError } = await supabase
        .from('program_applications')
        .select('*')
        .eq('id', id)
        .maybeSingle()

      if (fetchError) throw new Error(`Failed to load application: ${fetchError.code}`)
      if (!existing) {
        response.status(404).json({ error: 'Application not found' })
        return
      }

      if (
        actor.kind !== 'admin' &&
        existing.interview_claimed_by &&
        existing.interview_claimed_by !== actor.claimKey
      ) {
        response.status(403).json({ error: 'Cannot release a claim held by another interviewer.' })
        return
      }

      const { data: updated, error } = await supabase
        .from('program_applications')
        .update({
          interview_claimed_by: null,
          interview_claimed_by_name: null,
          interview_claimed_at: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select('*')
        .single()

      if (error) throw new Error(`Failed to release interview claim: ${error.code}`)
      response.json({ application: mapApplicationRow(updated) })
    } catch (error) {
      next(error)
    }
  })

  router.patch('/applications/:id/interview', requireInterviewAccess, async (request, response, next) => {
    try {
      const id = Number(request.params.id)
      if (!Number.isInteger(id) || id <= 0) {
        response.status(400).json({ error: 'Invalid application ID' })
        return
      }

      const parsed = interviewSubmissionSchema.safeParse(request.body)
      if (!parsed.success) {
        response.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid interview evaluation input' })
        return
      }

      const actor = readInterviewActor(response.locals)
      const supabase = getSupabaseServerClient()
      const { data: existing, error: fetchError } = await supabase
        .from('program_applications')
        .select('*')
        .eq('id', id)
        .maybeSingle()

      if (fetchError) throw new Error(`Failed to load application: ${fetchError.code}`)
      if (!existing) {
        response.status(404).json({ error: 'Application not found' })
        return
      }

      if (actor.kind === 'interviewer') {
        const latestBatch = await getLatestBatchNumber(existing.program_slug)
        if (existing.batch_number !== latestBatch) {
          response.status(403).json({ error: `Interviewers can only evaluate the latest batch (Batch ${latestBatch}).` })
          return
        }
      }

      if (isClaimActive(existing) && existing.interview_claimed_by !== actor.claimKey) {
        response.status(409).json({
          error: `This applicant is currently claimed by ${existing.interview_claimed_by_name || 'another interviewer'}.`,
        })
        return
      }

      const isAbsent = parsed.data.interview_status === 'Absent'
      const rubric = isAbsent
        ? { communication: 0, technical: 0, commitment: 0 }
        : {
            communication: parsed.data.interview_rubric?.communication ?? 0,
            technical: parsed.data.interview_rubric?.technical ?? 0,
            commitment: parsed.data.interview_rubric?.commitment ?? 0,
          }
      const totalScore = isAbsent
        ? 0
        : parsed.data.interview_status === 'Pending'
          ? null
          : rubric.communication + rubric.technical + rubric.commitment

      const nextStatus = isAbsent
        ? 'Rejected'
        : parsed.data.status || (parsed.data.interview_status === 'Appeared' ? 'Interviewed' : existing.status)

      const { data: updated, error: updateError } = await supabase
        .from('program_applications')
        .update({
          interview_status: parsed.data.interview_status,
          interview_rubric: rubric as unknown as Json,
          interview_score: totalScore,
          status: nextStatus,
          interview_notes: parsed.data.interview_notes ?? null,
          interviewer_name: actor.name,
          interviewer_id: actor.id,
          interviewer_email: actor.email,
          interview_claimed_by: null,
          interview_claimed_by_name: null,
          interview_claimed_at: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select('*')
        .single()

      if (updateError) throw new Error(`Failed to save interview evaluation: ${updateError.code}`)
      response.json({ application: mapApplicationRow(updated) })
    } catch (error) {
      next(error)
    }
  })

  // =========================================================================
  // ADMIN-ONLY SINGLE APPLICATION OPERATIONS
  // =========================================================================

  router.get('/applications/:id/domicile', requireActiveAdmin, async (request, response, next) => {
    try {
      const id = Number(request.params.id)
      if (!Number.isInteger(id) || id <= 0) {
        response.status(400).json({ error: 'Invalid application ID' })
        return
      }
      const supabase = getSupabaseServerClient()
      const { data, error } = await supabase
        .from('program_applications')
        .select('domicile_url, domicile_filename')
        .eq('id', id)
        .maybeSingle()

      if (error) throw new Error(`Failed to fetch domicile info: ${error.code}`)
      if (!data?.domicile_url) {
        response.status(404).json({ error: 'No domicile document attached' })
        return
      }

      if (data.domicile_url.startsWith('storage://application-documents/')) {
        const storagePath = data.domicile_url.replace(/^storage:\/\/application-documents\//, '')
        const { data: signed, error: signErr } = await supabase.storage
          .from('application-documents')
          .createSignedUrl(storagePath, 300)
        if (signErr || !signed?.signedUrl) {
          throw new Error('Could not generate domicile preview URL')
        }
        response.json({ url: signed.signedUrl, filename: data.domicile_filename })
        return
      }

      response.json({ url: data.domicile_url, filename: data.domicile_filename })
    } catch (error) {
      next(error)
    }
  })

  router.patch('/applications/:id', requireActiveAdmin, async (request, response, next) => {
    try {
      const id = Number(request.params.id)
      if (!Number.isInteger(id) || id <= 0) {
        response.status(400).json({ error: 'Invalid application ID' })
        return
      }

      const parsed = adminUpdateApplicationSchema.safeParse(request.body)
      if (!parsed.success) {
        response.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid application update' })
        return
      }

      const payload = { ...parsed.data }
      if (payload.whatsapp) {
        payload.whatsapp = sanitizeWhatsapp(payload.whatsapp)
      }

      const supabase = getSupabaseServerClient()
      const { data, error } = await supabase
        .from('program_applications')
        .update({ ...payload, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select('*')
        .maybeSingle()

      if (error) throw new Error(`Failed to update application: ${error.code}`)
      if (!data) {
        response.status(404).json({ error: 'Application not found' })
        return
      }

      response.json({ application: mapApplicationRow(data) })
    } catch (error) {
      next(error)
    }
  })

  router.post('/applications/:id/duplicate', requireActiveAdmin, async (request, response, next) => {
    try {
      const id = Number(request.params.id)
      if (!Number.isInteger(id) || id <= 0) {
        response.status(400).json({ error: 'Invalid application ID' })
        return
      }

      const supabase = getSupabaseServerClient()
      const { data: source, error: fetchErr } = await supabase
        .from('program_applications')
        .select('*')
        .eq('id', id)
        .maybeSingle()

      if (fetchErr) throw new Error(`Failed to load source application: ${fetchErr.code}`)
      if (!source) {
        response.status(404).json({ error: 'Source application not found' })
        return
      }

      const requestedBatch = Number(request.body?.target_batch)
      const targetBatch = Number.isInteger(requestedBatch) && requestedBatch > 0
        ? requestedBatch
        : await getLatestBatchNumber(source.program_slug)

      await supabase
        .from('yndsedp_batches')
        .upsert(
          { program_slug: source.program_slug, batch_number: targetBatch },
          { onConflict: 'program_slug,batch_number', ignoreDuplicates: true },
        )

      let created: ProgramApplication | null = null
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const regId = await getNextRegistrationId(source.program_slug)
        const { data, error } = await supabase
          .from('program_applications')
          .insert({
            registration_id: regId,
            program_slug: source.program_slug,
            program_title: source.program_title,
            course_applied: source.course_applied,
            full_name: source.full_name,
            father_name: source.father_name,
            email: source.email,
            cnic: source.cnic,
            gender: source.gender,
            qualification: source.qualification,
            whatsapp: source.whatsapp,
            domicile_url: source.domicile_url,
            domicile_filename: source.domicile_filename,
            status: 'Applied',
            batch_number: targetBatch,
            interview_date: source.interview_date,
            interview_status: 'Pending',
            interview_score: null,
            interview_rubric: {},
            interview_notes: null,
            interviewer_name: null,
            interviewer_id: null,
            interviewer_email: null,
            interview_claimed_by: null,
            interview_claimed_by_name: null,
            interview_claimed_at: null,
            confirmation: true,
          })
          .select('*')
          .single()

        if (!error && data) {
          created = mapApplicationRow(data)
          break
        }
        if (error?.code === '23505') continue
        throw new Error(`Failed to duplicate application: ${error?.code || 'unknown'}`)
      }

      if (!created) {
        throw new Error('Could not generate a unique registration ID for duplicate.')
      }

      response.status(201).json({ application: created })
    } catch (error) {
      next(error)
    }
  })

  router.delete('/applications/:id', requireActiveAdmin, async (request, response, next) => {
    try {
      const id = Number(request.params.id)
      if (!Number.isInteger(id) || id <= 0) {
        response.status(400).json({ error: 'Invalid application ID' })
        return
      }

      const supabase = getSupabaseServerClient()
      const { data: existing } = await supabase
        .from('program_applications')
        .select('id, domicile_url')
        .eq('id', id)
        .maybeSingle()

      if (!existing) {
        response.status(404).json({ error: 'Application not found' })
        return
      }

      const { error } = await supabase.from('program_applications').delete().eq('id', id)
      if (error) throw new Error(`Delete failed: ${error.code}`)

      await cleanupUnreferencedDomicileFiles([existing.domicile_url])
      response.json({ ok: true })
    } catch (error) {
      next(error)
    }
  })

  return router
}
