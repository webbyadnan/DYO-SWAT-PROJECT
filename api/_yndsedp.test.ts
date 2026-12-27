import assert from 'node:assert/strict'
import test from 'node:test'
import {
  formatCnic,
  normalizeYndsedpContent,
  publicApplySchema,
  publicProgramStatusSchema,
  sanitizeWhatsapp,
  type ProgramApplication,
} from '../shared/yndsedp.js'
import {
  hashInterviewerPassword,
  extractInterviewerToken,
  signInterviewerJwt,
  verifyInterviewerJwt,
  verifyInterviewerPassword,
} from './_lib/interviewerAuth.js'
import type { Request } from 'express'
import { buildMeritListWorkbookBuffer, computeStatsFromRows } from './_lib/yndsedp.js'
import { buildInterviewProgramOptions, normalizeProgramDate } from './routes/_programs.js'
import { fetchYndsedpConfig, invalidateYndsedpConfig } from '../shared/yndsedpPublicConfig.js'

test('YNDSEDP config refresh cannot be overwritten by an older in-flight response', async () => {
  const slug = 'yndsedp-cache-race-test'
  const originalFetch = globalThis.fetch
  const resolvers: Array<(response: Response) => void> = []
  const requestOptions: RequestInit[] = []
  globalThis.fetch = (_input, init) => {
    requestOptions.push(init ?? {})
    return new Promise((resolve) => resolvers.push(resolve))
  }

  const makeResponse = (cardImageUrl: string) =>
    new Response(JSON.stringify({ content: { cardImageUrl } }), { status: 200 })

  try {
    const oldRequest = fetchYndsedpConfig(slug)
    invalidateYndsedpConfig(slug)
    const freshRequest = fetchYndsedpConfig(slug, { force: true })

    resolvers[1]?.(makeResponse('https://images.example/new.jpg'))
    await freshRequest
    resolvers[0]?.(makeResponse('https://images.example/old.jpg'))
    await oldRequest

    const cached = await fetchYndsedpConfig(slug)
    assert.equal(cached.content.cardImageUrl, 'https://images.example/new.jpg')
    assert.equal(requestOptions.length, 2)
    assert.ok(requestOptions.every((options) => options.cache === 'no-store'))
  } finally {
    invalidateYndsedpConfig(slug)
    globalThis.fetch = originalFetch
  }
})

test('YNDSEDP content normalization keeps admission status on the canonical field', () => {
  assert.equal(normalizeYndsedpContent({}).formStatus, 'closed')
  assert.equal(normalizeYndsedpContent({ formStatus: 'open' }).formStatus, 'open')
  assert.equal(normalizeYndsedpContent({ form_status: 'open' }).formStatus, 'open')
  assert.equal(normalizeYndsedpContent({ formStatus: 'invalid' }).formStatus, undefined)
})

test('formatCnic and sanitizeWhatsapp normalize inputs properly', () => {
  assert.equal(formatCnic('1560212345671'), '15602-1234567-1')
  assert.equal(formatCnic('15602-1234567-1999'), '15602-1234567-1')
  assert.equal(sanitizeWhatsapp(' +92 345-123 4567 '), '+923451234567')

  const valid = publicApplySchema.safeParse({
    course_applied: 'Information Communication Technology',
    full_name: 'Ali Khan',
    father_name: 'Umer Khan',
    cnic: '15602-1234567-1',
    whatsapp: '0345-1234567',
    email: 'ALI@EXAMPLE.COM',
    gender: 'Male',
    qualification: 'Intermediate',
    confirmation: true,
  })
  assert.equal(valid.success, true)
  if (valid.success) {
    assert.equal(valid.data.email, 'ali@example.com')
    assert.equal(valid.data.whatsapp, '03451234567')
  }
})

test('public program inputs reject external documents and require two-part status verification', () => {
  const base = {
    course_applied: 'Information Communication Technology',
    full_name: 'Ali Khan',
    father_name: 'Umer Khan',
    cnic: '15602-1234567-1',
    whatsapp: '0345-1234567',
    email: 'ali@example.com',
    gender: 'Male',
    qualification: 'Intermediate',
    confirmation: true,
  }

  assert.equal(publicApplySchema.safeParse({ ...base, domicile_url: 'https://example.com/private.pdf' }).success, false)
  assert.equal(publicApplySchema.safeParse({
    ...base,
    domicile_url: 'storage://application-documents/yndsedp/9d3e6f67-7df1-4cf0-8dcb-79af788dfd54.pdf',
  }).success, true)

  assert.equal(publicProgramStatusSchema.safeParse({
    registration_id: 'YNDS-2026-0001',
    verification_value: '15602-1234567-1',
  }).success, true)
  assert.equal(publicProgramStatusSchema.safeParse({ registration_id: 'YNDS-2026-0001' }).success, false)
})

