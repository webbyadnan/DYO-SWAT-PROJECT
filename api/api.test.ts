import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import test from 'node:test'
import type { Server } from 'node:http'
import { createApiApp } from './index.js'
import type { AdminDataGateway, AdminListQuery, AdminLogQuery, AdminRequestContext } from './_lib/adminData.js'
import { createRequireActiveAdmin, type AdminAuthGateway } from './_lib/auth.js'
import { createAuditWriter } from './_lib/audit.js'
import type {
  AdminAuditLogDTO,
  AdminDocumentUrlDTO,
  AdminNotificationListData,
  AdminNotificationRecordDTO,
  AdminOperationListData,
  AdminOperationRecordDTO,
  AdminReviewListData,
  AdminReviewRecordDTO,
  AdminStatusLogDTO,
} from '../shared/adminApi.js'

interface ErrorResponseBody {
  error: { code: string; message: string }
  meta: { requestId: string }
}

interface SessionResponseBody {
  data: { userId: string; email: string | null; displayName: string; role: 'admin' }
  meta: { requestId: string }
}

interface ApiResponseBody<T> {
  data: T
  meta: { requestId: string }
}

const requestIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

async function closeServer(server: Server): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve())
  })
}

async function requestApi(
  gateway: AdminAuthGateway,
  path: string,
  init?: RequestInit,
  dataGateway?: AdminDataGateway,
): Promise<Response> {
  const app = createApiApp({
    internalAuthorization: createRequireActiveAdmin(gateway),
    ...(dataGateway ? { adminData: dataGateway } : {}),
  })
  const server = await new Promise<Server>((resolve) => {
    const listeningServer = app.listen(0, '127.0.0.1', () => resolve(listeningServer))
  })

  try {
    const address = server.address() as AddressInfo
    return await fetch(`http://127.0.0.1:${address.port}${path}`, init)
  } finally {
    await closeServer(server)
  }
}

async function readError(response: Response): Promise<ErrorResponseBody> {
  const body: unknown = await response.json()
  assert.ok(body && typeof body === 'object' && 'error' in body && 'meta' in body)
  return body as ErrorResponseBody
}

const unusedGateway: AdminAuthGateway = {
  async verifyUser() { throw new Error('verifyUser should not be called') },
  async findActiveAdmin() { throw new Error('findActiveAdmin should not be called') },
}

test('health endpoint returns a request ID without authentication', async () => {
  const response = await requestApi(unusedGateway, '/api/health')
  const body = await response.json() as { data: { status: string }; meta: { requestId: string } }
  assert.equal(response.status, 200)
  assert.equal(body.data.status, 'ok')
  assert.match(body.meta.requestId, requestIdPattern)
  assert.equal(response.headers.get('x-request-id'), body.meta.requestId)
})

test('missing bearer token is concealed as not found', async () => {
  const response = await requestApi(unusedGateway, '/api/internal/session')
  const body = await readError(response)
  assert.equal(response.status, 404)
  assert.equal(body.error.code, 'not_found')
  assert.match(body.meta.requestId, requestIdPattern)
})

test('invalid bearer token is concealed as not found', async () => {
  let profileLookupCalled = false
  const gateway: AdminAuthGateway = {
    async verifyUser() { return null },
    async findActiveAdmin() { profileLookupCalled = true; return null },
  }
  const response = await requestApi(gateway, '/api/internal/session', {
    headers: { authorization: 'Bearer invalid-token' },
  })
  assert.equal(response.status, 404)
  assert.equal(profileLookupCalled, false)
})

test('valid user without an active admin profile is concealed as not found', async () => {
  const gateway: AdminAuthGateway = {
    async verifyUser() { return { userId: '11111111-1111-4111-8111-111111111111', email: 'admin@example.invalid' } },
    async findActiveAdmin() { return null },
  }
  const response = await requestApi(gateway, '/api/internal/session', {
    headers: { authorization: 'Bearer valid-user-token' },
  })
  assert.equal(response.status, 404)
})

