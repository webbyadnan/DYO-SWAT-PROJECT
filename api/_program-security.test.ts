import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import test from 'node:test'
import { createApiApp } from './index.js'
import type { PublicRateLimiter } from './_lib/publicRateLimit.js'

async function withServer(
  publicRateLimiter: PublicRateLimiter,
  run: (baseUrl: string) => Promise<void>,
): Promise<void> {
  const app = createApiApp({ publicRateLimiter })
  const server = await new Promise<Server>((resolve) => {
    const listeningServer = app.listen(0, '127.0.0.1', () => resolve(listeningServer))
  })
  try {
    const address = server.address() as AddressInfo
    await run(`http://127.0.0.1:${address.port}`)
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve())
    })
  }
}

const blockedRateLimiter: PublicRateLimiter = {
  async check() {
    return { allowed: false, retryAfterSeconds: 90 }
  },
}

test('program status and upload routes are protected by the durable public limiter', async () => {
  await withServer(blockedRateLimiter, async (baseUrl) => {
    const statusResponse = await fetch(`${baseUrl}/api/programs/status-check`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        registration_id: 'YNDS-2026-0001',
        verification_value: '15602-1234567-1',
      }),
    })
    assert.equal(statusResponse.status, 429)
    assert.equal(statusResponse.headers.get('retry-after'), '90')

    const uploadResponse = await fetch(`${baseUrl}/api/programs/domicile-upload-auth`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ filename: 'domicile.pdf', mimeType: 'application/pdf', sizeBytes: 1024 }),
    })
    assert.equal(uploadResponse.status, 429)
  })
})

test('interviewer login uses the same durable limiter and the old public status URL is gone', async () => {
  await withServer(blockedRateLimiter, async (baseUrl) => {
    const loginResponse = await fetch(`${baseUrl}/api/interviewer-auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'panel@example.com', password: 'TemporaryPass123!' }),
    })
    assert.equal(loginResponse.status, 429)

    const oldStatusResponse = await fetch(`${baseUrl}/api/programs/status-check/test`)
    assert.equal(oldStatusResponse.status, 404)
  })
})
