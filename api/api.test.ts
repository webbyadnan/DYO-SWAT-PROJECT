import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import test from 'node:test'
import type { Server } from 'node:http'
import { createApiApp } from './index.js'
import { createRequireActiveAdmin, type AdminAuthGateway } from './_lib/auth.js'
import { createAuditWriter } from './_lib/audit.js'

interface ErrorResponseBody {
  error: { code: string; message: string }
  meta: { requestId: string }
}

interface SessionResponseBody {
  data: { userId: string; email: string | null; displayName: string; role: 'admin' }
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
): Promise<Response> {
  const app = createApiApp({ internalAuthorization: createRequireActiveAdmin(gateway) })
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
