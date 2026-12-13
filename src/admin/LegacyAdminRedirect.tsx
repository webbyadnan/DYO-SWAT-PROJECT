import { Navigate, useLocation } from 'react-router-dom'
import { getAdminBasePath } from './adminPaths'

/**
 * Compatibility redirect for old `/admin...` bookmarks. The canonical
 * operations route stays `/dyo-admin`; authorization and session checks are
 * unchanged after the redirect.
 */
const legacyAliases: Record<string, string> = {
  '': '',
  dashboard: '',
  overview: '',
  login: '/sign-in',
  'sign-in': '/sign-in',
  interviewer: '/interviewer/login',
  'interview-desk': '/interview-desk',
}

export default function LegacyAdminRedirect() {
  const { pathname, search, hash } = useLocation()
  const base = getAdminBasePath()
  const suffix = pathname.replace(/^\/admin\/?/, '').replace(/\/+$/, '')
  const mapped = suffix in legacyAliases ? legacyAliases[suffix] : `/${suffix}`
  const target = mapped === ''
    ? base
    : mapped === '/sign-in'
      ? `${base}/sign-in`
      : mapped.startsWith('/interviewer') || mapped === '/interview-desk'
        ? mapped
        : `${base}${mapped}`

  return <Navigate to={`${target}${search}${hash}`} replace />
}