test('active administrator receives a non-cacheable session response', async () => {
  const gateway: AdminAuthGateway = {
    async verifyUser() { return { userId: '22222222-2222-4222-8222-222222222222', email: 'admin@example.invalid' } },
    async findActiveAdmin(userId) { return { userId, displayName: 'Test Administrator', role: 'admin' } },
  }
  const response = await requestApi(gateway, '/api/internal/session', {
    headers: { authorization: 'Bearer verified-admin-token' },
  })
  const body = await response.json() as SessionResponseBody
  assert.equal(response.status, 200)
  assert.equal(body.data.displayName, 'Test Administrator')
  assert.equal(body.data.role, 'admin')
  assert.match(body.meta.requestId, requestIdPattern)
  assert.equal(response.headers.get('cache-control'), 'no-store, private')
  assert.equal(response.headers.get('vary'), 'Authorization')
})

test('administrator lookup failures become normalized internal errors', async () => {
  const gateway: AdminAuthGateway = {
    async verifyUser() { return { userId: '33333333-3333-4333-8333-333333333333', email: null } },
    async findActiveAdmin() { throw new Error('database unavailable') },
  }
  const response = await requestApi(gateway, '/api/internal/session', {
    headers: { authorization: 'Bearer verified-user-token' },
  })
  const body = await readError(response)
  assert.equal(response.status, 500)
  assert.equal(body.error.code, 'internal_error')
  assert.equal(body.error.message, 'An unexpected server error occurred.')
  assert.match(body.meta.requestId, requestIdPattern)
})

test('malformed JSON receives a normalized validation response', async () => {
  const response = await requestApi(unusedGateway, '/api/health', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{invalid',
  })
  const body = await readError(response)
  assert.equal(response.status, 400)
  assert.equal(body.error.code, 'invalid_json')
  assert.match(body.meta.requestId, requestIdPattern)
})

test('audit writer fails closed without exposing provider details', async () => {
  const writeAudit = createAuditWriter(async () => ({ error: { code: 'database_failure' } }))
  await assert.rejects(
    writeAudit('44444444-4444-4444-8444-444444444444', {
      action: 'content.publish',
      entityType: 'news_post',
      entityId: 'demo-record',
    }),
    /Audit log write failed: database_failure/,
  )
})

const adminUserId = '22222222-2222-4222-8222-222222222222'
const adminHeaders = { authorization: 'Bearer admin-token' }

const activeAdminAuthGateway: AdminAuthGateway = {
  async verifyUser(accessToken) {
    assert.equal(accessToken, 'admin-token')
    return { userId: adminUserId, email: 'admin@example.invalid' }
  },
  async findActiveAdmin(userId) {
    assert.equal(userId, adminUserId)
    return { userId, displayName: 'Test Administrator', role: 'admin' }
  },
}

function createDataGateway(overrides: Partial<AdminDataGateway> = {}): AdminDataGateway {
  const unexpected = async (): Promise<never> => {
    throw new Error('Unexpected admin gateway call')
  }

  return {
    listReviews: unexpected,
    getReview: unexpected,
    updateReviewStatus: unexpected,
    addReviewNote: unexpected,
    recordYouthConsent: unexpected,
    getDocumentUrl: unexpected,
    listOperations: unexpected,
    getOperation: unexpected,
    assignOperation: unexpected,
    setOperationResponse: unexpected,
    addOperationNote: unexpected,
    updateOperationStatus: unexpected,
    listNotifications: unexpected,
    getNotification: unexpected,
    retryNotification: unexpected,
    clearNotifications: unexpected,
    listLogs: unexpected,
    ...overrides,
  }
}

async function readData<T>(response: Response): Promise<ApiResponseBody<T>> {
  const body: unknown = await response.json()
  assert.ok(body && typeof body === 'object' && 'data' in body && 'meta' in body)
  const meta = (body as ApiResponseBody<T>).meta
  assert.match(meta.requestId, requestIdPattern)
  return body as ApiResponseBody<T>
}

