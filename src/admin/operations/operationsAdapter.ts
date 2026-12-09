import {
  adminAuditLogSchema,
  adminLogListDataSchema,
  adminNotificationClearResultSchema,
  adminNotificationListDataSchema,
  adminNotificationRecordSchema,
  adminOperationListDataSchema,
  adminOperationRecordSchema,
  adminStatusLogSchema,
  type AdminAuditLogDTO,
  type AdminNotificationRecordDTO,
  type AdminOperationRecordDTO,
  type AdminStatusLogDTO,
} from '../../../shared/adminApi'
import {
  AdminApiError,
  adminQuery,
  requestAdminApi,
  type AdminApiErrorCode,
} from '../../lib/adminApiClient'
import type {
  AuditLogEntry,
  InternalNote,
  LogQuery,
  NotificationAttempt,
  NotificationRecord,
  OperationActionDefinition,
  OperationHistoryEntry,
  OperationKind,
  OperationRecord,
  OperationStatus,
  ResponseStatus,
  StatusHistoryLogEntry,
} from './operationsTypes'

export type OperationsAdapterErrorCode = AdminApiErrorCode

export class OperationsAdapterError extends Error {
  readonly code: OperationsAdapterErrorCode
  readonly requestId: string | null

  constructor(code: OperationsAdapterErrorCode, message: string, requestId: string | null = null) {
    super(message)
    this.name = 'OperationsAdapterError'
    this.code = code
    this.requestId = requestId
  }
}

export interface AdapterErrorDescription {
  message: string
  code: OperationsAdapterErrorCode | null
  requestId: string | null
}

export function describeAdapterError(error: unknown, fallback: string): AdapterErrorDescription {
  if (error instanceof OperationsAdapterError || error instanceof AdminApiError) {
    return { message: error.message, code: error.code, requestId: error.requestId }
  }
  return { message: fallback, code: null, requestId: null }
}

export interface OperationListQuery {
  kind: OperationKind
  search?: string
  status?: string
  responseStatus?: string
  type?: string
  assignee?: string
  dateFrom?: string
  dateTo?: string
  includeArchived?: boolean
  page?: number
  pageSize?: number
}

export interface OperationSummary {
  total: number
  awaiting: number
  needsResponse: number
  archived: number
}

export interface OperationListResult {
  items: OperationRecord[]
  page: number
  pageSize: number
  total: number
  summary: OperationSummary
  typeOptions: string[]
  assigneeOptions: Array<{ id: string; label: string }>
}

export interface NotificationListQuery {
  search?: string
  channel?: string
  state?: string
  dateFrom?: string
  dateTo?: string
  page?: number
  pageSize?: number
}

export interface NotificationSummary {
  total: number
  delivered: number
  needsAttention: number
  queued: number
}

export interface NotificationListResult {
  items: NotificationRecord[]
  page: number
  pageSize: number
  total: number
  summary: NotificationSummary
}

export interface LogListResult<T> {
  items: T[]
  page: number
  pageSize: number
  total: number
  entityTypes: string[]
  actors: string[]
}

type AdminLogListQuery = LogQuery & { page?: number; pageSize?: number }

export const OPERATIONS_PAGE_SIZE = 25

function apiFilter(value: string | undefined): string | undefined {
  return !value || value === 'all' ? undefined : value
}

async function guarded<T>(task: () => Promise<T>, fallback: string): Promise<T> {
  try {
    return await task()
  } catch (error) {
    if (error instanceof OperationsAdapterError) throw error
    if (error instanceof AdminApiError) {
      throw new OperationsAdapterError(error.code, error.message, error.requestId)
    }
    throw new OperationsAdapterError('network_error', fallback)
  }
}

function mapNotes(notes: AdminOperationRecordDTO['notes']): InternalNote[] {
  return notes.map((item) => ({
    id: item.id,
    author: item.author,
    body: item.body,
    createdAt: item.createdAt,
  }))
}

