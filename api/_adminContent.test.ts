import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import test from 'node:test'
import type { RequestHandler } from 'express'
import { createApiApp } from './index.js'
import {
  createImageKitUploadAuthentication,
  validateAdminContentSave,
  validatePublicationTransition,
  type AdminContentGateway,
} from './_lib/adminContentData.js'
import type { AdminContentRecord, AdminContentSave } from '../shared/adminContentApi.js'

const record: AdminContentRecord = {
  id: '11111111-1111-4111-8111-111111111111',
  kind: 'programs',
  title: 'Digital skills',
  publication: 'draft',
  order: 0,
  updatedAt: '2026-11-22T00:00:00.000Z',
  values: { category: 'Skills', description: 'Practical skills training.' },
}

function gatewaySpy() {
  const saved: AdminContentSave[] = []
  const removed: string[] = []
  const gateway: AdminContentGateway = {
    async remove(id) { removed.push(id) },
    async removeContent(_kind, id) { removed.push(id) },
    async list(kind) { return kind === 'programs' ? [record] : [] },
    async save(input) {
      saved.push(input)
      return { ...record, ...input, id: input.id ?? record.id, updatedAt: record.updatedAt }
    },
    createUploadAuth() {
      return {
        token: 'upload-token', expire: 1_800_000_000, signature: 'signed-value',
        publicKey: 'public_test_key', urlEndpoint: 'https://ik.imagekit.io/example', folder: '/dyo-swat/admin',
      }
    },
  }
  return { gateway, saved, removed }
}

const allowAdmin: RequestHandler = (_request, response, next) => {
  response.locals.admin = {
    userId: '22222222-2222-4222-8222-222222222222',
    email: 'admin@example.invalid',
    displayName: 'Administrator',
    role: 'admin',
    accessRole: 'administrator',
    permissions: ['dashboard', 'reviews', 'delivery', 'content', 'media', 'requests', 'notifications', 'logs', 'settings', 'staff'],
    mustChangePassword: false,
  }
  next()
}

const denyAdmin: RequestHandler = (_request, response) => {
  response.status(404).json({
    error: { code: 'not_found', message: 'The requested API endpoint does not exist.' },
    meta: { requestId: response.locals.requestId },
  })
}

async function requestApi(
  gateway: AdminContentGateway,
  authorizer: RequestHandler,
  path: string,
  init?: RequestInit,
): Promise<Response> {
  const app = createApiApp({ internalAuthorization: authorizer, adminContent: gateway })
  const server = await new Promise<Server>(resolve => {
    const listening = app.listen(0, '127.0.0.1', () => resolve(listening))
  })
  try {
    const address = server.address() as AddressInfo
    return await fetch(`http://127.0.0.1:${address.port}${path}`, init)
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
  }
}

test('admin content routes remain concealed without an active administrator', async () => {
  const { gateway } = gatewaySpy()
  const response = await requestApi(gateway, denyAdmin, '/api/internal/content/programs')
  assert.equal(response.status, 404)
})

test('authenticated content lists are runtime-shaped and private', async () => {
  const { gateway } = gatewaySpy()
  const response = await requestApi(gateway, allowAdmin, '/api/internal/content/programs')
  const body = await response.json() as { data: { items: AdminContentRecord[] } }
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store, private')
  assert.deepEqual(body.data.items, [record])
})

test('content save validates the body and forwards the authenticated mutation', async () => {
  const { gateway, saved } = gatewaySpy()
  const response = await requestApi(gateway, allowAdmin, '/api/internal/content/programs', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      kind: 'events',
      title: 'Digital skills',
      publication: 'published',
      order: 0,
      values: { category: 'Skills', description: 'Practical skills training.' },
    }),
  })
  assert.equal(response.status, 201)
  assert.equal(saved.length, 1)
  assert.equal(saved[0]?.kind, 'programs', 'the route kind is authoritative')

  const invalid = await requestApi(gateway, allowAdmin, '/api/internal/content/programs', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ title: '', publication: 'unknown', values: {} }),
  })
  assert.equal(invalid.status, 400)
})

test('ImageKit upload authentication is short-lived server data behind admin authorization', async () => {
  const { gateway } = gatewaySpy()
  const response = await requestApi(gateway, allowAdmin, '/api/internal/content/media/upload-auth')
  const body = await response.json() as { data: { token: string; signature: string; publicKey: string } }
  assert.equal(response.status, 200)
  assert.equal(body.data.token, 'upload-token')
  assert.equal(body.data.signature, 'signed-value')
  assert.equal('privateKey' in body.data, false)
})

test('authenticated administrators can request safe media deletion', async () => {
  const { gateway, removed } = gatewaySpy()
  const response = await requestApi(gateway, allowAdmin, `/api/internal/content/media/${record.id}`, { method: 'DELETE' })
  assert.equal(response.status, 200)
  assert.deepEqual(removed, [record.id])
})