test('interviewer sessions can be read from an HttpOnly cookie request', () => {
  const request = {
    header(name: string) {
      return name.toLowerCase() === 'cookie' ? 'theme=light; dyo_interviewer_session=signed.jwt.value' : undefined
    },
  } as Request
  assert.equal(extractInterviewerToken(request), 'signed.jwt.value')
})

test('program display dates are normalized before database insertion', () => {
  assert.equal(normalizeProgramDate('2026-11-30'), '2026-11-30')
  assert.equal(normalizeProgramDate('30 November 2026 | 2:00 PM to 5:00 PM'), '2026-11-30')
  assert.equal(normalizeProgramDate('To be announced'), null)
})

test('interview desk program options hide archived and legacy duplicate programs', () => {
  const options = buildInterviewProgramOptions([
    {
      id: 'archived-duplicate',
      slug: 'youth-nexgen-digital-skills-entrepreneurship-development-program-yndsedp',
      title: 'Youth NexGen Digital Skills & Entrepreneurship Development Program (YNDSEDP)',
      category: 'Courses',
      publication_status: 'archived',
    },
    {
      id: 'draft-program',
      slug: 'draft-program',
      title: 'Draft Training Program',
      category: 'Courses',
      publication_status: 'draft',
    },
  ])

  assert.deepEqual(options.map((option) => option.slug), ['yndsedp-2026'])
  assert.equal(options[0]?.title, 'Youth NexGen Digital Skills & Entrepreneurship Development Program (YNDSEDP)')

  const withPublished = buildInterviewProgramOptions([
    {
      id: 'legacy-published',
      slug: 'youth-nexgen-digital-skills-entrepreneurship-development-program-yndsedp',
      title: 'Archived duplicate title',
      category: 'Courses',
      publication_status: 'published',
    },
    {
      id: 'other-program',
      slug: 'other-published-program',
      title: 'Other Published Program',
      category: 'Courses',
      publication_status: 'published',
    },
  ])

  assert.deepEqual(
    withPublished.map((option) => option.slug),
    ['yndsedp-2026', 'other-published-program'],
  )
})

test('interviewer password hashing and JWT verification work', () => {
  process.env.INTERVIEWER_JWT_SECRET = 'test-secret-key-at-least-32-chars-long'
  const hash = hashInterviewerPassword('TempPass123!')
  assert.equal(verifyInterviewerPassword('TempPass123!', hash), true)
  assert.equal(verifyInterviewerPassword('WrongPass', hash), false)

  const token = signInterviewerJwt({
    id: 7,
    email: 'panel@dyoswat.pk',
    full_name: 'Panel Lead',
    role_title: 'Lead Interviewer',
  })
  const decoded = verifyInterviewerJwt(token)
  assert.ok(decoded)
  assert.equal(decoded?.sub, '7')
  assert.equal(decoded?.role, 'interviewer')
})

test('computeStatsFromRows and buildMeritListWorkbookBuffer compute accurate KPIs and xlsx buffer', () => {
  const sample: ProgramApplication[] = [
    {
      id: 1,
      registration_id: 'YNDS-2026-0644',
      program_slug: 'yndsedp-2026',
      program_title: 'YNDSEDP',
      course_applied: 'Information Communication Technology',
      full_name: 'Ayesha Bibi',
      father_name: 'Saeedullah',
      email: 'ayesha@example.com',
      cnic: '15602-1111111-2',
      gender: 'Female',
      qualification: "Bachelor's",
      whatsapp: '03451111111',
      domicile_url: null,
      domicile_filename: null,
      status: 'Selected',
      batch_number: 5,
      interview_date: '2026-09-29',
      interview_status: 'Appeared',
      interview_score: 27,
      interview_rubric: { communication: 9, technical: 9, commitment: 9 },
      interview_notes: 'Strong candidate',
      interviewer_name: 'Panel Lead',
      interviewer_id: 1,
      interviewer_email: 'panel@dyoswat.pk',
      interview_claimed_by: null,
      interview_claimed_by_name: null,
      interview_claimed_at: null,
      confirmation: true,
      created_at: '2026-12-08T10:00:00.000Z',
      updated_at: '2026-12-08T10:00:00.000Z',
    },
  ]

  const stats = computeStatsFromRows(sample, 5, false)
  assert.equal(stats.total, 1)
  assert.equal(stats.female_count, 1)
  assert.equal(stats.selected, 1)
  assert.equal(stats.interviewed, 1)
  assert.equal(stats.by_course[0]?.course, 'Information Communication Technology')

  const buffer = buildMeritListWorkbookBuffer(sample, 5)
  assert.ok(Buffer.isBuffer(buffer))
  assert.ok(buffer.byteLength > 1000)
})