function mapHistory(entries: AdminOperationRecordDTO['history']): OperationHistoryEntry[] {
  return entries.map((item) => ({
    id: item.id,
    status: item.status as OperationStatus,
    label: item.label,
    actor: item.actor,
    at: item.at,
    ...(item.note ? { note: item.note } : {}),
  }))
}

function mapOperationRecord(record: AdminOperationRecordDTO): OperationRecord {
  const base = {
    id: record.id,
    reference: record.reference,
    subject: record.subject,
    requesterName: record.requesterName,
    requesterInitials: record.requesterInitials,
    phoneMasked: record.phoneMasked,
    emailMasked: record.emailMasked,
    ...(record.phone ? { phone: record.phone } : {}),
    ...(record.email ? { email: record.email } : {}),
    location: record.location,
    submittedAt: record.submittedAt,
    assignedTo: record.assignedTo || 'Unassigned',
    status: record.status as OperationStatus,
    responseStatus: record.responseStatus,
    priority: record.priority,
    channel: record.channel,
    notes: mapNotes(record.notes),
    history: mapHistory(record.history),
  }

  if (record.kind === 'mentor-appointment') {
    return {
      ...base,
      kind: 'mentor-appointment',
      mentorName: record.mentor?.mentorName ?? 'Not assigned',
      appointmentAt: record.mentor?.appointmentAt ?? record.submittedAt,
      durationLabel: record.mentor?.durationLabel ?? 'Not specified',
      mode: record.mentor?.mode ?? 'in_person',
      purpose: record.mentor?.purpose ?? 'No purpose was submitted.',
    }
  }

  if (record.kind === 'facility-request') {
    return {
      ...base,
      kind: 'facility-request',
      facilityName: record.facility?.facilityName ?? 'Not specified',
      facilityType: record.facility?.facilityType ?? 'Not specified',
      requestType: record.facility?.requestType ?? 'Not specified',
      preferredAt: record.facility?.preferredAt ?? record.submittedAt,
      expectedAttendees: record.facility?.expectedAttendees ?? 0,
      purpose: record.facility?.purpose ?? 'No purpose was submitted.',
    }
  }

  if (record.kind === 'contact-message') {
    return {
      ...base,
      kind: 'contact-message',
      topic: record.contact?.topic ?? 'Not specified',
      message: record.contact?.message ?? 'No message was submitted.',
    }
  }

  if (record.kind === 'feedback') {
    return {
      ...base,
      kind: 'feedback',
      feedbackType: record.feedback?.feedbackType ?? 'suggestion',
      serviceArea: record.feedback?.serviceArea ?? 'Not specified',
      message: record.feedback?.message ?? 'No feedback was submitted.',
    }
  }

  return {
    ...base,
    kind: 'partnership',
    organizationName: record.partnership?.organizationName ?? 'Not specified',
    contactPerson: record.partnership?.contactPerson ?? 'Not specified',
    partnershipType: record.partnership?.partnershipType ?? 'Not specified',
    proposal: record.partnership?.proposal ?? 'No proposal was submitted.',
  }
}

function mapAttempts(attempts: AdminNotificationRecordDTO['history']): NotificationAttempt[] {
  return attempts.map((item) => ({
    id: item.id,
    at: item.at,
    state: item.state,
    detail: item.detail,
    requestId: item.requestId,
  }))
}

function mapNotification(record: AdminNotificationRecordDTO): NotificationRecord {
  return {
    id: record.id,
    reference: record.reference,
    channel: record.channel,
    template: record.template,
    recipientMasked: record.recipientMasked,
    ...(record.recipientAddress ? { recipientAddress: record.recipientAddress } : {}),
    relatedReference: record.relatedReference,
    relatedKind: record.relatedKind,
    state: record.state,
    provider: record.provider,
    attempts: record.attempts,
    ...(record.failureCode ? { failureCode: record.failureCode } : {}),
    ...(record.failureReason ? { failureReason: record.failureReason } : {}),
    createdAt: record.createdAt,
    ...(record.deliveredAt ? { deliveredAt: record.deliveredAt } : {}),
    requestId: record.requestId,
    history: mapAttempts(record.history),
  }
}

