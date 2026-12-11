import assert from 'node:assert/strict'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import test from 'node:test'
import type {
  ApplicationSubmission,
  PublicApplicationStatus,
  SubmissionReceipt,
  YouthRegistrationSubmission,
} from '../shared/submissions.js'
import { resolveApplicationOpportunitySlug } from '../shared/submissions.js'
import { SubmissionGatewayError, type PublicSubmissionGateway } from './_lib/publicSubmissions.js'
import { createApiApp } from './index.js'
import type { PublicRateLimiter } from './_lib/publicRateLimit.js'

interface ErrorResponseBody {
  error: { code: string; message: string; details?: Array<{ path: string; message: string }> }
  meta: { requestId: string }
}

const receipt: SubmissionReceipt = {
  referenceNumber: 'APP-26-001234',
  submittedAt: '2026-11-17T10:00:00.000Z',
}

const applicationDocuments = [
  { category: 'identity', originalFilename: 'identity.pdf', mimeType: 'application/pdf', sizeBytes: 1200, storagePath: 'pending/123e4567-e89b-12d3-a456-426614174000/123e4567-e89b-12d3-a456-426614174001.pdf' },
  { category: 'photo', originalFilename: 'photo.jpg', mimeType: 'image/jpeg', sizeBytes: 1400, storagePath: 'pending/123e4567-e89b-12d3-a456-426614174000/123e4567-e89b-12d3-a456-426614174002.jpg' },
] as const

function unused(name: string): never {
  throw new Error(`${name} should not be called`)
}

function createGateway(overrides: Partial<PublicSubmissionGateway> = {}): PublicSubmissionGateway {
  return {
    async createApplicationUploads() { return unused('createApplicationUploads') },
    async createYouthCvUploads() { return unused('createYouthCvUploads') },
    async discardYouthCvUpload() { return unused('discardYouthCvUpload') },
    async createApplication() { return unused('createApplication') },
    async createYouthRegistration() { return unused('createYouthRegistration') },
    async createVolunteer() { return unused('createVolunteer') },
    async createAppointment() { return unused('createAppointment') },
    async createContactMessage() { return unused('createContactMessage') },
    async findApplicationStatus() { return unused('findApplicationStatus') },
    ...overrides,
  }
}

async function closeServer(server: Server): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve())
  })
}

