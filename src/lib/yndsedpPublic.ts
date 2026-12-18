import { useEffect, useState } from 'react'
import {
  fetchYndsedpConfig,
  getCachedYndsedpConfig,
  getLastKnownYndsedpConfig,
  isCachedYndsedpConfigFresh,
  invalidateYndsedpConfig,
  type YndsedpPublicConfig,
} from '../../shared/yndsedpPublicConfig.js'

export { fetchYndsedpConfig, invalidateYndsedpConfig }
export type { YndsedpPublicConfig }

const publicContentUpdatedEvent = 'dyo:public-content-updated'
const publicContentChannelName = 'dyo-public-content'

export function useYndsedpConfig(slug: string) {
  const initialConfig = getCachedYndsedpConfig(slug) ?? getLastKnownYndsedpConfig(slug)
  const [config, setConfig] = useState<YndsedpPublicConfig | null>(initialConfig?.value ?? null)
  const [loading, setLoading] = useState(!initialConfig)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const existing = getCachedYndsedpConfig(slug)
    if (existing && isCachedYndsedpConfigFresh(slug)) {
      setConfig(existing.value)
      setLoading(false)
      setError(null)
      return () => {
        active = false
      }
    }

    const lastKnown = existing ?? getLastKnownYndsedpConfig(slug)
    if (lastKnown) {
      // A stale-but-valid snapshot is better than a false "checking" state.
      setConfig(lastKnown.value)
      setError(null)
      setLoading(false)
    } else {
      setLoading(true)
    }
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

  useEffect(() => {
    let active = true
    const refresh = () => {
      if (!active) return
      // Background refreshes reuse the current config so the card does not
      // flash "Checking admissions" after an admin status update.
      fetchYndsedpConfig(slug, { force: true })
        .then((value) => {
          if (!active) return
          setConfig(value)
          setError(null)
        })
        .catch((reason: unknown) => {
          if (!active) return
          const stale = getLastKnownYndsedpConfig(slug)
          if (stale) {
            setConfig(stale.value)
            setError(null)
            return
          }
          setError(reason instanceof Error ? reason.message : 'Admissions information is unavailable.')
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }
    window.addEventListener(publicContentUpdatedEvent, refresh)
    const channel = 'BroadcastChannel' in window ? new BroadcastChannel(publicContentChannelName) : null
    channel?.addEventListener('message', refresh)
    return () => {
      active = false
      window.removeEventListener(publicContentUpdatedEvent, refresh)
      channel?.close()
    }
  }, [slug])

  return { config, loading, error }
}
