import { lazy, Suspense } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import NotFoundPage from '../../pages/NotFoundPage'
import { getAdminBasePath } from '../adminPaths'
import { AdminAuthProvider, useAdminAuth } from './AdminAuthProvider'
import AdminAuthStatusScreen from './AdminAuthStatusScreen'
import AdminSignInPage from './AdminSignInPage'
import {
  decideAdminRoute,
  isAdminSignInPath,
  readAdminRedirectState,
  resolveAdminRedirect,
} from './routePolicy'

const AdminPreviewPage = lazy(() => import('../AdminPreviewPage'))

function AdminAuthGate() {
  const { status, notice, refresh } = useAdminAuth()
  const location = useLocation()
  const base = getAdminBasePath()

  if (!base) return <NotFoundPage />

  const signInPath = `${base}/sign-in`
  const isSignInPath = isAdminSignInPath(location.pathname, base)
  const decision = decideAdminRoute(status, isSignInPath)

  if (decision === 'checking') {
    return <AdminAuthStatusScreen decision="checking" notice={notice} onRetry={() => undefined} />
  }

  if (decision === 'sign-in') {
    if (isSignInPath) return <AdminSignInPage />
    return <Navigate to={signInPath} replace state={{ from: location.pathname }} />
  }

  if (decision === 'render-workspace') {
    return (
      <Suspense fallback={<AdminAuthStatusScreen decision="checking" notice={null} onRetry={() => undefined} />}>
        <AdminPreviewPage />
      </Suspense>
    )
  }

  if (decision === 'redirect-workspace') {
    const from = readAdminRedirectState(location.state)
    return <Navigate to={resolveAdminRedirect(from, base)} replace />
  }

  if (decision === 'concealed' || decision === 'retry' || decision === 'unavailable') {
    return <AdminAuthStatusScreen decision={decision} notice={notice} onRetry={() => void refresh(true)} />
  }

  return null
}

export default function AdminAuthRoute() {
  return (
    <AdminAuthProvider>
      <AdminAuthGate />
    </AdminAuthProvider>
  )
}