const reviewRecord: AdminReviewRecordDTO = {
  kind: 'application',
  id: 'review-1',
  reference: 'APP-26-0001',
  applicantName: 'Ada Lovelace',
  applicantInitials: 'AL',
  phoneMasked: '0300 ••• ••12',
  emailMasked: 'a•••@example.invalid',
  city: 'Lahore',
  age: 24,
  submittedAt: '2026-11-19T09:30:00.000Z',
  assignedReviewer: 'Unassigned',
  status: 'received',
  consent: { given: false, scope: 'Assessment and contact', guardianIncluded: false },
  documents: [{
    id: 'document-1',
    label: 'Identity document',
    category: 'identity',
    fileName: 'identity.pdf',
    sizeLabel: '120 KB',
    uploadedAt: '2026-11-19T09:31:00.000Z',
  }],
  eligibility: [{ question: 'Available to start?', answer: 'Yes', outcome: 'meets' }],
  notes: [],
  history: [{
    id: 'history-1',
    status: 'received',
    label: 'Received',
    actor: 'System',
    at: '2026-11-19T09:30:00.000Z',
  }],
  opportunity: { id: 'opportunity-1', title: 'Digital skills', category: 'Skills' },
  youth: null,
  volunteer: null,
}

const youthReviewRecord: AdminReviewRecordDTO = {
  ...reviewRecord,
  kind: 'youth-profile',
  id: 'youth-1',
  reference: 'YTH-26-0001',
  status: 'consent_pending',
  opportunity: null,
  youth: {
    talentCategory: 'Music',
    talentSummary: 'Plays the oud and composes original pieces.',
    publicationState: 'private',
  },
  volunteer: null,
  consent: {
    given: false,
    scope: 'Private review and possible publication after approval',
    guardianIncluded: true,
  },
}

const reviewListData: AdminReviewListData = {
  page: 2,
  pageSize: 10,
  total: 1,
  items: [reviewRecord],
  summary: { total: 12, awaiting: 7, decided: 4, consentPending: 1 },
  typeOptions: ['Digital skills'],
}

const operationRecord: AdminOperationRecordDTO = {
  kind: 'mentor-appointment',
  id: 'operation-1',
  reference: 'MEN-26-0001',
  subject: 'Career guidance session',
  requesterName: 'Grace Hopper',
  requesterInitials: 'GH',
  phoneMasked: '0300 ••• ••34',
  emailMasked: 'g•••@example.invalid',
  location: 'Karachi',
  submittedAt: '2026-11-18T11:00:00.000Z',
  assignedTo: 'Unassigned',
  status: 'received',
  responseStatus: 'not_started',
  priority: 'normal',
  channel: 'web',
  notes: [],
  history: [{
    id: 'operation-history-1',
    status: 'received',
    label: 'Received',
    actor: 'System',
    at: '2026-11-18T11:00:00.000Z',
  }],
  mentor: {
    mentorName: 'Test Mentor',
    appointmentAt: '2026-11-25T10:00:00.000Z',
    durationLabel: '45 minutes',
    mode: 'online',
    purpose: 'Discuss career options.',
  },
  facility: null,
  contact: null,
  feedback: null,
  partnership: null,
}

const operationListData: AdminOperationListData = {
  page: 1,
  pageSize: 25,
  total: 1,
  items: [operationRecord],
  summary: { total: 9, awaiting: 5, needsResponse: 3, archived: 1 },
  typeOptions: ['Test Mentor'],
  assigneeOptions: [{ id: adminUserId, label: 'Test Administrator' }],
}

const notificationRecord: AdminNotificationRecordDTO = {
  id: 'notification-1',
  reference: 'NOT-26-0001',
  channel: 'email',
  template: 'application.received',
  recipientMasked: 'a•••@example.invalid',
  relatedReference: 'APP-26-0001',
  relatedKind: 'application',
  state: 'failed',
  provider: 'Resend',
  attempts: 1,
  failureCode: 'temporary_failure',
  failureReason: 'The provider could not complete this attempt.',
  createdAt: '2026-11-19T09:35:00.000Z',
  requestId: 'tracking-request-1',
  history: [{
    id: 'attempt-1',
    at: '2026-11-19T09:35:00.000Z',
    state: 'failed',
    detail: 'The provider could not complete this attempt.',
    requestId: 'tracking-request-1',
  }],
}

