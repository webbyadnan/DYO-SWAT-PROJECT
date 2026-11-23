import { useEffect, useRef, type RefObject } from 'react'

export function useScrollToMessage(visible: boolean): RefObject<HTMLDivElement | null> {
  const messageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!visible) return
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    messageRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'center',
    })
  }, [visible])

  return messageRef
}
