import { useEffect, useState } from 'react'
import type { PublicFormOptions } from '../../shared/publicContent'
import { defaultSwatLocations, type SwatLocationOptions } from '../data/swatLocations'

function mapOptions(data: PublicFormOptions): SwatLocationOptions {
  const tehsils = data.tehsils.map((label) => ({ value: label, label }))
  const localitiesByTehsil = Object.fromEntries(data.tehsils.map((tehsil) => [
    tehsil,
    (data.localitiesByTehsil[tehsil] ?? []).map((label) => ({ value: label, label })),
  ]))
  return tehsils.length ? { tehsils, localitiesByTehsil } : defaultSwatLocations
}

export function useSwatLocationOptions(): SwatLocationOptions {
  const [options, setOptions] = useState<SwatLocationOptions>(defaultSwatLocations)

  useEffect(() => {
    const controller = new AbortController()

    async function load(): Promise<void> {
      try {
        const response = await fetch('/api/public/form-options', {
          headers: { accept: 'application/json' },
          signal: controller.signal,
        })
        if (!response.ok) return
        const payload = await response.json() as { data?: PublicFormOptions }
        if (payload.data) setOptions(mapOptions(payload.data))
      } catch {
        // Aborted requests (unmount, StrictMode remount, navigation) are expected.
      }
    }

    void load()
    return () => controller.abort()
  }, [])

  return options
}
