import { randomUUID } from 'node:crypto'
import type { AuthenticatedAdmin } from './auth.js'
import type { AdminCaseMetadataRow, Database, Json } from './database.types.js'
import { HttpError } from './errors.js'
import { getSupabaseServerClient } from './supabaseServer.js'
import type {
  AdminAuditLogDTO,
  AdminDocumentUrlDTO,
  AdminLogListData,
  AdminNotificationClearResult,
  AdminNotificationListData,
  AdminNotificationRecordDTO,
  AdminOperationListData,
  AdminOperationRecordDTO,
  AdminReviewKind,
  AdminReviewListData,
  AdminReviewRecordDTO,
  AdminStatusLogDTO,
} from '../../shared/adminApi.js'
import {
  adminAuditLogSchema,
  adminNotificationRecordSchema,
  adminOperationRecordSchema,
  adminReviewRecordSchema,
  adminStatusLogSchema,
} from '../../shared/adminApi.js'
import {
  ageFromDateOfBirth,
  auditOutcome,
  entityTypeForKind,
  formatFileSize,
  initialsFor,
  isOperationStatus,
  isReviewStatus,
  jsonSummary,
  maskEmail,
  maskPhone,
  operationActionTargets,
  operationStatusLabel,
  operationStatusToDatabase,
  responseStatusLabel,
  reviewActionTargets,
  reviewStatusLabel,
  reviewStatusToDatabase,
  safeAuditDetail,
  safeFailureMessage,
  shortReference,
  type OperationDomainKind,
  type ReviewDomainKind,
} from './adminDataHelpers.js'

type Tables = Database['public']['Tables']
type AdminProfileRow = Tables['admin_profiles']['Row']
type ApplicationRow = Tables['applications']['Row']
type YouthRow = Tables['youth_profiles']['Row']
type VolunteerRow = Tables['volunteer_registrations']['Row']
type AppointmentRow = Tables['appointments']['Row']
type FacilityRow = Tables['facility_requests']['Row']
type ContactRow = Tables['contact_messages']['Row']
type PartnershipRow = Tables['partnership_requests']['Row']
type AuditRow = Tables['audit_logs']['Row']
type MetadataRow = AdminCaseMetadataRow
type NoteRow = Tables['admin_internal_notes']['Row']

type OperationRow = AppointmentRow | FacilityRow | ContactRow | PartnershipRow
type SupabaseClient = ReturnType<typeof getSupabaseServerClient>

export interface AdminRequestContext {
  admin: AuthenticatedAdmin
  requestId: string
}

export interface AdminListQuery {
  page: number
  pageSize: number
  search?: string
  status?: string
  type?: string
  dateFrom?: string
  dateTo?: string
  responseStatus?: string
  assignee?: string
  includeArchived?: boolean
  channel?: string
  state?: string
}

export interface AdminLogQuery {
  page: number
  pageSize: number
  search?: string
  entityType?: string
  actor?: string
  outcome?: string
  dateFrom?: string
  dateTo?: string
}

export interface AdminDataGateway {
  listReviews(kind: AdminReviewKind, query: AdminListQuery): Promise<AdminReviewListData>
  getReview(kind: AdminReviewKind, id: string): Promise<AdminReviewRecordDTO | null>
  updateReviewStatus(kind: AdminReviewKind, id: string, action: string, context: AdminRequestContext): Promise<AdminReviewRecordDTO>
  addReviewNote(kind: AdminReviewKind, id: string, body: string, context: AdminRequestContext): Promise<AdminReviewRecordDTO>
  recordYouthConsent(id: string, context: AdminRequestContext): Promise<AdminReviewRecordDTO>
  getDocumentUrl(id: string): Promise<AdminDocumentUrlDTO>
  listOperations(kind: OperationDomainKind, query: AdminListQuery): Promise<AdminOperationListData>
  getOperation(kind: OperationDomainKind, id: string): Promise<AdminOperationRecordDTO | null>
  assignOperation(kind: OperationDomainKind, id: string, assignee: string, context: AdminRequestContext): Promise<AdminOperationRecordDTO>
  setOperationResponse(kind: OperationDomainKind, id: string, responseStatus: MetadataRow['response_status'], context: AdminRequestContext): Promise<AdminOperationRecordDTO>
  addOperationNote(kind: OperationDomainKind, id: string, body: string, context: AdminRequestContext): Promise<AdminOperationRecordDTO>
  updateOperationStatus(kind: OperationDomainKind, id: string, action: string, context: AdminRequestContext): Promise<AdminOperationRecordDTO>
  listNotifications(query: AdminListQuery): Promise<AdminNotificationListData>
  getNotification(id: string): Promise<AdminNotificationRecordDTO | null>
  retryNotification(id: string, context: AdminRequestContext): Promise<AdminNotificationRecordDTO>
  clearNotifications(context: AdminRequestContext): Promise<AdminNotificationClearResult>
  listLogs(view: 'status-history' | 'audit-log', query: AdminLogQuery): Promise<AdminLogListData>
}

interface ErrorLike {
  code?: string
  message?: string
}

function failData(): never {
  throw new Error('A protected admin data operation failed.')
}

function unwrap<T>(result: { data: T | null; error: ErrorLike | null }): NonNullable<T> {
  if (result.error || result.data == null) failData()
  return result.data as NonNullable<T>
}

function unwrapList<T>(result: { data: T[] | null; error: ErrorLike | null }): T[] {
  if (result.error || !result.data) failData()
  return result.data
}

function paginate<T>(items: T[], page: number, pageSize: number): T[] {
  const start = (page - 1) * pageSize
  return items.slice(start, start + pageSize)
}

function matchesDate(value: string, from?: string, to?: string): boolean {
  const day = value.slice(0, 10)
  return (!from || day >= from) && (!to || day <= to)
}

function matchesSearch(search: string | undefined, values: Array<string | null | undefined>): boolean {
  if (!search) return true
  const needle = search.trim().toLowerCase()
  if (!needle) return true
  return values.filter(Boolean).join(' ').toLowerCase().includes(needle)
}

function foreignIds(values: Array<string | null | undefined>): string[] {
  return Array.from(new Set(values.filter((value): value is string => Boolean(value))))
}

async function adminNames(client: SupabaseClient): Promise<Map<string, string>> {
  const rows = unwrapList(await client
    .from('admin_profiles')
    .select('user_id, display_name')
    .eq('is_active', true))
  return new Map(rows.map((row) => [row.user_id, row.display_name]))
}

async function metadataFor(
  client: SupabaseClient,
  entityType: string,
  ids: string[],
): Promise<Map<string, MetadataRow>> {
  if (ids.length === 0) return new Map()
  const rows = unwrapList(await client
    .from('admin_case_metadata')
    .select('*')
    .eq('entity_type', entityType)
    .in('entity_id', ids))
  return new Map(rows.map((row) => [row.entity_id, row]))
}

