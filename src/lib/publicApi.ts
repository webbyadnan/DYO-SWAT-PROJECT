import { useEffect, useRef, useState } from 'react'

interface ApiEnvelope<T> {
  data: T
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
  const [state, setState] = useState<PublicContentState<T>>({
    data: fallback,
    error: null,
    isLive: false,
    isLoading: true,
  })
  const fallbackRef = useRef(fallback)
  fallbackRef.current = fallback

  useEffect(() => {
    const controller = new AbortController()

    async function load(): Promise<void> {
      try {
        const response = await fetch(path, {
          headers: { accept: 'application/json' },
          signal: controller.signal,
        })
        if (!response.ok) throw new Error(`Request failed with status ${response.status}`)
        const body: unknown = await response.json()
        if (!isValidPublicPayload(body, path)) {
          throw new Error('Public content response was incomplete.')
        }
        setState({ data: (body as ApiEnvelope<T>).data, error: null, isLive: true, isLoading: false })
      } catch (error) {
        if (controller.signal.aborted) return
        setState({
          data: fallbackRef.current,
          error: error instanceof Error ? error.message : 'Public content could not be loaded.',
          isLive: false,
          isLoading: false,
        })
      }
    }

    void load()
    return () => controller.abort()
  }, [path])

  return state
}
