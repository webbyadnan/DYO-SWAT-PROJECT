import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import ModalDialog from '../ui/ModalDialog'
import ApplicationStatusForm from './ApplicationStatusForm'
import ApplyForm from './ApplyForm'
import RegistrationForm from './RegistrationForm'
import VolunteerForm from './VolunteerForm'

type FormDialogRoute = '/register' | '/apply' | '/volunteer' | '/application-status'

interface FormDialogConfig {
  eyebrow: string
  title: string
  lead: string
}

const formDialogConfigs: Record<FormDialogRoute, FormDialogConfig> = {
  '/register': {
    eyebrow: 'Youth talent registration',
    title: 'Youth Talent Registry',
    lead: 'Help DYO Swat understand the skills, achievements and ambitions of young people across the district.',
  },
  '/apply': {
    eyebrow: 'Opportunity application',
    title: 'Apply for an opportunity',
    lead: 'Check eligibility, provide your details, upload required documents and receive a reference number without creating an account.',
  },
  '/volunteer': {
    eyebrow: 'Volunteer registration',
    title: 'Volunteer',
    lead: 'Join a verified youth volunteer pool for community, culture, awareness and emergency-support activities coordinated by DYO Swat.',
  },
  '/application-status': {
    eyebrow: 'Application status',
    title: 'Application status',
    lead: 'Use the reference number from your confirmation together with the phone number submitted in the form.',
  },
}

interface ActiveFormDialog {
  route: FormDialogRoute
  opportunityId?: string
  sequence: number
}

function normalizePathname(pathname: string): string {
  if (pathname.length > 1) {
    return pathname.replace(/\/+$/, '')
  }

  return pathname
}

function isFormDialogRoute(pathname: string): pathname is FormDialogRoute {
  return pathname in formDialogConfigs
}

function renderForm(dialog: ActiveFormDialog) {
  const key = `${dialog.route}-${dialog.sequence}`

  switch (dialog.route) {
    case '/register':
      return <RegistrationForm key={key} />
    case '/apply':
      return <ApplyForm key={key} opportunityId={dialog.opportunityId} />
    case '/volunteer':
      return <VolunteerForm key={key} />
    case '/application-status':
      return <ApplicationStatusForm key={key} />
  }
}

export default function FormDialogProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<ActiveFormDialog | null>(null)
  const sequenceRef = useRef(0)
  const location = useLocation()
  const previousLocationKeyRef = useRef(location.key)

  const closeForm = useCallback(() => {
    setDialog(null)
  }, [])

  useEffect(() => {
    if (previousLocationKeyRef.current === location.key) {
      return
    }

    previousLocationKeyRef.current = location.key
    setDialog(null)
  }, [location.key])

  // A route change can happen with the same history key (for example when a
  // link is opened programmatically). Never keep a form modal over a new page.
  useEffect(() => {
    setDialog(null)
  }, [location.pathname])

  useEffect(() => {
    const handleDocumentClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }

      const target = event.target

      if (!(target instanceof Element)) {
        return
      }

      const link = target.closest('a[href]')

      if (!(link instanceof HTMLAnchorElement)) {
        return
      }

      if (link.target === '_blank' || link.hasAttribute('download')) {
        return
      }

      const destination = new URL(link.href, window.location.href)

      if (destination.origin !== window.location.origin) {
        return
      }

      const route = normalizePathname(destination.pathname)

      if (!isFormDialogRoute(route)) {
        return
      }

      // Stop React Router from also handling the click; the form opens in place.
      event.preventDefault()
      event.stopPropagation()
      sequenceRef.current += 1
      setDialog({
        route,
        opportunityId:
          route === '/apply'
            ? destination.searchParams.get('opportunity') ?? undefined
            : undefined,
        sequence: sequenceRef.current,
      })
    }

    document.addEventListener('click', handleDocumentClick, true)

    return () => {
      document.removeEventListener('click', handleDocumentClick, true)
    }
  }, [])

  const activeConfig = dialog ? formDialogConfigs[dialog.route] : null

  return (
    <>
      {children}
      <ModalDialog
        open={dialog !== null}
        onClose={closeForm}
        eyebrow={activeConfig?.eyebrow ?? 'Online service'}
        title={activeConfig?.title ?? 'Loading form'}
        lead={activeConfig?.lead}
        titleId="form-dialog-title"
      >
        {dialog ? renderForm(dialog) : null}
      </ModalDialog>
    </>
  )
}
