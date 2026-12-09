import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  KeyRound,
  Lock,
  ShieldCheck,
} from 'lucide-react'
import type { ProgramInterviewer } from '../../../shared/yndsedp'
import './InterviewDesk.css'

export const INTERVIEWER_TOKEN_KEY = 'dyo_interviewer_token'
export const INTERVIEWER_PROFILE_KEY = 'dyo_interviewer_profile'

export default function InterviewerLoginPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState<'login' | 'change-password'>('login')

  // Step 1
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Step 2
  const [tempToken, setTempToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const res = await fetch('/api/interviewer-auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      })
      const data = (await res.json()) as {
        token?: string
        interviewer?: ProgramInterviewer
        error?: string
      }
      if (!res.ok || !data.token || !data.interviewer) {
        throw new Error(data.error || 'Login failed')
      }

      if (data.interviewer.must_change_password) {
        setTempToken(data.token)
        setStep('change-password')
        return
      }

      localStorage.setItem(INTERVIEWER_TOKEN_KEY, data.token)
      localStorage.setItem(INTERVIEWER_PROFILE_KEY, JSON.stringify(data.interviewer))
      navigate('/interview-desk', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/interviewer-auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tempToken}`,
        },
        body: JSON.stringify({
          currentPassword: password,
          newPassword,
        }),
      })
      const data = (await res.json()) as {
        token?: string
        interviewer?: ProgramInterviewer
        error?: string
      }
      if (!res.ok || !data.token || !data.interviewer) {
        throw new Error(data.error || 'Password update failed')
      }

      localStorage.setItem(INTERVIEWER_TOKEN_KEY, data.token)
      localStorage.setItem(INTERVIEWER_PROFILE_KEY, JSON.stringify(data.interviewer))
      navigate('/interview-desk', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.')
    } finally {
      setSubmitting(false)
    }
  }

  const changingPassword = step === 'change-password'

  return (
    <main className="interview-login">
      <header className="interview-login__header">
        <Link className="interview-login__brand" to="/">
          <img
            src="/assets/images/District Youth Affairs Swat Logo.png"
            alt=""
            className="interview-login__brand-mark"
          />
          <span className="interview-login__brand-copy">
            <small>District Youth Affairs Swat</small>
            <strong>YNDSEDP Interview Desk</strong>
          </span>
        </Link>
        <Link className="interview-login__site-link" to="/">
          <span>Public website</span>
          <ArrowUpRight aria-hidden="true" />
        </Link>
      </header>

      <div className="interview-login__body">
        <section className="interview-login__intro" aria-labelledby="interview-login-title">
          <p className="eyebrow">YNDSEDP · Interview panel</p>
          <h1 id="interview-login-title">
            Review candidates. <em>Shape the cohort.</em>
          </h1>
          <p className="interview-login__lead">
            Youth NexGen Digital Skills &amp; Entrepreneurship Development Program interview
            access for District Administration and District Youth Affairs Swat.
          </p>

          <ul className="interview-login__points">
            <li>
              <span className="interview-login__point-icon">
                <BadgeCheck aria-hidden="true" />
              </span>
              <span>
                <strong>Candidate lookup</strong> by name, registration ID or CNIC.
              </span>
            </li>
            <li>
              <span className="interview-login__point-icon">
                <ShieldCheck aria-hidden="true" />
              </span>
              <span>
                <strong>One panel per candidate</strong> with a 15-minute claim lock.
              </span>
            </li>
            <li>
              <span className="interview-login__point-icon">
                <KeyRound aria-hidden="true" />
              </span>
              <span>
                <strong>Individual accounts</strong> with a clear audit trail.
              </span>
            </li>
          </ul>

          <div className="interview-login__facts" aria-label="Programme details">
            <div>
              <span>Cohort</span>
              <strong>YNDSEDP 2026</strong>
            </div>
            <div>
              <span>District</span>
              <strong>Swat</strong>
            </div>
            <div>
              <span>Access</span>
              <strong>Interview panel</strong>
            </div>
          </div>
        </section>

        <section className="interview-login__panel" aria-labelledby="interview-login-card-title">
          <div className="interview-login__card">
            <div className="interview-login__card-head">
              <span className="interview-login__badge">
                {changingPassword ? (
                  <KeyRound aria-hidden="true" />
                ) : (
                  <ShieldCheck aria-hidden="true" />
                )}
                {changingPassword ? 'First-time security step' : 'Interviewer sign in'}
              </span>
              <h2 id="interview-login-card-title">
                {changingPassword ? 'Set a new password' : 'Open the Interview Desk'}
              </h2>
              <p>
                {changingPassword
                  ? 'Your temporary password must be replaced before the Interview Desk opens.'
                  : 'Use the credentials issued by the District Youth Office Swat.'}
              </p>
            </div>

            {error ? (
              <div className="interview-login__error" role="alert">
                {error}
              </div>
            ) : null}

            {!changingPassword ? (
              <form onSubmit={handleLogin} className="interview-login__form">
                <label className="interview-login__field">
                  <span>Interviewer email</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="interviewer@dyoswat.pk"
                    autoComplete="username"
                  />
                </label>
                <label className="interview-login__field">
                  <span>Password</span>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                  />
                </label>
                <button type="submit" disabled={submitting} className="interview-login__submit">
                  {submitting ? 'Signing in…' : 'Sign in to Interview Desk'}
                  <ArrowRight aria-hidden="true" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleChangePassword} className="interview-login__form">
                <div className="interview-login__note">
                  <KeyRound aria-hidden="true" />
                  <span>
                    Your temporary password must be replaced before the Interview Desk opens.
                  </span>
                </div>
                <label className="interview-login__field">
                  <span>New password (min 8 characters)</span>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                </label>
                <label className="interview-login__field">
                  <span>Confirm new password</span>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                </label>
                <button type="submit" disabled={submitting} className="interview-login__submit">
                  <Lock aria-hidden="true" />
                  {submitting ? 'Updating password…' : 'Save password & enter desk'}
                  <ArrowRight aria-hidden="true" />
                </button>
              </form>
            )}

            <p className="interview-login__footnote">
              Access is limited to authorised interviewers of the YNDSEDP programme.
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}
