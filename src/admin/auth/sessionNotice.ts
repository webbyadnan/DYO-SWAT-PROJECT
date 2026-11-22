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
  | 'unknown'

export interface AdminAuthNotice {
  code: AdminAuthNoticeCode
  message: string
  requestId?: string
}

const noticeMessages: Record<AdminAuthNoticeCode, string> = {
  configuration: 'Administrator sign-in is not configured for this build.',
  validation_failed: 'Enter a valid email address and password.',
  invalid_credentials: 'The email or password was not accepted.',
  no_session: 'Sign in with an active administrator account to continue.',
  expired: 'Your administrator session has expired. Sign in again.',
  refresh_failed: 'Your administrator session could not be refreshed. Sign in again.',
  denied: 'The requested page is not available.',
  offline: 'The protected service could not be reached. Check your connection and try again.',
  service_error: 'The protected service is temporarily unavailable. Try again.',
  unknown: 'Something went wrong. Try again.',
}

const noticeCodes = new Set<AdminAuthNoticeCode>(Object.keys(noticeMessages) as AdminAuthNoticeCode[])

function isNoticeCode(value: unknown): value is AdminAuthNoticeCode {
  return typeof value === 'string' && noticeCodes.has(value as AdminAuthNoticeCode)
}

export function createAdminAuthNotice(
  code: AdminAuthNoticeCode,
  requestId?: string | null,
): AdminAuthNotice {
  return {
    code,
    message: noticeMessages[code],
    ...(requestId ? { requestId } : {}),
  }
}

export class AdminAuthNoticeError extends Error {
  readonly notice: AdminAuthNotice

  constructor(code: AdminAuthNoticeCode, requestId?: string | null) {
    super(noticeMessages[code])
    this.name = 'AdminAuthNoticeError'
    this.notice = createAdminAuthNotice(code, requestId)
  }
}

/** Normalizes any upstream failure into a fixed, safe message. */
export function toAdminAuthNotice(error: unknown): AdminAuthNotice {
  if (error instanceof AdminAuthNoticeError) return error.notice

  if (error && typeof error === 'object') {
    const candidate = error as { reason?: unknown; code?: unknown; requestId?: unknown }
    const requestId = typeof candidate.requestId === 'string' ? candidate.requestId : undefined

    if (isNoticeCode(candidate.reason)) return createAdminAuthNotice(candidate.reason, requestId)
    if (isNoticeCode(candidate.code)) return createAdminAuthNotice(candidate.code, requestId)
  }

  return createAdminAuthNotice('unknown')
}