async function notesFor(
  client: SupabaseClient,
  entityType: string,
  ids: string[],
  names: Map<string, string>,
): Promise<Map<string, Array<Tables['admin_internal_notes']['Row']>>> {
  if (ids.length === 0) return new Map()
  const rows = unwrapList(await client
    .from('admin_internal_notes')
    .select('*')
    .eq('entity_type', entityType)
    .in('entity_id', ids)
    .order('created_at', { ascending: true }))
  void names
  const grouped = new Map<string, Array<NoteRow>>()
  for (const row of rows) {
    const existing = grouped.get(row.entity_id) ?? []
    existing.push(row)
    grouped.set(row.entity_id, existing)
  }
  return grouped
}

async function auditFor(client: SupabaseClient, entityType: string, ids: string[]): Promise<Map<string, AuditRow[]>> {
  if (ids.length === 0) return new Map()
  const rows = unwrapList(await client
    .from('audit_logs')
    .select('*')
    .eq('entity_type', entityType)
    .in('entity_id', ids)
    .order('created_at', { ascending: false }))
  const grouped = new Map<string, AuditRow[]>()
  for (const row of rows) {
    if (!row.entity_id) continue
    const existing = grouped.get(row.entity_id) ?? []
    existing.push(row)
    grouped.set(row.entity_id, existing)
  }
  return grouped
}

function noteDTOs(rows: NoteRow[] | undefined, names: Map<string, string>) {
  return (rows ?? []).map((row) => ({
    id: String(row.id),
    author: names.get(row.author_id) ?? 'Administrator',
    body: row.body,
    createdAt: row.created_at,
  }))
}

function statusHistoryDTOs(
  rows: AuditRow[] | undefined,
  names: Map<string, string>,
  fallback: { status: string; at: string; label: string },
) {
  const trackedActions = new Set([
    'review.status_changed',
    'review.consent_recorded',
    'review.assigned',
    'operations.status_changed',
    'operations.assigned',
    'operations.response_changed',
  ])
  const entries = (rows ?? [])
    .filter((row) => trackedActions.has(row.action))
    .slice()
    .reverse()
    .map((row, index) => {
      const before = jsonSummary(row.before_summary)
      const after = jsonSummary(row.after_summary)
      const rawStatus = after.status ?? after.workflow_status ?? before.status ?? fallback.status
      const status = isReviewStatus('application', rawStatus) || isOperationStatus(rawStatus)
        ? rawStatus
        : fallback.status
      let label = reviewStatusLabel(status)
      if (isOperationStatus(status)) label = operationStatusLabel(status)
      if (row.action.endsWith('.assigned')) {
        label = `Assigned to ${after.assignedToLabel ?? 'an administrator'}`
      }
      if (row.action === 'operations.response_changed') {
        label = `Response: ${responseStatusLabel(after.responseStatus ?? 'not_started')}`
      }
      if (row.action === 'review.consent_recorded') {
        label = 'Consent recorded'
      }
      return {
        id: `history-${row.id}-${index}`,
        status,
        label,
        actor: names.get(row.actor_id ?? '') ?? 'Administrator',
        at: row.created_at,
        ...(after.publicMessage ? { note: after.publicMessage } : {}),
      }
    })

  return [
    { id: `history-initial-${fallback.at}`, status: fallback.status, label: fallback.label, actor: 'Submission received', at: fallback.at },
    ...entries,
  ]
}

function deriveReviewStatus(
  kind: ReviewDomainKind,
  databaseStatus: string,
  metadata: MetadataRow | undefined,
  consentGranted: boolean,
  publication: { is_published: boolean } | null | undefined,
): string {
  if (kind === 'youth-profile') {
    if (publication?.is_published) return 'published'
    if (publication && !publication.is_published) return 'unpublished'
    if (metadata?.workflow_status && isReviewStatus(kind, metadata.workflow_status)) return metadata.workflow_status
    if (databaseStatus === 'approved' && consentGranted) return 'approved'
    if (databaseStatus === 'approved') return 'consent_pending'
    if (databaseStatus === 'new') return 'private_submitted'
    if (databaseStatus === 'needs_information') return 'information_requested'
    return databaseStatus
  }

  if (metadata?.workflow_status && isReviewStatus(kind, metadata.workflow_status)) return metadata.workflow_status
  if (databaseStatus === 'new') return 'received'
  if (databaseStatus === 'needs_information') return 'information_requested'
  return databaseStatus
}

function deriveOperationStatus(row: { status: string }, metadata: MetadataRow | undefined): string {
  if (metadata?.workflow_status && isOperationStatus(metadata.workflow_status)) return metadata.workflow_status
  switch (row.status) {
    case 'new': return 'received'
    case 'in_progress': return 'under_review'
    case 'awaiting_applicant': return 'information_requested'
    case 'confirmed': return 'assigned'
    case 'completed': return 'resolved'
    case 'cancelled': return 'closed'
    default: return row.status
  }
}

function reviewType(record: AdminReviewRecordDTO): string {
  if (record.kind === 'application') return record.opportunity?.title ?? 'Opportunity'
  if (record.kind === 'youth-profile') return record.youth?.talentCategory ?? 'Talent'
  return record.volunteer?.interestArea ?? 'Volunteer'
}

function operationType(record: AdminOperationRecordDTO): string {
  switch (record.kind) {
    case 'mentor-appointment': return record.mentor?.mentorName ?? 'Mentor'
    case 'facility-request': return record.facility?.requestType ?? 'Facility'
    case 'contact-message': return record.contact?.topic ?? 'Topic'
    case 'feedback': return record.feedback?.feedbackType === 'complaint' ? 'Complaint' : 'Suggestion'
    case 'partnership': return record.partnership?.partnershipType ?? 'Partnership'
  }
}

function answersToEligibility(answers: Json): AdminReviewRecordDTO['eligibility'] {
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) return []
  return Object.entries(answers).slice(0, 20).map(([key, value]) => ({
    question: key.replaceAll('_', ' '),
    answer: typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
      ? String(value)
      : 'Submitted',
    outcome: 'needs-review' as const,
  }))
}

interface ReviewContext {
  names: Map<string, string>
  metadata: Map<string, MetadataRow>
  notes: Map<string, NoteRow[]>
  audit: Map<string, AuditRow[]>
  opportunities: Map<string, Pick<Tables['opportunities']['Row'], 'id' | 'title' | 'category'>>
  documents: Map<string, Tables['application_documents']['Row'][]>
  youthDocuments: Map<string, Tables['youth_documents']['Row'][]>
  consents: Map<string, Tables['youth_consents']['Row']>
  talents: Map<string, Tables['youth_talents']['Row'][]>
  publications: Map<string, Tables['public_youth_profiles']['Row']>
}

