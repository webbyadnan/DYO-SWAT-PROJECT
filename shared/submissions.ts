import { z } from 'zod'
import { referenceNumberSchema, slugSchema, submissionStatusSchema } from './domain.js'

const compactText = (minimum: number, maximum: number) => z.string().trim().min(minimum).max(maximum)
const optionalText = (maximum: number) => z.string().trim().max(maximum).optional()
const emptyToUndefined = (value: unknown) => value === '' ? undefined : value
const optionalEmail = z.preprocess(emptyToUndefined, z.string().trim().email().max(254).optional())
const requiredEmail = z.string().trim().email().max(254)
const isoDateSchema = z.string().date()

function ageOn(dateOfBirth: string, today = new Date()): number {
  const birthDate = new Date(`${dateOfBirth}T00:00:00.000Z`)
  let age = today.getUTCFullYear() - birthDate.getUTCFullYear()
  const birthdayHasPassed = today.getUTCMonth() > birthDate.getUTCMonth()
    || (today.getUTCMonth() === birthDate.getUTCMonth() && today.getUTCDate() >= birthDate.getUTCDate())
  if (!birthdayHasPassed) age -= 1
  return age
}

export function normalizePhoneNumber(value: string): string {
  const trimmed = value.trim()
  const digits = trimmed.replace(/\D/g, '')

  if (digits.startsWith('0092') && digits.length === 14) return `+${digits.slice(2)}`
  if (digits.startsWith('92') && digits.length === 12) return `+${digits}`
  if (digits.startsWith('0') && digits.length === 11) return `+92${digits.slice(1)}`
  if (trimmed.startsWith('+') && digits.length >= 8 && digits.length <= 15) return `+${digits}`
  return digits
}

export const phoneNumberSchema = z.string()
  .trim()
  .regex(/^[+0-9][0-9\s()-]{7,19}$/)
  .transform(normalizePhoneNumber)
  .refine((value) => /^\+?\d{8,15}$/.test(value), 'Enter a valid phone number.')

const optionalPhoneNumberSchema = z.preprocess(emptyToUndefined, phoneNumberSchema.optional())

const commonPersonFields = {
  fullName: compactText(2, 120),
  phone: phoneNumberSchema,
  email: optionalEmail,
}

const honeypotField = z.string().max(0).optional()

const answerValueSchema = z.union([
  z.string().trim().max(2000),
  z.number().finite(),
  z.boolean(),
  z.array(z.string().trim().max(300)).max(20),
])

const applicationAnswersSchema = z.record(z.string().trim().min(1).max(80), answerValueSchema)
  .refine((answers) => Object.keys(answers).length <= 30, 'Too many application answers.')

export const applicationDocumentCategorySchema = z.enum(['identity', 'photo', 'certificate'])
export const applicationDocumentMimeTypeSchema = z.enum(['application/pdf', 'image/jpeg', 'image/png'])
const applicationDocumentSchema = z.object({
  category: applicationDocumentCategorySchema,
  originalFilename: compactText(1, 180),
  mimeType: applicationDocumentMimeTypeSchema,
  sizeBytes: z.number().int().min(1).max(10 * 1024 * 1024),
  storagePath: z.string().regex(/^pending\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(?:pdf|jpg|png)$/),
}).strict()

export const applicationUploadRequestSchema = z.object({
  documents: z.array(z.object({
    category: applicationDocumentCategorySchema,
    originalFilename: compactText(1, 180),
    mimeType: applicationDocumentMimeTypeSchema,
    sizeBytes: z.number().int().min(1).max(10 * 1024 * 1024),
  }).strict()).min(2).max(3).superRefine((documents, context) => {
    const categories = documents.map((document) => document.category)
    if (!categories.includes('identity')) context.addIssue({ code: 'custom', message: 'Identity document is required.' })
    if (!categories.includes('photo')) context.addIssue({ code: 'custom', message: 'Recent photograph is required.' })
    if (new Set(categories).size !== categories.length) context.addIssue({ code: 'custom', message: 'Only one file per document category is allowed.' })
  }),
  website: honeypotField,
}).strict()

export const applicationSubmissionSchema = z.object({
  opportunitySlug: slugSchema,
  ...commonPersonFields,
  email: requiredEmail,
  guardianName: optionalText(120),
  dateOfBirth: isoDateSchema,
  gender: compactText(2, 40),
  tehsil: compactText(2, 80),
  locality: compactText(2, 120),
  address: compactText(5, 500),
  district: compactText(2, 80).default('Swat'),
  answers: applicationAnswersSchema.default({}),
  documents: z.array(applicationDocumentSchema).min(2).max(3).superRefine((documents, context) => {
    const categories = documents.map((document) => document.category)
    if (!categories.includes('identity')) context.addIssue({ code: 'custom', message: 'Identity document is required.' })
    if (!categories.includes('photo')) context.addIssue({ code: 'custom', message: 'Recent photograph is required.' })
    if (new Set(categories).size !== categories.length) context.addIssue({ code: 'custom', message: 'Only one file per document category is allowed.' })
  }),
  acceptedPrivacy: z.literal(true),
  website: honeypotField,
}).strict()

