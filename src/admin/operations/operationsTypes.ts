import {
  Building2,
  CalendarClock,
  Handshake,
  History,
  Mail,
  MessageSquareText,
  ScrollText,
  type LucideIcon,
} from 'lucide-react'

export type OperationKind =
  | 'mentor-appointment'
  | 'facility-request'
  | 'contact-message'
  | 'feedback'
  | 'partnership'

export type OperationSectionSlug =
  | 'mentor-appointments'
  | 'facility-requests'
  | 'contact-messages'
  | 'feedback'
  | 'partnerships'

export type LogView = 'status-history' | 'audit-log'

export type OperationStatus =
  | 'received'
  | 'under_review'
  | 'information_requested'
  | 'assigned'
  | 'in_progress'
  | 'responded'
  | 'resolved'
  | 'closed'
  | 'archived'

export type ResponseStatus = 'not_started' | 'drafting' | 'sent' | 'no_response_needed'

export type OperationTone = 'neutral' | 'info' | 'warning' | 'success' | 'danger'

export interface OperationStatusMeta {
  value: OperationStatus
  label: string
  tone: OperationTone
  summary: string
}

export interface ResponseStatusMeta {
  value: ResponseStatus
  label: string
  tone: OperationTone
  summary: string
}

export const operationStatuses: OperationStatusMeta[] = [
  { value: 'received', label: 'Received', tone: 'info', summary: 'Submitted and waiting to be opened.' },
  { value: 'under_review', label: 'Under review', tone: 'info', summary: 'An administrator is reviewing the request.' },
  { value: 'information_requested', label: 'Information requested', tone: 'warning', summary: 'Waiting for the requester to supply missing information.' },
  { value: 'assigned', label: 'Assigned', tone: 'info', summary: 'An owner has been assigned to this request.' },
  { value: 'in_progress', label: 'In progress', tone: 'info', summary: 'Work on the request is under way.' },
  { value: 'responded', label: 'Responded', tone: 'success', summary: 'A response has been sent to the requester.' },
  { value: 'resolved', label: 'Resolved', tone: 'success', summary: 'The request has been handled and closed successfully.' },
  { value: 'closed', label: 'Closed', tone: 'neutral', summary: 'Closed without a response being sent.' },
  { value: 'archived', label: 'Archived', tone: 'neutral', summary: 'Kept for records and removed from active queues.' },
]

export const responseStatuses: ResponseStatusMeta[] = [
  { value: 'not_started', label: 'Not started', tone: 'neutral', summary: 'No reply has been prepared yet.' },
  { value: 'drafting', label: 'Drafting', tone: 'warning', summary: 'A reply is being prepared.' },
  { value: 'sent', label: 'Sent', tone: 'success', summary: 'The requester has received a reply.' },
  { value: 'no_response_needed', label: 'No response needed', tone: 'neutral', summary: 'The case was closed without a reply.' },
]

export interface InternalNote {
  id: string
  author: string
  body: string
  createdAt: string
}

export interface OperationHistoryEntry {
  id: string
  status: OperationStatus
  label: string
  actor: string
  at: string
  note?: string
}

export const UNASSIGNED = 'Unassigned'

export interface OperationRecordBase {
  id: string
  reference: string
  kind: OperationKind
  subject: string
  requesterName: string
  requesterInitials: string
  phoneMasked: string
  emailMasked: string
  phone?: string
  email?: string
  location: string
  submittedAt: string
  assignedTo: string
  status: OperationStatus
  responseStatus: ResponseStatus
  priority: 'normal' | 'high' | 'urgent'
  channel: 'web' | 'phone' | 'in_person' | 'email'
  notes: InternalNote[]
  history: OperationHistoryEntry[]
}

export interface MentorAppointmentRecord extends OperationRecordBase {
  kind: 'mentor-appointment'
  mentorName: string
  appointmentAt: string
  durationLabel: string
  mode: 'in_person' | 'online'
  purpose: string
}

export interface FacilityRequestRecord extends OperationRecordBase {
  kind: 'facility-request'
  facilityName: string
  facilityType: string
  requestType: string
  preferredAt: string
  expectedAttendees: number
  purpose: string
}

export interface ContactMessageRecord extends OperationRecordBase {
  kind: 'contact-message'
  topic: string
  message: string
}

export interface FeedbackRecord extends OperationRecordBase {
  kind: 'feedback'
  feedbackType: 'complaint' | 'suggestion'
  serviceArea: string
  message: string
}

export interface PartnershipRecord extends OperationRecordBase {
  kind: 'partnership'
  organizationName: string
  contactPerson: string
  partnershipType: string
  proposal: string
}

export type OperationRecord =
  | MentorAppointmentRecord
  | FacilityRequestRecord
  | ContactMessageRecord
  | FeedbackRecord
  | PartnershipRecord

export interface OperationKindConfig {
  kind: OperationKind
  slug: OperationSectionSlug
  navLabel: string
  eyebrow: string
  title: string
  description: string
  typeLabel: string
  icon: LucideIcon
  searchPlaceholder: string
}

