import { FileCheck2, HeartHandshake, Users, type LucideIcon } from 'lucide-react'

export type ReviewKind = 'application' | 'youth-profile' | 'volunteer'

export type ApplicationStatus =
  | 'received'
  | 'under_review'
  | 'information_requested'
  | 'shortlisted'
  | 'approved'
  | 'rejected'
  | 'archived'

export type YouthStatus =
  | 'private_submitted'
  | 'under_review'
  | 'information_requested'
  | 'consent_pending'
  | 'approved'
  | 'rejected'
  | 'published'
  | 'unpublished'
  | 'archived'

export type VolunteerStatus =
  | 'received'
  | 'under_review'
  | 'information_requested'
  | 'shortlisted'
  | 'approved'
  | 'rejected'
  | 'archived'

export type ReviewStatus = ApplicationStatus | YouthStatus | VolunteerStatus

export type ReviewStatusTone =
  | 'neutral'
  | 'info'
  | 'warning'
  | 'success'
  | 'danger'
  | 'published'

export interface ReviewStatusMeta {
  value: ReviewStatus
  label: string
  tone: ReviewStatusTone
  summary: string
}

export const applicationStatuses: ReviewStatusMeta[] = [
  { value: 'received', label: 'Received', tone: 'info', summary: 'Submitted and waiting to be opened.' },
  { value: 'under_review', label: 'Under review', tone: 'info', summary: 'An administrator is reviewing the application.' },
  { value: 'information_requested', label: 'Information requested', tone: 'warning', summary: 'Waiting for the applicant to supply missing information.' },
  { value: 'shortlisted', label: 'Shortlisted', tone: 'info', summary: 'Moved forward to the next stage.' },
  { value: 'approved', label: 'Approved', tone: 'success', summary: 'Approved for the next stage.' },
  { value: 'rejected', label: 'Rejected', tone: 'danger', summary: 'Closed without approval.' },
  { value: 'archived', label: 'Archived', tone: 'neutral', summary: 'Kept for records and removed from active queues.' },
]

export const youthStatuses: ReviewStatusMeta[] = [
  { value: 'private_submitted', label: 'Private — submitted', tone: 'neutral', summary: 'Private by default and never published automatically.' },
  { value: 'under_review', label: 'Under review', tone: 'info', summary: 'An administrator is reviewing the private profile.' },
  { value: 'information_requested', label: 'Information requested', tone: 'warning', summary: 'Waiting for the young person to supply missing information.' },
  { value: 'consent_pending', label: 'Consent pending', tone: 'warning', summary: 'Waiting for recorded consent before publication can be considered.' },
  { value: 'approved', label: 'Approved', tone: 'success', summary: 'Approved privately. Publication still requires recorded consent.' },
  { value: 'rejected', label: 'Rejected', tone: 'danger', summary: 'Declined and kept private.' },
  { value: 'published', label: 'Published', tone: 'published', summary: 'Approved profile is visible on the public registry.' },
  { value: 'unpublished', label: 'Unpublished', tone: 'warning', summary: 'Removed from the public registry and kept privately.' },
  { value: 'archived', label: 'Archived', tone: 'neutral', summary: 'Kept for records and removed from active queues.' },
]

export const volunteerStatuses: ReviewStatusMeta[] = [
  { value: 'received', label: 'Received', tone: 'info', summary: 'Submitted and waiting to be opened.' },
  { value: 'under_review', label: 'Under review', tone: 'info', summary: 'An administrator is reviewing the registration.' },
  { value: 'information_requested', label: 'Information requested', tone: 'warning', summary: 'Waiting for the volunteer to supply missing information.' },
  { value: 'shortlisted', label: 'Shortlisted', tone: 'info', summary: 'Moved forward to the next volunteer cohort.' },
  { value: 'approved', label: 'Approved', tone: 'success', summary: 'Approved for volunteer activity.' },
  { value: 'rejected', label: 'Rejected', tone: 'danger', summary: 'Closed without approval.' },
  { value: 'archived', label: 'Archived', tone: 'neutral', summary: 'Kept for records and removed from active queues.' },
]

