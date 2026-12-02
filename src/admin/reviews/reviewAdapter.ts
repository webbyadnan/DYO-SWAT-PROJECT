import {
  adminDocumentUrlSchema,
  adminReviewListDataSchema,
  adminReviewRecordSchema,
  type AdminDocumentUrlDTO,
  type AdminReviewRecordDTO,
} from '../../../shared/adminApi'
import {
  AdminApiError,
  adminQuery,
  requestAdminApi,
  type AdminApiErrorCode,
} from '../../lib/adminApiClient'
import {
  type ApplicationRecord,
  type EligibilityAnswer,
  type InternalNote,
  type ReviewActionDefinition,
  type ReviewDocument,
  type ReviewKind,
  type ReviewRecord,
  type StatusHistoryEntry,
  type VolunteerRecord,
  type YouthProfileRecord,
} from './reviewTypes'

export type ReviewAdapterErrorCode = AdminApiErrorCode

export class ReviewAdapterError extends Error {
  readonly code: ReviewAdapterErrorCode
  readonly requestId: string | null

  constructor(code: ReviewAdapterErrorCode, message: string, requestId: string | null = null) {
    super(message)
    this.name = 'ReviewAdapterError'
    this.code = code
    this.requestId = requestId
  }
}

export interface AdapterErrorDescription {
  message: string
  code: ReviewAdapterErrorCode | null
  requestId: string | null
}

export function describeReviewError(error: unknown, fallback: string): AdapterErrorDescription {
  if (error instanceof ReviewAdapterError || error instanceof AdminApiError) {
    return { message: error.message, code: error.code, requestId: error.requestId }
  }
  return { message: fallback, code: null, requestId: null }
}

export interface ReviewListQuery {
  kind: ReviewKind
  search?: string
  status?: string
  type?: string
  dateFrom?: string
  dateTo?: string
  page?: number
  pageSize?: number
}

export interface ReviewQueueSummary {
  total: number
  awaiting: number
  decided: number
  consentPending: number
}

export interface ReviewListResult {
  items: ReviewRecord[]
  page: number
  pageSize: number
  total: number
  summary: ReviewQueueSummary
  typeOptions: string[]
}

export const REVIEW_PAGE_SIZE = 25

function apiFilter(value: string | undefined): string | undefined {
  return !value || value === 'all' ? undefined : value
}

async function guarded<T>(task: () => Promise<T>, fallback: string): Promise<T> {
  try {
    return await task()
  } catch (error) {
    if (error instanceof ReviewAdapterError) throw error
    if (error instanceof AdminApiError) {
      throw new ReviewAdapterError(error.code, error.message, error.requestId)
    }
    throw new ReviewAdapterError('network_error', fallback)
  }
}

function mapDocuments(documents: AdminReviewRecordDTO['documents']): ReviewDocument[] {
  return documents.map((item) => ({
    id: item.id,
    label: item.label,
    category: item.category,
    fileName: item.fileName,
    sizeLabel: item.sizeLabel,
    uploadedAt: item.uploadedAt,
  }))
}

function mapEligibility(answers: AdminReviewRecordDTO['eligibility']): EligibilityAnswer[] {
  return answers.map((item) => ({
    question: item.question,
    answer: item.answer,
    outcome: item.outcome,
  }))
}

function mapNotes(notes: AdminReviewRecordDTO['notes']): InternalNote[] {
  return notes.map((item) => ({
    id: item.id,
    author: item.author,
    body: item.body,
    createdAt: item.createdAt,
  }))
}

function mapHistory(entries: AdminReviewRecordDTO['history']): StatusHistoryEntry[] {
  return entries.map((item) => ({
    id: item.id,
    status: item.status as StatusHistoryEntry['status'],
    label: item.label,
    actor: item.actor,
    at: item.at,
    ...(item.note ? { note: item.note } : {}),
  }))
}

