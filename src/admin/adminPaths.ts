export const ADMIN_BASE_PATH = '/dyo-admin'

export function getAdminBasePath(): string {
  return ADMIN_BASE_PATH
}

export function adminSectionPath(section: string, recordId?: string): string {
  const base = getAdminBasePath()
  const suffix = recordId
    ? `/${section}/${encodeURIComponent(recordId)}`
    : `/${section}`

  return `${base}${suffix}`
}