const notificationListData: AdminNotificationListData = {
  page: 1,
  pageSize: 25,
  total: 1,
  items: [notificationRecord],
  summary: { total: 20, delivered: 14, needsAttention: 3, queued: 3 },
}

const statusLog: AdminStatusLogDTO = {
  id: 'log-status-1',
  entityType: 'application',
  entityReference: 'APP-26-0001',
  entityLabel: 'Ada Lovelace',
  fromStatus: 'received',
  toStatus: 'under_review',
  actor: 'Test Administrator',
  at: '2026-11-19T10:00:00.000Z',
  note: 'Review started.',
  requestId: 'tracking-request-2',
}

const auditLog: AdminAuditLogDTO = {
  id: 'log-audit-1',
  at: '2026-11-19T10:00:00.000Z',
  administrator: 'Test Administrator',
  role: 'Administrator',
  action: 'review.status_changed',
  entityType: 'application',
  entityReference: 'APP-26-0001',
  outcome: 'success',
  ipMasked: '203.0.113.••',
  requestId: 'tracking-request-2',
  detail: 'An administrator changed the review status.',
  changes: [{ field: 'status', from: 'received', to: 'under_review' }],
}

test('protected review list forwards filters and returns safe DTOs', async () => {
  let received: AdminListQuery | null = null
  const dataGateway = createDataGateway({
    async listReviews(kind, query) {
      assert.equal(kind, 'application')
      received = { ...query }
      return reviewListData
    },
  })

  const response = await requestApi(
    activeAdminAuthGateway,
    '/api/internal/reviews/application?page=2&pageSize=10&search=ada&status=received&type=skills&dateFrom=2026-01-01&dateTo=2026-12-31',
    { headers: adminHeaders },
    dataGateway,
  )
  const body = await readData<AdminReviewListData>(response)

  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store, private')
  assert.deepEqual(received, {
    page: 2,
    pageSize: 10,
    search: 'ada',
    status: 'received',
    type: 'skills',
    dateFrom: '2026-01-01',
    dateTo: '2026-12-31',
    responseStatus: undefined,
    assignee: undefined,
    includeArchived: false,
    channel: undefined,
    state: undefined,
  })
  assert.deepEqual(body.data, reviewListData)
})

test('protected detail routes return HTTP 200 with null for missing records', async () => {
  const dataGateway = createDataGateway({
    async getReview(kind, id) {
      assert.equal(kind, 'volunteer')
      assert.equal(id, 'missing')
      return null
    },
    async getOperation(kind, id) {
      assert.equal(kind, 'feedback')
      assert.equal(id, 'missing')
      return null
    },
  })

  const reviewResponse = await requestApi(
    activeAdminAuthGateway,
    '/api/internal/reviews/volunteer/missing',
    { headers: adminHeaders },
    dataGateway,
  )
  const operationResponse = await requestApi(
    activeAdminAuthGateway,
    '/api/internal/operations/feedback/missing',
    { headers: adminHeaders },
    dataGateway,
  )

  assert.equal(reviewResponse.status, 200)
  assert.equal(operationResponse.status, 200)
  assert.equal((await readData<AdminReviewRecordDTO | null>(reviewResponse)).data, null)
  assert.equal((await readData<AdminOperationRecordDTO | null>(operationResponse)).data, null)
})

