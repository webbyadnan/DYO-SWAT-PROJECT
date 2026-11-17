import { demoRecords } from './reviewData'
import {
  getRecordType,
  getStatusMeta,
  isStatusForKind,
  type ReviewActionDefinition,
  type ReviewKind,
  type ReviewRecord,
  type ReviewStatus,
} from './reviewTypes'

export type DemoScenario = 'normal' | 'empty' | 'permission-denied' | 'error'

export type ReviewAdapterErrorCode = 'permission_denied' | 'network_error'

export class ReviewAdapterError extends Error {
  readonly code: ReviewAdapterErrorCode

  constructor(code: ReviewAdapterErrorCode, message: string) {
    super(message)
    this.name = 'ReviewAdapterError'
    this.code = code
  }
}

export interface ReviewListQuery {
  kind: ReviewKind
  search?: string
  status?: string
  type?: string
  dateFrom?: string
  dateTo?: string
}

export interface ReviewQueueSummary {
  total: number
  awaiting: number
  decided: number
  consentPending: number
}

const decidedStatuses: ReviewStatus[] = ['approved', 'rejected', 'archived', 'published', 'unpublished']

let scenario: DemoScenario = 'normal'
let sequence = 0

function cloneRecord(record: ReviewRecord): ReviewRecord {
  return {
    ...record,
    consent: { ...record.consent },
    documents: record.documents.map((item) => ({ ...item })),
    eligibility: record.eligibility.map((item) => ({ ...item })),
    notes: record.notes.map((item) => ({ ...item })),
    history: record.history.map((item) => ({ ...item })),
  }
}

let store: ReviewRecord[] = demoRecords.map(cloneRecord)

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds)
  })
}

function nextId(prefix: string): string {
  sequence += 1
  return `${prefix}-${Date.now()}-${sequence}`
}

async function simulateLoad(): Promise<boolean> {
  await delay(320)

  if (scenario === 'permission-denied') {
    throw new ReviewAdapterError(
      'permission_denied',
      'This account is not an active administrator. The server refuses the request.',
    )
  }

  if (scenario === 'error') {
    throw new ReviewAdapterError(
      'network_error',
      'The review records could not be loaded. No data was changed.',
    )
  }

  return scenario !== 'empty'
}

async function simulateMutation(): Promise<void> {
  await delay(280)

  if (scenario === 'permission-denied') {
    throw new ReviewAdapterError(
      'permission_denied',
      'This account is not an active administrator. The change was refused.',
    )
  }

  if (scenario === 'error') {
    throw new ReviewAdapterError(
      'network_error',
      'The change could not be saved. Nothing was stored.',
    )
  }
}

export function getDemoScenario(): DemoScenario {
  return scenario
}

export function setDemoScenario(next: DemoScenario): void {
  scenario = next
}

export function getReviewSummary(kind: ReviewKind): ReviewQueueSummary {
  const scoped = store.filter((record) => record.kind === kind)
  const decided = scoped.filter((record) => decidedStatuses.includes(record.status)).length

  return {
    total: scoped.length,
    awaiting: scoped.length - decided,
    decided,
    consentPending: scoped.filter((record) => !record.consent.given).length,
  }
}

export function getTypeOptions(kind: ReviewKind): string[] {
  const types = store
    .filter((record) => record.kind === kind)
    .map((record) => getRecordType(record))

  return Array.from(new Set(types)).sort((left, right) => left.localeCompare(right))
}

export async function listReviews(query: ReviewListQuery): Promise<ReviewRecord[]> {
  const hasData = await simulateLoad()

  if (!hasData) {
    return []
  }

  const search = (query.search ?? '').trim().toLowerCase()
  const from = query.dateFrom ?? ''
  const to = query.dateTo ?? ''

  return store
    .filter((record) => record.kind === query.kind)
    .filter((record) => !query.status || query.status === 'all' || record.status === query.status)
    .filter((record) => !query.type || query.type === 'all' || getRecordType(record) === query.type)
    .filter((record) => {
      const submitted = record.submittedAt.slice(0, 10)
      return (!from || submitted >= from) && (!to || submitted <= to)
    })
    .filter((record) => {
      if (!search) {
        return true
      }

      return [
        record.reference,
        record.applicantName,
        record.city,
        record.phoneMasked,
        record.assignedReviewer,
        getRecordType(record),
      ]
        .join(' ')
        .toLowerCase()
        .includes(search)
    })
    .sort((left, right) => right.submittedAt.localeCompare(left.submittedAt))
    .map(cloneRecord)
}

