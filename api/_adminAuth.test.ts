import assert from 'node:assert/strict'
import test from 'node:test'
import { adminSessionSchema, type AdminSession } from '../shared/adminApi.js'
import {
  decideAdminRoute,
  resolveAdminRedirect,
} from '../src/admin/auth/routePolicy.js'
import { AdminAuthNoticeError, type AdminAuthNoticeCode } from '../src/admin/auth/sessionNotice.js'
import {
  AdminAuthService,
  type AdminSessionGateway,
  type AdminSessionResult,
  type AdminSessionSnapshot,
} from '../src/admin/auth/sessionService.js'

const activeAdmin: AdminSession = {
  userId: '55555555-5555-4555-8555-555555555555',
  email: 'administrator@example.invalid',
  displayName: 'Test Administrator',
  role: 'admin',
  accessRole: 'administrator',
  permissions: ['dashboard', 'reviews', 'delivery', 'content', 'media', 'requests', 'notifications', 'logs', 'settings', 'staff'],
  mustChangePassword: false,
}

function snapshot(accessToken = 'test-access-token', expiresAt = Date.now() + 600_000): AdminSessionSnapshot {
  return { accessToken, expiresAt }
}

interface GatewaySpy {
  signOutCalls: number
  refreshCalls: number
  verifiedTokens: string[]
  recoveryEmails: string[]
}

function createGateway(overrides: Partial<AdminSessionGateway> = {}) {
  const spy: GatewaySpy = { signOutCalls: 0, refreshCalls: 0, verifiedTokens: [], recoveryEmails: [] }
  const gateway: AdminSessionGateway = {
    isConfigured: () => true,
    getSession: async () => snapshot(),
    refreshSession: async () => {
      spy.refreshCalls += 1
      return null
    },
    signIn: async () => undefined,
    signOut: async () => { spy.signOutCalls += 1 },
    requestPasswordRecovery: async (email) => { spy.recoveryEmails.push(email) },
    verifySession: async (accessToken) => {
      spy.verifiedTokens.push(accessToken)
      return activeAdmin
    },
    ...overrides,
  }
  return { gateway, spy }
}

function expectFailure<T>(result: AdminSessionResult<T>, code: AdminAuthNoticeCode): void {
  assert.equal(result.ok, false)
  if (!result.ok) {
    assert.equal(result.notice.code, code)
    assert.doesNotMatch(result.notice.message, /test-access-token|administrator@example\.invalid/i)
  }
}

test('missing browser configuration prevents any session restore', async () => {
  const { gateway, spy } = createGateway({ isConfigured: () => false })
  const result = await new AdminAuthService(gateway).restore()
  expectFailure(result, 'configuration')
  assert.deepEqual(spy.verifiedTokens, [])
})

test('no local session returns a sign-in notice without server verification', async () => {
  const { gateway, spy } = createGateway({ getSession: async () => null })
  const result = await new AdminAuthService(gateway).restore()
  expectFailure(result, 'no_session')
  assert.deepEqual(spy.verifiedTokens, [])
})

test('expired local session is not used for protected verification', async () => {
  const { gateway, spy } = createGateway({
    getSession: async () => snapshot('expired-token', Date.now() - 1_000),
    refreshSession: async () => null,
  })
  const result = await new AdminAuthService(gateway).restore()
  expectFailure(result, 'expired')
  assert.deepEqual(spy.verifiedTokens, [])
})

test('invalid or inactive administrator is concealed after sign-in', async () => {
  const { gateway, spy } = createGateway({
    verifySession: async () => { throw new AdminAuthNoticeError('denied') },
  })
  const result = await new AdminAuthService(gateway).signIn('administrator@example.invalid', 'password')
  expectFailure(result, 'denied')
  assert.equal(spy.signOutCalls, 1, 'an inactive profile must not keep a browser session')
})

test('an active administrator is verified before the workspace is allowed', async () => {
  const { gateway, spy } = createGateway()
  const result = await new AdminAuthService(gateway).restore()
  assert.equal(result.ok, true)
  if (result.ok) {
    assert.equal(result.value.role, 'admin')
    assert.equal(result.value.displayName, 'Test Administrator')
  }
  assert.equal(spy.refreshCalls, 0, 'a valid session expressed in epoch milliseconds must not refresh early')
  assert.deepEqual(spy.verifiedTokens, ['test-access-token'])
})

test('refresh failure is reported safely', async () => {
  const { gateway } = createGateway({
    getSession: async () => snapshot('near-expiry', Date.now() + 10_000),
    refreshSession: async () => { throw new AdminAuthNoticeError('refresh_failed') },
  })
  const result = await new AdminAuthService(gateway).restore()
  expectFailure(result, 'refresh_failed')
})

test('sign-out clears the session and reports an offline failure safely', async () => {
  const successful = createGateway()
  const signedOut = await new AdminAuthService(successful.gateway).signOut()
  assert.equal(signedOut.ok, true)
  assert.equal(successful.spy.signOutCalls, 1)

  const failing = createGateway({
    signOut: async () => { throw new AdminAuthNoticeError('offline') },
  })
  const result = await new AdminAuthService(failing.gateway).signOut()
  expectFailure(result, 'offline')
})

test('recovery reveals no account existence or address in its result', async () => {
  const { gateway, spy } = createGateway()
  const result = await new AdminAuthService(gateway).requestPasswordRecovery('unknown@example.invalid')
  assert.equal(result.ok, true)
  assert.deepEqual(spy.recoveryEmails, ['unknown@example.invalid'])
  assert.doesNotMatch(JSON.stringify(result), /unknown@example\.invalid/i)
})

test('protected routing only renders a workspace for verified sessions', () => {
  assert.equal(decideAdminRoute('authenticated', false), 'render-workspace')
  assert.equal(decideAdminRoute('authenticated', true), 'redirect-workspace')
  assert.equal(decideAdminRoute('unauthenticated', false), 'sign-in')
  assert.equal(decideAdminRoute('denied', false), 'concealed')
  assert.equal(decideAdminRoute('configuration', false), 'unavailable')
  assert.equal(decideAdminRoute('offline', false), 'retry')
  assert.equal(decideAdminRoute('checking', false), 'checking')
})

test('redirect-back stays inside the configured admin base path', () => {
  assert.equal(resolveAdminRedirect('/ops/applications/APP-1', '/ops'), '/ops/applications/APP-1')
  assert.equal(resolveAdminRedirect('/ops', '/ops'), '/ops/')
  assert.equal(resolveAdminRedirect('https://example.org/ops', '/ops'), '/ops/')
  assert.equal(resolveAdminRedirect('/ops/../public', '/ops'), '/ops/')
  assert.equal(resolveAdminRedirect('/ops/sign-in?token=secret', '/ops'), '/ops/')
  assert.equal(resolveAdminRedirect(null, '/ops'), '/ops/')
})

test('session DTO accepts only the single full-access admin role', () => {
  assert.equal(adminSessionSchema.safeParse(activeAdmin).success, true)
  assert.equal(adminSessionSchema.safeParse({ ...activeAdmin, role: 'manager' }).success, false)
})