function mapStatusLog(entry: AdminStatusLogDTO): StatusHistoryLogEntry {
  return {
    id: entry.id,
    entityType: entry.entityType,
    entityReference: entry.entityReference,
    entityLabel: entry.entityLabel,
    fromStatus: entry.fromStatus,
    toStatus: entry.toStatus,
    actor: entry.actor,
    at: entry.at,
    ...(entry.note ? { note: entry.note } : {}),
    requestId: entry.requestId,
  }
}

function mapAuditLog(entry: AdminAuditLogDTO): AuditLogEntry {
  return {
    id: entry.id,
    at: entry.at,
    administrator: entry.administrator,
    role: entry.role,
    action: entry.action,
    entityType: entry.entityType,
    entityReference: entry.entityReference,
    outcome: entry.outcome,
    ipMasked: entry.ipMasked,
    requestId: entry.requestId,
    detail: entry.detail,
    changes: entry.changes.map((change) => ({ ...change })),
  }
}

/** Loads a protected, paginated operations queue from the internal API. */
export async function listOperations(query: OperationListQuery): Promise<OperationListResult> {
  const data = await guarded(
    () => requestAdminApi(
      `/operations/${query.kind}${adminQuery({
        page: query.page ?? 1,
        pageSize: query.pageSize ?? OPERATIONS_PAGE_SIZE,
        search: apiFilter(query.search?.trim()),
        status: apiFilter(query.status),
        responseStatus: apiFilter(query.responseStatus),
        type: apiFilter(query.type),
        assignee: apiFilter(query.assignee),
        dateFrom: apiFilter(query.dateFrom),
        dateTo: apiFilter(query.dateTo),
        includeArchived: query.includeArchived || undefined,
      })}`,
      adminOperationListDataSchema,
    ),
    'The service requests could not be loaded. No data was changed.',
  )

  return { ...data, items: data.items.map(mapOperationRecord) }
}

export async function getOperation(
  kind: OperationKind,
  id: string,
): Promise<OperationRecord | null> {
  const record = await guarded(
    () => requestAdminApi(
      `/operations/${kind}/${encodeURIComponent(id)}`,
      adminOperationRecordSchema.nullable(),
    ),
    'This service request could not be loaded. No data was changed.',
  )
  return record ? mapOperationRecord(record) : null
}

export async function listOperationAssigneeOptions(
  kind: OperationKind,
): Promise<Array<{ id: string; label: string }>> {
  const data = await listOperations({ kind, page: 1, pageSize: 1 })
  return data.assigneeOptions
}

export async function assignOperation(
  kind: OperationKind,
  recordId: string,
  assignee: string,
): Promise<OperationRecord> {
  const record = await guarded(
    () => requestAdminApi(
      `/operations/${kind}/${encodeURIComponent(recordId)}/assign`,
      adminOperationRecordSchema,
      { method: 'POST', body: { assignee } },
    ),
    'The assignment could not be saved. No data was changed.',
  )
  return mapOperationRecord(record)
}

export async function setOperationResponse(
  kind: OperationKind,
  recordId: string,
  responseStatus: ResponseStatus,
): Promise<OperationRecord> {
  const record = await guarded(
    () => requestAdminApi(
      `/operations/${kind}/${encodeURIComponent(recordId)}/response`,
      adminOperationRecordSchema,
      { method: 'POST', body: { responseStatus } },
    ),
    'The response state could not be saved. No data was changed.',
  )
  return mapOperationRecord(record)
}

export async function addOperationNote(
  kind: OperationKind,
  recordId: string,
  body: string,
): Promise<OperationRecord> {
  const record = await guarded(
    () => requestAdminApi(
      `/operations/${kind}/${encodeURIComponent(recordId)}/notes`,
      adminOperationRecordSchema,
      { method: 'POST', body: { body } },
    ),
    'The internal note could not be saved. No data was changed.',
  )
  return mapOperationRecord(record)
}

