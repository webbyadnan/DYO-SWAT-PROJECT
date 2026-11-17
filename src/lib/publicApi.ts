import { useEffect, useState } from 'react'

interface ApiEnvelope<T> {
  data: T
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

  useEffect(() => {
    const controller = new AbortController()

    async function load(): Promise<void> {
      try {
        const response = await fetch(path, {
          headers: { accept: 'application/json' },
          signal: controller.signal,
        })
        if (!response.ok) throw new Error(`Request failed with status ${response.status}`)
        const body = await response.json() as ApiEnvelope<T>
        setState({ data: body.data, error: null, isLive: true, isLoading: false })
      } catch (error) {
        if (controller.signal.aborted) return
        setState({
          data: fallback,
          error: error instanceof Error ? error.message : 'Public content could not be loaded.',
          isLive: false,
          isLoading: false,
        })
      }
    }

    void load()
    return () => controller.abort()
  }, [fallback, path])

  return state
}
