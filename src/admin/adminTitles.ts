export const ADMIN_SITE_NAME = 'District Youth Office Swat'

/** Shared suffix so every protected screen has a predictable tab title. */
export function adminPageTitle(page: string): string {
  return `${page} | Admin | ${ADMIN_SITE_NAME}`
}

export const PAGE_NOT_FOUND_TITLE = `Page not found | ${ADMIN_SITE_NAME}`