async function requestApi(
  gateway: PublicSubmissionGateway,
  path: string,
  body: unknown,
  enabled = true,
  publicRateLimiter?: PublicRateLimiter,
): Promise<Response> {
  const app = createApiApp({ publicSubmissions: gateway, enablePublicSubmissions: enabled, publicRateLimiter })
  const server = await new Promise<Server>((resolve) => {
    const listeningServer = app.listen(0, '127.0.0.1', () => resolve(listeningServer))
  })

  try {
    const address = server.address() as AddressInfo
    return await fetch(`http://127.0.0.1:${address.port}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  } finally {
    await closeServer(server)
  }
}

async function readError(response: Response): Promise<ErrorResponseBody> {
  return await response.json() as ErrorResponseBody
}

test('public submission routes are concealed when the release switch is disabled', async () => {
  const response = await requestApi(createGateway(), '/api/public/contact', {}, false)
  const body = await readError(response)

  assert.equal(response.status, 404)
  assert.equal(body.error.code, 'not_found')
})

test('private application upload authorizations are validated and returned without server credentials', async () => {
  const gateway = createGateway({
    async createApplicationUploads(input) {
      assert.equal(input.documents.length, 2)
      return {
        documents: input.documents.map((document, index) => ({
          ...document,
          storagePath: `pending/123e4567-e89b-12d3-a456-426614174000/123e4567-e89b-12d3-a456-42661417400${index + 1}.${document.mimeType === 'application/pdf' ? 'pdf' : 'jpg'}`,
          token: `signed-upload-${index + 1}`,
        })),
      }
    },
  })
  const response = await requestApi(gateway, '/api/public/application-uploads', {
    documents: [
      { category: 'identity', originalFilename: 'identity.pdf', mimeType: 'application/pdf', sizeBytes: 1200 },
      { category: 'photo', originalFilename: 'photo.jpg', mimeType: 'image/jpeg', sizeBytes: 1400 },
    ],
    website: '',
  })
  const body = await response.json() as { data: { documents: Array<{ token: string }> } }
  assert.equal(response.status, 201)
  assert.equal(body.data.documents.length, 2)
  assert.match(body.data.documents[0].token, /^signed-upload-/)
})

test('private CV upload authorization accepts only validated metadata', async () => {
  const gateway = createGateway({
    async createYouthCvUploads(input) {
      assert.equal(input.document.mimeType, 'application/pdf')
      return {
        document: {
          ...input.document,
          storagePath: 'pending/123e4567-e89b-12d3-a456-426614174000/123e4567-e89b-12d3-a456-426614174003.pdf',
          token: 'signed-cv-upload',
        },
      }
    },
  })
  const response = await requestApi(gateway, '/api/public/youth-cv-uploads', {
    document: { originalFilename: 'cv.pdf', mimeType: 'application/pdf', sizeBytes: 2048 },
    website: '',
  })
  const body = await response.json() as { data: { document: { token: string } } }
  assert.equal(response.status, 201)
  assert.equal(body.data.document.token, 'signed-cv-upload')
})

test('private CV upload rejects unsupported or oversized files before gateway access', async () => {
  const response = await requestApi(createGateway(), '/api/public/youth-cv-uploads', {
    document: { originalFilename: 'cv.exe', mimeType: 'application/octet-stream', sizeBytes: 9 * 1024 * 1024 },
    website: '',
  })
  const body = await readError(response)
  assert.equal(response.status, 400)
  assert.equal(body.error.code, 'validation_failed')
  assert.ok(body.error.details?.some((detail) => detail.path.includes('mimeType')))
})

test('unused private CV uploads can be discarded only by validated pending path', async () => {
  let discarded = ''
  const gateway = createGateway({ async discardYouthCvUpload(input) { discarded = input.storagePath } })
  const storagePath = 'pending/123e4567-e89b-12d3-a456-426614174000/123e4567-e89b-12d3-a456-426614174003.pdf'
  const response = await requestApi(gateway, '/api/public/youth-cv-uploads/discard', { storagePath })
  assert.equal(response.status, 204)
  assert.equal(discarded, storagePath)

  const unsafe = await requestApi(createGateway(), '/api/public/youth-cv-uploads/discard', { storagePath: 'youth/private/cv.pdf' })
  assert.equal(unsafe.status, 400)
})

test('public submission rate limits return a retry interval before gateway access', async () => {
  const limiter: PublicRateLimiter = { async check() { return { allowed: false, retryAfterSeconds: 120 } } }
  const response = await requestApi(createGateway(), '/api/public/contact', {}, true, limiter)
  const body = await readError(response)
  assert.equal(response.status, 429)
  assert.equal(response.headers.get('retry-after'), '120')
  assert.equal(body.error.code, 'rate_limited')
})

test('application submission validates, normalizes the phone and returns a receipt', async () => {
  let captured: ApplicationSubmission | undefined
  const gateway = createGateway({
    async createApplication(input) {
      captured = input
      return receipt
    },
  })

  const response = await requestApi(gateway, '/api/public/applications', {
    opportunitySlug: 'digital-ai-skills-lab',
    fullName: 'Demo Applicant',
    phone: '0300 1234567',
    email: 'applicant@example.com',
    dateOfBirth: '2004-06-15',
    gender: 'female',
    tehsil: 'Babuzai',
    locality: 'Mingora',
    address: 'Street 1, Saidu Road',
    district: 'Swat',
    answers: { education: 'Intermediate', available: true },
    documents: applicationDocuments,
    acceptedPrivacy: true,
  })
  const body = await response.json() as { data: SubmissionReceipt; meta: { requestId: string } }

  assert.equal(response.status, 201)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(body.data.referenceNumber, receipt.referenceNumber)
  assert.equal(captured?.phone, '+923001234567')
  assert.equal(captured?.website, undefined)
})

test('application submission requires contact, birth, gender and Swat residence fields', async () => {
  const response = await requestApi(createGateway(), '/api/public/applications', {
    opportunitySlug: 'digital-ai-skills-lab',
    fullName: 'Applicant',
    phone: '03001234567',
    documents: applicationDocuments,
    acceptedPrivacy: true,
  })
  const body = await readError(response)
  assert.equal(response.status, 400)
  assert.equal(body.error.code, 'validation_failed')
})

test('application submission rejects missing privacy acceptance before database access', async () => {
  const gateway = createGateway()
  const response = await requestApi(gateway, '/api/public/applications', {
    opportunitySlug: 'digital-ai-skills-lab',
    fullName: 'Demo Applicant',
    phone: '03001234567',
    acceptedPrivacy: false,
  })
  const body = await readError(response)

  assert.equal(response.status, 400)
  assert.equal(body.error.code, 'validation_failed')
})

test('closed or unpublished opportunities return a stable conflict response', async () => {
  const gateway = createGateway({
    async createApplication() { throw new SubmissionGatewayError('opportunity_unavailable') },
  })
  const response = await requestApi(gateway, '/api/public/applications', {
    opportunitySlug: 'closed-course',
    fullName: 'Demo Applicant',
    phone: '+923001234567',
    email: 'applicant@example.com',
    dateOfBirth: '2004-06-15',
    gender: 'male',
    tehsil: 'Babuzai',
    locality: 'Mingora',
    address: 'Street 1, Saidu Road',
    documents: applicationDocuments,
    acceptedPrivacy: true,
  })
  const body = await readError(response)

  assert.equal(response.status, 409)
  assert.equal(body.error.code, 'opportunity_unavailable')
})

test('duplicate active volunteer registrations return conflict', async () => {
  const gateway = createGateway({
    async createVolunteer() { throw new SubmissionGatewayError('duplicate_submission') },
  })
  const response = await requestApi(gateway, '/api/public/volunteers', {
    fullName: 'Demo Volunteer',
    phone: '03001234567',
    interests: ['Community outreach'],
    acceptedPrivacy: true,
  })
  const body = await readError(response)

  assert.equal(response.status, 409)
  assert.equal(body.error.code, 'duplicate_submission')
})

test('youth registration remains private by default', async () => {
  let captured: YouthRegistrationSubmission | undefined
  const gateway = createGateway({
    async createYouthRegistration(input) {
      captured = input
      return { ...receipt, referenceNumber: 'YTH-26-001235' }
    },
  })
  const response = await requestApi(gateway, '/api/public/youth-registrations', {
    fullName: 'Demo Youth',
    dateOfBirth: '2004-06-15',
    phone: '03001234567',
    email: 'demo@example.com',
    gender: 'female',
    tehsil: 'Babuzai',
    locality: 'Mingora',
    biography: 'A short profile describing the applicant.',
    achievements: 'Published poetry and community volunteer work.',
    talents: [{ category: 'Poetry' }],
    acceptedPrivacy: true,
  })

  assert.equal(response.status, 201)
  assert.equal(captured?.consentToPublish, false)
  assert.equal(captured?.tehsil, 'Babuzai')
})

test('youth registration rejects missing identity, residence and achievement fields', async () => {
  const response = await requestApi(createGateway(), '/api/public/youth-registrations', {
    fullName: 'Demo Youth',
    dateOfBirth: '2004-06-15',
    phone: '03001234567',
    email: 'demo@example.com',
    talents: [{ category: 'Poetry' }],
    acceptedPrivacy: true,
  })
  const body = await readError(response)
  assert.equal(response.status, 400)
  assert.equal(body.error.code, 'validation_failed')
  const paths = new Set(body.error.details?.map((detail) => detail.path))
  assert.equal(paths.has('gender'), true)
  assert.equal(paths.has('tehsil'), true)
  assert.equal(paths.has('locality'), true)
  assert.equal(paths.has('biography'), true)
  assert.equal(paths.has('achievements'), true)
})

test('dynamic opportunity identifiers are preserved when no static record exists', () => {
  assert.equal(
    resolveApplicationOpportunitySlug(undefined, 'database-managed-course', 'youth-talent-registry'),
    'database-managed-course',
  )
})

test('appointment validates mentor identifiers before database access', async () => {
  const response = await requestApi(createGateway(), '/api/public/appointments', {
    fullName: 'Demo Visitor',
    phone: '03001234567',
    mentorId: 'not-a-uuid',
    message: 'I need career guidance.',
    acceptedPrivacy: true,
  })
  const body = await readError(response)

  assert.equal(response.status, 400)
  assert.equal(body.error.code, 'validation_failed')
})

test('contact message accepts an email-only reply channel', async () => {
  let called = false
  const gateway = createGateway({
    async createContactMessage() {
      called = true
      return { ...receipt, referenceNumber: 'MSG-26-001236' }
    },
  })
  const response = await requestApi(gateway, '/api/public/contact', {
    fullName: 'Demo Sender',
    email: 'sender@example.invalid',
    subject: 'Service question',
    message: 'Please share the office timings.',
    acceptedPrivacy: true,
  })

  assert.equal(response.status, 201)
  assert.equal(called, true)
})

test('status lookup returns only public status fields', async () => {
  const publicStatus: PublicApplicationStatus = {
    referenceNumber: 'APP-26-001234',
    status: 'under_review',
    submittedAt: '2026-11-17T10:00:00.000Z',
    updatedAt: '2026-11-17T11:00:00.000Z',
    publicMessage: 'Your application is being reviewed.',
  }
  const gateway = createGateway({ async findApplicationStatus() { return publicStatus } })
  const response = await requestApi(gateway, '/api/public/application-status', {
    referenceNumber: 'APP-26-001234',
    phone: '03001234567',
  })
  const body = await response.json() as { data: PublicApplicationStatus }

  assert.equal(response.status, 200)
  assert.deepEqual(body.data, publicStatus)
  assert.deepEqual(Object.keys(body.data).sort(), [
    'publicMessage', 'referenceNumber', 'status', 'submittedAt', 'updatedAt',
  ])
})

test('status lookup accepts youth profile and volunteer references', async () => {
  const receivedReferences: string[] = []
  const gateway = createGateway({
    async findApplicationStatus(input) {
      receivedReferences.push(input.referenceNumber)
      return {
        referenceNumber: input.referenceNumber,
        status: 'new',
        submittedAt: '2026-12-02T05:00:00.000Z',
        updatedAt: '2026-12-02T05:00:00.000Z',
        publicMessage: null,
      }
    },
  })

  const youthResponse = await requestApi(gateway, '/api/public/application-status', {
    referenceNumber: 'YTH-26-001010',
    phone: '03000000000',
  })
  const volunteerResponse = await requestApi(gateway, '/api/public/application-status', {
    referenceNumber: 'VOL-26-001011',
    phone: '03000000000',
  })

  assert.equal(youthResponse.status, 200)
  assert.equal(volunteerResponse.status, 200)
  assert.deepEqual(receivedReferences, ['YTH-26-001010', 'VOL-26-001011'])
})

test('status lookup conceals a reference and phone mismatch', async () => {
  const gateway = createGateway({ async findApplicationStatus() { return null } })
  const response = await requestApi(gateway, '/api/public/application-status', {
    referenceNumber: 'APP-26-001234',
    phone: '+923001234567',
  })
  const body = await readError(response)

  assert.equal(response.status, 404)
  assert.equal(body.error.code, 'submission_not_found')
})