async function reviewContext(
  client: SupabaseClient,
  kind: ReviewDomainKind,
  ids: string[],
  opportunityIds: string[] = [],
): Promise<ReviewContext> {
  const entityType = entityTypeForKind(kind)
  const [names, metadata, notes, audit] = await Promise.all([
    adminNames(client),
    metadataFor(client, entityType, ids),
    notesFor(client, entityType, ids, new Map()),
    auditFor(client, entityType, ids),
  ])

  const context: ReviewContext = {
    names,
    metadata,
    notes,
    audit,
    opportunities: new Map(),
    documents: new Map(),
    youthDocuments: new Map(),
    consents: new Map(),
    talents: new Map(),
    publications: new Map(),
  }

  if (ids.length === 0) return context

  if (kind === 'application') {
    const [opportunities, documents] = await Promise.all([
      unwrapList(await client.from('opportunities').select('id, slug, title, category').in('id', opportunityIds)),
      unwrapList(await client.from('application_documents').select('*').in('application_id', ids).order('created_at', { ascending: true })),
    ])
    context.opportunities = new Map(opportunities.map((row) => [row.id, row]))
    for (const row of documents) {
      const existing = context.documents.get(row.application_id) ?? []
      existing.push(row)
      context.documents.set(row.application_id, existing)
    }
  }

  if (kind === 'youth-profile') {
    const [consents, talents, publications, youthDocuments] = await Promise.all([
      unwrapList(await client.from('youth_consents').select('*').in('youth_profile_id', ids)),
      unwrapList(await client.from('youth_talents').select('*').in('youth_profile_id', ids).order('category', { ascending: true })),
      unwrapList(await client.from('public_youth_profiles').select('*').in('youth_profile_id', ids)),
      unwrapList(await client.from('youth_documents').select('*').in('youth_profile_id', ids).order('created_at', { ascending: true })),
    ])
    context.consents = new Map(consents.map((row) => [row.youth_profile_id, row]))
    for (const row of talents) {
      const existing = context.talents.get(row.youth_profile_id) ?? []
      existing.push(row)
      context.talents.set(row.youth_profile_id, existing)
    }
    context.publications = new Map(publications.map((row) => [row.youth_profile_id, row]))
    for (const row of youthDocuments) {
      const existing = context.youthDocuments.get(row.youth_profile_id) ?? []
      existing.push(row)
      context.youthDocuments.set(row.youth_profile_id, existing)
    }
  }

  return context
}

function mapApplication(row: ApplicationRow, context: ReviewContext, includeContact = false): AdminReviewRecordDTO {
  const metadata = context.metadata.get(row.id)
  const status = deriveReviewStatus('application', row.status, metadata, true, null)
  const opportunity = context.opportunities.get(row.opportunity_id)
  const documents = (context.documents.get(row.id) ?? []).map((document) => ({
    id: document.id,
    label: document.document_type.replaceAll('_', ' '),
    category: (['identity', 'certificate', 'portfolio', 'consent', 'other'].includes(document.document_type.toLowerCase())
      ? document.document_type.toLowerCase()
      : 'other') as AdminReviewRecordDTO['documents'][number]['category'],
    fileName: document.original_filename,
    sizeLabel: formatFileSize(document.size_bytes),
    uploadedAt: document.created_at,
  }))

  return adminReviewRecordSchema.parse({
    kind: 'application',
    id: row.id,
    reference: row.reference_number,
    applicantName: row.full_name,
    applicantInitials: initialsFor(row.full_name),
    phoneMasked: maskPhone(row.phone),
    emailMasked: maskEmail(row.email),
    ...(includeContact ? { phone: row.phone, email: row.email } : {}),
    city: row.district,
    age: ageFromDateOfBirth(row.date_of_birth),
    submittedAt: row.submitted_at,
    assignedReviewer: metadata?.assigned_to ? context.names.get(metadata.assigned_to) ?? 'Administrator' : 'Unassigned',
    status,
    consent: {
      given: true,
      scope: 'Application processing and contact about this opportunity.',
      guardianIncluded: false,
    },
    documents,
    eligibility: answersToEligibility(row.answers),
    notes: noteDTOs(context.notes.get(row.id), context.names),
    history: statusHistoryDTOs(context.audit.get(row.id), context.names, {
      status,
      at: row.submitted_at,
      label: 'Received',
    }),
    opportunity: opportunity
      ? { id: opportunity.id, title: opportunity.title, category: opportunity.category }
      : { id: row.opportunity_id, title: 'Opportunity', category: 'General' },
    youth: null,
    volunteer: null,
  })
}

function mapYouth(row: YouthRow, context: ReviewContext, includeContact = false): AdminReviewRecordDTO {
  const metadata = context.metadata.get(row.id)
  const consent = context.consents.get(row.id)
  const granted = consent?.status === 'granted'
  const publication = context.publications.get(row.id) ?? null
  const status = deriveReviewStatus('youth-profile', row.review_status, metadata, granted, publication)
  const talents = context.talents.get(row.id) ?? []

  return adminReviewRecordSchema.parse({
    kind: 'youth-profile',
    id: row.id,
    reference: row.reference_number,
    applicantName: row.full_name,
    applicantInitials: initialsFor(row.full_name),
    phoneMasked: maskPhone(row.phone),
    emailMasked: maskEmail(row.email),
    ...(includeContact ? { phone: row.phone, email: row.email } : {}),
    city: row.district,
    age: ageFromDateOfBirth(row.date_of_birth),
    submittedAt: row.submitted_at,
    assignedReviewer: metadata?.assigned_to ? context.names.get(metadata.assigned_to) ?? 'Administrator' : 'Unassigned',
    status,
    consent: {
      given: granted,
      scope: 'Private registry review and, if separately approved, publication of an approved public profile.',
      guardianIncluded: Boolean(row.guardian_name),
      ...(granted && consent?.consented_at
        ? {
            recordedAt: consent.consented_at,
            recordedBy: consent.reviewed_by ? context.names.get(consent.reviewed_by) ?? 'Administrator' : 'Administrator',
          }
        : {}),
    },
    documents: (context.youthDocuments.get(row.id) ?? []).map((document) => ({
      id: document.id,
      label: document.document_type === 'photo' ? 'Profile photo' : 'CV',
      category: document.document_type === 'photo' ? 'photo' as const : 'other' as const,
      fileName: document.original_filename,
      sizeLabel: formatFileSize(document.size_bytes),
      uploadedAt: document.created_at,
    })),
    eligibility: [],
    notes: noteDTOs(context.notes.get(row.id), context.names),
    history: statusHistoryDTOs(context.audit.get(row.id), context.names, {
      status,
      at: row.submitted_at,
      label: 'Private — submitted',
    }),
    opportunity: null,
    youth: {
      talentCategory: talents[0]?.category ?? 'Not specified',
      talentSummary: talents.map((talent) => talent.details).filter(Boolean).join(' · ') || 'No talent evidence supplied.',
      publicationState: publication?.is_published ? 'published' : status === 'approved' ? 'publishable' : 'private',
    },
    volunteer: null,
  })
}

function mapVolunteer(row: VolunteerRow, context: ReviewContext, includeContact = false): AdminReviewRecordDTO {
  const metadata = context.metadata.get(row.id)
  const status = deriveReviewStatus('volunteer', row.status, metadata, true, null)
  return adminReviewRecordSchema.parse({
    kind: 'volunteer',
    id: row.id,
    reference: row.reference_number,
    applicantName: row.full_name,
    applicantInitials: initialsFor(row.full_name),
    phoneMasked: maskPhone(row.phone),
    emailMasked: maskEmail(row.email),
    ...(includeContact ? { phone: row.phone, email: row.email } : {}),
    city: 'Swat',
    age: ageFromDateOfBirth(row.date_of_birth),
    submittedAt: row.submitted_at,
    assignedReviewer: metadata?.assigned_to ? context.names.get(metadata.assigned_to) ?? 'Administrator' : 'Unassigned',
    status,
    consent: {
      given: true,
      scope: 'Volunteer processing, safeguarding checks and activity contact.',
      guardianIncluded: false,
    },
    documents: [],
    eligibility: [],
    notes: noteDTOs(context.notes.get(row.id), context.names),
    history: statusHistoryDTOs(context.audit.get(row.id), context.names, {
      status,
      at: row.submitted_at,
      label: 'Received',
    }),
    opportunity: null,
    youth: null,
    volunteer: {
      interestArea: row.interests[0] ?? 'General support',
      availability: row.availability ?? 'Not supplied',
      skills: row.skills ? row.skills.split(',').map((skill) => skill.trim()).filter(Boolean) : [],
    },
  })
}

