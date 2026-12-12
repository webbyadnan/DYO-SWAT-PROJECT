import { useEffect, useRef, useState } from 'react'

interface ApiEnvelope<T> {
  data: T
}

interface CachedPublicContent {
  data: unknown
  storedAt: number
}

const publicContentCache = new Map<string, CachedPublicContent>()
const pendingPublicRequests = new Map<string, Promise<unknown>>()
const publicContentTtlMs = 5 * 60 * 1000
const publicContentChannelName = 'dyo-public-content'
const publicContentUpdatedEvent = 'dyo:public-content-updated'
const publicLoadingListeners = new Set<() => void>()

function notifyPublicLoadingListeners(): void {
  publicLoadingListeners.forEach((listener) => listener())
}

export function subscribePublicContentLoading(listener: () => void): () => void {
  publicLoadingListeners.add(listener)
  return () => publicLoadingListeners.delete(listener)
}

export function getPublicContentLoadingSnapshot(): boolean {
  return pendingPublicRequests.size > 0
}

export function clearPublicContentCache(notifyOtherTabs = false): void {
  publicContentCache.clear()
  pendingPublicRequests.clear()
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event(publicContentUpdatedEvent))
  if (notifyOtherTabs && 'BroadcastChannel' in window) {
    const channel = new BroadcastChannel(publicContentChannelName)
    channel.postMessage({ type: 'content-updated', updatedAt: Date.now() })
    channel.close()
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isValidPublicPayload(body: unknown, path: string): boolean {
  if (!isRecord(body) || !('data' in body)) return false

  const data = body.data
  if (path.includes('pageSize=')) {
    return isRecord(data) && Array.isArray(data.items) && data.items.every(isRecord)
  }

  return data === null || isRecord(data)
}

interface PublicContentState<T> {
  data: T
  error: string | null
  isLive: boolean
  isLoading: boolean
}

export function usePublicContent<T>(path: string, fallback: T): PublicContentState<T> {
  const initialCache = publicContentCache.get(path)
  const [state, setState] = useState<PublicContentState<T>>({
    data: (initialCache?.data as T | undefined) ?? fallback,
    error: null,
    isLive: Boolean(initialCache),
    isLoading: !initialCache,
  })
  const fallbackRef = useRef(fallback)
  fallbackRef.current = fallback

  useEffect(() => {
    let active = true

    async function request(): Promise<T> {
      const existing = pendingPublicRequests.get(path)
      if (existing) return existing as Promise<T>
      const pending = (async () => {
        const response = await fetch(path, {
          cache: 'no-store',
          headers: { accept: 'application/json' },
        })
        if (!response.ok) throw new Error(`Request failed with status ${response.status}`)
        const body: unknown = await response.json()
        if (!isValidPublicPayload(body, path)) throw new Error('Public content response was incomplete.')
        const data = (body as ApiEnvelope<T>).data
        publicContentCache.set(path, { data, storedAt: Date.now() })
        return data
      })().finally(() => {
        pendingPublicRequests.delete(path)
        notifyPublicLoadingListeners()
      })
      pendingPublicRequests.set(path, pending)
      notifyPublicLoadingListeners()
      return pending
    }

    async function load(force = false): Promise<void> {
      const cached = publicContentCache.get(path)
      if (!force && cached && Date.now() - cached.storedAt < publicContentTtlMs) {
        setState({ data: cached.data as T, error: null, isLive: true, isLoading: false })
        return
      }
      try {
        const data = await request()
        if (active) setState({ data, error: null, isLive: true, isLoading: false })
      } catch (error) {
        if (!active) return
        setState({
          data: (cached?.data as T | undefined) ?? fallbackRef.current,
          error: error instanceof Error ? error.message : 'Public content could not be loaded.',
          isLive: Boolean(cached),
          isLoading: false,
        })
      }
    }

    void load()
    const refreshWhenStale = () => {
      const cached = publicContentCache.get(path)
      if (!cached || Date.now() - cached.storedAt >= publicContentTtlMs) void load(true)
    }
    window.addEventListener('focus', refreshWhenStale)
    const refreshAfterAdminUpdate = () => {
      publicContentCache.delete(path)
      void load(true)
    }
    window.addEventListener(publicContentUpdatedEvent, refreshAfterAdminUpdate)
    const channel = 'BroadcastChannel' in window ? new BroadcastChannel(publicContentChannelName) : null
    channel?.addEventListener('message', refreshAfterAdminUpdate)
    return () => {
      active = false
      window.removeEventListener('focus', refreshWhenStale)
      window.removeEventListener(publicContentUpdatedEvent, refreshAfterAdminUpdate)
      channel?.close()
    }
  }, [path])

  return state
}