test('review mutations use the authenticated context and reject unsafe bodies', async () => {
  interface ActionCall {
    kind: string
    id: string
    action: string
    context: AdminRequestContext
  }
  interface NoteCall {
    kind: string
    id: string
    body: string
    context: AdminRequestContext
  }
  const calls: {
    action?: ActionCall
    note?: NoteCall
    consent?: AdminRequestContext
  } = {}

  const dataGateway = createDataGateway({
    async updateReviewStatus(kind, id, action, context) {
      calls.action = { kind, id, action, context }
      return { ...reviewRecord, status: 'approved' }
    },
    async addReviewNote(kind, id, body, context) {
      calls.note = { kind, id, body, context }
      return reviewRecord
    },
    async recordYouthConsent(id, context) {
      assert.equal(id, 'youth-1')
      calls.consent = context
      return { ...youthReviewRecord, consent: { ...youthReviewRecord.consent, given: true } }
    },
  })

  const actionResponse = await requestApi(
    activeAdminAuthGateway,
    '/api/internal/reviews/application/review-1/actions',
    { method: 'POST', headers: { ...adminHeaders, 'content-type': 'application/json' }, body: JSON.stringify({ action: 'approve' }) },
    dataGateway,
  )
  const actionBody = await readData<AdminReviewRecordDTO>(actionResponse)

  assert.equal(actionResponse.status, 200)
  assert.equal(actionBody.data.status, 'approved')
  assert.equal(calls.action?.kind, 'application')
  assert.equal(calls.action?.id, 'review-1')
  assert.equal(calls.action?.action, 'approve')
  assert.equal(calls.action?.context.admin.userId, adminUserId)
  assert.equal(calls.action?.context.requestId, actionBody.meta.requestId)

  const noteResponse = await requestApi(
    activeAdminAuthGateway,
    '/api/internal/reviews/application/review-1/notes',
    { method: 'POST', headers: { ...adminHeaders, 'content-type': 'application/json' }, body: JSON.stringify({ body: '  Follow up with the applicant.  ' }) },
    dataGateway,
  )
  const noteBody = await readData<AdminReviewRecordDTO>(noteResponse)

  assert.equal(noteResponse.status, 200)
  assert.equal(calls.note?.body, 'Follow up with the applicant.')
  assert.equal(calls.note?.context.requestId, noteBody.meta.requestId)

  const consentResponse = await requestApi(
    activeAdminAuthGateway,
    '/api/internal/reviews/youth-profile/youth-1/consent',
    { method: 'POST', headers: adminHeaders },
    dataGateway,
  )
  const consentBody = await readData<AdminReviewRecordDTO>(consentResponse)

  assert.equal(consentResponse.status, 200)
  assert.equal(consentBody.data.kind, 'youth-profile')
  assert.equal(calls.consent?.requestId, consentBody.meta.requestId)

  let mutationCalled = false
  const invalidGateway = createDataGateway({
    async updateReviewStatus() {
      mutationCalled = true
      return reviewRecord
    },
  })
  const invalidResponse = await requestApi(
    activeAdminAuthGateway,
    '/api/internal/reviews/application/review-1/actions',
    { method: 'POST', headers: { ...adminHeaders, 'content-type': 'application/json' }, body: JSON.stringify({ action: '   ' }) },
    invalidGateway,
  )
  const invalidBody = await readError(invalidResponse)

  assert.equal(invalidResponse.status, 400)
  assert.equal(invalidBody.error.code, 'validation_failed')
  assert.equal(invalidBody.error.message, 'The request contains invalid or missing fields.')
  assert.equal(mutationCalled, false)
})

test('document URL route returns only a short-lived signed link', async () => {
  const signedDocument: AdminDocumentUrlDTO = {
    id: 'document-1',
    label: 'Identity document',
    fileName: 'identity.pdf',
    sizeLabel: '120 KB',
    uploadedAt: '2026-11-19T09:31:00.000Z',
    url: 'https://files.example.invalid/signed/identity.pdf?sig=short-lived',
    expiresAt: '2026-11-19T09:32:00.000Z',
  }
  const dataGateway = createDataGateway({
    async getDocumentUrl(id) {
      assert.equal(id, 'document-1')
      return signedDocument
    },
  })

  const response = await requestApi(
    activeAdminAuthGateway,
    '/api/internal/documents/document-1/url',
    { headers: adminHeaders },
    dataGateway,
  )
  const body = await readData<AdminDocumentUrlDTO>(response)

  assert.equal(response.status, 200)
  assert.deepEqual(body.data, signedDocument)
  assert.equal(JSON.stringify(body).includes('private-key'), false)
})

