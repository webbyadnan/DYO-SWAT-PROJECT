import { demoAuditLog, demoNotifications, demoOperations, demoStatusHistory } from './operationsData'
import {
  canRetryNotification,
  getNotificationMeta,
  getRecordType,
  getResponseMeta,
  getStatusMeta,
  UNASSIGNED,
  type AuditLogEntry,
  type LogQuery,
  type NotificationRecord,
  type OperationActionDefinition,
  type OperationKind,
  type OperationRecord,
  type ResponseStatus,
  type StatusHistoryLogEntry,
} from './operationsTypes'

export type DemoScenario = 'normal' | 'empty' | 'permission-denied' | 'error'
export type OperationsAdapterErrorCode = 'permission_denied' | 'network_error'

let sequence = 0
let requestSequence = 0

function nextId(prefix: string): string {
  sequence += 1
  return `${prefix}-DEMO-${Date.now()}-${sequence}`
}

function makeRequestId(): string {
  requestSequence += 1
  return `REQ-DEMO-${requestSequence.toString().padStart(6, '0')}`
}

export class OperationsAdapterError extends Error {
  readonly code: OperationsAdapterErrorCode
  readonly requestId: string

  constructor(code: OperationsAdapterErrorCode, message: string, requestId = makeRequestId()) {
    super(message)
    this.name = 'OperationsAdapterError'
    this.code = code
    this.requestId = requestId
  }
}

let scenario: DemoScenario = 'normal'
let store: OperationRecord[] = structuredClone(demoOperations)
let notificationStore: NotificationRecord[] = structuredClone(demoNotifications)
let historyStore: StatusHistoryLogEntry[] = structuredClone(demoStatusHistory)
let auditStore: AuditLogEntry[] = structuredClone(demoAuditLog)

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds)
  })
}

async function simulateLoad(): Promise<boolean> {
  await delay(320)

  if (scenario === 'permission-denied') {
    throw new OperationsAdapterError(
      'permission_denied',
      'This account is not an active administrator. The server refused the request. No data was read.',
    )
  }

  if (scenario === 'error') {
    throw new OperationsAdapterError(
      'network_error',
      'The operations records could not be loaded. No data was changed.',
    )
  }

  return scenario !== 'empty'
}

async function simulateMutation(): Promise<void> {
  await delay(280)

  if (scenario === 'permission-denied') {
    throw new OperationsAdapterError(
      'permission_denied',
      'This account is not an active administrator. The change was refused and nothing was stored.',
    )
  }

  if (scenario === 'error') {
    throw new OperationsAdapterError(
      'network_error',
      'The change could not be saved. Nothing was stored.',
    )
  }
}

export interface AdapterErrorDescription {
  message: string
  code: OperationsAdapterErrorCode | null
  requestId: string | null
}

export function describeAdapterError(error: unknown, fallback: string): AdapterErrorDescription {
  if (error instanceof OperationsAdapterError) {
    return { message: error.message, code: error.code, requestId: error.requestId }
  }

  return { message: fallback, code: null, requestId: null }
}

export function getDemoScenario(): DemoScenario {
  return scenario
}

export function setDemoScenario(next: DemoScenario): void {
  scenario = next
}

function matchesDate(at: string, from: string, to: string): boolean {
  const day = at.slice(0, 10)
  return (!from || day >= from) && (!to || day <= to)
}

function appendStatusLog(
  record: OperationRecord,
  fromStatus: string,
  toStatus: string,
  actor: string,
  note?: string,
): void {
  historyStore.unshift({
    id: nextId('SH'),
    entityType: record.kind.replaceAll('-', ' '),
    entityReference: record.reference,
    entityLabel: record.subject,
    fromStatus,
    toStatus,
    actor,
    at: new Date().toISOString(),
    ...(note ? { note } : {}),
    requestId: makeRequestId(),
  })
}

function appendAudit(input: {
  action: string
  entityType: string
  entityReference: string
  detail: string
  changes: Array<{ field: string; from: string; to: string }>
}): void {
  auditStore.unshift({
    id: nextId('AUD'),
    at: new Date().toISOString(),
    administrator: 'Demo administrator',
    role: 'Administrator',
    action: input.action,
    entityType: input.entityType,
    entityReference: input.entityReference,
    outcome: 'success',
    ipMasked: '10.0.•••.14',
    requestId: makeRequestId(),
    detail: input.detail,
    changes: input.changes,
  })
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
}

