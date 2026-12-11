import type { AdminSession } from '../../../shared/adminApi.js'
import { createAdminAuthNotice, toAdminAuthNotice, type AdminAuthNotice } from './sessionNotice.js'

export interface AdminSessionSnapshot {
  accessToken: string
  /** Session expiry as Unix epoch milliseconds. */
  expiresAt: number | null
}

/** Runtime dependencies for the auth service. The browser adapter lives in sessionGateway.ts. */
export interface AdminSessionGateway {
  isConfigured(): boolean
  getSession(): Promise<AdminSessionSnapshot | null>
  refreshSession(): Promise<AdminSessionSnapshot | null>
  signIn(email: string, password: string): Promise<void>
  signOut(): Promise<void>
  requestPasswordRecovery(email: string): Promise<void>
  verifySession(accessToken: string, signal?: AbortSignal): Promise<AdminSession>
}

export type AdminSessionResult<T> =
  | { ok: true; value: T }
  | { ok: false; notice: AdminAuthNotice }

const refreshSkewMs = 30_000
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function success<T>(value: T): AdminSessionResult<T> {
  return { ok: true, value }
}

function failure<T>(notice: AdminAuthNotice): AdminSessionResult<T> {
  return { ok: false, notice }
}

async function attempt<T>(operation: () => Promise<T>): Promise<AdminSessionResult<T>> {
  try {
    return success(await operation())
  } catch (error) {
    return failure(toAdminAuthNotice(error))
  }
}

/**
 * Framework-independent auth workflow. Tokens stay inside the gateway; callers only
 * receive a verified admin DTO or a fixed safe notice.
 */
export class AdminAuthService {
  constructor(
    private readonly gateway: AdminSessionGateway,
    private readonly now: () => number = Date.now,
  ) {}

  private isExpiring(snapshot: AdminSessionSnapshot): boolean {
    if (typeof snapshot.expiresAt !== 'number' || !Number.isFinite(snapshot.expiresAt)) {
      return false
    }
    return snapshot.expiresAt <= this.now() + refreshSkewMs
  }

  /** Restores and, when needed, refreshes the session before server verification. */
  async restore(signal?: AbortSignal): Promise<AdminSessionResult<AdminSession>> {
    if (!this.gateway.isConfigured()) {
      return failure(createAdminAuthNotice('configuration'))
    }

    const current = await attempt(() => this.gateway.getSession())
    if (current.ok === false) return failure(current.notice)
    if (!current.value) return failure(createAdminAuthNotice('no_session'))

    let snapshot = current.value
    if (this.isExpiring(snapshot)) {
      const refreshed = await attempt(() => this.gateway.refreshSession())
      if (refreshed.ok === false) return failure(refreshed.notice)
      if (!refreshed.value) return failure(createAdminAuthNotice('expired'))
      snapshot = refreshed.value
    }

    return attempt(() => this.gateway.verifySession(snapshot.accessToken, signal))
  }

  async signIn(email: string, password: string): Promise<AdminSessionResult<AdminSession>> {
    if (!this.gateway.isConfigured()) {
      return failure(createAdminAuthNotice('configuration'))
    }
    if (!emailPattern.test(email.trim()) || password.length === 0) {
      return failure(createAdminAuthNotice('validation_failed'))
    }

    const signedIn = await attempt(() => this.gateway.signIn(email.trim(), password))
    if (signedIn.ok === false) return failure(signedIn.notice)

    const verified = await this.restore()
    if (verified.ok === false && verified.notice.code === 'denied') {
      // An authenticated user without an active admin profile must not keep a browser session.
      await attempt(() => this.gateway.signOut())
    }
    return verified
  }

  async requestPasswordRecovery(email: string): Promise<AdminSessionResult<true>> {
    if (!this.gateway.isConfigured()) {
      return failure(createAdminAuthNotice('configuration'))
    }
    if (!emailPattern.test(email.trim())) {
      return failure(createAdminAuthNotice('validation_failed'))
    }

    const requested = await attempt(() => this.gateway.requestPasswordRecovery(email.trim()))
    return requested.ok === true ? success(true) : failure(requested.notice)
  }

  async signOut(): Promise<AdminSessionResult<true>> {
    const result = await attempt(() => this.gateway.signOut())
    return result.ok === true ? success(true) : failure(result.notice)
  }
}
