import { z } from 'zod'

export type JsonValue = string | number | boolean | null | { [key: string]: JsonValue | undefined } | JsonValue[]

export const publicationStatusSchema = z.enum(['draft', 'scheduled', 'published', 'archived'])
export const opportunityStatusSchema = z.enum(['draft', 'open', 'closed', 'completed', 'archived'])
export const submissionStatusSchema = z.enum([
  'new',
  'under_review',
  'needs_information',
  'shortlisted',
  'approved',
  'rejected',
  'archived',
])
export const requestStatusSchema = z.enum([
  'new',
  'in_progress',
  'awaiting_applicant',
  'confirmed',
  'completed',
  'cancelled',
  'archived',
])
export const consentStatusSchema = z.enum(['pending', 'granted', 'withdrawn'])
export const mediaStatusSchema = z.enum(['draft', 'ready', 'published', 'archived'])
export const deliveryStatusSchema = z.enum(['queued', 'sending', 'sent', 'failed', 'cancelled'])

export type PublicationStatus = z.infer<typeof publicationStatusSchema>
export type OpportunityStatus = z.infer<typeof opportunityStatusSchema>
export type SubmissionStatus = z.infer<typeof submissionStatusSchema>
export type RequestStatus = z.infer<typeof requestStatusSchema>
export type ConsentStatus = z.infer<typeof consentStatusSchema>
export type MediaStatus = z.infer<typeof mediaStatusSchema>
export type DeliveryStatus = z.infer<typeof deliveryStatusSchema>

export const uuidSchema = z.uuid()
export const slugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
export const referenceNumberSchema = z.string().regex(/^[A-Z0-9]{3}-\d{2}-\d{6}$/)

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(120).optional(),
})

export type PaginationQuery = z.infer<typeof paginationQuerySchema>

export interface PaginatedResult<T> {
  items: T[]
  page: number
  pageSize: number
  total: number
}

export interface OpportunitySummary {
  id: string
  slug: string
  title: string
  category: string
  organizer: string
  location: string | null
  applicationDeadline: string | null
  status: OpportunityStatus
}

export interface SubmissionSummary {
  id: string
  referenceNumber: string
  fullName: string
  submissionType: 'application' | 'youth_profile' | 'volunteer'
  status: SubmissionStatus
  submittedAt: string
}

export interface PublicYouthProfileSummary {
  youthProfileId: string
  publicName: string
  publicBiography: string
  publicAchievements: string
  portraitMediaId: string | null
  publishedAt: string
}

export interface AuditEventInput {
  requestId?: string
  action: string
  entityType: string
  entityId?: string
  beforeSummary?: Record<string, JsonValue>
  afterSummary?: Record<string, JsonValue>
}
