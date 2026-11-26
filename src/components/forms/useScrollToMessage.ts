import { useEffect, useRef, type RefObject } from 'react'

function scrollableParent(element: HTMLElement): HTMLElement | null {
  let parent = element.parentElement

  while (parent) {
    const overflowY = window.getComputedStyle(parent).overflowY
    const canScroll =
      /(auto|scroll|overlay)/.test(overflowY) && parent.scrollHeight > parent.clientHeight

    if (canScroll) {
      return parent
    }

    parent = parent.parentElement
  }

  return null
}

export function useScrollToMessage(visible: boolean): RefObject<HTMLDivElement | null> {
  const messageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!visible) return

    const message = messageRef.current
    const scroller = message ? scrollableParent(message) : null

    if (!message || !scroller) return

    const scrollerRect = scroller.getBoundingClientRect()
    const messageRect = message.getBoundingClientRect()
    const target =
      scroller.scrollTop +
      (messageRect.top - scrollerRect.top) -
      (scroller.clientHeight - messageRect.height) / 2

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    scroller.scrollTo({
      top: Math.max(0, target),
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    })
  }, [visible])

  return messageRef
}
