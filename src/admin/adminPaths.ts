export function getAdminBasePath(): string {
  const configured = import.meta.env.VITE_ADMIN_BASE_PATH?.trim()

  if (!configured || !/^\/[a-z0-9-]+$/i.test(configured)) {
    return ''
  }

  return configured
}

export function adminSectionPath(section: string, recordId?: string): string {
  const base = getAdminBasePath()
  const suffix = recordId
    ? `/${section}/${encodeURIComponent(recordId)}`
    : `/${section}`

  return `${base}${suffix}`
}
