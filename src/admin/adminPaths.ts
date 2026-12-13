export const ADMIN_BASE_PATH = '/dyo-admin'

/** Routes that render protected admin UI and therefore own their tab title. */
const ADMIN_PATH_PREFIXES = [
  ADMIN_BASE_PATH,
  '/admin',
  '/admin-password-reset',
  '/interviewer',
  '/interview-desk',
] as const

export function getAdminBasePath(): string {
  return ADMIN_BASE_PATH
}

export function isAdminPath(pathname: string): boolean {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  return ADMIN_PATH_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`),
  )
}

export function adminSectionPath(section: string, recordId?: string): string {
  const base = getAdminBasePath()
  const suffix = recordId
    ? `/${section}/${encodeURIComponent(recordId)}`
    : `/${section}`

  return `${base}${suffix}`
}
