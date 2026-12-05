import { AdminApiError, requestAdminApi } from '../../lib/adminApiClient'
import {
  AdminSessionError,
  getAdminSessionSnapshot,
  isAdminAuthConfigured,
  refreshAdminSessionSnapshot,
  requestAdminPasswordRecovery,
  signInAdmin,
  signOutAdmin,
} from '../../lib/adminSession'
import { adminSessionSchema } from '../../../shared/adminApi'
import {
  AdminAuthNoticeError,
  toAdminAuthNotice,
  type AdminAuthNoticeCode,
} from './sessionNotice'
import { AdminAuthService, type AdminSessionGateway } from './sessionService'

function sessionReasonToNotice(reason: AdminSessionError['reason']): AdminAuthNoticeCode {
  switch (reason) {
    case 'network_error':
      return 'offline'
    case 'rate_limited':
      return 'rate_limited'
    case 'configuration':
    case 'no_session':
    case 'expired':
    case 'refresh_failed':
    case 'invalid_credentials':
      return reason
    default:
      return 'unknown'
  }
}

function throwNotice(noticeCode: AdminAuthNoticeCode, requestId?: string | null, retryAfterSeconds?: number): never {
  throw new AdminAuthNoticeError(noticeCode, requestId, retryAfterSeconds)
}

function throwUpstream(error: unknown): never {
  if (error instanceof AdminSessionError) {
    return throwNotice(sessionReasonToNotice(error.reason), null, error.retryAfterSeconds)
  }
  if (error instanceof AdminApiError) {
    if (error.code === 'permission_denied') return throwNotice('denied', error.requestId)
    if (error.code === 'network_error') return throwNotice('offline', error.requestId)
    if (error.code === 'internal_error' || error.code === 'invalid_response') {
      return throwNotice('service_error', error.requestId)
    }
    return throwNotice('unknown', error.requestId)
  }

  const notice = toAdminAuthNotice(error)
  return throwNotice(notice.code, notice.requestId)
}

async function guard<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation()
  } catch (error) {
    return throwUpstream(error)
  }
}

/** Browser adapter that connects the auth service to Supabase Auth and the protected API. */
export const browserAdminSessionGateway: AdminSessionGateway = {
  isConfigured() {
    return isAdminAuthConfigured()
  },

  async getSession() {
    return guard(() => getAdminSessionSnapshot())
  },

  async refreshSession() {
    return guard(() => refreshAdminSessionSnapshot())
  },

  async signIn(email, password) {
    return guard(() => signInAdmin(email, password))
  },

  async signOut() {
    return guard(() => signOutAdmin())
  },

  async requestPasswordRecovery(email) {
    return guard(() => requestAdminPasswordRecovery(email))
  },

  async verifySession(accessToken, signal) {
    return guard(() => requestAdminApi('/session', adminSessionSchema, { accessToken, signal }))
  },
}

export function createBrowserAdminAuthService(): AdminAuthService {
  return new AdminAuthService(browserAdminSessionGateway)
}
