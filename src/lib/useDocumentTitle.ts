import { useEffect } from 'react'

/** Keeps the browser tab title in sync with the mounted route. */
export function useDocumentTitle(title: string): void {
  useEffect(() => {
    document.title = title
  }, [title])
}
