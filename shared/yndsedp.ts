import { z } from 'zod'

export const YNDSEDP_PROGRAM_SLUG = 'yndsedp-2026'
export const YNDSEDP_PROGRAM_TITLE =
  'Youth NexGen Digital Skills & Entrepreneurship Development Program (YNDSEDP)'
export const YNDSEDP_LEGACY_PROGRAM_SLUGS = [
  'youth-next-gen-digital-skill-hub',
  'youth-nexgen-digital-skills-entrepreneurship-development-program-yndsedp',
] as const

export const YNDSEDP_STATUSES = [
  'Applied',
  'Shortlisted',
  'Interviewed',
  'Selected',
  'Waitlist',
  'Rejected',
] as const

export const YNDSEDP_INTERVIEW_STATUSES = ['Pending', 'Appeared', 'Absent'] as const
export const YNDSEDP_GENDERS = ['Male', 'Female'] as const
export const YNDSEDP_QUALIFICATIONS = [
  'Matric',
  'Intermediate',
  "Bachelor's",
  "Master's",
  'Other',
] as const

export type YndsedpApplicationStatus = (typeof YNDSEDP_STATUSES)[number]
export type YndsedpInterviewStatus = (typeof YNDSEDP_INTERVIEW_STATUSES)[number]
export type YndsedpGender = (typeof YNDSEDP_GENDERS)[number]
export type YndsedpQualification = (typeof YNDSEDP_QUALIFICATIONS)[number]
export type YndsedpFormStatus = 'open' | 'closed'

export interface InterviewRubric {
  communication: number
  technical: number
  commitment: number
}

export interface YndsedpCourse {
  title: string
  code: string
  timing: string
  focus: string
  topics: string[]
  eligibility: string
}

export interface YndsedpClosedNotice {
  badge: string
  title: string
  message: string
  bullets: string[]
  whatsappUrl: string
  whatsappLabel: string
}

export interface YndsedpProgramContent {
  badge: string
  title: string
  subtitle: string
  interviewDate: string
  whatsappGroupUrl: string
  /** Canonical public admission status stored with the program content. Optional for older rows. */
  formStatus?: YndsedpFormStatus
  courses: YndsedpCourse[]
  closedNotice: YndsedpClosedNotice
  /** Public detail fields managed in the admin application area. Optional so older stored content keeps working. */
  duration?: string
  startDate?: string
  endDate?: string
  location?: string
  organizer?: string
  fee?: string
  classesSchedule?: string
  description?: string
  importantNotice?: string
  /** Image shown on the dedicated YNDSEDP cards on Home, Opportunities and Training Programs. */
  cardImageUrl?: string
  /** Alt text copied from the selected Media Asset, or a sensible description. */
  cardImageAlt?: string
}

export const DEFAULT_YNDSEDP_CONTENT: YndsedpProgramContent = {
  badge: 'District Youth Office Swat • Free Youth Training',
  title: YNDSEDP_PROGRAM_TITLE,
  subtitle:
    'Equipping the youth and entrepreneurs of District Swat with practical digital skills, e-commerce mastery, and freelancing readiness.',
  interviewDate: '31 December 2026',
  whatsappGroupUrl: 'https://chat.whatsapp.com/',
  formStatus: 'closed',
  courses: [
    {
      title: 'Information Communication Technology',
      code: 'Course 1 • ICT',
      timing: '2:30 PM to 3:30 PM',
      focus: 'Basic Computer , Ms Office , AI ,& Graphics Designing',
      topics: ['Ms Word', 'Excel', 'Power Point', 'Internet Usage'],
      eligibility: 'Youth of District Swat (Male & Female)',
    },
    {
      title: 'E-Commerce & Entrepreneurship',
      code: 'Course 2 • Business',
      timing: '3:30 PM to 4:30 PM',
      focus: 'Explore Social Media Platforms , Freelancing , Business Digitalization',
      topics: [
        'Daraz',
        'Product Photography',
        'Product Listing',
        'Business Digitilization Skills',
      ],
      eligibility: 'Existing entrepreneurs, shopkeepers & business owners (Male & Female)',
    },
  ],
  closedNotice: {
    badge: 'Admissions Closed',
    title: 'Batch 5 Admissions Will Start Soon',
    message:
      'Registrations are currently closed. Batch 5 admissions will start soon. Check an existing application below or join the official DYO Swat WhatsApp community for updates.',
    bullets: [
      'Already applied? Use your Registration ID, CNIC, WhatsApp, or Email below to track your status.',
      'Next cohort (Batch 5) announcements will be shared on DYO Swat official channels.',
      'Have questions? Visit District Youth Office Swat during office hours.',
    ],
    whatsappUrl: 'https://chat.whatsapp.com/',
    whatsappLabel: 'Join Official WhatsApp Group',
  },
  cardImageUrl: '/assets/images/programs/digital-skills-in-practice.jpg',
  cardImageAlt: 'Young people learning practical digital skills with a trainer in Swat',
}

