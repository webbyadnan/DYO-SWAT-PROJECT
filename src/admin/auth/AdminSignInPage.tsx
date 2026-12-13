import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Eye, EyeOff, LockKeyhole, Mail, RefreshCw, ShieldCheck } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { adminPageTitle } from '../adminTitles'
import { getAdminBasePath } from '../adminPaths'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import { useAdminAuth } from './AdminAuthProvider'
import { readAdminRedirectState, resolveAdminRedirect } from './routePolicy'
import './AdminAuth.css'

type AuthMode = 'sign-in' | 'recovery'

export default function AdminSignInPage() {
  const { status, notice, signIn, requestRecovery, refresh, clearNotice } = useAdminAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const base = getAdminBasePath()
  const emailRef = useRef<HTMLInputElement>(null)
  const alertRef = useRef<HTMLDivElement>(null)
  const [mode, setMode] = useState<AuthMode>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [recoverySent, setRecoverySent] = useState(false)
  const [remainingLockSeconds, setRemainingLockSeconds] = useState(0)

  const from = readAdminRedirectState(location.state)

  useDocumentTitle(adminPageTitle(mode === 'sign-in' ? 'Administrator sign in' : 'Password recovery'))

  useEffect(() => {
    emailRef.current?.focus()
  }, [mode])

  useEffect(() => {
    if (notice) alertRef.current?.focus()
  }, [notice])

  useEffect(() => {
    setRemainingLockSeconds(notice?.retryAfterSeconds ?? 0)
  }, [notice])

  useEffect(() => {
    if (remainingLockSeconds <= 0) return
    const timer = window.setInterval(() => {
      setRemainingLockSeconds((seconds) => Math.max(0, seconds - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [remainingLockSeconds > 0])

  const lockTime = remainingLockSeconds > 0
    ? `${String(Math.floor(remainingLockSeconds / 3600)).padStart(2, '0')}:${String(Math.floor((remainingLockSeconds % 3600) / 60)).padStart(2, '0')}:${String(remainingLockSeconds % 60).padStart(2, '0')}`
    : ''

  const switchMode = (nextMode: AuthMode) => {
    clearNotice()
    setRecoverySent(false)
    setMode(nextMode)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return

    setSubmitting(true)
    setRecoverySent(false)
    clearNotice()

    const result = mode === 'sign-in'
      ? await signIn(email, password)
      : await requestRecovery(email)

    setSubmitting(false)

    if (!result.ok) return
    if (mode === 'sign-in') {
      navigate(resolveAdminRedirect(from, base), { replace: true })
    } else {
      setRecoverySent(true)
    }
  }

  const isBusy = submitting || status === 'checking'

  return (
    <main className="admin-auth">
      <section className="admin-auth__card" aria-labelledby="admin-auth-title">
        <div className="admin-auth__brand">
          <span className="admin-auth__mark"><img src="/assets/images/dyo-swat-logo.png" alt="" /></span>
          <span><strong>DYO Swat</strong><small>District Youth Office Swat</small></span>
        </div>

        <div className="admin-auth__heading">
          <span className="admin-auth__badge"><ShieldCheck size={15} aria-hidden="true" /> Administrator sign in</span>
          <h1 id="admin-auth-title" tabIndex={-1}>{mode === 'sign-in' ? 'Welcome to the Service Desk' : 'Request password recovery'}</h1>
          <p>{mode === 'sign-in'
            ? 'Sign in with the administrator account issued by DYO Swat. Registration is not available.'
            : 'Enter the administrator email address. Recovery instructions are sent only to eligible accounts.'}</p>
        </div>

        {notice ? (
          <div
            className="admin-auth__alert admin-auth__alert--error"
            ref={alertRef}
            role="alert"
            tabIndex={-1}
          >
            <span>{notice.message}</span>
            {notice.code === 'rate_limited' && lockTime ? <strong>Try again in {lockTime}</strong> : null}
            {notice.requestId ? <small>Reference: {notice.requestId}</small> : null}
            {notice.code === 'offline' || notice.code === 'service_error' ? (
              <button type="button" className="admin-auth__retry" onClick={() => void refresh(true)}>
                <RefreshCw size={14} aria-hidden="true" /> Retry
              </button>
            ) : null}
          </div>
        ) : null}

        {recoverySent ? (
          <div className="admin-auth__alert admin-auth__alert--success" role="status" tabIndex={-1}>
            If the address is eligible, recovery instructions have been sent. Check your inbox.
          </div>
        ) : null}

        <form className="admin-auth__form" onSubmit={(event) => void handleSubmit(event)} noValidate={false}>
          <label className="admin-auth__field">
            <span>Email address</span>
            <span className="admin-auth__input-wrap">
              <Mail size={17} aria-hidden="true" />
              <input
                ref={emailRef}
                type="email"
                name="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="administrator@example.org"
                disabled={isBusy}
              />
            </span>
          </label>

          {mode === 'sign-in' ? (
            <label className="admin-auth__field">
              <span>Password</span>
              <span className="admin-auth__input-wrap">
                <LockKeyhole size={17} aria-hidden="true" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  disabled={isBusy}
                />
                <button
                  type="button"
                  className="admin-auth__visibility"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                  disabled={isBusy}
                >
                  {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                </button>
              </span>
            </label>
          ) : null}

          <button className="admin-auth__submit" type="submit" disabled={isBusy}>
            {isBusy ? 'Please wait…' : mode === 'sign-in' ? 'Sign in' : 'Send recovery instructions'}
          </button>
        </form>

        <div className="admin-auth__footer">
          {mode === 'sign-in' ? (
            <button type="button" className="admin-auth__link" onClick={() => switchMode('recovery')} disabled={isBusy}>
              Forgot your password?
            </button>
          ) : (
            <button type="button" className="admin-auth__link" onClick={() => switchMode('sign-in')} disabled={isBusy}>
              Back to sign in
            </button>
          )}
        </div>
      </section>
    </main>
  )
}
