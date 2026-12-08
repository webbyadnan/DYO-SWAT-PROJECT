import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { AdminSession } from '../../../shared/adminApi'
import type { AdminRouteStatus } from './routePolicy'
import { createBrowserAdminAuthService } from './sessionGateway'
import type { AdminAuthNotice } from './sessionNotice'
import type { AdminSessionResult } from './sessionService'
import { clearAdminApiCache } from '../../lib/adminApiClient'
import { recordAdminLoginAudit } from '../staffApi'

interface AdminAuthContextValue {
  status: AdminRouteStatus
  admin: AdminSession | null
  notice: AdminAuthNotice | null
  refresh: (showNotice?: boolean, preserveWorkspace?: boolean) => Promise<void>
  signIn: (email: string, password: string) => Promise<AdminSessionResult<AdminSession>>
  requestRecovery: (email: string) => Promise<AdminSessionResult<true>>
  signOut: () => Promise<AdminSessionResult<true>>
  clearNotice: () => void
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null)
const refreshIntervalMs = 5 * 60 * 1000

function statusForNotice(notice: AdminAuthNotice): AdminRouteStatus {
  switch (notice.code) {
    case 'configuration':
      return 'configuration'
    case 'denied':
      return 'denied'
    case 'offline':
      return 'offline'
    case 'service_error':
    case 'unknown':
      return 'error'
    default:
      return 'unauthenticated'
  }
}

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const service = useMemo(() => createBrowserAdminAuthService(), [])
  const inFlight = useRef<Promise<void> | null>(null)
  const [status, setStatus] = useState<AdminRouteStatus>('checking')
  const [admin, setAdmin] = useState<AdminSession | null>(null)
  const [notice, setNotice] = useState<AdminAuthNotice | null>(null)

  const refresh = useCallback((showNotice = false, preserveWorkspace = false) => {
    if (inFlight.current) return inFlight.current

    setStatus((current) => preserveWorkspace && current === 'authenticated' ? current : 'checking')
    const request = service.restore()
      .then((result) => {
        if (result.ok) {
          setAdmin(result.value)
          setStatus('authenticated')
          setNotice(null)
          return
        }
        setAdmin(null)
        setStatus(statusForNotice(result.notice))
        const persistentNotice = result.notice.code === 'expired' || result.notice.code === 'refresh_failed'
        setNotice(persistentNotice || (showNotice && result.notice.code !== 'no_session') ? result.notice : null)
        if (result.notice.code === 'denied') void service.signOut()
      })
      .finally(() => {
        inFlight.current = null
      })

    inFlight.current = request
    return request
  }, [service])

  const signIn = useCallback(async (email: string, password: string) => {
    setStatus('checking')
    setNotice(null)
    const result = await service.signIn(email, password)

    if (result.ok) {
      setAdmin(result.value)
      setStatus('authenticated')
      setNotice(null)
      void recordAdminLoginAudit().catch(() => undefined)
    } else {
      setAdmin(null)
      setStatus(statusForNotice(result.notice))
      setNotice(result.notice)
    }
    return result
  }, [service])

  const requestRecovery = useCallback(async (email: string) => {
    setNotice(null)
    const result = await service.requestPasswordRecovery(email)
    if (!result.ok) setNotice(result.notice)
    return result
  }, [service])

  const signOut = useCallback(async () => {
    setStatus('checking')
    clearAdminApiCache()
    const result = await service.signOut()
    setAdmin(null)
    setStatus('unauthenticated')
    setNotice(result.ok ? null : result.notice)
    return result
  }, [service])

  const clearNotice = useCallback(() => setNotice(null), [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') void refresh(false, true)
    }
    const interval = window.setInterval(() => void refresh(false, true), refreshIntervalMs)

    window.addEventListener('focus', refreshWhenVisible)
    document.addEventListener('visibilitychange', refreshWhenVisible)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', refreshWhenVisible)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
    }
  }, [refresh])

  const value = useMemo<AdminAuthContextValue>(() => ({
    status,
    admin,
    notice,
    refresh,
    signIn,
    requestRecovery,
    signOut,
    clearNotice,
  }), [status, admin, notice, refresh, signIn, requestRecovery, signOut, clearNotice])

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>
}

export function useAdminAuth(): AdminAuthContextValue {
  const context = useContext(AdminAuthContext)
  if (!context) throw new Error('Admin authentication context is missing.')
  return context
}