type UnknownRecord = Record<string, unknown>

function asRecord(value: unknown): UnknownRecord {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as UnknownRecord)
    : {}
}

function asText(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() ? value : fallback
}

function asOptionalText(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined
}

function asFormStatus(value: unknown): YndsedpFormStatus | undefined {
  return value === 'open' || value === 'closed' ? value : undefined
}

function asTextList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    : []
}

/**
 * Accepts both the current canonical YNDSEDP content shape and the older
 * CMS shape stored in Supabase (`time`, `target`, `summary`, `points`,
 * `buttonText`) and returns the typed contract used by the UI.
 */
export function normalizeYndsedpContent(raw: unknown): YndsedpProgramContent {
  const value = asRecord(raw)
  const fallback = DEFAULT_YNDSEDP_CONTENT

  if (Object.keys(value).length === 0) {
    return { ...fallback, courses: [...fallback.courses] }
  }

  const storedCourses = Array.isArray(value.courses) ? value.courses : []
  const courses: YndsedpCourse[] = storedCourses.length
    ? storedCourses.map((entry, index) => {
        const course = asRecord(entry)
        const base = fallback.courses[index] ?? fallback.courses[0]
        return {
          title: asText(course.title, base?.title ?? `Course ${index + 1}`),
          code: asText(course.code, asText(course.badge, base?.code ?? `Course ${index + 1}`)),
          timing: asText(course.timing, asText(course.time, base?.timing ?? 'Schedule to be confirmed')),
          focus: asText(
            course.focus,
            asText(course.target, asText(course.summary, base?.focus ?? '')),
          ),
          topics: asTextList(course.topics).length ? asTextList(course.topics) : base?.topics ?? [],
          eligibility: asText(course.eligibility, base?.eligibility ?? 'Youth of District Swat'),
        }
      })
    : fallback.courses

  const notice = asRecord(value.closedNotice)
  const storedBullets = asTextList(notice.bullets)
  const legacyPoints = asTextList(notice.points)

  return {
    badge: asText(value.badge, fallback.badge),
    title: asText(value.title, fallback.title),
    subtitle: asText(value.subtitle, asText(value.description, fallback.subtitle)),
    interviewDate: asText(value.interviewDate, fallback.interviewDate),
    whatsappGroupUrl: asText(
      value.whatsappGroupUrl,
      asText(notice.whatsappUrl, fallback.whatsappGroupUrl),
    ),
    formStatus: asFormStatus(value.formStatus ?? value.form_status),
    courses,
    closedNotice: {
      badge: asText(notice.badge, fallback.closedNotice.badge),
      title: asText(notice.title, fallback.closedNotice.title),
      message: asText(notice.message, asText(notice.modalMessage, fallback.closedNotice.message)),
      bullets: storedBullets.length
        ? storedBullets
        : legacyPoints.length
          ? legacyPoints
          : [...fallback.closedNotice.bullets],
      whatsappUrl: asText(notice.whatsappUrl, fallback.closedNotice.whatsappUrl),
      whatsappLabel: asText(
        notice.whatsappLabel,
        asText(notice.buttonText, fallback.closedNotice.whatsappLabel),
      ),
    },
    duration: asOptionalText(value.duration),
    startDate: asOptionalText(value.startDate),
    endDate: asOptionalText(value.endDate),
    location: asOptionalText(value.location),
    organizer: asOptionalText(value.organizer),
    fee: asOptionalText(value.fee),
    classesSchedule: asOptionalText(value.classesSchedule),
    description: asOptionalText(value.description),
    importantNotice: asOptionalText(value.importantNotice),
    cardImageUrl: asText(value.cardImageUrl, fallback.cardImageUrl ?? ''),
    cardImageAlt: asText(value.cardImageAlt, fallback.cardImageAlt ?? ''),
  }
}

export interface ProgramApplication {
  id: number
  registration_id: string
  program_slug: string
  program_title: string
  course_applied: string
  full_name: string
  father_name: string
  email: string | null
  cnic: string | null
  gender: string | null
  qualification: string | null
  whatsapp: string | null
  domicile_url: string | null
  domicile_filename: string | null
  status: string
  batch_number: number
  interview_date: string | null
  interview_status: string
  interview_score: number | null
  interview_rubric: Partial<InterviewRubric>
  interview_notes: string | null
  interviewer_name: string | null
  interviewer_id: number | null
  interviewer_email: string | null
  interview_claimed_by: string | null
  interview_claimed_by_name: string | null
  interview_claimed_at: string | null
  confirmation: boolean
  created_at: string
  updated_at: string
}

export interface ProgramApplicationPublicStatus {
  registration_id: string
  full_name: string
  course_applied: string
  status: string
  batch_number: number
  interview_date: string | null
  interview_status: string
  created_at: string
}

export interface ProgramBatchSummary {
  batch_number: number
  count: number
  deadline?: string | null
  interview_date?: string | null
  created_at: string
}

export interface ProgramCourseCount {
  course: string
  count: number
}

