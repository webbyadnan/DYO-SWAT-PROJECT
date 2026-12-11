import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createTransactionalEmailService,
  sendEmailWithoutFailingRequest,
  type EmailDeliveryStore,
} from './_lib/emailService.js'
import { renderTransactionalEmail } from './_lib/emailTemplates.js'
import { createResendTransport, EmailProviderError, type EmailTransport } from './_lib/resend.js'

function createStore() {
  const calls: Array<{ action: string; values: string[] }> = []
  const store: EmailDeliveryStore = {
    async queue(templateKey, recipientMasked, recipientAddress, idempotencyKey) {
      calls.push({ action: 'queue', values: [templateKey, recipientMasked, recipientAddress, idempotencyKey] })
      return 'delivery-1'
    },
    async markSent(deliveryId, providerMessageId) {
      calls.push({ action: 'sent', values: [deliveryId, providerMessageId] })
    },
    async markFailed(deliveryId, code) {
      calls.push({ action: 'failed', values: [deliveryId, code] })
    },
  }
  return { calls, store }
}

test('global email layout escapes applicant content and includes HTML and plain-text actions', () => {
  const rendered = renderTransactionalEmail({
    kind: 'application_received',
    recipientName: '<script>alert(1)</script>',
    referenceNumber: 'APP-26-001234',
    submittedAt: '2026-11-23T10:00:00.000Z',
  }, {
    appUrl: 'https://dyo.example/',
    replyTo: 'help@dyo.example',
    logoUrl: 'https://images.dyo.example/dyo-logo.png',
  })

  assert.equal(rendered.subject, 'We received your application · APP-26-001234')
  assert.match(rendered.html, /District Youth Office · Swat/)
  assert.match(rendered.html, /src="https:\/\/images\.dyo\.example\/dyo-logo\.png"/)
  assert.match(rendered.html, /alt="DYO Swat"/)
  assert.match(rendered.html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/)
  assert.doesNotMatch(rendered.html, /<script>alert/)
  assert.match(rendered.html, /https:\/\/dyo\.example\/application-status/)
  assert.match(rendered.text, /Check application status: https:\/\/dyo\.example\/application-status/)
})

test('transactional service masks recipients, sends once and records provider identifiers', async () => {
  const { calls, store } = createStore()
  const transport: EmailTransport = {
    async send(input) {
      assert.equal(input.idempotencyKey, 'application-received/APP-26-001234')
      assert.equal(input.to, 'Applicant@example.com')
      return { providerMessageId: 'resend-message-1' }
    },
  }
  const service = createTransactionalEmailService({
    enabled: true,
    from: 'DYO Swat <updates@mail.dyo.example>',
    replyTo: 'help@dyo.example',
    appUrl: 'https://dyo.example',
    transport,
    store,
  })

  const result = await service.send({
    to: 'Applicant@example.com',
    idempotencyKey: 'application-received/APP-26-001234',
    template: {
      kind: 'application_received',
      recipientName: 'Applicant',
      referenceNumber: 'APP-26-001234',
    },
  })

  assert.deepEqual(result, { status: 'sent', providerMessageId: 'resend-message-1' })
  assert.deepEqual(calls, [
    {
      action: 'queue',
      values: ['application_received', 'ap*******@example.com', 'Applicant@example.com', 'application-received/APP-26-001234'],
    },
    { action: 'sent', values: ['delivery-1', 'resend-message-1'] },
  ])
})

test('transactional service records safe provider failures without throwing into submission flows', async () => {
  const { calls, store } = createStore()
  const service = createTransactionalEmailService({
    enabled: true,
    from: 'DYO Swat <updates@mail.dyo.example>',
    appUrl: 'https://dyo.example',
    transport: {
      async send() { throw new EmailProviderError('provider_rate_limited') },
    },
    store,
  })

  const result = await service.send({
    to: 'applicant@example.com',
    idempotencyKey: 'application-received/APP-26-001234',
    template: {
      kind: 'application_received',
      recipientName: 'Applicant',
      referenceNumber: 'APP-26-001234',
    },
  })

  assert.deepEqual(result, { status: 'failed', code: 'provider_rate_limited' })
  assert.deepEqual(calls.at(-1), {
    action: 'failed',
    values: ['delivery-1', 'provider_rate_limited'],
  })
})

test('disabled email service does not touch transport or delivery storage', async () => {
  let called = false
  const service = createTransactionalEmailService({
    enabled: false,
    from: 'disabled@example.invalid',
    appUrl: 'http://localhost',
    transport: { async send() { called = true; throw new Error('unexpected') } },
    store: {
      async queue() { called = true; throw new Error('unexpected') },
      async markSent() { called = true },
      async markFailed() { called = true },
    },
  })

  const result = await service.send({
    to: 'applicant@example.com',
    idempotencyKey: 'disabled/1',
    template: {
      kind: 'contact_message_received',
      recipientName: 'Applicant',
      referenceNumber: 'MSG-26-001234',
    },
  })

  assert.deepEqual(result, { status: 'skipped', reason: 'disabled' })
  assert.equal(called, false)
})

test('submission-safe email wrapper contains unexpected service failures', async () => {
  const result = await sendEmailWithoutFailingRequest({
    async send() { throw new Error('provider secret must not escape') },
  }, {
    to: 'applicant@example.com',
    idempotencyKey: 'application-received/APP-26-001234',
    template: {
      kind: 'application_received',
      recipientName: 'Applicant',
      referenceNumber: 'APP-26-001234',
    },
  })

  assert.deepEqual(result, { status: 'failed', code: 'email_service_unavailable' })
})

test('Resend transport sends server credentials and idempotency only in headers', async () => {
  let capturedUrl = ''
  let capturedInit: RequestInit | undefined
  const transport = createResendTransport('re_test_server_only_secret', async (input, init) => {
    capturedUrl = String(input)
    capturedInit = init
    return new Response(JSON.stringify({ id: 'provider-id-1' }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  })

  const result = await transport.send({
    from: 'DYO Swat <updates@mail.dyo.example>',
    to: 'applicant@example.com',
    replyTo: 'help@dyo.example',
    subject: 'Test message',
    html: '<p>Hello</p>',
    text: 'Hello',
    idempotencyKey: 'test/1',
  })

  assert.deepEqual(result, { providerMessageId: 'provider-id-1' })
  assert.equal(capturedUrl, 'https://api.resend.com/emails')
  const headers = new Headers(capturedInit?.headers)
  assert.equal(headers.get('authorization'), 'Bearer re_test_server_only_secret')
  assert.equal(headers.get('idempotency-key'), 'test/1')
  assert.equal(String(capturedInit?.body).includes('re_test_server_only_secret'), false)
  assert.match(String(capturedInit?.body), /"reply_to":"help@dyo\.example"/)
})