export interface ReviewDocument {
  id: string
  label: string
  category: 'identity' | 'photo' | 'certificate' | 'portfolio' | 'consent' | 'other'
  fileName: string
  sizeLabel: string
  uploadedAt: string
}

export interface EligibilityAnswer {
  question: string
  answer: string
  outcome: 'meets' | 'does-not-meet' | 'needs-review'
}

export interface ConsentRecord {
  given: boolean
  scope: string
  guardianIncluded: boolean
  recordedAt?: string
  recordedBy?: string
}

export interface InternalNote {
  id: string
  author: string
  body: string
  createdAt: string
}

export interface StatusHistoryEntry {
  id: string
  status: ReviewStatus
  label: string
  actor: string
  at: string
  note?: string
}

export interface ReviewRecordBase {
  id: string
  reference: string
  applicantName: string
  applicantInitials: string
  phoneMasked: string
  emailMasked: string
  phone?: string
  email?: string
  city: string
  age: number
  submittedAt: string
  assignedReviewer: string
  consent: ConsentRecord
  documents: ReviewDocument[]
  eligibility: EligibilityAnswer[]
  notes: InternalNote[]
  history: StatusHistoryEntry[]
}

export interface ApplicationRecord extends ReviewRecordBase {
  kind: 'application'
  status: ApplicationStatus
  opportunityId: string
  opportunityTitle: string
  opportunityCategory: string
}

export interface YouthProfileRecord extends ReviewRecordBase {
  kind: 'youth-profile'
  status: YouthStatus
  talentCategory: string
  talentSummary: string
  publicationState: 'private' | 'publishable' | 'published'
}

export interface VolunteerRecord extends ReviewRecordBase {
  kind: 'volunteer'
  status: VolunteerStatus
  interestArea: string
  availability: string
  skills: string[]
}

export type ReviewRecord = ApplicationRecord | YouthProfileRecord | VolunteerRecord

export interface ReviewKindConfig {
  kind: ReviewKind
  slug: 'applications' | 'youth' | 'volunteers'
  navLabel: string
  eyebrow: string
  title: string
  description: string
  typeLabel: string
  icon: LucideIcon
  statuses: ReviewStatusMeta[]
}

export const reviewKindConfig: Record<ReviewKind, ReviewKindConfig> = {
  application: {
    kind: 'application',
    slug: 'applications',
    navLabel: 'Applications',
    eyebrow: 'Submissions',
    title: 'Opportunity applications',
    description: 'Search, filter and review submitted opportunity applications.',
    typeLabel: 'Opportunity',
    icon: FileCheck2,
    statuses: applicationStatuses,
  },
  'youth-profile': {
    kind: 'youth-profile',
    slug: 'youth',
    navLabel: 'Youth registry',
    eyebrow: 'Private profiles',
    title: 'Youth talent registry',
    description: 'Review private youth profiles, consent and publication readiness.',
    typeLabel: 'Talent',
    icon: Users,
    statuses: youthStatuses,
  },
  volunteer: {
    kind: 'volunteer',
    slug: 'volunteers',
    navLabel: 'Volunteers',
    eyebrow: 'Registrations',
    title: 'Volunteer registrations',
    description: 'Search, filter and review volunteer registration submissions.',
    typeLabel: 'Interest area',
    icon: HeartHandshake,
    statuses: volunteerStatuses,
  },
}

export type ReviewActionTone = 'primary' | 'neutral' | 'danger'

export interface ReviewActionDefinition {
  id: string
  label: string
  targetStatus: ReviewStatus
  tone: ReviewActionTone
  requiresConfirmation: boolean
}

