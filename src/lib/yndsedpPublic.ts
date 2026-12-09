import { useEffect, useState } from 'react'
import {
  normalizeYndsedpContent,
  type YndsedpFormStatus,
  type YndsedpProgramContent,
} from '../../shared/yndsedp'

export interface YndsedpPublicConfig {
  formStatus: YndsedpFormStatus
  content: YndsedpProgramContent
  latestBatch: number
  deadline: string | null
  interviewDate: string | null
}

const CACHE_TTL_MS = 30_000
const cache = new Map<string, { storedAt: number; value: YndsedpPublicConfig }>()
const inflight = new Map<string, Promise<YndsedpPublicConfig>>()

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function normalizeConfig(payload: unknown): YndsedpPublicConfig {
  const value = asRecord(payload)
  return {
    formStatus: value.form_status === 'open' ? 'open' : 'closed',
    content: normalizeYndsedpContent(value.content),
    latestBatch: typeof value.latest_batch === 'number' ? value.latest_batch : 1,
    deadline: typeof value.deadline === 'string' ? value.deadline : null,
    interviewDate: typeof value.interview_date === 'string' ? value.interview_date : null,
  }
}

export async function fetchYndsedpConfig(
  slug: string,
  options: { force?: boolean } = {},
): Promise<YndsedpPublicConfig> {
  const cached = cache.get(slug)
  if (!options.force && cached && Date.now() - cached.storedAt < CACHE_TTL_MS) {
    return cached.value
  }

  const pending = inflight.get(slug)
  if (pending) return pending

  const request = fetch(`/api/programs/config?program_slug=${encodeURIComponent(slug)}`)
    .then(async (response) => {
      if (!response.ok) {
        throw new Error('Admissions information is unavailable right now.')
      }
      const value = normalizeConfig(await response.json())
      cache.set(slug, { storedAt: Date.now(), value })
      return value
    })
    .finally(() => {
      inflight.delete(slug)
    })

  inflight.set(slug, request)
  return request
}

export function invalidateYndsedpConfig(slug?: string) {
  if (slug) {
    cache.delete(slug)
    return
  }
  cache.clear()
}

export function useYndsedpConfig(slug: string) {
  const cached = cache.get(slug)
  const [config, setConfig] = useState<YndsedpPublicConfig | null>(cached?.value ?? null)
  const [loading, setLoading] = useState(!cached)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const existing = cache.get(slug)
    if (existing && Date.now() - existing.storedAt < CACHE_TTL_MS) {
      setConfig(existing.value)
      setLoading(false)
      setError(null)
      return () => {
        active = false
      }
    }

    setLoading(true)
    fetchYndsedpConfig(slug)
      .then((value) => {
        if (!active) return
        setConfig(value)
        setError(null)
      })
      .catch((reason: unknown) => {
        if (!active) return
        setError(reason instanceof Error ? reason.message : 'Admissions information is unavailable.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [slug])

  return { config, loading, error }
}
