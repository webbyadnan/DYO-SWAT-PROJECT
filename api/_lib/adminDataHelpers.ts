import type { AdminCaseMetadataRow, Json } from './database.types.js'

export type ReviewDomainKind = 'application' | 'youth-profile' | 'volunteer'
export type OperationDomainKind =
  | 'mentor-appointment'
  | 'facility-request'
  | 'contact-message'
  | 'feedback'
  | 'partnership'

const reviewStatusLabels: Record<string, string> = {
  received: 'Received',
  private_submitted: 'Private — submitted',
  under_review: 'Under review',
  information_requested: 'Information requested',
  consent_pending: 'Consent pending',
  shortlisted: 'Shortlisted',
  approved: 'Approved',
  rejected: 'Rejected',
  published: 'Published',
  unpublished: 'Unpublished',
  archived: 'Archived',
  new: 'Received',
  needs_information: 'Information requested',
}

const operationStatusLabels: Record<string, string> = {
  received: 'Received',
  under_review: 'Under review',
  information_requested: 'Information requested',
  assigned: 'Assigned',
  in_progress: 'In progress',
  responded: 'Responded',
  resolved: 'Resolved',
  closed: 'Closed',
  archived: 'Archived',
  new: 'Received',
  awaiting_applicant: 'Information requested',
  confirmed: 'Assigned',
  completed: 'Resolved',
  cancelled: 'Closed',
}

const responseStatusLabels: Record<string, string> = {
  not_started: 'Not started',
  drafting: 'Drafting',
  sent: 'Sent',
  no_response_needed: 'No response needed',
}

export const reviewActionTargets: Record<ReviewDomainKind, Record<string, string>> = {
  application: {
    start_review: 'under_review',
    request_information: 'information_requested',
    shortlist: 'shortlisted',
    approve: 'approved',
    reject: 'rejected',
    archive: 'archived',
  },
  'youth-profile': {
    start_review: 'under_review',
    request_information: 'information_requested',
    request_consent: 'consent_pending',
    approve: 'approved',
    publish: 'published',
    unpublish: 'unpublished',
    reject: 'rejected',
    archive: 'archived',
  },
  volunteer: {
    start_review: 'under_review',
    request_information: 'information_requested',
    shortlist: 'shortlisted',
    approve: 'approved',
    reject: 'rejected',
    archive: 'archived',
  },
}

export const operationActionTargets: Record<string, { status: string; responseStatus?: AdminCaseMetadataRow['response_status'] }> = {
  start_review: { status: 'under_review' },
  request_information: { status: 'information_requested', responseStatus: 'drafting' },
  confirm_assignment: { status: 'assigned' },
  start_work: { status: 'in_progress' },
  send_response: { status: 'responded', responseStatus: 'sent' },
  resolve: { status: 'resolved', responseStatus: 'sent' },
  close: { status: 'closed', responseStatus: 'no_response_needed' },
  archive: { status: 'archived' },
}

export function entityTypeForKind(kind: ReviewDomainKind | OperationDomainKind): string {
  return kind.replaceAll('-', '_')
}

export function reviewStatusLabel(status: string): string {
  return reviewStatusLabels[status] ?? status.replaceAll('_', ' ')
}

export function operationStatusLabel(status: string): string {
  return operationStatusLabels[status] ?? status.replaceAll('_', ' ')
}

export function responseStatusLabel(status: string): string {
  return responseStatusLabels[status] ?? status.replaceAll('_', ' ')
}

export function maskPhone(phone: string | null): string {
  if (!phone) return '•••• ••• •••'
  const digits = phone.replace(/\D/g, '')
  if (digits.length < 4) return '•••• ••• •••'
  return `${digits.slice(0, 4)} ••• ••${digits.slice(-2)}`
}

export function maskEmail(email: string | null): string {
  if (!email) return 'Not supplied'
  const [local, domain] = email.split('@')
  if (!local || !domain) return '•••'
  return `${local.slice(0, 1)}•••@${domain}`
}