export const youthCvMimeTypeSchema = z.enum(['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
export const youthCvDocumentSchema = z.object({
  originalFilename: compactText(1, 180),
  mimeType: youthCvMimeTypeSchema,
  sizeBytes: z.number().int().min(1).max(5 * 1024 * 1024),
  storagePath: z.string().regex(/^pending\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(?:pdf|doc|docx)$/),
}).strict()

export const youthCvUploadRequestSchema = z.object({
  document: z.object({
    originalFilename: compactText(1, 180),
    mimeType: youthCvMimeTypeSchema,
    sizeBytes: z.number().int().min(1).max(5 * 1024 * 1024),
  }).strict(),
  website: honeypotField,
}).strict()

export const youthCvDiscardRequestSchema = z.object({
  storagePath: z.string().regex(/^pending\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(?:pdf|doc|docx)$/),
}).strict()

export const youthPhotoMimeSchema = z.enum(['image/jpeg', 'image/png', 'image/webp'])
export const youthPhotoDocumentSchema = z.object({
  originalFilename: compactText(1, 180),
  mimeType: youthPhotoMimeSchema,
  sizeBytes: z.number().int().min(1).max(1024 * 1024),
  storagePath: z.string().regex(/^pending\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(?:jpg|png|webp)$/),
}).strict()

export const youthPhotoUploadRequestSchema = z.object({
  document: youthPhotoDocumentSchema.omit({ storagePath: true }),
  website: honeypotField,
}).strict()

export const youthPhotoDiscardSchema = youthPhotoDocumentSchema.pick({ storagePath: true })
export type YouthPhotoUploadRequest = z.infer<typeof youthPhotoUploadRequestSchema>

export const youthRegistrationSchema = z.object({
  ...commonPersonFields,
  email: requiredEmail,
  guardianName: optionalText(120),
  dateOfBirth: isoDateSchema,
  gender: compactText(2, 40),
  tehsil: compactText(2, 80),
  locality: compactText(2, 120),
  address: optionalText(500),
  district: compactText(2, 80).default('Swat'),
  biography: compactText(10, 3000),
  achievements: compactText(10, 3000),
  talents: z.array(z.object({
    category: compactText(2, 80),
    details: optionalText(1000),
  }).strict()).min(1).max(8),
  cv: youthCvDocumentSchema.optional(),
  photo: youthPhotoDocumentSchema.optional(),
  consentToPublish: z.boolean().default(false),
  acceptedPrivacy: z.literal(true),
  website: honeypotField,
}).strict().refine((value) => {
  const age = ageOn(value.dateOfBirth)
  return age >= 15 && age <= 100
}, {
  message: 'Youth registry applicants must be at least 15 years old.',
  path: ['dateOfBirth'],
})

export const volunteerSubmissionSchema = z.object({
  ...commonPersonFields,
  dateOfBirth: isoDateSchema.optional(),
  interests: z.array(compactText(2, 80)).min(1).max(10),
  availability: optionalText(1000),
  skills: optionalText(2000),
  acceptedPrivacy: z.literal(true),
  website: honeypotField,
}).strict()

export const appointmentSubmissionSchema = z.object({
  ...commonPersonFields,
  mentorId: z.uuid().optional(),
  requestType: z.enum([
    'mentor_appointment',
    'career_counselling',
    'psychosocial_guidance',
    'business_guidance',
  ]).default('mentor_appointment'),
  preferredAt: z.string().datetime({ offset: true }).optional(),
  message: compactText(2, 2000),
  acceptedPrivacy: z.literal(true),
  website: honeypotField,
}).strict()

export const contactSubmissionSchema = z.object({
  fullName: compactText(2, 120),
  phone: optionalPhoneNumberSchema,
  email: optionalEmail,
  messageType: z.enum(['contact', 'complaint', 'suggestion']).default('contact'),
  subject: compactText(2, 180),
  message: compactText(5, 4000),
  acceptedPrivacy: z.literal(true),
  website: honeypotField,
}).strict().refine((value) => value.phone || value.email, {
  message: 'Provide a phone number or email address.',
  path: ['phone'],
})

export const applicationStatusLookupSchema = z.object({
  referenceNumber: referenceNumberSchema.refine(
    (value) => ['APP-', 'YTH-', 'VOL-'].some((prefix) => value.startsWith(prefix)),
    { message: 'Use an application, youth profile or volunteer reference number.' },
  ),
  phone: phoneNumberSchema,
}).strict()

export type ApplicationSubmission = z.infer<typeof applicationSubmissionSchema>
export type ApplicationUploadRequest = z.infer<typeof applicationUploadRequestSchema>
export type YouthRegistrationSubmission = z.infer<typeof youthRegistrationSchema>
export type YouthCvUploadRequest = z.infer<typeof youthCvUploadRequestSchema>
export type YouthCvDiscardRequest = z.infer<typeof youthCvDiscardRequestSchema>
export type VolunteerSubmission = z.infer<typeof volunteerSubmissionSchema>
export type AppointmentSubmission = z.infer<typeof appointmentSubmissionSchema>
export type ContactSubmission = z.infer<typeof contactSubmissionSchema>
export type ApplicationStatusLookup = z.infer<typeof applicationStatusLookupSchema>

export interface SubmissionReceipt {
  referenceNumber: string
  submittedAt: string
}

export interface ApplicationUploadAuthorization {
  documents: Array<{
    category: z.infer<typeof applicationDocumentCategorySchema>
    originalFilename: string
    mimeType: z.infer<typeof applicationDocumentMimeTypeSchema>
    sizeBytes: number
    storagePath: string
    token: string
  }>
}

export interface YouthCvUploadAuthorization {
  document: {
    originalFilename: string
    mimeType: z.infer<typeof youthCvMimeTypeSchema>
    sizeBytes: number
    storagePath: string
    token: string
  }
}

export function resolveApplicationOpportunitySlug(
  knownOpportunityId: string | undefined,
  requestedOpportunityId: string | undefined,
  fallbackOpportunityId: string,
): string {
  return knownOpportunityId?.trim() || requestedOpportunityId?.trim() || fallbackOpportunityId
}

export interface PublicApplicationStatus {
  referenceNumber: string
  status: z.infer<typeof submissionStatusSchema>
  submittedAt: string
  updatedAt: string
  publicMessage: string | null
}