export const operationKindConfig: Record<OperationKind, OperationKindConfig> = {
  'mentor-appointment': {
    kind: 'mentor-appointment',
    slug: 'mentor-appointments',
    navLabel: 'Mentor appointments',
    eyebrow: 'Service requests',
    title: 'Mentor appointments',
    description: 'Search, assign and respond to appointment requests with DYO mentors.',
    typeLabel: 'Mentor',
    icon: CalendarClock,
    searchPlaceholder: 'Reference, requester or mentor',
  },
  'facility-request': {
    kind: 'facility-request',
    slug: 'facility-requests',
    navLabel: 'Facility requests',
    eyebrow: 'Service requests',
    title: 'Jawan Markaz & facility requests',
    description: 'Manage bookings, access requests and facility support across Jawan Markaz centres.',
    typeLabel: 'Request type',
    icon: Building2,
    searchPlaceholder: 'Reference, requester or facility',
  },
  'contact-message': {
    kind: 'contact-message',
    slug: 'contact-messages',
    navLabel: 'Contact messages',
    eyebrow: 'Service requests',
    title: 'Contact messages',
    description: 'Triage public enquiries, assign an owner and record responses.',
    typeLabel: 'Topic',
    icon: Mail,
    searchPlaceholder: 'Reference, name or topic',
  },
  feedback: {
    kind: 'feedback',
    slug: 'feedback',
    navLabel: 'Complaints & suggestions',
    eyebrow: 'Service requests',
    title: 'Complaints & suggestions',
    description: 'Track feedback, record internal context and close the loop with requesters.',
    typeLabel: 'Feedback type',
    icon: MessageSquareText,
    searchPlaceholder: 'Reference, area or feedback type',
  },
  partnership: {
    kind: 'partnership',
    slug: 'partnerships',
    navLabel: 'Partnership requests',
    eyebrow: 'Service requests',
    title: 'Partnership requests',
    description: 'Review organisation proposals and coordinate an official response.',
    typeLabel: 'Partnership type',
    icon: Handshake,
    searchPlaceholder: 'Reference, organisation or contact',
  },
}

export const operationKindBySlug: Record<OperationSectionSlug, OperationKind> = {
  'mentor-appointments': 'mentor-appointment',
  'facility-requests': 'facility-request',
  'contact-messages': 'contact-message',
  feedback: 'feedback',
  partnerships: 'partnership',
}

export function operationSlugForReference(reference: string): OperationSectionSlug | null {
  if (reference.startsWith('MEN-')) return 'mentor-appointments'
  if (reference.startsWith('FAC-')) return 'facility-requests'
  if (reference.startsWith('CON-')) return 'contact-messages'
  if (reference.startsWith('FDB-')) return 'feedback'
  if (reference.startsWith('PRT-')) return 'partnerships'
  return null
}

export interface OperationActionDefinition {
  id: string
  label: string
  targetStatus: OperationStatus
  tone: 'primary' | 'neutral' | 'danger'
  requiresConfirmation: boolean
  setsResponseStatus?: ResponseStatus
}

export const operationActions: OperationActionDefinition[] = [
  { id: 'start_review', label: 'Mark under review', targetStatus: 'under_review', tone: 'neutral', requiresConfirmation: false },
  { id: 'request_information', label: 'Request information', targetStatus: 'information_requested', tone: 'neutral', requiresConfirmation: false, setsResponseStatus: 'drafting' },
  { id: 'confirm_assignment', label: 'Confirm assignment', targetStatus: 'assigned', tone: 'neutral', requiresConfirmation: false },
  { id: 'start_work', label: 'Mark in progress', targetStatus: 'in_progress', tone: 'neutral', requiresConfirmation: false },
  { id: 'send_response', label: 'Mark response sent', targetStatus: 'responded', tone: 'primary', requiresConfirmation: false, setsResponseStatus: 'sent' },
  { id: 'resolve', label: 'Resolve request', targetStatus: 'resolved', tone: 'primary', requiresConfirmation: false, setsResponseStatus: 'sent' },
  { id: 'close', label: 'Close without response', targetStatus: 'closed', tone: 'neutral', requiresConfirmation: true, setsResponseStatus: 'no_response_needed' },
  { id: 'archive', label: 'Archive', targetStatus: 'archived', tone: 'danger', requiresConfirmation: true },
]

const terminalStatuses: OperationStatus[] = ['resolved', 'closed', 'archived']

export function getAvailableActions(record: OperationRecord): OperationActionDefinition[] {
  if (record.status === 'archived') {
    return []
  }

  return operationActions.filter((action) => {
    if (action.id === 'confirm_assignment') {
      return record.assignedTo !== UNASSIGNED && record.status !== 'assigned'
    }

    if (action.id === 'archive') {
      return record.status !== 'archived'
    }

    if (terminalStatuses.includes(record.status)) {
      return false
    }

    return action.targetStatus !== record.status
  })
}

export function getStatusMeta(status: OperationStatus): OperationStatusMeta {
  return operationStatuses.find((item) => item.value === status) ?? {
    value: status,
    label: status,
    tone: 'neutral',
    summary: 'Status metadata is not configured.',
  }
}

