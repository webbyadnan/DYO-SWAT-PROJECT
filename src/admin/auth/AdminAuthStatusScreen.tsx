import { useEffect, useRef } from 'react'
import { RefreshCw, WifiOff } from 'lucide-react'
import NotFoundPage from '../../pages/NotFoundPage'
import type { AdminAuthNotice } from './sessionNotice'
import type { AdminRouteDecision } from './routePolicy'
import AdminBootShell from '../components/AdminBootShell'
import { PAGE_NOT_FOUND_TITLE, adminPageTitle } from '../adminTitles'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import './AdminAuth.css'

type StatusDecision = Extract<AdminRouteDecision, 'checking' | 'concealed' | 'retry' | 'unavailable'>

interface AdminAuthStatusScreenProps {
  decision: StatusDecision
  notice: AdminAuthNotice | null
  onRetry: () => void
}

export default function AdminAuthStatusScreen({ decision, notice, onRetry }: AdminAuthStatusScreenProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    headingRef.current?.focus()
  }, [decision])

  useDocumentTitle(
    decision === 'concealed' || decision === 'unavailable'
      ? PAGE_NOT_FOUND_TITLE
      : adminPageTitle(decision === 'checking' ? 'Opening administrator workspace' : 'Workspace unavailable'),
  )

  if (decision === 'concealed' || decision === 'unavailable') {
    return <NotFoundPage />
  }

  if (decision === 'checking') {
    return <AdminBootShell />
  }

  return (
    <main className="admin-auth admin-auth--status">
      <div className="admin-auth__status-card" role="alert">
        <span className="admin-auth__status-icon"><WifiOff size={24} aria-hidden="true" /></span>
        <h1 ref={headingRef} tabIndex={-1}>Workspace temporarily unavailable</h1>
        <p>{notice?.message ?? 'The workspace could not be reached. Check your connection and try again.'}</p>
        {notice?.requestId ? <small>Reference: {notice.requestId}</small> : null}
        <button type="button" className="admin-auth__submit admin-auth__submit--compact" onClick={onRetry}>
          <RefreshCw size={16} aria-hidden="true" /> Try again
        </button>
      </div>
    </main>
  )
}