export const actionsByKind: Record<ReviewKind, ReviewActionDefinition[]> = {
  application: [
    { id: 'start_review', label: 'Mark under review', targetStatus: 'under_review', tone: 'neutral', requiresConfirmation: false },
    { id: 'request_information', label: 'Request information', targetStatus: 'information_requested', tone: 'neutral', requiresConfirmation: false },
    { id: 'shortlist', label: 'Shortlist', targetStatus: 'shortlisted', tone: 'neutral', requiresConfirmation: false },
    { id: 'approve', label: 'Approve', targetStatus: 'approved', tone: 'primary', requiresConfirmation: false },
    { id: 'reject', label: 'Reject', targetStatus: 'rejected', tone: 'danger', requiresConfirmation: true },
    { id: 'archive', label: 'Archive', targetStatus: 'archived', tone: 'danger', requiresConfirmation: true },
  ],
  'youth-profile': [
    { id: 'start_review', label: 'Mark under review', targetStatus: 'under_review', tone: 'neutral', requiresConfirmation: false },
    { id: 'request_information', label: 'Request information', targetStatus: 'information_requested', tone: 'neutral', requiresConfirmation: false },
    { id: 'request_consent', label: 'Request consent', targetStatus: 'consent_pending', tone: 'neutral', requiresConfirmation: false },
    { id: 'approve', label: 'Approve privately', targetStatus: 'approved', tone: 'primary', requiresConfirmation: false },
    { id: 'publish', label: 'Publish profile', targetStatus: 'published', tone: 'primary', requiresConfirmation: true },
    { id: 'unpublish', label: 'Unpublish', targetStatus: 'unpublished', tone: 'neutral', requiresConfirmation: true },
    { id: 'reject', label: 'Reject', targetStatus: 'rejected', tone: 'danger', requiresConfirmation: true },
    { id: 'archive', label: 'Archive', targetStatus: 'archived', tone: 'danger', requiresConfirmation: true },
  ],
  volunteer: [
    { id: 'start_review', label: 'Mark under review', targetStatus: 'under_review', tone: 'neutral', requiresConfirmation: false },
    { id: 'request_information', label: 'Request information', targetStatus: 'information_requested', tone: 'neutral', requiresConfirmation: false },
    { id: 'shortlist', label: 'Shortlist', targetStatus: 'shortlisted', tone: 'neutral', requiresConfirmation: false },
    { id: 'approve', label: 'Approve', targetStatus: 'approved', tone: 'primary', requiresConfirmation: false },
    { id: 'reject', label: 'Reject', targetStatus: 'rejected', tone: 'danger', requiresConfirmation: true },
    { id: 'archive', label: 'Archive', targetStatus: 'archived', tone: 'danger', requiresConfirmation: true },
  ],
}

const terminalStatuses: ReviewStatus[] = ['rejected', 'archived']

export function getAvailableActions(record: ReviewRecord): ReviewActionDefinition[] {
  return actionsByKind[record.kind].filter((action) => {
    if (action.id === 'publish') {
      return record.kind === 'youth-profile' && (record.status === 'approved' || record.status === 'unpublished')
    }

    if (action.id === 'unpublish') {
      return record.kind === 'youth-profile' && record.status === 'published'
    }

    if (action.id === 'start_review') {
      return record.status === 'received' || record.status === 'private_submitted'
    }

    if (action.id === 'request_consent') {
      return (
        record.kind === 'youth-profile' &&
        !record.consent.given &&
        !terminalStatuses.includes(record.status) &&
        record.status !== 'published'
      )
    }

    return action.targetStatus !== record.status
  })
}

export function getActionDisabledReason(
  action: ReviewActionDefinition,
  record: ReviewRecord,
): string | null {
  if (action.id === 'publish' && record.kind === 'youth-profile') {
    if (!record.consent.given) {
      return 'Publication is locked until consent is recorded.'
    }

    if (record.age < 18 && !record.consent.guardianIncluded) {
      return 'Publication is locked until verified guardian consent is recorded.'
    }

    if (record.status !== 'approved' && record.status !== 'unpublished') {
      return 'Only an approved private profile can be published.'
    }
  }

  return null
}

export function getStatusMeta(kind: ReviewKind, status: ReviewStatus): ReviewStatusMeta {
  const configured = reviewKindConfig[kind].statuses.find((item) => item.value === status)

  if (configured) {
    return configured
  }

  return { value: status, label: status, tone: 'neutral', summary: 'Status metadata is not configured.' }
}

export function isStatusForKind(kind: ReviewKind, status: ReviewStatus): boolean {
  return reviewKindConfig[kind].statuses.some((item) => item.value === status)
}

export function getRecordType(record: ReviewRecord): string {
  switch (record.kind) {
    case 'application':
      return record.opportunityTitle
    case 'youth-profile':
      return record.talentCategory
    case 'volunteer':
      return record.interestArea
  }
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
