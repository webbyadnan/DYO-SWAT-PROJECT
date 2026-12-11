export interface RecentSubmission {
  referenceNumber: string
  kind: string
  submittedAt: string
}

const STORAGE_KEY = 'dyo-public-submission-history-v1'
const MAX_ITEMS = 12
const trackableKinds = new Set(['applications', 'youth-registrations', 'volunteers'])

function isRecentSubmission(value: unknown): value is RecentSubmission {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return typeof item.referenceNumber === 'string'
    && typeof item.kind === 'string'
    && trackableKinds.has(item.kind)
    && typeof item.submittedAt === 'string'
}

export function readRecentSubmissions(): RecentSubmission[] {
  if (typeof window === 'undefined') return []

  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(parsed) ? parsed.filter(isRecentSubmission).slice(0, MAX_ITEMS) : []
  } catch {
    return []
  }
}

export function rememberSubmission(submission: RecentSubmission): void {
  if (typeof window === 'undefined') return

  try {
    const current = readRecentSubmissions().filter(
      (item) => item.referenceNumber !== submission.referenceNumber,
    )
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([submission, ...current].slice(0, MAX_ITEMS)),
    )
  } catch {
    // A completed server submission must never fail just because the browser
    // blocks or has exhausted local storage.
  }
}

export function clearRecentSubmissions(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // The history is a convenience only; browsers may disable local storage.
  }
}

export function submissionKindLabel(kind: string): string {
  const labels: Record<string, string> = {
    applications: 'Opportunity application',
    'youth-registrations': 'Youth talent profile',
    volunteers: 'Volunteer registration',
  }
  return labels[kind] ?? 'DYO submission'
}