interface OperationContext {
  names: Map<string, string>
  metadata: Map<string, MetadataRow>
  notes: Map<string, NoteRow[]>
  audit: Map<string, AuditRow[]>
  mentors: Map<string, string>
}

async function operationContext(
  client: SupabaseClient,
  kind: OperationDomainKind,
  ids: string[],
  mentorIds: string[] = [],
): Promise<OperationContext> {
  const entityType = entityTypeForKind(kind)
  const [names, metadata, notes, audit] = await Promise.all([
    adminNames(client),
    metadataFor(client, entityType, ids),
    notesFor(client, entityType, ids, new Map()),
    auditFor(client, entityType, ids),
  ])

  let mentors = new Map<string, string>()
  if (kind === 'mentor-appointment' && mentorIds.length > 0) {
    const rows = unwrapList(await client.from('mentors').select('id, name').in('id', mentorIds))
    mentors = new Map(rows.map((row) => [row.id, row.name]))
  }

  return { names, metadata, notes, audit, mentors }
}

function operationSubject(kind: OperationDomainKind, row: OperationRow): string {
  switch (kind) {
    case 'mentor-appointment': {
      const appointment = row as AppointmentRow
      return appointment.message ? appointment.message.slice(0, 90) : 'Mentor appointment'
    }
    case 'facility-request': return (row as FacilityRow).purpose.slice(0, 90)
    case 'contact-message':
    case 'feedback': return (row as ContactRow).subject
    case 'partnership': return (row as PartnershipRow).organization
  }
}

function operationLocation(row: OperationRow): string {
  if ('organization' in row) return row.organization ?? 'Swat'
  return 'Swat'
}

function mapOperation(row: OperationRow, kind: OperationDomainKind, context: OperationContext, includeContact = false): AdminOperationRecordDTO {
  const metadata = context.metadata.get(row.id)
  const status = deriveOperationStatus(row, metadata)
  const responseStatus = metadata?.response_status ?? (
    status === 'responded' || status === 'resolved' ? 'sent' : status === 'closed' ? 'no_response_needed' : 'not_started'
  )
  const requesterName = 'contact_name' in row ? row.contact_name : row.full_name

  const base = {
    id: row.id,
    reference: row.reference_number,
    subject: operationSubject(kind, row),
    requesterName,
    requesterInitials: initialsFor(requesterName),
    phoneMasked: maskPhone(row.phone),
    emailMasked: maskEmail(row.email),
    ...(includeContact ? { phone: row.phone, email: row.email } : {}),
    location: operationLocation(row),
    submittedAt: row.submitted_at,
    assignedTo: metadata?.assigned_to ? context.names.get(metadata.assigned_to) ?? 'Administrator' : 'Unassigned',
    status,
    responseStatus,
    priority: metadata?.priority ?? 'normal',
    channel: metadata?.channel ?? 'web',
    notes: noteDTOs(context.notes.get(row.id), context.names),
    history: statusHistoryDTOs(context.audit.get(row.id), context.names, {
      status,
      at: row.submitted_at,
      label: 'Received',
    }),
  }

  if (kind === 'mentor-appointment') {
    const appointment = row as AppointmentRow
    return adminOperationRecordSchema.parse({
      ...base,
      kind,
      mentor: {
        mentorName: appointment.mentor_id ? context.mentors.get(appointment.mentor_id) ?? 'Mentor' : 'Guidance mentor',
        appointmentAt: appointment.preferred_at ?? appointment.submitted_at,
        durationLabel: '30 minutes',
        mode: 'online',
        purpose: appointment.message,
      },
      facility: null,
      contact: null,
      feedback: null,
      partnership: null,
    })
  }

  if (kind === 'facility-request') {
    const facility = row as FacilityRow
    return adminOperationRecordSchema.parse({
      ...base,
      kind,
      mentor: null,
      facility: {
        facilityName: facility.facility,
        facilityType: 'Community facility',
        requestType: facility.purpose.slice(0, 60),
        preferredAt: facility.requested_start ?? facility.submitted_at,
        expectedAttendees: facility.participant_count ?? 0,
        purpose: facility.purpose,
      },
      contact: null,
      feedback: null,
      partnership: null,
    })
  }

  if (kind === 'contact-message' || kind === 'feedback') {
    const contact = row as ContactRow
    return adminOperationRecordSchema.parse({
      ...base,
      kind,
      mentor: null,
      facility: null,
      contact: kind === 'contact-message' ? { topic: contact.subject, message: contact.message } : null,
      feedback: kind === 'feedback'
        ? {
            feedbackType: contact.message_type === 'suggestion' ? 'suggestion' : 'complaint',
            serviceArea: contact.subject,
            message: contact.message,
          }
        : null,
      partnership: null,
    })
  }

  const partnership = row as PartnershipRow
  return adminOperationRecordSchema.parse({
    ...base,
    kind,
    mentor: null,
    facility: null,
    contact: null,
    feedback: null,
    partnership: {
      organizationName: partnership.organization,
      contactPerson: partnership.contact_name,
      partnershipType: partnership.request_type,
      proposal: partnership.proposal,
    },
  })
}

async function reviewRows(client: SupabaseClient, kind: ReviewDomainKind): Promise<ApplicationRow[] | YouthRow[] | VolunteerRow[]> {
  if (kind === 'application') {
    return unwrapList(await client.from('applications').select('*').order('submitted_at', { ascending: false }))
  }
  if (kind === 'youth-profile') {
    return unwrapList(await client.from('youth_profiles').select('*').order('submitted_at', { ascending: false }))
  }
  return unwrapList(await client.from('volunteer_registrations').select('*').order('submitted_at', { ascending: false }))
}

async function operationRows(client: SupabaseClient, kind: OperationDomainKind): Promise<OperationRow[]> {
  if (kind === 'mentor-appointment') {
    return unwrapList(await client.from('appointments').select('*').order('submitted_at', { ascending: false }))
  }
  if (kind === 'facility-request') {
    return unwrapList(await client.from('facility_requests').select('*').order('submitted_at', { ascending: false }))
  }
  if (kind === 'partnership') {
    return unwrapList(await client.from('partnership_requests').select('*').order('submitted_at', { ascending: false }))
  }
  if (kind === 'feedback') {
    return unwrapList(await client
      .from('contact_messages')
      .select('*')
      .in('message_type', ['complaint', 'suggestion'])
      .order('submitted_at', { ascending: false }))
  }
  return unwrapList(await client
    .from('contact_messages')
    .select('*')
    .eq('message_type', 'contact')
    .order('submitted_at', { ascending: false }))
}