export async function applyOperationAction(
  kind: OperationKind,
  recordId: string,
  action: OperationActionDefinition | string,
): Promise<OperationRecord> {
  const actionId = typeof action === 'string' ? action : action.id
  const record = await guarded(
    () => requestAdminApi(
      `/operations/${kind}/${encodeURIComponent(recordId)}/actions`,
      adminOperationRecordSchema,
      { method: 'POST', body: { action: actionId } },
    ),
    'The status change could not be saved. No data was changed.',
  )
  return mapOperationRecord(record)
}

export async function listNotifications(
  query: NotificationListQuery,
): Promise<NotificationListResult> {
  const data = await guarded(
    () => requestAdminApi(
      `/notifications${adminQuery({
        page: query.page ?? 1,
        pageSize: query.pageSize ?? OPERATIONS_PAGE_SIZE,
        search: apiFilter(query.search?.trim()),
        channel: apiFilter(query.channel),
        state: apiFilter(query.state),
        dateFrom: apiFilter(query.dateFrom),
        dateTo: apiFilter(query.dateTo),
      })}`,
      adminNotificationListDataSchema,
    ),
    'The delivery records could not be loaded. No data was changed.',
  )

  return { ...data, items: data.items.map(mapNotification) }
}

export async function getNotification(id: string): Promise<NotificationRecord | null> {
  const record = await guarded(
    () => requestAdminApi(
      `/notifications/${encodeURIComponent(id)}`,
      adminNotificationRecordSchema.nullable(),
    ),
    'This delivery record could not be loaded. No data was changed.',
  )
  return record ? mapNotification(record) : null
}

export async function retryNotification(id: string): Promise<NotificationRecord> {
  const record = await guarded(
    () => requestAdminApi(
      `/notifications/${encodeURIComponent(id)}/retry`,
      adminNotificationRecordSchema,
      { method: 'POST' },
    ),
    'The retry could not be queued. No data was changed.',
  )
  return mapNotification(record)
}

export async function clearNotifications(): Promise<number> {
  const result = await guarded(
    () => requestAdminApi(
      '/notifications',
      adminNotificationClearResultSchema,
      { method: 'DELETE' },
    ),
    'The notification log could not be cleared. No data was changed.',
  )
  return result.cleared
}

async function listLogs<T>(
  view: LogQuery['view'],
  query: AdminLogListQuery,
  filter: (item: unknown) => boolean,
  map: (item: never) => T,
  fallback: string,
): Promise<LogListResult<T>> {
  const data = await guarded(
    () => requestAdminApi(
      `/logs/${view}${adminQuery({
        page: query.page ?? 1,
        pageSize: query.pageSize ?? OPERATIONS_PAGE_SIZE,
        search: apiFilter(query.search?.trim()),
        entityType: apiFilter(query.entityType),
        actor: apiFilter(query.actor),
        outcome: apiFilter(query.outcome),
        dateFrom: apiFilter(query.dateFrom),
        dateTo: apiFilter(query.dateTo),
      })}`,
      adminLogListDataSchema,
    ),
    fallback,
  )

  return {
    page: data.page,
    pageSize: data.pageSize,
    total: data.total,
    entityTypes: data.entityTypes,
    actors: data.actors,
    items: data.items.filter(filter).map((item) => map(item as never)),
  }
}

export async function listStatusHistory(
  query: LogQuery,
): Promise<LogListResult<StatusHistoryLogEntry>> {
  return listLogs(
    'status-history',
    query,
    (item) => Boolean(item && typeof item === 'object' && 'toStatus' in item),
    (item) => mapStatusLog(adminStatusLogSchema.parse(item)),
    'The status history could not be loaded. No data was changed.',
  )
}

export async function listAuditLog(query: LogQuery): Promise<LogListResult<AuditLogEntry>> {
  return listLogs(
    'audit-log',
    query,
    (item) => Boolean(item && typeof item === 'object' && 'action' in item),
    (item) => mapAuditLog(adminAuditLogSchema.parse(item)),
    'The audit log could not be loaded. No data was changed.',
  )
}
