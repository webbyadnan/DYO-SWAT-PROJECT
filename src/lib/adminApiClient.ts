import type { ZodType } from 'zod'
import { z } from 'zod'
import { AdminSessionError, getAdminAccessToken } from './adminSession'
import { showToast } from '../components/ui/toast'

export type AdminApiErrorCode =
  | 'permission_denied'
  | 'validation_failed'
  | 'conflict'
  | 'network_error'
  | 'internal_error'
  | 'invalid_response'

export class AdminApiError extends Error {
  readonly code: AdminApiErrorCode
  readonly requestId: string | null

  constructor(code: AdminApiErrorCode, message: string, requestId: string | null = null) {
    super(message)
    this.name = 'AdminApiError'
    this.code = code
    this.requestId = requestId
  }
}

interface AdminRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
  accessToken?: string
  feedback?: boolean
}

const responseCache = new Map<string, unknown>()
const pendingRequests = new Map<string, Promise<unknown>>()

/** Clears validated protected GET data after an explicit refresh, mutation or sign-out. */
export function clearAdminApiCache(): void {
  responseCache.clear()
  pendingRequests.clear()
}

interface ErrorPayload {
  error?: { code?: unknown; message?: unknown }
  meta?: { requestId?: unknown }
}

const defaultMessages: Record<AdminApiErrorCode, string> = {
  permission_denied: 'Sign in with an active administrator account to continue.',
  validation_failed: 'The request contains invalid or missing fields.',
  conflict: 'This change is not available for the current record state.',
  network_error: 'The protected service could not be reached. No data was changed.',
  internal_error: 'An unexpected server error occurred. No data was changed.',
  invalid_response: 'The protected service returned an unexpected response.',
}

const safeServerCodes = new Set(['conflict', 'consent_required', 'validation_failed', 'invalid_json'])

function apiBasePath(): string {
  const environment = import.meta.env as unknown as Record<string, string | undefined>
  return (environment.VITE_ADMIN_API_BASE_URL || '/api/internal').replace(/\/$/, '')
}

function readRequestId(payload: unknown, response: Response): string | null {
  if (payload && typeof payload === 'object' && 'meta' in payload) {
    const meta = (payload as ErrorPayload).meta
    if (meta && typeof meta.requestId === 'string') return meta.requestId
  }
  return response.headers.get('x-request-id')
}

function errorFromPayload(payload: unknown, response: Response): AdminApiError {
  const requestId = readRequestId(payload, response)
  const candidate = payload && typeof payload === 'object' ? (payload as ErrorPayload) : undefined
  const serverCode = typeof candidate?.error?.code === 'string' ? candidate.error.code : undefined
  const serverMessage = typeof candidate?.error?.message === 'string'
    ? candidate.error.message
    : undefined

  let code: AdminApiErrorCode
  if (response.status === 401 || response.status === 403) {
    code = 'permission_denied'
  } else if (response.status === 404 || serverCode === 'not_found') {
    code = 'permission_denied'
    return new AdminApiError(
      code,
      'This record or action is no longer available.',
      requestId,
    )
  } else if (response.status === 400 || serverCode === 'validation_failed' || serverCode === 'invalid_json') {
    code = 'validation_failed'
  } else if (response.status === 409 || serverCode === 'conflict' || serverCode === 'consent_required') {
    code = 'conflict'
  } else if (response.status >= 500 || serverCode === 'internal_error') {
    code = 'internal_error'
  } else {
    code = 'network_error'
  }

  const safeServerMessage = serverCode && safeServerCodes.has(serverCode) && serverMessage
    ? serverMessage.slice(0, 300)
    : undefined

  return new AdminApiError(code, safeServerMessage ?? defaultMessages[code], requestId)
}

/** Serializes query values while omitting empty filters. */
export function adminQuery(
  values: Record<string, string | number | boolean | undefined>,
): string {
  const parameters = new URLSearchParams()
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === '') continue
    parameters.set(key, String(value))
  }
  const serialized = parameters.toString()
  return serialized ? `?${serialized}` : ''
}

/**
 * Calls a protected internal endpoint with the active Supabase access token.
 * Responses are validated before they reach admin screens.
 */
export async function requestAdminApi<T>(
  path: string,
  schema: ZodType<T>,
  options: AdminRequestOptions = {},
): Promise<T> {
  const method = options.method ?? 'GET'
  const cacheable = method === 'GET'
    && options.body === undefined
    && !options.signal
    && !path.includes('/documents/')
    && !path.includes('/upload-auth')

  if (cacheable && responseCache.has(path)) {
    return responseCache.get(path) as T
  }
  if (cacheable && pendingRequests.has(path)) {
    return pendingRequests.get(path) as Promise<T>
  }

  const execute = async (): Promise<T> => {
  let accessToken: string
  try {
    accessToken = options.accessToken ?? await getAdminAccessToken()
  } catch (error) {
    if (error instanceof AdminSessionError) {
      throw new AdminApiError('permission_denied', error.message)
    }
    throw new AdminApiError('permission_denied', defaultMessages.permission_denied)
  }

  const headers: Record<string, string> = {
    accept: 'application/json',
    authorization: `Bearer ${accessToken}`,
  }
  if (options.body !== undefined) headers['content-type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(`${apiBasePath()}${path}`, {
      method,
      headers,
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
      ...(options.signal ? { signal: options.signal } : {}),
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new AdminApiError('network_error', defaultMessages.network_error)
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    throw new AdminApiError(
      'invalid_response',
      defaultMessages.invalid_response,
      response.headers.get('x-request-id'),
    )
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403 || response.status === 404) clearAdminApiCache()
    throw errorFromPayload(payload, response)
  }

  const envelope = z.object({
    data: schema,
    meta: z.object({ requestId: z.string() }).passthrough(),
  }).safeParse(payload)

  if (!envelope.success) {
    throw new AdminApiError(
      'invalid_response',
      defaultMessages.invalid_response,
      readRequestId(payload, response),
    )
  }

  if (method !== 'GET') clearAdminApiCache()
  if (cacheable) responseCache.set(path, envelope.data.data)
  return envelope.data.data
  }

  if (!cacheable) {
    try {
      const result = await execute()
      if (method !== 'GET' && options.feedback !== false) {
        showToast({
          title: method === 'DELETE' ? 'Record deleted' : 'Action completed',
          message: 'The administrator change was completed successfully.',
          variant: 'success',
        })
      }
      return result
    } catch (error) {
      if (method !== 'GET' && options.feedback !== false && !(error instanceof DOMException && error.name === 'AbortError')) {
        showToast({
          title: 'Action not completed',
          message: error instanceof Error ? error.message : 'The administrator action could not be completed.',
          variant: 'error',
        })
      }
      throw error
    }
  }
  const request = execute().finally(() => pendingRequests.delete(path))
  pendingRequests.set(path, request)
  return request
}