function operationTable(kind: OperationDomainKind): 'appointments' | 'facility_requests' | 'contact_messages' | 'partnership_requests' {
  if (kind === 'mentor-appointment') return 'appointments'
  if (kind === 'facility-request') return 'facility_requests'
  if (kind === 'partnership') return 'partnership_requests'
  return 'contact_messages'
}

async function writeAdminAudit(client: SupabaseClient, context: AdminRequestContext, input: {
  action: string
  entityType: string
  entityId: string
  beforeSummary?: Record<string, string>
  afterSummary?: Record<string, string>
}): Promise<void> {
  const { error } = await client.from('audit_logs').insert({
    actor_id: context.admin.userId,
    request_id: context.requestId,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId,
    before_summary: input.beforeSummary ?? null,
    after_summary: input.afterSummary ?? null,
    ip_hash: null,
  })
  if (error) failData()
}

async function upsertMetadata(client: SupabaseClient, context: AdminRequestContext, entityType: string, entityId: string, patch: Partial<MetadataRow>): Promise<void> {
  const { error } = await client.from('admin_case_metadata').upsert({
    entity_type: entityType,
    entity_id: entityId,
    updated_by: context.admin.userId,
    updated_at: new Date().toISOString(),
    ...patch,
  }, { onConflict: 'entity_type,entity_id' })
  if (error) failData()
}

async function addNote(client: SupabaseClient, context: AdminRequestContext, entityType: string, entityId: string, body: string, action: string): Promise<void> {
  const trimmed = body.trim()
  if (!trimmed || trimmed.length > 4000) throw new HttpError(400, 'validation_failed', 'The note must contain between 1 and 4000 characters.')
  const { error } = await client.from('admin_internal_notes').insert({
    entity_type: entityType,
    entity_id: entityId,
    author_id: context.admin.userId,
    body: trimmed,
  })
  if (error) failData()
  await writeAdminAudit(client, context, { action, entityType, entityId })
}

function notificationState(status: string, failureCode: string | null): AdminNotificationRecordDTO['state'] {
  if (status === 'sent') return 'delivered'
  if (status === 'failed') return failureCode?.toLowerCase().includes('bounce') ? 'bounced' : 'failed'
  if (status === 'cancelled') return 'suppressed'
  if (status === 'sending') return 'sending'
  return 'queued'
}

async function notificationContext(client: SupabaseClient, ids: string[], templateIds: string[] = []): Promise<{
  templates: Map<string, string>
  audit: Map<string, AuditRow[]>
  names: Map<string, string>
}> {
  const names = await adminNames(client)
  if (ids.length === 0) return { templates: new Map(), audit: new Map(), names }
  const [templateRows, auditRows] = await Promise.all([
    templateIds.length === 0
      ? Promise.resolve([] as Array<Pick<Tables['notification_templates']['Row'], 'id' | 'key'>>)
      : unwrapList(await client.from('notification_templates').select('id, key').in('id', templateIds)),
    unwrapList(await client.from('audit_logs').select('*').eq('entity_type', 'notification_delivery').in('entity_id', ids).order('created_at', { ascending: true })),
  ])
  const audit = new Map<string, AuditRow[]>()
  for (const row of auditRows) {
    if (!row.entity_id) continue
    const existing = audit.get(row.entity_id) ?? []
    existing.push(row)
    audit.set(row.entity_id, existing)
  }
  return {
    templates: new Map(templateRows.map((row) => [row.id, row.key.replaceAll('_', ' ')])),
    audit,
    names,
  }
}

function mapNotification(
  row: Tables['notification_deliveries']['Row'],
  context: Awaited<ReturnType<typeof notificationContext>>,
  exposeRecipient = false,
): AdminNotificationRecordDTO {
  const state = notificationState(row.status, row.failure_code)
  const auditRows = context.audit.get(row.id) ?? []
  const retryRows = auditRows.filter((item) => item.action === 'notification.retried')
  const history = [
    {
      id: `delivery-${row.id}-initial`,
      at: row.queued_at,
      state: 'queued' as const,
      detail: 'Message accepted by the protected delivery queue.',
      requestId: shortReference(row.id, 'REQ'),
    },
    ...retryRows.map((item, index) => ({
      id: `delivery-${item.id}-${index}`,
      at: item.created_at,
      state: 'queued' as const,
      detail: 'Retry confirmed by an administrator and queued for delivery.',
      requestId: item.request_id ?? shortReference(row.id, 'REQ'),
    })),
  ]
  const related = retryRows.length > 0 ? jsonSummary(retryRows[retryRows.length - 1].after_summary) : {}

  return adminNotificationRecordSchema.parse({
    id: row.id,
    reference: shortReference(row.id, 'NTF'),
    channel: row.channel,
    template: row.template_id ? context.templates.get(row.template_id) ?? 'Notification' : 'Notification',
    recipientMasked: row.recipient_masked,
    ...(exposeRecipient && row.recipient_address ? { recipientAddress: row.recipient_address } : {}),
    relatedReference: related.reference ?? 'Not linked',
    relatedKind: related.relatedKind ?? 'Notification',
    state,
    provider: 'Configured provider',
    attempts: row.attempts,
    ...(row.failure_code ? { failureCode: row.failure_code } : {}),
    ...(state === 'failed' || state === 'bounced' ? { failureReason: safeFailureMessage(row.failure_code) } : {}),
    createdAt: row.queued_at,
    ...(row.sent_at ? { deliveredAt: row.sent_at } : {}),
    requestId: auditRows[0]?.request_id ?? shortReference(row.id, 'REQ'),
    history,
  })
}

