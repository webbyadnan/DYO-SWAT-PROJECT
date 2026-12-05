import assert from 'node:assert/strict'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import test from 'node:test'
import type { AdminRecoveryPolicyProvider, AdminRecoveryRateLimiter, AdminRecoverySender } from './_lib/adminRecovery.js'
import { createApiApp } from './index.js'

async function requestRecovery(
  email: string,
  sender: AdminRecoverySender,
  limiter: AdminRecoveryRateLimiter,
): Promise<Response> {
  const policyProvider: AdminRecoveryPolicyProvider = {
    async get() { return { recoveryEmail: 'administrator@example.org', maxIncorrectAttempts: 3, lockSeconds: 86_400 } },
  }
  const app = createApiApp({
    adminRecoverySender: sender,
    adminRecoveryRateLimiter: limiter,
    adminRecoveryPolicyProvider: policyProvider,
  })
  const server = await new Promise<Server>((resolve) => {
    const listeningServer = app.listen(0, '127.0.0.1', () => resolve(listeningServer))
  })
  try {
    const address = server.address() as AddressInfo
    return await fetch(`http://127.0.0.1:${address.port}/api/admin-auth/recovery`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.10' },
      body: JSON.stringify({ email }),
    })
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
  }
}

test('password recovery sends only for the configured administrator address', async () => {
  process.env.ADMIN_RECOVERY_EMAIL = 'administrator@example.org'
  process.env.PUBLIC_RATE_LIMIT_SECRET = 'test-secret-value-that-is-longer-than-thirty-two-characters'
  const sent: string[] = []
  const sender: AdminRecoverySender = { async send(email) { sent.push(email) } }
  const limiter: AdminRecoveryRateLimiter = { async check() { return { allowed: true, retryAfterSeconds: 0 } } }

  const unknownResponse = await requestRecovery('unknown@example.org', sender, limiter)
  assert.equal(unknownResponse.status, 202)
  assert.deepEqual(sent, [])

  const adminResponse = await requestRecovery('administrator@example.org', sender, limiter)
  assert.equal(adminResponse.status, 202)
  assert.deepEqual(sent, ['administrator@example.org'])
})

test('third incorrect recovery address exposes a 24-hour countdown', async () => {
  process.env.ADMIN_RECOVERY_EMAIL = 'administrator@example.org'
  process.env.PUBLIC_RATE_LIMIT_SECRET = 'test-secret-value-that-is-longer-than-thirty-two-characters'
  let attempts = 0
  const limiter: AdminRecoveryRateLimiter = {
    async check() {
      attempts += 1
      return attempts >= 3
        ? { allowed: false, retryAfterSeconds: 86_400 }
        : { allowed: true, retryAfterSeconds: 0 }
    },
  }
  const sender: AdminRecoverySender = { async send() { throw new Error('must not send') } }

  await requestRecovery('first@example.org', sender, limiter)
  await requestRecovery('second@example.org', sender, limiter)
  const blockedResponse = await requestRecovery('third@example.org', sender, limiter)
  assert.equal(blockedResponse.status, 429)
  assert.equal(blockedResponse.headers.get('retry-after'), '86400')
  const body = await blockedResponse.json() as { error: { code: string } }
  assert.equal(body.error.code, 'recovery_locked')
})