export interface ProgramStatsSummary {
  total: number
  male_count: number
  female_count: number
  by_course: ProgramCourseCount[]
  shortlisted: number
  selected: number
  waitlist: number
  rejected: number
  interviewed: number
  pending_interview: number
  batch: number | null
  filtered: boolean
}

export interface ProgramInterviewer {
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
}

export function formatCnic(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 13)
  if (digits.length <= 5) return digits
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`
}

export function sanitizeWhatsapp(raw: string): string {
  return raw.trim().replace(/[^\d+]/g, '')
}

export function extractApiErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') return fallback
  const err = (payload as { error?: unknown }).error
  if (typeof err === 'string' && err.trim()) return err
  if (err && typeof err === 'object') {
    const msg = (err as { message?: unknown }).message
    if (typeof msg === 'string' && msg.trim()) return msg
  }
  return fallback
}

export const cnicRegex = /^\d{5}-\d{7}-\d{1}$/

export const yndsedpDomicileUrlRegex =
  /^storage:\/\/application-documents\/yndsedp\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(pdf|doc|docx|jpg|png|webp)$/i

export const publicApplySchema = z.object({
  program_slug: z.string().trim().min(1).default(YNDSEDP_PROGRAM_SLUG).optional(),
  course_applied: z.string().trim().min(2, 'Please select a course').max(255),
  full_name: z.string().trim().min(2, 'Full name is required').max(200),
  father_name: z.string().trim().min(2, 'Father name is required').max(200),
  cnic: z.string().trim().regex(cnicRegex, 'CNIC must be in XXXXX-XXXXXXX-X format'),
  whatsapp: z
    .string()
    .trim()
    .transform((val) => sanitizeWhatsapp(val))
    .refine((val) => val.replace(/\D/g, '').length >= 10 && val.length <= 20, {
      message: 'Valid WhatsApp number is required',
    }),
  email: z.string().trim().toLowerCase().email('Valid email address is required').max(200),
  gender: z.enum(YNDSEDP_GENDERS),
  qualification: z.string().trim().min(2, 'Qualification is required').max(100),
  domicile_url: z
    .string()
    .trim()
    .max(2048)
    .regex(yndsedpDomicileUrlRegex, 'The uploaded domicile document is invalid')
    .nullable()
    .optional(),
  domicile_filename: z.string().trim().max(255).nullable().optional(),
  confirmation: z.literal(true, {
    error: 'You must confirm that the provided information is accurate',
  }),
})

export type PublicApplyInput = z.infer<typeof publicApplySchema>

export const publicProgramStatusSchema = z.object({
  program_slug: z.string().trim().min(1).default(YNDSEDP_PROGRAM_SLUG).optional(),
  registration_id: z.string().trim().min(6, 'Registration ID is required').max(80),
  verification_value: z
    .string()
    .trim()
    .min(6, 'Enter the CNIC or WhatsApp number used in the application')
    .max(200),
})

export const adminUpdateApplicationSchema = z.object({
  full_name: z.string().trim().min(2).max(200).optional(),
  father_name: z.string().trim().min(2).max(200).optional(),
  email: z.string().trim().toLowerCase().email().max(200).nullable().optional(),
  cnic: z.string().trim().max(50).nullable().optional(),
  whatsapp: z.string().trim().max(50).nullable().optional(),
  gender: z.string().trim().max(20).nullable().optional(),
  qualification: z.string().trim().max(100).nullable().optional(),
  course_applied: z.string().trim().min(2).max(255).optional(),
  status: z.enum(YNDSEDP_STATUSES).optional(),
  batch_number: z.number().int().min(1).optional(),
  interview_date: z.string().trim().max(20).nullable().optional(),
})

export const interviewSubmissionSchema = z.object({
  interview_status: z.enum(YNDSEDP_INTERVIEW_STATUSES),
  status: z.enum(YNDSEDP_STATUSES).optional(),
  interview_rubric: z
    .object({
      communication: z.number().int().min(0).max(10).default(0),
      technical: z.number().int().min(0).max(10).default(0),
      commitment: z.number().int().min(0).max(10).default(0),
    })
    .optional(),
  interview_notes: z.string().trim().max(2000).nullable().optional(),
})

export const createInterviewerSchema = z.object({
  full_name: z.string().trim().min(2).max(160),
  email: z.string().trim().toLowerCase().email().max(255),
  role_title: z.string().trim().min(2).max(100).default('Interviewer'),
  password: z.string().min(8, 'Temporary password must be at least 8 characters').max(128),
})

export const updateInterviewerSchema = z.object({
  full_name: z.string().trim().min(2).max(160).optional(),
  email: z.string().trim().toLowerCase().email().max(255).optional(),
  role_title: z.string().trim().min(2).max(100).optional(),
  active: z.boolean().optional(),
})

export const resetInterviewerPasswordSchema = z.object({
  password: z.string().min(8, 'Temporary password must be at least 8 characters').max(128),
})

export const interviewerLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
})

export const interviewerChangePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
})
