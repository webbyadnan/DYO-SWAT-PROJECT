import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from 'react'

const referencePrefixes = {
  registration: 'REG',
  application: 'APP',
  volunteer: 'VOL',
} as const

export type MockSubmissionKind = keyof typeof referencePrefixes

function createReference(kind: MockSubmissionKind): string {
  const suffix = Math.floor(100000 + Math.random() * 900000)
  return `${referencePrefixes[kind]}-${suffix}`
}

export interface MockSubmission {
  reference: string | null
  submitted: boolean
  handleSubmit: (event: FormEvent<HTMLFormElement>) => void
  reset: () => void
}

export function useMockSubmission(kind: MockSubmissionKind): MockSubmission {
  const [reference, setReference] = useState<string | null>(null)

  const handleSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()

      if (!event.currentTarget.reportValidity()) {
        return
      }

      setReference(createReference(kind))
    },
    [kind],
  )

  const reset = useCallback(() => {
    setReference(null)
  }, [])

  return { reference, submitted: reference !== null, handleSubmit, reset }
}

export function useScrollToMessage(visible: boolean): RefObject<HTMLDivElement | null> {
  const messageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!visible) {
      return
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    messageRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'center',
    })
  }, [visible])

  return messageRef
}