export interface OperationSummary {
  total: number
  awaiting: number
  needsResponse: number
  archived: number
}

const terminalStatuses = ['resolved', 'closed', 'archived']

export function getOperationSummary(kind: OperationKind): OperationSummary {
  const active = store.filter((record) => record.kind === kind && record.status !== 'archived')

  return {
    total: active.length,
    awaiting: active.filter((record) => !terminalStatuses.includes(record.status)).length,
    needsResponse: active.filter(
      (record) => record.responseStatus === 'not_started' || record.responseStatus === 'drafting',
    ).length,
    archived: store.filter((record) => record.kind === kind && record.status === 'archived').length,
  }
}

export function getOperationTypeOptions(kind: OperationKind): string[] {
  const types = store.filter((record) => record.kind === kind).map((record) => getRecordType(record))
  return Array.from(new Set(types)).sort((left, right) => left.localeCompare(right))
}

export function getAssigneeOptions(kind: OperationKind): string[] {
  const names = store
    .filter((record) => record.kind === kind && record.assignedTo !== UNASSIGNED)
    .map((record) => record.assignedTo)

  return Array.from(new Set(names)).sort((left, right) => left.localeCompare(right))
}

export async function listOperations(query: OperationListQuery): Promise<OperationRecord[]> {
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
    .filter(
      (record) =>
        !query.responseStatus ||
        query.responseStatus === 'all' ||
        record.responseStatus === query.responseStatus,
    )
    .filter((record) => !query.type || query.type === 'all' || getRecordType(record) === query.type)
    .filter((record) => !query.assignee || query.assignee === 'all' || record.assignedTo === query.assignee)
    .filter(
      (record) =>
        query.includeArchived || query.status === 'archived' || record.status !== 'archived',
    )
    .filter((record) => matchesDate(record.submittedAt, from, to))
    .filter((record) => {
      if (!search) {
        return true
      }

      return [
        record.reference,
        record.subject,
        record.requesterName,
        record.location,
        record.assignedTo,
        getRecordType(record),
        record.phoneMasked,
        record.emailMasked,
      ]
        .join(' ')
        .toLowerCase()
        .includes(search)
    })
    .sort((left, right) => right.submittedAt.localeCompare(left.submittedAt))
    .map((record) => structuredClone(record))
}

export async function getOperation(kind: OperationKind, id: string): Promise<OperationRecord | null> {
  const hasData = await simulateLoad()

  if (!hasData) {
    return null
  }

  const found = store.find((record) => record.kind === kind && record.id === id)
  return found ? structuredClone(found) : null
}

function findRecord(id: string): OperationRecord {
  const index = store.findIndex((record) => record.id === id)

  if (index < 0) {
    throw new OperationsAdapterError('network_error', 'This record is no longer available.')
  }

  return store[index]
}

function replaceRecord(record: OperationRecord): void {
  const index = store.findIndex((item) => item.id === record.id)

  if (index < 0) {
    throw new OperationsAdapterError('network_error', 'This record is no longer available.')
  }

  store[index] = record
}

export async function assignOperation(recordId: string, assignee: string): Promise<OperationRecord> {
  await simulateMutation()

  const trimmed = assignee.trim()

  if (!trimmed || trimmed === UNASSIGNED) {
    throw new OperationsAdapterError('network_error', 'Choose an administrator before assigning this request.')
  }

  const current = findRecord(recordId)
  const previous = current.assignedTo
  const next: OperationRecord = {
    ...current,
    assignedTo: trimmed,
    history: [
      ...current.history,
      {
        id: nextId('history'),
        status: current.status,
        label: `Assigned to ${trimmed}`,
        actor: 'Demo administrator',
        at: new Date().toISOString(),
      },
    ],
  }

  replaceRecord(next)
  appendStatusLog(next, previous, trimmed, 'Demo administrator', 'Assignment updated in the demo workspace.')
  appendAudit({
    action: 'Assignment changed',
    entityType: current.kind.replaceAll('-', ' '),
    entityReference: current.reference,
    detail: 'An owner was assigned to this request.',
    changes: [{ field: 'assigned to', from: previous, to: trimmed }],
  })

  return structuredClone(next)
}

