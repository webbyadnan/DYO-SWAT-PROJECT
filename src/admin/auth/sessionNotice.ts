/** Safe, user-facing auth feedback. Never carries tokens, emails or upstream error text. */

export type AdminAuthNoticeCode =
  | 'configuration'
  | 'validation_failed'
  | 'invalid_credentials'
  | 'no_session'
  | 'expired'
  | 'refresh_failed'
  | 'denied'
  | 'offline'
  | 'service_error'
  | 'rate_limited'
  | 'unknown'

export interface AdminAuthNotice {
  code: AdminAuthNoticeCode
  message: string
  requestId?: string
  retryAfterSeconds?: number
}

const noticeMessages: Record<AdminAuthNoticeCode, string> = {
  configuration: 'Administrator sign-in is not configured for this build.',
  validation_failed: 'Enter a valid email address and password.',
  invalid_credentials: 'The email or password was not accepted.',
  no_session: 'Sign in with an active administrator account to continue.',
  expired: 'Your administrator session has expired. Sign in again.',
  refresh_failed: 'Your administrator session could not be refreshed. Sign in again.',
  denied: 'The requested page is not available.',
  offline: 'The workspace could not be reached. Check your connection and try again.',
  service_error: 'The workspace is temporarily unavailable. Try again.',
  rate_limited: 'Too many incorrect recovery attempts. Password recovery is locked temporarily.',
  unknown: 'Something went wrong. Try again.',
}

const noticeCodes = new Set<AdminAuthNoticeCode>(Object.keys(noticeMessages) as AdminAuthNoticeCode[])

function isNoticeCode(value: unknown): value is AdminAuthNoticeCode {
  return typeof value === 'string' && noticeCodes.has(value as AdminAuthNoticeCode)
}

export function createAdminAuthNotice(
  code: AdminAuthNoticeCode,
  requestId?: string | null,
  retryAfterSeconds?: number,
): AdminAuthNotice {
  return {
    code,
    message: noticeMessages[code],
    ...(requestId ? { requestId } : {}),
    ...(typeof retryAfterSeconds === 'number' ? { retryAfterSeconds } : {}),
  }
}

export class AdminAuthNoticeError extends Error {
  readonly notice: AdminAuthNotice

  constructor(code: AdminAuthNoticeCode, requestId?: string | null, retryAfterSeconds?: number) {
    super(noticeMessages[code])
    this.name = 'AdminAuthNoticeError'
    this.notice = createAdminAuthNotice(code, requestId, retryAfterSeconds)
  }
}

/** Normalizes any upstream failure into a fixed, safe message. */
export function toAdminAuthNotice(error: unknown): AdminAuthNotice {
  if (error instanceof AdminAuthNoticeError) return error.notice

  if (error && typeof error === 'object') {
    const candidate = error as { reason?: unknown; code?: unknown; requestId?: unknown; retryAfterSeconds?: unknown }
    const requestId = typeof candidate.requestId === 'string' ? candidate.requestId : undefined
    const retryAfterSeconds = typeof candidate.retryAfterSeconds === 'number' ? candidate.retryAfterSeconds : undefined

    if (isNoticeCode(candidate.reason)) return createAdminAuthNotice(candidate.reason, requestId, retryAfterSeconds)
    if (isNoticeCode(candidate.code)) return createAdminAuthNotice(candidate.code, requestId, retryAfterSeconds)
  }

  return createAdminAuthNotice('unknown')
}