export function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '??'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function ageFromDateOfBirth(value: string | null): number {
  if (!value) return 0
  const birth = Date.parse(`${value}T00:00:00Z`)
  if (Number.isNaN(birth)) return 0
  const now = Date.now()
  let age = new Date(now).getUTCFullYear() - new Date(birth).getUTCFullYear()
  const monthDiff = new Date(now).getUTCMonth() - new Date(birth).getUTCMonth()
  if (monthDiff < 0 || (monthDiff === 0 && new Date(now).getUTCDate() < new Date(birth).getUTCDate())) {
    age -= 1
  }
  return Math.max(0, age)
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function isReviewStatus(kind: ReviewDomainKind, status: string | null | undefined): boolean {
  if (!status) return false
  return Object.values(reviewActionTargets[kind]).includes(status) ||
    ['received', 'private_submitted', 'consent_pending', 'published', 'unpublished'].includes(status)
}

export function isOperationStatus(status: string | null | undefined): boolean {
  if (!status) return false
  return Object.keys(operationStatusLabels).includes(status)
}

export function reviewStatusToDatabase(status: string): 'new' | 'under_review' | 'needs_information' | 'shortlisted' | 'approved' | 'rejected' | 'archived' {
  if (status === 'received' || status === 'private_submitted') return 'new'
  if (status === 'information_requested' || status === 'consent_pending') return 'needs_information'
  if (status === 'published' || status === 'unpublished') return 'approved'
  if (status === 'under_review' || status === 'shortlisted' || status === 'approved' || status === 'rejected' || status === 'archived') {
    return status
  }
  return 'new'
}

export function operationStatusToDatabase(status: string): 'new' | 'in_progress' | 'awaiting_applicant' | 'confirmed' | 'completed' | 'cancelled' | 'archived' {
  switch (status) {
    case 'under_review':
    case 'in_progress':
      return 'in_progress'
    case 'information_requested':
      return 'awaiting_applicant'
    case 'assigned':
      return 'confirmed'
    case 'responded':
      return 'in_progress'
    case 'resolved':
      return 'completed'
    case 'closed':
      return 'cancelled'
    case 'archived':
      return 'archived'
    default:
      return 'new'
  }
}

export function jsonSummary(value: Json | null): Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const result: Record<string, string> = {}
  for (const [key, item] of Object.entries(value)) {
    if (typeof item === 'string' || typeof item === 'number' || typeof item === 'boolean') {
      result[key] = String(item)
    }
  }
  return result
}

export function safeFailureMessage(code: string | null): string | undefined {
  if (!code) return undefined
  const allowlist: Record<string, string> = {
    invalid_recipient: 'The recipient could not be verified.',
    rate_limited: 'The provider temporarily limited this delivery.',
    temporary_failure: 'The provider could not complete this attempt.',
    bounced: 'The recipient did not accept the message.',
  }
  return allowlist[code] ?? 'The provider rejected this delivery attempt.'
}

export function safeAuditDetail(action: string): string {
  const details: Record<string, string> = {
    'review.status_changed': 'An administrator changed the review status.',
    'review.note_added': 'An internal note was saved. Note text is not duplicated in the audit log.',
    'review.consent_recorded': 'Publication consent was recorded by an administrator.',
    'review.assigned': 'A reviewer was assigned to this record.',
    'operations.status_changed': 'An administrator updated the workflow status.',
    'operations.assigned': 'An owner was assigned to this request.',
    'operations.response_changed': 'The response state was updated.',
    'operations.note_added': 'An internal note was saved. Note text is not duplicated in the audit log.',
    'notification.retried': 'A failed delivery was confirmed and queued again.',
    'notification.cleared': 'An administrator cleared the notification delivery log.',
  }
  return details[action] ?? 'An administrator action was recorded.'
}

export function auditOutcome(action: string): 'success' | 'denied' | 'failure' {
  if (action.includes('denied')) return 'denied'
  if (action.includes('failed')) return 'failure'
  return 'success'
}

export function shortReference(id: string, prefix: string): string {
  return `${prefix}-${id.replaceAll('-', '').slice(0, 8).toUpperCase()}`
}
