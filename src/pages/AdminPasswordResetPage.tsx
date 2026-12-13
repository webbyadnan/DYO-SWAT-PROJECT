import { useEffect, useState, type FormEvent } from 'react'
import { CheckCircle2, Eye, EyeOff, LockKeyhole, ShieldAlert } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { adminPageTitle } from '../admin/adminTitles'
import { getAdminBasePath } from '../admin/adminPaths'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import '../admin/auth/AdminAuth.css'

type TokenStatus =
  | { state: 'checking' }
  | { state: 'valid'; expiresAt: string }
  | { state: 'invalid'; message: string }
  | { state: 'completed' }

export default function AdminPasswordResetPage() {
  const [params] = useSearchParams()
  const token = params.get('token')?.trim() ?? ''
  const adminBasePath = getAdminBasePath()
  useDocumentTitle(adminPageTitle('Reset administrator password'))
  const [status, setStatus] = useState<TokenStatus>(
    token ? { state: 'checking' } : { state: 'invalid', message: 'This password reset link is missing or invalid.' },
  )
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    if (!token) {
      setStatus({ state: 'invalid', message: 'This password reset link is missing or invalid.' })
      return
    }
    let active = true
    setStatus({ state: 'checking' })
    void fetch(`/api/admin-auth/staff-reset?token=${encodeURIComponent(token)}`, {
      headers: { Accept: 'application/json' },
    })
      .then(async (response) => {
        const body = await response.json().catch(() => ({})) as { data?: { expiresAt?: string }; error?: { message?: string } }
        if (!active) return
        if (!response.ok || !body.data?.expiresAt) {
          setStatus({
            state: 'invalid',
            message: body.error?.message || 'This password reset link is invalid, already used, or expired.',
          })
          return
        }
        setStatus({ state: 'valid', expiresAt: body.data.expiresAt })
      })
      .catch(() => {
        if (active) setStatus({ state: 'invalid', message: 'Could not verify this reset link. Try again.' })
      })
    return () => { active = false }
  }, [token])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    if (password.length < 12) {
      setFormError('Use at least 12 characters for your new password.')
      return
    }
    if (password !== confirm) {
      setFormError('Both password fields must match.')
      return
    }
    setFormError('')
    setSaving(true)
    try {
      const response = await fetch('/api/admin-auth/staff-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ token, newPassword: password }),
      })
      const body = await response.json().catch(() => ({})) as { error?: { message?: string } }
      if (!response.ok) {
        const message = body.error?.message || 'The password could not be updated.'
        if (response.status === 410) {
          setStatus({ state: 'invalid', message })
        } else {
          setFormError(message)
        }
        return
      }
      setStatus({ state: 'completed' })
    } catch {
      setFormError('Unable to reach the server. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="admin-auth">
      <section className="admin-auth__card" aria-labelledby="staff-reset-title">
        <header className="admin-auth__header">
          <div className="admin-auth__brand">
            <img
              src="/assets/images/dyo-swat-logo.png"
              alt="District Youth Office Swat"
              width={48}
              height={48}
            />
            <div>
              <span className="admin-auth__eyebrow">DYO Swat Service Desk</span>
              <strong>Account password reset</strong>
            </div>
          </div>
          <h1 id="staff-reset-title">Reset your password</h1>
          <p>One-time staff password reset links expire after 30 minutes.</p>
        </header>

        {status.state === 'checking' ? (
          <p className="admin-auth__status" role="status">Verifying reset link…</p>
        ) : null}

        {status.state === 'invalid' ? (
          <div className="admin-auth__alert admin-auth__alert--error" role="alert">
            <ShieldAlert size={18} aria-hidden="true" />
            <p>{status.message}</p>
          </div>
        ) : null}

        {status.state === 'completed' ? (
          <div className="admin-auth__alert admin-auth__alert--info" role="status">
            <CheckCircle2 size={18} aria-hidden="true" />
            <p>Your password has been updated. This reset link is now retired.</p>
          </div>
        ) : null}

        {status.state === 'valid' ? (
          <form className="admin-auth__form" onSubmit={handleSubmit} noValidate>
            {formError ? (
              <div className="admin-auth__alert admin-auth__alert--error" role="alert">
                <ShieldAlert size={18} aria-hidden="true" />
                <p>{formError}</p>
              </div>
            ) : null}

            <div className="admin-auth__field">
              <label htmlFor="reset-staff-password">New password</label>
              <div className="admin-auth__input-wrap">
                <LockKeyhole size={18} aria-hidden="true" />
                <input
                  id="reset-staff-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  minLength={12}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
                <button
                  type="button"
                  className="admin-auth__toggle"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((value) => !value)}
                >
                  {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
            </div>

            <div className="admin-auth__field">
              <label htmlFor="reset-staff-confirm">Confirm new password</label>
              <div className="admin-auth__input-wrap">
                <LockKeyhole size={18} aria-hidden="true" />
                <input
                  id="reset-staff-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  minLength={12}
                  required
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                />
              </div>
            </div>

            <button type="submit" className="admin-auth__submit" disabled={saving}>
              {saving ? 'Saving password…' : 'Set new password'}
            </button>
          </form>
        ) : null}

        <div className="admin-auth__footer">
          {adminBasePath ? (
            <Link className="admin-auth__link" to={`${adminBasePath}/sign-in`}>
              Return to sign in
            </Link>
          ) : (
            <Link className="admin-auth__link" to="/">
              Return to website
            </Link>
          )}
        </div>
      </section>
    </main>
  )
}
