import type { AdminContentKind } from '../../shared/adminContentApi'
import type { AdminSectionSlug } from './AdminSectionPage'
import { listAdminContent } from './contentApi'
import { listAuditLog, listNotifications, listOperations, listStatusHistory, OPERATIONS_PAGE_SIZE } from './operations/operationsAdapter'
import { operationKindBySlug, type OperationKind, type OperationSectionSlug } from './operations/operationsTypes'
import { listReviews, REVIEW_PAGE_SIZE } from './reviews/reviewAdapter'
import type { ReviewKind } from './reviews/reviewTypes'

const reviewKindBySection: Partial<Record<AdminSectionSlug, ReviewKind>> = {
  applications: 'application',
  youth: 'youth-profile',
  volunteers: 'volunteer',
}

const contentBySection: Partial<Record<AdminSectionSlug, AdminContentKind[]>> = {
  'programs-events': ['opportunities', 'programs', 'batches', 'events'],
  content: ['news', 'projects', 'officers', 'services', 'mentors'],
  media: ['assets', 'galleries'],
  settings: ['homepage', 'news', 'projects', 'services', 'mentors', 'office', 'website', 'security'],
}

const warmedSections = new Set<AdminSectionSlug>()

async function prefetchOverview(): Promise<void> {
  await Promise.all([
    listReviews({ kind: 'application', page: 1, pageSize: 100 }),
    listReviews({ kind: 'youth-profile', page: 1, pageSize: 100 }),
    listReviews({ kind: 'volunteer', page: 1, pageSize: 100 }),
    listAdminContent('programs'),
    listAdminContent('events'),
    listAdminContent('opportunities'),
  ])
}

/**
 * Warms the validated protected GET cache before a route becomes visible.
 * The current workspace remains mounted while this runs, so navigation never
 * exposes an empty authentication or loading frame.
 */
export async function prefetchAdminSection(section: AdminSectionSlug): Promise<void> {
  if (warmedSections.has(section)) return

  const reviewKind = reviewKindBySection[section]
  let request: Promise<unknown>

  if (section === 'overview') {
    request = prefetchOverview()
  } else if (reviewKind) {
    request = listReviews({
      kind: reviewKind,
      search: '',
      status: 'all',
      type: 'all',
      dateFrom: '',
      dateTo: '',
      page: 1,
      pageSize: REVIEW_PAGE_SIZE,
    })
  } else if (section in operationKindBySlug) {
    request = listOperations({
      kind: operationKindBySlug[section as OperationSectionSlug] as OperationKind,
      search: '',
      status: 'all',
      responseStatus: 'all',
      type: 'all',
      assignee: 'all',
      dateFrom: '',
      dateTo: '',
      includeArchived: false,
      page: 1,
      pageSize: OPERATIONS_PAGE_SIZE,
    })
  } else if (section === 'notifications') {
    request = listNotifications({
      search: '',
      channel: 'all',
      state: 'all',
      dateFrom: '',
      dateTo: '',
      page: 1,
      pageSize: OPERATIONS_PAGE_SIZE,
    })
  } else if (section === 'status-history') {
    const query = { view: 'status-history' as const, search: '', entityType: 'all', actor: 'all', outcome: 'all', dateFrom: '', dateTo: '', page: 1, pageSize: OPERATIONS_PAGE_SIZE }
    request = listStatusHistory(query)
  } else if (section === 'audit-log') {
    const query = { view: 'audit-log' as const, search: '', entityType: 'all', actor: 'all', outcome: 'all', dateFrom: '', dateTo: '', page: 1, pageSize: OPERATIONS_PAGE_SIZE }
    request = listAuditLog(query)
  } else {
    request = Promise.all((contentBySection[section] ?? []).map(kind => listAdminContent(kind)))
  }

  try {
    await request
    warmedSections.add(section)
  } catch {
    // The destination page owns its accessible error state. Prefetch failures
    // must never trap the administrator on the current page.
  }
}

export function prefetchAdminWorkspace(): void {
  const sections: AdminSectionSlug[] = [
    'applications',
    'youth',
    'volunteers',
    'programs-events',
    'content',
    'media',
    'settings',
  ]

  const run = () => {
    sections.forEach(section => void prefetchAdminSection(section))
  }

  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: 1_500 })
  } else {
    globalThis.setTimeout(run, 120)
  }
}