test('operations routes forward UUID assignments and validate body shapes', async () => {
  const assignment: { assignee?: string; context?: AdminRequestContext } = {}
  const dataGateway = createDataGateway({
    async listOperations(kind, query) {
      assert.equal(kind, 'mentor-appointment')
      assert.equal(query.assignee, 'Test Administrator')
      return operationListData
    },
    async assignOperation(kind, id, assignee, requestContext) {
      assert.equal(kind, 'mentor-appointment')
      assert.equal(id, 'operation-1')
      assignment.assignee = assignee
      assignment.context = requestContext
      return { ...operationRecord, assignedTo: 'Test Administrator', status: 'assigned' }
    },
    async updateOperationStatus(kind, id, action) {
      assert.equal(kind, 'mentor-appointment')
      assert.equal(id, 'operation-1')
      assert.equal(action, 'start_review')
      return { ...operationRecord, status: 'under_review' }
    },
  })

  const listResponse = await requestApi(
    activeAdminAuthGateway,
    '/api/internal/operations/mentor-appointment?assignee=Test%20Administrator',
    { headers: adminHeaders },
    dataGateway,
  )
  const listBody = await readData<AdminOperationListData>(listResponse)

  assert.equal(listResponse.status, 200)
  assert.deepEqual(listBody.data.assigneeOptions, [{ id: adminUserId, label: 'Test Administrator' }])

  const assignResponse = await requestApi(
    activeAdminAuthGateway,
    '/api/internal/operations/mentor-appointment/operation-1/assign',
    { method: 'POST', headers: { ...adminHeaders, 'content-type': 'application/json' }, body: JSON.stringify({ assignee: adminUserId }) },
    dataGateway,
  )
  const assignBody = await readData<AdminOperationRecordDTO>(assignResponse)

  assert.equal(assignResponse.status, 200)
  assert.equal(assignBody.data.assignedTo, 'Test Administrator')
  assert.equal(assignment.assignee, adminUserId)
  assert.equal(assignment.context?.admin.userId, adminUserId)
  assert.equal(assignment.context?.requestId, assignBody.meta.requestId)

  const actionResponse = await requestApi(
    activeAdminAuthGateway,
    '/api/internal/operations/mentor-appointment/operation-1/actions',
    { method: 'POST', headers: { ...adminHeaders, 'content-type': 'application/json' }, body: JSON.stringify({ action: 'start_review' }) },
    dataGateway,
  )
  const actionBody = await readData<AdminOperationRecordDTO>(actionResponse)

  assert.equal(actionResponse.status, 200)
  assert.equal(actionBody.data.status, 'under_review')

  const invalidResponse = await requestApi(
    activeAdminAuthGateway,
    '/api/internal/operations/mentor-appointment/operation-1/assign',
    { method: 'POST', headers: { ...adminHeaders, 'content-type': 'application/json' }, body: JSON.stringify({ assignee: "' OR 1=1 --" }) },
    dataGateway,
  )
  const invalidBody = await readError(invalidResponse)

  assert.equal(invalidResponse.status, 400)
  assert.equal(invalidBody.error.code, 'validation_failed')
  assert.equal(assignment.assignee, adminUserId)
})

test('notification retry uses the authenticated context and returns safe history', async () => {
  const retry: { id?: string; context?: AdminRequestContext } = {}
  const dataGateway = createDataGateway({
    async listNotifications(query) {
      assert.equal(query.page, 1)
      return notificationListData
    },
    async retryNotification(id, requestContext) {
      retry.id = id
      retry.context = requestContext
      return { ...notificationRecord, state: 'queued', attempts: 2 }
    },
  })

  const listResponse = await requestApi(
    activeAdminAuthGateway,
    '/api/internal/notifications?page=1',
    { headers: adminHeaders },
    dataGateway,
  )
  const listBody = await readData<AdminNotificationListData>(listResponse)

  assert.equal(listResponse.status, 200)
  assert.deepEqual(listBody.data, notificationListData)

  const retryResponse = await requestApi(
    activeAdminAuthGateway,
    '/api/internal/notifications/notification-1/retry',
    { method: 'POST', headers: adminHeaders },
    dataGateway,
  )
  const retryBody = await readData<AdminNotificationRecordDTO>(retryResponse)

  assert.equal(retryResponse.status, 200)
  assert.equal(retryBody.data.state, 'queued')
  assert.equal(retry.id, 'notification-1')
  assert.equal(retry.context?.requestId, retryBody.meta.requestId)
  assert.equal(JSON.stringify(retryBody).includes('resend-api-key'), false)
})

