import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, LockKeyhole, LogOut, ShieldCheck } from 'lucide-react'
import { showToast } from '../../components/ui/toast'
import { changeOwnAdminPassword } from '../staffApi'
import { useAdminAuth } from './AdminAuthProvider'
import './AdminAuth.css'

export default function AdminForcePasswordChange() {
  const { admin, refresh, signOut } = useAdminAuth()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    if (password.length < 12) {
      setError('Use at least 12 characters for your new password.')
      return
    }
    if (password !== confirm) {
      setError('Both password fields must match.')
      return
    }
    setError('')
    setSaving(true)
    try {
      await changeOwnAdminPassword(password)
      showToast({ title: 'Password updated', message: 'Your new password is active.', variant: 'success' })
      await refresh(false, false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your password could not be updated. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="admin-auth">
      <section className="admin-auth__card" aria-labelledby="force-password-title">
        <header className="admin-auth__header">
          <div className="admin-auth__brand">
            <img
              src="/assets/images/District Youth Affairs Swat Logo.png"
              alt="District Youth Office Swat"
              width={48}
              height={48}
            />
            <div>
              <span className="admin-auth__eyebrow">DYO Swat Service Desk</span>
              <strong>First sign-in security</strong>
            </div>
          </div>
          <h1 id="force-password-title">Change your temporary password</h1>
          <p>
            Welcome{admin?.displayName ? `, ${admin.displayName}` : ''}. Set a personal password of at least 12 characters before opening the workspace.
          </p>
        </header>

        {error ? (
          <div className="admin-auth__alert admin-auth__alert--error" role="alert">
            <ShieldCheck size={18} aria-hidden="true" />
            <p>{error}</p>
          </div>
        ) : null}

        <form className="admin-auth__form" onSubmit={handleSubmit} noValidate>
          <div className="admin-auth__field">
            <label htmlFor="new-staff-password">New password</label>
            <div className="admin-auth__input-wrap">
              <LockKeyhole size={18} aria-hidden="true" />
              <input
                id="new-staff-password"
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
            <label htmlFor="confirm-staff-password">Confirm new password</label>
            <div className="admin-auth__input-wrap">
              <LockKeyhole size={18} aria-hidden="true" />
              <input
                id="confirm-staff-password"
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
            {saving ? 'Updating password…' : 'Save new password'}
          </button>
        </form>

        <div className="admin-auth__footer">
          <button type="button" className="admin-auth__link" onClick={() => void signOut()} disabled={saving}>
            <LogOut size={15} aria-hidden="true" /> Sign out
          </button>
        </div>
      </section>
    </main>
  )
}