test('authenticated administrators can delete supported content records', async () => {
  const { gateway, removed } = gatewaySpy()
  const response = await requestApi(gateway, allowAdmin, `/api/internal/content/events/${record.id}`, { method: 'DELETE' })
  assert.equal(response.status, 200)
  assert.deepEqual(removed, [record.id])
})

test('authenticated administrators can delete editorial content records', async () => {
  for (const kind of ['news', 'projects', 'officers', 'services', 'mentors'] as const) {
    const { gateway, removed } = gatewaySpy()
    const response = await requestApi(gateway, allowAdmin, `/api/internal/content/${kind}/${record.id}`, { method: 'DELETE' })
    assert.equal(response.status, 200)
    assert.deepEqual(removed, [record.id])
  }
})

test('unsupported editorial kinds remain rejected by the content delete route', async () => {
  const { gateway, removed } = gatewaySpy()
  const response = await requestApi(gateway, allowAdmin, `/api/internal/content/galleries/${record.id}`, { method: 'DELETE' })
  assert.equal(response.status, 404)
  assert.deepEqual(removed, [])
})

test('content rules reject invalid dates, incomplete publishable media and archived republishing', () => {
  assert.throws(() => validateAdminContentSave({
    kind: 'events', title: 'Invalid event', publication: 'draft', order: 0,
    values: {
      description: 'Event', venue: 'Jawan Markaz', start: '2026-12-02T12:00:00Z',
      end: '2026-12-01T12:00:00Z', capacity: '20', registration: 'Open',
      report: 'Event completion report', coverMediaId: 'media-id',
    },
  }), /end must be after start/i)

  assert.doesNotThrow(() => validateAdminContentSave({
    kind: 'events', title: 'Complete event', publication: 'draft', order: 0,
    values: {
      description: 'Event details',
      registration: 'Open', report: 'Event completion report', coverMediaId: 'media-id',
    },
  }))

  assert.throws(() => validateAdminContentSave({
    kind: 'events', title: 'Missing cover', publication: 'draft', order: 0,
    values: {
      description: 'Event details', start: '2026-12-02T12:00:00Z',
      registration: 'Open', report: 'Event completion report',
    },
  }), /coverMediaId is required/i)

  assert.doesNotThrow(() => validateAdminContentSave({
    kind: 'assets', title: 'Published image without optional metadata', publication: 'published', order: 0,
    values: { fileId: 'file', filePath: '/file.jpg', url: 'https://example.test/file.jpg', mimeType: 'image/jpeg' },
  }))

  assert.throws(() => validatePublicationTransition('archived', 'published'), /cannot be republished/i)
  assert.doesNotThrow(() => validatePublicationTransition('draft', 'published'))
})

test('leader records require a leader name, role and biography', () => {
  assert.doesNotThrow(() => validateAdminContentSave({
    kind: 'mentors', title: 'Sample Leader', publication: 'published', order: 0,
    values: { role: 'Youth Leadership Mentor', expertise: '', bio: 'Works with young people across Swat.' },
  }))

  assert.throws(() => validateAdminContentSave({
    kind: 'mentors', title: 'Sample Leader', publication: 'draft', order: 0,
    values: { bio: 'Works with young people across Swat.' },
  }), /role is required/i)

  assert.throws(() => validateAdminContentSave({
    kind: 'mentors', title: 'Sample Leader', publication: 'draft', order: 0,
    values: { role: 'Youth Leadership Mentor' },
  }), /bio is required/i)
})

test('an open opportunity may use unlimited seats, no fixed deadline and no extra requirements', () => {
  assert.doesNotThrow(() => validateAdminContentSave({
    kind: 'opportunities',
    title: 'Ongoing youth registry',
    publication: 'published',
    order: 0,
    values: {
      description: 'An ongoing registration opportunity for young people in District Swat.',
      category: 'Talent programs',
      organizer: 'District Youth Office Swat',
      eligibility: 'Residents of District Swat aged 15 to 29.',
      location: 'District Swat',
      applicationState: 'Open',
      seats: '',
      deadline: '',
      requirements: '',
    },
  }))
})

test('ImageKit signature uses only token plus expiry and expires in ten minutes', () => {
  const environment = {
    IMAGEKIT_PRIVATE_KEY: 'private_test_key_1234567890',
    IMAGEKIT_PUBLIC_KEY: 'public_test_key',
    IMAGEKIT_URL_ENDPOINT: 'https://ik.imagekit.io/example',
  }
  const authentication = createImageKitUploadAuthentication(environment, 1_700_000_000_000, 'fixed-token')
  const expected = createHmac('sha1', environment.IMAGEKIT_PRIVATE_KEY)
    .update(`fixed-token${authentication.expire}`)
    .digest('hex')
  assert.equal(authentication.expire, 1_700_000_600)
  assert.equal(authentication.signature, expected)
  assert.equal('IMAGEKIT_PRIVATE_KEY' in authentication, false)
})
