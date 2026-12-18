import {
  normalizeYndsedpContent,
  type YndsedpFormStatus,
  type YndsedpProgramContent,
} from './yndsedp.js'

export interface YndsedpPublicConfig {
  formStatus: YndsedpFormStatus
  content: YndsedpProgramContent
  latestBatch: number
  deadline: string | null
  interviewDate: string | null
}

const CACHE_TTL_MS = 30_000
const STORAGE_PREFIX = 'dyo-yndsedp-config:'
const cache = new Map<string, { storedAt: number; value: YndsedpPublicConfig }>()
const inflight = new Map<string, Promise<YndsedpPublicConfig>>()
const cacheGeneration = new Map<string, number>()

function storageKey(slug: string): string {
  return `${STORAGE_PREFIX}${slug}`
}

function readStoredConfig(slug: string): { storedAt: number; value: YndsedpPublicConfig } | undefined {
  if (typeof window === 'undefined') return undefined
  try {
    const raw = window.sessionStorage.getItem(storageKey(slug))
    if (!raw) return undefined
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return undefined
    const record = parsed as Record<string, unknown>
    if (typeof record.storedAt !== 'number' || !('value' in record)) return undefined
    const value = normalizeConfig(record.value)
    const cached = { storedAt: record.storedAt, value }
    cache.set(slug, cached)
    return cached
  } catch {
    return undefined
  }
}

function writeStoredConfig(slug: string, value: YndsedpPublicConfig, storedAt: number): void {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(storageKey(slug), JSON.stringify({ storedAt, value }))
  } catch {
    // Storage is a best-effort performance/cache aid.
  }
}

export function getCachedYndsedpConfig(slug: string) {
  return cache.get(slug)
}

export function getLastKnownYndsedpConfig(slug: string) {
  return cache.get(slug) ?? readStoredConfig(slug)
}

export function isCachedYndsedpConfigFresh(slug: string) {
  const cached = cache.get(slug)
  return Boolean(cached && Date.now() - cached.storedAt < CACHE_TTL_MS)
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function normalizeConfig(payload: unknown): YndsedpPublicConfig {
  const value = asRecord(payload)
  const content = normalizeYndsedpContent(value.content)
  const statusFromPayload =
    value.form_status === 'open' || value.form_status === 'closed' ? value.form_status : undefined
  const formStatus = statusFromPayload ?? content.formStatus ?? 'closed'
  return {
    formStatus,
    content: { ...content, formStatus },
    latestBatch: typeof value.latest_batch === 'number' ? value.latest_batch : 1,
    deadline: typeof value.deadline === 'string' ? value.deadline : null,
    interviewDate: typeof value.interview_date === 'string' ? value.interview_date : null,
  }
}

export async function fetchYndsedpConfig(
  slug: string,
  options: { force?: boolean } = {},
): Promise<YndsedpPublicConfig> {
  if (options.force) invalidateYndsedpConfig(slug)

  const cached = getCachedYndsedpConfig(slug)
  if (!options.force && isCachedYndsedpConfigFresh(slug) && cached) {
    return cached.value
  }

  const pending = inflight.get(slug)
  if (pending) return pending

  const generation = cacheGeneration.get(slug) ?? 0
  let request: Promise<YndsedpPublicConfig>
  request = fetch(`/api/programs/config?program_slug=${encodeURIComponent(slug)}`, { cache: 'no-store' })
    .then(async (response) => {
      if (!response.ok) {
        throw new Error('Admissions information is unavailable right now.')
      }
      const value = normalizeConfig(await response.json())
      if (cacheGeneration.get(slug) !== generation) return fetchYndsedpConfig(slug)
      const storedAt = Date.now()
      cache.set(slug, { storedAt, value })
      writeStoredConfig(slug, value, storedAt)
      return value
    })
    .catch((error: unknown) => {
      // Preserve last known good config (including sessionStorage) over hardcoded defaults.
      const stale = getLastKnownYndsedpConfig(slug)
      if (stale) return stale.value
      throw error
    })
    .finally(() => {
      if (inflight.get(slug) === request) inflight.delete(slug)
    })

  inflight.set(slug, request)
  return request
}

export function invalidateYndsedpConfig(slug?: string) {
  if (slug) {
    cacheGeneration.set(slug, (cacheGeneration.get(slug) ?? 0) + 1)
    cache.delete(slug)
    inflight.delete(slug)
    // Keep sessionStorage as last-known-good fallback; successful fetch overwrites it.
    return
  }
  const slugs = new Set([...cache.keys(), ...inflight.keys()])
  for (const key of slugs) {
    cacheGeneration.set(key, (cacheGeneration.get(key) ?? 0) + 1)
  }
  cache.clear()
  inflight.clear()
}