test('clearing notifications uses the authenticated context and returns the deleted count', async () => {
  const cleared: { context?: AdminRequestContext } = {}
  const dataGateway = createDataGateway({
    async clearNotifications(requestContext) {
      cleared.context = requestContext
      return { cleared: 4 }
    },
  })

  const response = await requestApi(
    activeAdminAuthGateway,
    '/api/internal/notifications',
    { method: 'DELETE', headers: adminHeaders },
    dataGateway,
  )
  const body = await readData<{ cleared: number }>(response)

  assert.equal(response.status, 200)
  assert.equal(body.data.cleared, 4)
  assert.equal(cleared.context?.requestId, body.meta.requestId)
})

test('log routes return paginated safe entries and validate the view', async () => {
  const receivedQuery: { value?: AdminLogQuery } = {}
  const dataGateway = createDataGateway({
    async listLogs(view, query) {
      assert.equal(view, 'audit-log')
      receivedQuery.value = { ...query }
      return {
        page: 1,
        pageSize: 25,
        total: 2,
        items: [statusLog, auditLog],
        entityTypes: ['application'],
        actors: ['Test Administrator'],
      }
    },
  })

  const response = await requestApi(
    activeAdminAuthGateway,
    '/api/internal/logs/audit-log?search=APP&entityType=application&actor=Test%20Administrator&outcome=success',
    { headers: adminHeaders },
    dataGateway,
  )
  const body = await readData<{ items: unknown[]; total: number }>(response)

  assert.equal(response.status, 200)
  assert.equal(body.data.total, 2)
  assert.equal(body.data.items.length, 2)
  assert.equal(receivedQuery.value?.search, 'APP')
  assert.equal(receivedQuery.value?.entityType, 'application')
  assert.equal(receivedQuery.value?.actor, 'Test Administrator')
  assert.equal(receivedQuery.value?.outcome, 'success')
  assert.equal(JSON.stringify(body).includes('raw_request_body'), false)

  const invalidResponse = await requestApi(
    activeAdminAuthGateway,
    '/api/internal/logs/unknown-log',
    { headers: adminHeaders },
    dataGateway,
  )
  const invalidBody = await readError(invalidResponse)

  assert.equal(invalidResponse.status, 400)
  assert.equal(invalidBody.error.code, 'validation_failed')
})

test('admin gateway failures are normalized without exposing provider details', async () => {
  const dataGateway = createDataGateway({
    async listReviews() {
      throw new Error('SUPABASE_DSN=postgres://secret; RESEND_KEY=secret')
    },
  })

  const response = await requestApi(
    activeAdminAuthGateway,
    '/api/internal/reviews/application',
    { headers: adminHeaders },
    dataGateway,
  )
  const body = await readError(response)

  assert.equal(response.status, 500)
  assert.equal(body.error.code, 'internal_error')
  assert.equal(body.error.message, 'An unexpected server error occurred.')
  assert.match(body.meta.requestId, requestIdPattern)
  assert.equal(JSON.stringify(body).includes('SUPABASE_DSN'), false)
  assert.equal(JSON.stringify(body).includes('RESEND_KEY'), false)
})

test('unauthenticated internal data requests do not reach the data gateway', async () => {
  let gatewayCalled = false
  const dataGateway = createDataGateway({
    async listReviews() {
      gatewayCalled = true
      return reviewListData
    },
  })

  const response = await requestApi(
    unusedGateway,
    '/api/internal/reviews/application',
    undefined,
    dataGateway,
  )
  const body = await readError(response)

  assert.equal(response.status, 404)
  assert.equal(body.error.code, 'not_found')
  assert.equal(gatewayCalled, false)
})