export async function addOperationNote(recordId: string, body: string): Promise<OperationRecord> {
  await simulateMutation()

  const trimmed = body.trim()

  if (!trimmed) {
    throw new OperationsAdapterError('network_error', 'Write a note before saving.')
  }

  const current = findRecord(recordId)
  const next: OperationRecord = {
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

  replaceRecord(next)
  appendAudit({
    action: 'Internal note added',
    entityType: current.kind.replaceAll('-', ' '),
    entityReference: current.reference,
    detail: 'An internal note was saved. Note text is not duplicated in the audit log.',
    changes: [],
  })

  return structuredClone(next)
}

export async function setResponseStatus(
  recordId: string,
  responseStatus: ResponseStatus,
): Promise<OperationRecord> {
  await simulateMutation()

  const current = findRecord(recordId)

  if (current.responseStatus === responseStatus) {
    return structuredClone(current)
  }

  const meta = getResponseMeta(responseStatus)
  const next: OperationRecord = {
    ...current,
    responseStatus,
    history: [
      ...current.history,
      {
        id: nextId('history'),
        status: current.status,
        label: `Response: ${meta.label}`,
        actor: 'Demo administrator',
        at: new Date().toISOString(),
      },
    ],
  }

  replaceRecord(next)
  appendStatusLog(next, getResponseMeta(current.responseStatus).label, meta.label, 'Demo administrator')
  appendAudit({
    action: 'Response state changed',
    entityType: current.kind.replaceAll('-', ' '),
    entityReference: current.reference,
    detail: 'The response state was updated by an administrator.',
    changes: [{ field: 'response state', from: getResponseMeta(current.responseStatus).label, to: meta.label }],
  })

  return structuredClone(next)
}

export async function applyOperationAction(
  recordId: string,
  action: OperationActionDefinition,
): Promise<OperationRecord> {
  await simulateMutation()

  const current = findRecord(recordId)

  if (current.status === 'archived') {
    throw new OperationsAdapterError('network_error', 'Archived records cannot be changed.')
  }

  if (action.id === 'confirm_assignment' && current.assignedTo === UNASSIGNED) {
    throw new OperationsAdapterError('network_error', 'Assign an owner before confirming the assignment.')
  }

  const statusMeta = getStatusMeta(action.targetStatus)
  const next: OperationRecord = {
    ...current,
    status: action.targetStatus,
    responseStatus: action.setsResponseStatus ?? current.responseStatus,
    history: [
      ...current.history,
      {
        id: nextId('history'),
        status: action.targetStatus,
        label: statusMeta.label,
        actor: 'Demo administrator',
        at: new Date().toISOString(),
      },
    ],
  }

  replaceRecord(next)
  appendStatusLog(next, getStatusMeta(current.status).label, statusMeta.label, 'Demo administrator')
  appendAudit({
    action: action.id === 'archive' ? 'Record archived' : 'Status changed',
    entityType: current.kind.replaceAll('-', ' '),
    entityReference: current.reference,
    detail: 'A workflow action was applied in the demo workspace.',
    changes: [{ field: 'status', from: getStatusMeta(current.status).label, to: statusMeta.label }],
  })

  return structuredClone(next)
}

export interface NotificationListQuery {
  search?: string
  channel?: string
  state?: string
  dateFrom?: string
  dateTo?: string
}

export interface NotificationSummary {
  total: number
  delivered: number
  needsAttention: number
  queued: number
}

export function getNotificationSummary(): NotificationSummary {
  return {
    total: notificationStore.length,
    delivered: notificationStore.filter((record) => record.state === 'delivered').length,
    needsAttention: notificationStore.filter(
      (record) => record.state === 'failed' || record.state === 'bounced',
    ).length,
    queued: notificationStore.filter(
      (record) => record.state === 'queued' || record.state === 'sending',
    ).length,
  }
}

export async function listNotifications(query: NotificationListQuery): Promise<NotificationRecord[]> {
  const hasData = await simulateLoad()

  if (!hasData) {
    return []
  }

  const search = (query.search ?? '').trim().toLowerCase()
  const from = query.dateFrom ?? ''
  const to = query.dateTo ?? ''

  return notificationStore
    .filter((record) => !query.channel || query.channel === 'all' || record.channel === query.channel)
    .filter((record) => !query.state || query.state === 'all' || record.state === query.state)
    .filter((record) => matchesDate(record.createdAt, from, to))
    .filter((record) => {
      if (!search) {
        return true
      }

      return [
        record.reference,
        record.channel,
        record.template,
        record.recipientMasked,
        record.relatedReference,
        record.state,
        record.requestId,
      ]
        .join(' ')
        .toLowerCase()
        .includes(search)
    })
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    .map((record) => structuredClone(record))
}

export async function getNotification(id: string): Promise<NotificationRecord | null> {
  const hasData = await simulateLoad()

  if (!hasData) {
    return null
  }

  const found = notificationStore.find((record) => record.id === id)
  return found ? structuredClone(found) : null
}

export async function retryNotification(recordId: string): Promise<NotificationRecord> {
  await simulateMutation()

  const index = notificationStore.findIndex((record) => record.id === recordId)

  if (index < 0) {
    throw new OperationsAdapterError('network_error', 'This delivery record is no longer available.')
  }

  const current = notificationStore[index]

  if (!canRetryNotification(current)) {
    throw new OperationsAdapterError(
      'network_error',
      'This delivery state cannot be retried. Only failed or bounced messages can be queued again.',
    )
  }

  const requestId = makeRequestId()
  const next: NotificationRecord = {
    ...current,
    state: 'queued',
    attempts: current.attempts + 1,
    failureCode: undefined,
    failureReason: undefined,
    deliveredAt: undefined,
    requestId,
    history: [
      ...current.history,
      {
        id: nextId('attempt'),
        at: new Date().toISOString(),
        state: 'queued',
        detail: 'Retry confirmed by an administrator and queued for simulated delivery.',
        requestId,
      },
    ],
  }

  notificationStore[index] = next
  appendAudit({
    action: 'Notification retry queued',
    entityType: 'notification',
    entityReference: current.reference,
    detail: 'Retry was confirmed by an administrator and queued for simulated delivery.',
    changes: [
      { field: 'delivery state', from: getNotificationMeta(current.state).label, to: 'Queued' },
    ],
  })

  return structuredClone(next)
}

export async function listStatusHistory(query: LogQuery): Promise<StatusHistoryLogEntry[]> {
  const hasData = await simulateLoad()

  if (!hasData) {
    return []
  }

  const search = (query.search ?? '').trim().toLowerCase()

  return historyStore
    .filter((entry) => !query.entityType || query.entityType === 'all' || entry.entityType === query.entityType)
    .filter((entry) => !query.actor || query.actor === 'all' || entry.actor === query.actor)
    .filter((entry) => matchesDate(entry.at, query.dateFrom ?? '', query.dateTo ?? ''))
    .filter((entry) => {
      if (!search) {
        return true
      }

      return [entry.entityReference, entry.entityType, entry.entityLabel, entry.actor, entry.toStatus, entry.requestId]
        .join(' ')
        .toLowerCase()
        .includes(search)
    })
    .sort((left, right) => right.at.localeCompare(left.at))
    .map((entry) => structuredClone(entry))
}

export async function listAuditLog(query: LogQuery): Promise<AuditLogEntry[]> {
  const hasData = await simulateLoad()

  if (!hasData) {
    return []
  }

  const search = (query.search ?? '').trim().toLowerCase()

  return auditStore
    .filter((entry) => !query.entityType || query.entityType === 'all' || entry.entityType === query.entityType)
    .filter((entry) => !query.actor || query.actor === 'all' || entry.administrator === query.actor)
    .filter((entry) => !query.outcome || query.outcome === 'all' || entry.outcome === query.outcome)
    .filter((entry) => matchesDate(entry.at, query.dateFrom ?? '', query.dateTo ?? ''))
    .filter((entry) => {
      if (!search) {
        return true
      }

      return [entry.entityReference, entry.entityType, entry.administrator, entry.action, entry.requestId]
        .join(' ')
        .toLowerCase()
        .includes(search)
    })
    .sort((left, right) => right.at.localeCompare(left.at))
    .map((entry) => structuredClone(entry))
}

export function getLogEntityTypes(view: LogQuery['view']): string[] {
  const values = view === 'audit-log'
    ? auditStore.map((entry) => entry.entityType)
    : historyStore.map((entry) => entry.entityType)

  return Array.from(new Set(values)).sort((left, right) => left.localeCompare(right))
}

export function getLogActors(view: LogQuery['view']): string[] {
  const values = view === 'audit-log'
    ? auditStore.map((entry) => entry.administrator)
    : historyStore.map((entry) => entry.actor)

  return Array.from(new Set(values)).sort((left, right) => left.localeCompare(right))
}
