import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import {
  getPublicContentLoadingSnapshot,
  subscribePublicContentLoading,
} from '../../lib/publicApi'
import PublicRouteSkeleton from './PublicRouteSkeleton'

export default function PublicContentBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const loading = useSyncExternalStore(
    subscribePublicContentLoading,
    getPublicContentLoadingSnapshot,
    () => false,
  )
  const [settledPath, setSettledPath] = useState('')

  useEffect(() => {
    setSettledPath('')
  }, [pathname])

  useEffect(() => {
    if (loading) return
    const timer = window.setTimeout(() => setSettledPath(pathname), 80)
    return () => window.clearTimeout(timer)
  }, [loading, pathname])

  const pending = loading || settledPath !== pathname
  const pageOwnsSkeleton =
    pathname === '/' ||
    [
      '/events',
      '/gallery',
      '/jawan-markaz',
      '/mentors',
      '/news',
      '/officials',
      '/opportunities',
      '/projects',
      '/services',
    ].includes(pathname) ||
    pathname.startsWith('/events/') ||
    pathname.startsWith('/opportunities/') ||
    pathname.startsWith('/programs/')

  return (
    <>
      {pending && !pageOwnsSkeleton ? <PublicRouteSkeleton /> : null}
      <div hidden={pending && !pageOwnsSkeleton}>{children}</div>
    </>
  )
}