export const adminDataGateway: AdminDataGateway = {
  async listReviews(kind, query) {
    const client = getSupabaseServerClient()
    const rows = await reviewRows(client, kind)
    const context = await reviewContext(
      client,
      kind,
      rows.map((row) => row.id),
      kind === 'application' ? foreignIds(rows.map((row) => (row as ApplicationRow).opportunity_id)) : [],
    )
    const records = rows.map((row) => {
      if (kind === 'application') return mapApplication(row as ApplicationRow, context)
      if (kind === 'youth-profile') return mapYouth(row as YouthRow, context)
      return mapVolunteer(row as VolunteerRow, context)
    })
    const filtered = records
      .filter((record) => !query.status || query.status === 'all' || record.status === query.status)
      .filter((record) => !query.type || query.type === 'all' || reviewType(record) === query.type)
      .filter((record) => matchesDate(record.submittedAt, query.dateFrom, query.dateTo))
      .filter((record) => matchesSearch(query.search, [
        record.reference,
        record.applicantName,
        record.city,
        record.phoneMasked,
        record.assignedReviewer,
        reviewType(record),
      ]))
      .sort((left, right) => right.submittedAt.localeCompare(left.submittedAt))
    const decidedStatuses = new Set(['approved', 'rejected', 'archived', 'published', 'unpublished'])
    return {
      items: paginate(filtered, query.page, query.pageSize),
      page: query.page,
      pageSize: query.pageSize,
      total: filtered.length,
      summary: {
        total: records.length,
        awaiting: records.filter((record) => !decidedStatuses.has(record.status)).length,
        decided: records.filter((record) => decidedStatuses.has(record.status)).length,
        consentPending: records.filter((record) => !record.consent.given).length,
      },
      typeOptions: Array.from(new Set(records.map(reviewType))).sort((a, b) => a.localeCompare(b)),
    }
  },

  async getReview(kind, id) {
    const client = getSupabaseServerClient()
    const rows = await reviewRows(client, kind)
    const row = rows.find((item) => item.id === id)
    if (!row) return null
    const context = await reviewContext(
      client,
      kind,
      [id],
      kind === 'application' ? foreignIds([(row as ApplicationRow).opportunity_id]) : [],
    )
    if (kind === 'application') return mapApplication(row as ApplicationRow, context, true)
    if (kind === 'youth-profile') return mapYouth(row as YouthRow, context, true)
    return mapVolunteer(row as VolunteerRow, context, true)
  },

  async updateReviewStatus(kind, id, action, context) {
    const client = getSupabaseServerClient()
    const target = reviewActionTargets[kind][action]
    if (!target) throw new HttpError(400, 'validation_failed', 'This review action is not valid.')
    const current = await this.getReview(kind, id)
    if (!current) throw new HttpError(404, 'not_found', 'This review record is no longer available.')
    if (current.status === 'archived') throw new HttpError(409, 'conflict', 'Archived records cannot be changed.')

    if (kind === 'youth-profile' && action === 'publish') {
      if (!current.consent.given) throw new HttpError(409, 'consent_required', 'Publication requires recorded consent.')
      if (current.age < 18 && !current.consent.guardianIncluded) {
        throw new HttpError(409, 'consent_required', 'Publication requires verified guardian consent for a minor.')
      }
      if (current.status !== 'approved' && current.status !== 'unpublished') {
        throw new HttpError(409, 'conflict', 'Approve the private profile before publishing it.')
      }
    }

    const rows = await reviewRows(client, kind)
    const row = rows.find((item) => item.id === id)
    if (!row) throw new HttpError(404, 'not_found', 'This review record is no longer available.')

    const databaseStatus = reviewStatusToDatabase(target)
    if (kind === 'application') {
      const { error } = await client.from('applications').update({ status: databaseStatus }).eq('id', id)
      if (error) failData()
    } else if (kind === 'volunteer') {
      const { error } = await client.from('volunteer_registrations').update({ status: databaseStatus }).eq('id', id)
      if (error) failData()
    } else {
      const { error } = await client.from('youth_profiles').update({ review_status: databaseStatus }).eq('id', id)
      if (error) failData()
      if (action === 'publish' || action === 'unpublish') {
        const { error: publicationError } = await client.from('public_youth_profiles').upsert({
          youth_profile_id: id,
          public_name: (row as YouthRow).full_name,
          public_biography: (row as YouthRow).biography ?? '',
          public_achievements: (row as YouthRow).achievements ?? '',
          age_group: ageFromDateOfBirth((row as YouthRow).date_of_birth) >= 30 ? 'Ex-Youth' : 'Youth',
          is_published: action === 'publish',
          updated_by: context.admin.userId,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'youth_profile_id' })
        if (publicationError) failData()
      }
    }

    await upsertMetadata(client, context, entityTypeForKind(kind), id, { workflow_status: target })
    await writeAdminAudit(client, context, {
      action: 'review.status_changed',
      entityType: entityTypeForKind(kind),
      entityId: id,
      beforeSummary: { status: current.status, reference: current.reference },
      afterSummary: { status: target, reference: current.reference, publicMessage: 'The review status was updated.' },
    })
    return this.getReview(kind, id) as Promise<AdminReviewRecordDTO>
  },

  async addReviewNote(kind, id, body, context) {
    const client = getSupabaseServerClient()
    const current = await this.getReview(kind, id)
    if (!current) throw new HttpError(404, 'not_found', 'This review record is no longer available.')
    await addNote(client, context, entityTypeForKind(kind), id, body, 'review.note_added')
    return this.getReview(kind, id) as Promise<AdminReviewRecordDTO>
  },

  async recordYouthConsent(id, context) {
    const client = getSupabaseServerClient()
    const current = await this.getReview('youth-profile', id)
    if (!current) throw new HttpError(404, 'not_found', 'This youth profile is no longer available.')
    if (current.consent.given) return current
    if (current.age < 18 && !current.consent.guardianIncluded) {
      throw new HttpError(409, 'consent_required', 'Verified guardian consent is required for a minor.')
    }
    const { error } = await client.from('youth_consents').upsert({
      youth_profile_id: id,
      status: 'granted',
      consented_at: new Date().toISOString(),
      withdrawn_at: null,
      reviewed_by: context.admin.userId,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'youth_profile_id' })
    if (error) failData()
    await writeAdminAudit(client, context, {
      action: 'review.consent_recorded',
      entityType: 'youth_profile',
      entityId: id,
      afterSummary: { reference: current.reference },
    })
    return this.getReview('youth-profile', id) as Promise<AdminReviewRecordDTO>
  },

  async getDocumentUrl(id) {
    const client = getSupabaseServerClient()
    const { data: applicationDocument, error: applicationLookupError } = await client
      .from('application_documents')
      .select('*')
      .eq('id', id)
      .maybeSingle()
    if (applicationLookupError) failData()

    let document: { id: string; storage_path: string; document_type: string; original_filename: string; size_bytes: number; created_at: string } | null = applicationDocument
      ? {
          id: applicationDocument.id,
          storage_path: applicationDocument.storage_path,
          document_type: applicationDocument.document_type,
          original_filename: applicationDocument.original_filename,
          size_bytes: applicationDocument.size_bytes,
          created_at: applicationDocument.created_at,
        }
      : null

    if (!document) {
      const { data: youthDocument, error: youthLookupError } = await client
        .from('youth_documents')
        .select('*')
        .eq('id', id)
        .maybeSingle()
      if (youthLookupError) failData()
      if (youthDocument) {
        document = {
          id: youthDocument.id,
          storage_path: youthDocument.storage_path,
          document_type: youthDocument.document_type,
          original_filename: youthDocument.original_filename,
          size_bytes: youthDocument.size_bytes,
          created_at: youthDocument.created_at,
        }
      }
    }
    if (!document) throw new HttpError(404, 'not_found', 'This document is no longer available.')
    const expiresInSeconds = 60
    const { data, error } = await client.storage.from('application-documents').createSignedUrl(document.storage_path, expiresInSeconds)
    if (error || !data?.signedUrl) failData()
    return {
      id: document.id,
      label: document.document_type.replaceAll('_', ' '),
      fileName: document.original_filename,
      sizeLabel: formatFileSize(document.size_bytes),
      uploadedAt: document.created_at,
      url: data.signedUrl,
      expiresAt: new Date(Date.now() + expiresInSeconds * 1000).toISOString(),
    }
  },

  async listOperations(kind, query) {
    const client = getSupabaseServerClient()
    const rows = await operationRows(client, kind)
    const context = await operationContext(
      client,
      kind,
      rows.map((row) => row.id),
      kind === 'mentor-appointment' ? foreignIds(rows.map((row) => (row as AppointmentRow).mentor_id)) : [],
    )
    const records = rows.map((row) => mapOperation(row, kind, context))
    const filtered = records
      .filter((record) => !query.status || query.status === 'all' || record.status === query.status)
      .filter((record) => !query.responseStatus || query.responseStatus === 'all' || record.responseStatus === query.responseStatus)
      .filter((record) => !query.type || query.type === 'all' || operationType(record) === query.type)
      .filter((record) => !query.assignee || query.assignee === 'all' || record.assignedTo === query.assignee)
      .filter((record) => query.includeArchived || query.status === 'archived' || record.status !== 'archived')
      .filter((record) => matchesDate(record.submittedAt, query.dateFrom, query.dateTo))
      .filter((record) => matchesSearch(query.search, [
        record.reference,
        record.subject,
        record.requesterName,
        record.location,
        record.assignedTo,
        operationType(record),
        record.phoneMasked,
        record.emailMasked,
      ]))
      .sort((left, right) => right.submittedAt.localeCompare(left.submittedAt))
    const active = records.filter((record) => record.status !== 'archived')
    const terminal = new Set(['resolved', 'closed', 'archived'])
    return {
      items: paginate(filtered, query.page, query.pageSize),
      page: query.page,
      pageSize: query.pageSize,
      total: filtered.length,
      summary: {
        total: active.length,
        awaiting: active.filter((record) => !terminal.has(record.status)).length,
        needsResponse: active.filter((record) => record.responseStatus === 'not_started' || record.responseStatus === 'drafting').length,
        archived: records.filter((record) => record.status === 'archived').length,
      },
      typeOptions: Array.from(new Set(records.map(operationType))).sort((a, b) => a.localeCompare(b)),
      assigneeOptions: Array.from(context.names.entries()).map(([id, label]) => ({ id, label })).sort((a, b) => a.label.localeCompare(b.label)),
    }
  },

  async getOperation(kind, id) {
    const client = getSupabaseServerClient()
    const rows = await operationRows(client, kind)
    const row = rows.find((item) => item.id === id)
    if (!row) return null
    const context = await operationContext(
      client,
      kind,
      [id],
      kind === 'mentor-appointment' ? foreignIds([(row as AppointmentRow).mentor_id]) : [],
    )
    return mapOperation(row, kind, context, true)
  },

  async assignOperation(kind, id, assignee, context) {
    const client = getSupabaseServerClient()
    const current = await this.getOperation(kind, id)
    if (!current) throw new HttpError(404, 'not_found', 'This service request is no longer available.')
    const admin = unwrap<Pick<AdminProfileRow, 'user_id' | 'display_name'>>(await client.from('admin_profiles')
      .select('user_id, display_name')
      .eq('user_id', assignee)
      .eq('is_active', true)
      .maybeSingle())
    const entityType = entityTypeForKind(kind)
    await upsertMetadata(client, context, entityType, id, { assigned_to: assignee, workflow_status: current.status })
    await writeAdminAudit(client, context, {
      action: 'operations.assigned',
      entityType,
      entityId: id,
      beforeSummary: { assignedToLabel: current.assignedTo, reference: current.reference, status: current.status },
      afterSummary: { assignedToLabel: admin.display_name, reference: current.reference, status: current.status },
    })
    return this.getOperation(kind, id) as Promise<AdminOperationRecordDTO>
  },

  async setOperationResponse(kind, id, responseStatus, context) {
    const client = getSupabaseServerClient()
    const current = await this.getOperation(kind, id)
    if (!current) throw new HttpError(404, 'not_found', 'This service request is no longer available.')
    const entityType = entityTypeForKind(kind)
    const workflowStatus = responseStatus === 'sent'
      ? 'responded'
      : responseStatus === 'drafting'
        ? 'information_requested'
        : responseStatus === 'no_response_needed'
          ? 'closed'
          : current.status
    await upsertMetadata(client, context, entityType, id, { response_status: responseStatus, workflow_status: workflowStatus })
    if (workflowStatus !== current.status) {
      const { error } = await client.from(operationTable(kind))
        .update({ status: operationStatusToDatabase(workflowStatus) })
        .eq('id', id)
      if (error) failData()
    }
    await writeAdminAudit(client, context, {
      action: 'operations.response_changed',
      entityType,
      entityId: id,
      beforeSummary: { responseStatus: current.responseStatus, status: current.status, reference: current.reference },
      afterSummary: { responseStatus, status: workflowStatus, reference: current.reference },
    })
    return this.getOperation(kind, id) as Promise<AdminOperationRecordDTO>
  },

  async addOperationNote(kind, id, body, context) {
    const client = getSupabaseServerClient()
    const current = await this.getOperation(kind, id)
    if (!current) throw new HttpError(404, 'not_found', 'This service request is no longer available.')
    await addNote(client, context, entityTypeForKind(kind), id, body, 'operations.note_added')
    return this.getOperation(kind, id) as Promise<AdminOperationRecordDTO>
  },

  async updateOperationStatus(kind, id, action, context) {
    const client = getSupabaseServerClient()
    const target = operationActionTargets[action]
    if (!target) throw new HttpError(400, 'validation_failed', 'This workflow action is not valid.')
    const current = await this.getOperation(kind, id)
    if (!current) throw new HttpError(404, 'not_found', 'This service request is no longer available.')
    if (current.status === 'archived') throw new HttpError(409, 'conflict', 'Archived requests cannot be changed.')
    if (action === 'confirm_assignment' && current.assignedTo === 'Unassigned') {
      throw new HttpError(409, 'conflict', 'Assign an owner before confirming the assignment.')
    }
    const entityType = entityTypeForKind(kind)
    const { error } = await client.from(operationTable(kind))
      .update({ status: operationStatusToDatabase(target.status) })
      .eq('id', id)
    if (error) failData()
    await upsertMetadata(client, context, entityType, id, {
      workflow_status: target.status,
      ...(target.responseStatus ? { response_status: target.responseStatus } : {}),
    })
    await writeAdminAudit(client, context, {
      action: 'operations.status_changed',
      entityType,
      entityId: id,
      beforeSummary: { status: current.status, reference: current.reference },
      afterSummary: {
        status: target.status,
        reference: current.reference,
        ...(target.responseStatus ? { responseStatus: target.responseStatus } : {}),
        publicMessage: 'The workflow status was updated.',
      },
    })
    return this.getOperation(kind, id) as Promise<AdminOperationRecordDTO>
  },

  async listNotifications(query) {
    const client = getSupabaseServerClient()
    const rows = unwrapList(await client
      .from('notification_deliveries')
      .select('*')
      .order('queued_at', { ascending: false }))
    const context = await notificationContext(
      client,
      rows.map((row) => row.id),
      foreignIds(rows.map((row) => row.template_id)),
    )
    const records = rows.map((row) => mapNotification(row, context))
    const filtered = records
      .filter((record) => !query.channel || query.channel === 'all' || record.channel === query.channel)
      .filter((record) => !query.state || query.state === 'all' || record.state === query.state)
      .filter((record) => matchesDate(record.createdAt, query.dateFrom, query.dateTo))
      .filter((record) => matchesSearch(query.search, [
        record.reference,
        record.template,
        record.recipientMasked,
        record.relatedReference,
        record.state,
        record.requestId,
      ]))
    return {
      items: paginate(filtered, query.page, query.pageSize),
      page: query.page,
      pageSize: query.pageSize,
      total: filtered.length,
      summary: {
        total: records.length,
        delivered: records.filter((record) => record.state === 'delivered').length,
        needsAttention: records.filter((record) => record.state === 'failed' || record.state === 'bounced').length,
        queued: records.filter((record) => record.state === 'queued' || record.state === 'sending').length,
      },
    }
  },

  async getNotification(id) {
    const client = getSupabaseServerClient()
    const { data: row, error } = await client
      .from('notification_deliveries')
      .select('*')
      .eq('id', id)
      .maybeSingle()
    if (error || !row) return null
    const context = await notificationContext(client, [id], foreignIds([row.template_id]))
    return mapNotification(row, context, true)
  },

  async retryNotification(id, context) {
    const client = getSupabaseServerClient()
    const current = await this.getNotification(id)
    if (!current) throw new HttpError(404, 'not_found', 'This delivery record is no longer available.')
    if (current.state !== 'failed' && current.state !== 'bounced') {
      throw new HttpError(409, 'conflict', 'Only failed or bounced deliveries can be retried.')
    }
    const { error } = await client.from('notification_deliveries').update({
      status: 'queued',
      attempts: current.attempts + 1,
      failure_code: null,
      failure_message: null,
      provider_message_id: null,
      sent_at: null,
      idempotency_key: randomUUID(),
      updated_at: new Date().toISOString(),
    }).eq('id', id)
    if (error) failData()
    await writeAdminAudit(client, context, {
      action: 'notification.retried',
      entityType: 'notification_delivery',
      entityId: id,
      beforeSummary: { deliveryState: current.state, reference: current.reference },
      afterSummary: { deliveryState: 'queued', reference: current.reference, relatedKind: current.relatedKind },
    })
    return this.getNotification(id) as Promise<AdminNotificationRecordDTO>
  },

  async clearNotifications(context) {
    const client = getSupabaseServerClient()
    const { count, error: countError } = await client
      .from('notification_deliveries')
      .select('id', { count: 'exact', head: true })
    if (countError) failData()
    if (!count) return { cleared: 0 }
    const { error } = await client
      .from('notification_deliveries')
      .delete()
      .not('id', 'is', null)
    if (error) failData()
    await writeAdminAudit(client, context, {
      action: 'notification.cleared',
      entityType: 'notification_delivery',
      entityId: 'all',
      beforeSummary: { deliveryRecords: String(count) },
      afterSummary: { deliveryRecords: '0' },
    })
    return { cleared: count }
  },

  async listLogs(view, query) {
    const client = getSupabaseServerClient()
    const names = await adminNames(client)
    const auditRows = unwrapList(await client
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500))
    const trackedActions = new Set([
      'review.status_changed',
      'review.consent_recorded',
      'review.assigned',
      'operations.status_changed',
      'operations.assigned',
      'operations.response_changed',
      'notification.retried',
    ])

    if (view === 'status-history') {
      const entries: AdminStatusLogDTO[] = auditRows
        .filter((row) => trackedActions.has(row.action))
        .map((row) => {
          const before = jsonSummary(row.before_summary)
          const after = jsonSummary(row.after_summary)
          const rawTo = after.status ?? after.workflow_status ?? after.deliveryState ?? ''
          const rawFrom = before.status ?? before.workflow_status ?? before.deliveryState ?? ''
          return adminStatusLogSchema.parse({
            id: String(row.id),
            entityType: row.entity_type.replaceAll('_', ' '),
            entityReference: after.reference ?? row.entity_id ?? '—',
            entityLabel: after.reference ?? row.entity_type.replaceAll('_', ' '),
            fromStatus: operationStatusLabel(rawFrom) === rawFrom ? reviewStatusLabel(rawFrom) : operationStatusLabel(rawFrom),
            toStatus: operationStatusLabel(rawTo) === rawTo ? reviewStatusLabel(rawTo) : operationStatusLabel(rawTo),
            actor: names.get(row.actor_id ?? '') ?? 'Administrator',
            at: row.created_at,
            ...(after.publicMessage ? { note: after.publicMessage } : {}),
            requestId: row.request_id ?? shortReference(String(row.id), 'REQ'),
          })
        })
      const filtered = entries
        .filter((entry) => !query.entityType || query.entityType === 'all' || entry.entityType === query.entityType)
        .filter((entry) => !query.actor || query.actor === 'all' || entry.actor === query.actor)
        .filter((entry) => matchesDate(entry.at, query.dateFrom, query.dateTo))
        .filter((entry) => matchesSearch(query.search, [entry.entityReference, entry.entityType, entry.entityLabel, entry.actor, entry.toStatus, entry.requestId]))
      return {
        items: paginate(filtered, query.page, query.pageSize),
        page: query.page,
        pageSize: query.pageSize,
        total: filtered.length,
        entityTypes: Array.from(new Set(entries.map((entry) => entry.entityType))).sort((a, b) => a.localeCompare(b)),
        actors: Array.from(new Set(entries.map((entry) => entry.actor))).sort((a, b) => a.localeCompare(b)),
      }
    }

    const entries: AdminAuditLogDTO[] = auditRows.map((row) => {
      const before = jsonSummary(row.before_summary)
      const after = jsonSummary(row.after_summary)
      const changes = ['status', 'responseStatus', 'assignedToLabel', 'deliveryState']
        .filter((field) => before[field] && after[field] && before[field] !== after[field])
        .map((field) => ({ field: field.replaceAll('Label', '').replace(/([A-Z])/g, ' $1').toLowerCase(), from: before[field], to: after[field] }))
      return adminAuditLogSchema.parse({
        id: String(row.id),
        at: row.created_at,
        administrator: names.get(row.actor_id ?? '') ?? 'Not authenticated',
        role: row.actor_id && names.has(row.actor_id) ? 'Administrator' : 'Not authenticated',
        action: row.action.replaceAll('.', ' ').replaceAll('_', ' '),
        entityType: row.entity_type.replaceAll('_', ' '),
        entityReference: after.reference ?? row.entity_id ?? '—',
        outcome: auditOutcome(row.action),
        ipMasked: 'Not stored',
        requestId: row.request_id ?? shortReference(String(row.id), 'REQ'),
        detail: safeAuditDetail(row.action),
        changes,
      })
    })
    const filtered = entries
      .filter((entry) => !query.entityType || query.entityType === 'all' || entry.entityType === query.entityType)
      .filter((entry) => !query.actor || query.actor === 'all' || entry.administrator === query.actor)
      .filter((entry) => !query.outcome || query.outcome === 'all' || entry.outcome === query.outcome)
      .filter((entry) => matchesDate(entry.at, query.dateFrom, query.dateTo))
      .filter((entry) => matchesSearch(query.search, [entry.entityReference, entry.entityType, entry.administrator, entry.action, entry.requestId]))
    return {
      items: paginate(filtered, query.page, query.pageSize),
      page: query.page,
      pageSize: query.pageSize,
      total: filtered.length,
      entityTypes: Array.from(new Set(entries.map((entry) => entry.entityType))).sort((a, b) => a.localeCompare(b)),
      actors: Array.from(new Set(entries.map((entry) => entry.administrator))).sort((a, b) => a.localeCompare(b)),
    }
  },
}