function mapReviewRecord(record: AdminReviewRecordDTO): ReviewRecord {
  const base = {
    id: record.id,
    reference: record.reference,
    applicantName: record.applicantName,
    applicantInitials: record.applicantInitials,
    phoneMasked: record.phoneMasked,
    emailMasked: record.emailMasked,
    ...(record.phone ? { phone: record.phone } : {}),
    ...(record.email ? { email: record.email } : {}),
    city: record.city,
    age: record.age,
    submittedAt: record.submittedAt,
    assignedReviewer: record.assignedReviewer || 'Unassigned',
    consent: {
      given: record.consent.given,
      scope: record.consent.scope,
      guardianIncluded: record.consent.guardianIncluded,
      ...(record.consent.recordedAt ? { recordedAt: record.consent.recordedAt } : {}),
      ...(record.consent.recordedBy ? { recordedBy: record.consent.recordedBy } : {}),
    },
    documents: mapDocuments(record.documents),
    eligibility: mapEligibility(record.eligibility),
    notes: mapNotes(record.notes),
    history: mapHistory(record.history),
  }

  if (record.kind === 'application') {
    const mapped: ApplicationRecord = {
      ...base,
      kind: 'application',
      status: record.status as ApplicationRecord['status'],
      opportunityId: record.opportunity?.id ?? '',
      opportunityTitle: record.opportunity?.title ?? 'Not linked',
      opportunityCategory: record.opportunity?.category ?? 'Not specified',
    }
    return mapped
  }

  if (record.kind === 'youth-profile') {
    const mapped: YouthProfileRecord = {
      ...base,
      kind: 'youth-profile',
      status: record.status as YouthProfileRecord['status'],
      talentCategory: record.youth?.talentCategory ?? 'Not specified',
      talentSummary: record.youth?.talentSummary ?? 'No summary was submitted.',
      publicationState: record.youth?.publicationState ?? 'private',
    }
    return mapped
  }

  const mapped: VolunteerRecord = {
    ...base,
    kind: 'volunteer',
    status: record.status as VolunteerRecord['status'],
    interestArea: record.volunteer?.interestArea ?? 'Not specified',
    availability: record.volunteer?.availability ?? 'Not specified',
    skills: record.volunteer?.skills ?? [],
  }
  return mapped
}

/** Loads a protected, paginated review queue from the internal API. */
export async function listReviews(query: ReviewListQuery): Promise<ReviewListResult> {
  const data = await guarded(
    () => requestAdminApi(
      `/reviews/${query.kind}${adminQuery({
        page: query.page ?? 1,
        pageSize: query.pageSize ?? REVIEW_PAGE_SIZE,
        search: apiFilter(query.search?.trim()),
        status: apiFilter(query.status),
        type: apiFilter(query.type),
        dateFrom: apiFilter(query.dateFrom),
        dateTo: apiFilter(query.dateTo),
      })}`,
      adminReviewListDataSchema,
    ),
    'The review queue could not be loaded. No data was changed.',
  )

  return { ...data, items: data.items.map(mapReviewRecord) }
}

export async function getReview(kind: ReviewKind, id: string): Promise<ReviewRecord | null> {
  const record = await guarded(
    () => requestAdminApi(
      `/reviews/${kind}/${encodeURIComponent(id)}`,
      adminReviewRecordSchema.nullable(),
    ),
    'This review record could not be loaded. No data was changed.',
  )
  return record ? mapReviewRecord(record) : null
}

export async function applyStatusAction(
  kind: ReviewKind,
  recordId: string,
  action: ReviewActionDefinition | string,
): Promise<ReviewRecord> {
  const actionId = typeof action === 'string' ? action : action.id
  const record = await guarded(
    () => requestAdminApi(
      `/reviews/${kind}/${encodeURIComponent(recordId)}/actions`,
      adminReviewRecordSchema,
      { method: 'POST', body: { action: actionId } },
    ),
    'The status change could not be saved. No data was changed.',
  )
  return mapReviewRecord(record)
}

export async function addInternalNote(
  kind: ReviewKind,
  recordId: string,
  body: string,
): Promise<ReviewRecord> {
  const record = await guarded(
    () => requestAdminApi(
      `/reviews/${kind}/${encodeURIComponent(recordId)}/notes`,
      adminReviewRecordSchema,
      { method: 'POST', body: { body } },
    ),
    'The internal note could not be saved. No data was changed.',
  )
  return mapReviewRecord(record)
}

export async function recordConsent(recordId: string): Promise<ReviewRecord> {
  const record = await guarded(
    () => requestAdminApi(
      `/reviews/youth-profile/${encodeURIComponent(recordId)}/consent`,
      adminReviewRecordSchema,
      { method: 'POST' },
    ),
    'Consent could not be recorded. No data was changed.',
  )
  return mapReviewRecord(record)
}

/** Requests a short-lived signed URL; normal review responses contain metadata only. */
export async function getDocumentUrl(id: string): Promise<AdminDocumentUrlDTO> {
  return guarded(
    () => requestAdminApi(
      `/documents/${encodeURIComponent(id)}/url`,
      adminDocumentUrlSchema,
    ),
    'A secure document link could not be created. No data was changed.',
  )
}
