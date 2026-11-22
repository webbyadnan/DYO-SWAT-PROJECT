export type AdminRouteStatus =
  | 'checking'
  | 'unauthenticated'
  | 'authenticated'
  | 'denied'
  | 'offline'
  | 'configuration'
  | 'error'

export type AdminRouteDecision =
  | 'checking'
  | 'sign-in'
  | 'render-workspace'
  | 'redirect-workspace'
  | 'concealed'
  | 'retry'
  | 'unavailable'

/** Every decision is made from verified client state; the URL is never trusted as authorization. */
export function decideAdminRoute(status: AdminRouteStatus, isSignInPath: boolean): AdminRouteDecision {
  if (status === 'checking') return 'checking'
  if (status === 'configuration') return 'unavailable'
  if (status === 'denied') return 'concealed'
  if (status === 'offline' || status === 'error') return 'retry'
  if (status === 'authenticated') return isSignInPath ? 'redirect-workspace' : 'render-workspace'
  return 'sign-in'
}

export function isAdminSignInPath(pathname: string, base: string): boolean {
  return pathname === `${base}/sign-in`
}

/** Reads only a pathname from router state; URLs, hashes and injected fields are discarded. */
export function readAdminRedirectState(state: unknown): string | null {
  if (!state || typeof state !== 'object' || !('from' in state)) return null
  const from = (state as { from?: unknown }).from
  return typeof from === 'string' ? from : null
}

/** Redirects only inside the configured admin base path. */
export function resolveAdminRedirect(candidate: string | null | undefined, base: string): string {
  const fallback = `${base}/`
  if (!base || !candidate) return fallback
  if (!candidate.startsWith('/') || candidate.startsWith('//')) return fallback
  if (candidate.includes('\\') || candidate.includes('?') || candidate.includes('#')) return fallback

  const normalizedBase = base.replace(/\/$/, '')
  const normalizedCandidate = candidate.replace(/\/$/, '') || '/'
  if (normalizedCandidate === normalizedBase || normalizedCandidate === '/') return fallback

  const prefix = `${normalizedBase}/`
  if (!normalizedCandidate.startsWith(prefix)) return fallback

  const remainder = normalizedCandidate.slice(prefix.length)
  if (!remainder || remainder.split('/').some((segment) => !segment || segment === '.' || segment === '..')) {
    return fallback
  }

  return normalizedCandidate
}