export async function getReview(kind: ReviewKind, id: string): Promise<ReviewRecord | null> {
  const hasData = await simulateLoad()

  if (!hasData) {
    return null
  }

  const found = store.find((record) => record.kind === kind && record.id === id)
  return found ? cloneRecord(found) : null
}

export async function applyStatusAction(
  recordId: string,
  action: ReviewActionDefinition,
): Promise<ReviewRecord> {
  await simulateMutation()

  const index = store.findIndex((record) => record.id === recordId)

  if (index < 0) {
    throw new ReviewAdapterError('network_error', 'This record is no longer available.')
  }

  const current = store[index]

  if (!isStatusForKind(current.kind, action.targetStatus)) {
    throw new ReviewAdapterError('network_error', 'This action is not valid for the record type.')
  }

  if (action.id === 'publish') {
    if (current.kind !== 'youth-profile') {
      throw new ReviewAdapterError('network_error', 'Only youth profiles can be published.')
    }

    if (!current.consent.given) {
      throw new ReviewAdapterError(
        'permission_denied',
        'Publication is refused because consent has not been recorded.',
      )
    }

    if (current.age < 18 && !current.consent.guardianIncluded) {
      throw new ReviewAdapterError(
        'permission_denied',
        'Publication is refused because verified guardian consent has not been recorded.',
      )
    }

    if (current.status !== 'approved' && current.status !== 'unpublished') {
      throw new ReviewAdapterError(
        'network_error',
        'Approve the private profile before publishing it.',
      )
    }
  }

  if (action.id === 'unpublish' && current.kind !== 'youth-profile') {
    throw new ReviewAdapterError('network_error', 'Only youth profiles can be unpublished.')
  }

  const meta = getStatusMeta(current.kind, action.targetStatus)
  let next = {
    ...current,
    status: action.targetStatus,
    history: [
      ...current.history,
      {
        id: nextId('history'),
        status: action.targetStatus,
        label: meta.label,
        actor: 'Demo administrator',
        at: new Date().toISOString(),
      },
    ],
  } as ReviewRecord

  if (next.kind === 'youth-profile') {
    if (action.targetStatus === 'published') {
      next = { ...next, publicationState: 'published' }
    } else if (action.targetStatus === 'unpublished') {
      next = { ...next, publicationState: 'publishable' }
    } else if (action.targetStatus === 'approved' && next.consent.given) {
      next = { ...next, publicationState: 'publishable' }
    } else if (action.targetStatus === 'rejected' || action.targetStatus === 'archived') {
      next = { ...next, publicationState: 'private' }
    }
  }

  store[index] = next
  return cloneRecord(next)
}

export async function addInternalNote(recordId: string, body: string): Promise<ReviewRecord> {
  await simulateMutation()

  const trimmed = body.trim()

  if (!trimmed) {
    throw new ReviewAdapterError('network_error', 'Write a note before saving.')
  }

  const index = store.findIndex((record) => record.id === recordId)

  if (index < 0) {
    throw new ReviewAdapterError('network_error', 'This record is no longer available.')
  }

  const current = store[index]
  const next: ReviewRecord = {
    ...current,
    notes: [
      ...current.notes,
      {
        id: nextId('note'),
        author: 'Demo administrator',
        body: trimmed,
        createdAt: new Date().toISOString(),
      },
    ],
  }

  store[index] = next
  return cloneRecord(next)
}

export async function recordConsent(recordId: string): Promise<ReviewRecord> {
  await simulateMutation()

  const index = store.findIndex((record) => record.id === recordId)

  if (index < 0) {
    throw new ReviewAdapterError('network_error', 'This record is no longer available.')
  }

  const current = store[index]

  if (current.kind !== 'youth-profile') {
    throw new ReviewAdapterError('network_error', 'Consent can only be recorded for a youth profile.')
  }

  if (current.consent.given) {
    return cloneRecord(current)
  }

  if (current.age < 18 && !current.consent.guardianIncluded) {
    throw new ReviewAdapterError(
      'permission_denied',
      'Verified guardian consent is required before consent can be recorded for a minor.',
    )
  }

  const recordedAt = new Date().toISOString()
  let next: ReviewRecord = {
    ...current,
    consent: {
      ...current.consent,
      given: true,
      recordedAt,
      recordedBy: 'Demo administrator',
    },
  }

  if (
    next.kind === 'youth-profile' &&
    (next.status === 'approved' || next.status === 'unpublished')
  ) {
    next = { ...next, publicationState: 'publishable' }
  }

  store[index] = next
  return cloneRecord(next)
}