export function getResponseMeta(responseStatus: ResponseStatus): ResponseStatusMeta {
  return responseStatuses.find((item) => item.value === responseStatus) ?? {
    value: responseStatus,
    label: responseStatus,
    tone: 'neutral',
    summary: 'Response metadata is not configured.',
  }
}

export function getRecordType(record: OperationRecord): string {
  switch (record.kind) {
    case 'mentor-appointment':
      return record.mentorName
    case 'facility-request':
      return record.requestType
    case 'contact-message':
      return record.topic
    case 'feedback':
      return record.feedbackType === 'complaint' ? 'Complaint' : 'Suggestion'
    case 'partnership':
      return record.partnershipType
  }
}

export type NotificationState = 'queued' | 'sending' | 'delivered' | 'failed' | 'bounced' | 'suppressed'
export type NotificationChannel = 'email' | 'sms' | 'in_app'

export interface NotificationAttempt {
  id: string
  at: string
  state: NotificationState
  detail: string
  requestId: string
}

/** A delivery record contains tracking references only — never provider keys or tokens. */
export interface NotificationRecord {
  id: string
  reference: string
  channel: NotificationChannel
  template: string
  recipientMasked: string
  recipientAddress?: string
  relatedReference: string
  relatedKind: string
  state: NotificationState
  provider: string
  attempts: number
  failureCode?: string
  failureReason?: string
  createdAt: string
  deliveredAt?: string
  requestId: string
  history: NotificationAttempt[]
}

export const notificationStates: Array<{
  value: NotificationState
  label: string
  tone: OperationTone
  summary: string
}> = [
  { value: 'queued', label: 'Queued', tone: 'info', summary: 'Accepted by the queue and waiting for the provider.' },
  { value: 'sending', label: 'Sending', tone: 'info', summary: 'Handed to the delivery provider.' },
  { value: 'delivered', label: 'Delivered', tone: 'success', summary: 'The provider confirmed delivery.' },
  { value: 'failed', label: 'Failed', tone: 'danger', summary: 'The provider rejected the delivery attempt.' },
  { value: 'bounced', label: 'Bounced', tone: 'warning', summary: 'The recipient address or number did not accept the message.' },
  { value: 'suppressed', label: 'Suppressed', tone: 'neutral', summary: 'Delivery was intentionally skipped; do not retry.' },
]

export const notificationChannels: Array<{ value: NotificationChannel; label: string }> = [
  { value: 'email', label: 'Email' },
  { value: 'sms', label: 'SMS' },
  { value: 'in_app', label: 'In-app' },
]

export function getNotificationMeta(state: NotificationState) {
  return notificationStates.find((item) => item.value === state) ?? {
    value: state,
    label: state,
    tone: 'neutral' as OperationTone,
    summary: 'Delivery metadata is not configured.',
  }
}

export function canRetryNotification(record: NotificationRecord): boolean {
  return record.state === 'failed' || record.state === 'bounced'
}

/** A global status-history entry. Values are safe labels, never raw request bodies. */
export interface StatusHistoryLogEntry {
  id: string
  entityType: string
  entityReference: string
  entityLabel: string
  fromStatus: string
  toStatus: string
  actor: string
  at: string
  note?: string
  requestId: string
}

/**
 * An append-only audit entry. The interface intentionally has no payload, token,
 * key, password or raw-request field so secrets cannot leak into this view.
 */
export interface AuditLogEntry {
  id: string
  at: string
  administrator: string
  role: 'Administrator' | 'Not authenticated'
  action: string
  entityType: string
  entityReference: string
  outcome: 'success' | 'denied' | 'failure'
  ipMasked: string
  requestId: string
  detail: string
  changes: Array<{ field: string; from: string; to: string }>
}

export interface LogViewConfig {
  view: LogView
  eyebrow: string
  title: string
  description: string
  icon: LucideIcon
  searchPlaceholder: string
  entityLabel: string
}

export const logViewConfig: Record<LogView, LogViewConfig> = {
  'status-history': {
    view: 'status-history',
    eyebrow: 'Operations log',
    title: 'Status history',
    description: 'Trace every workflow transition across service requests in one append-only view.',
    icon: History,
    searchPlaceholder: 'Reference, entity or actor',
    entityLabel: 'Entity',
  },
  'audit-log': {
    view: 'audit-log',
    eyebrow: 'Operations log',
    title: 'Audit log',
    description: 'Review administrator actions by actor, entity and timestamp without exposing secret values.',
    icon: ScrollText,
    searchPlaceholder: 'Reference, administrator or action',
    entityLabel: 'Entity',
  },
}

export interface LogQuery {
  view: LogView
  search?: string
  entityType?: string
  actor?: string
  outcome?: string
  dateFrom?: string
  dateTo?: string
}

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Karachi',
})

const dateTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Karachi',
})

export function formatDate(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? iso : dateFormatter.format(date)
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? iso : dateTimeFormatter.format(date)
}
