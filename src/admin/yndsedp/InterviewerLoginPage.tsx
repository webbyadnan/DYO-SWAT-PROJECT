import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { KeyRound, Lock, LogIn } from 'lucide-react'
import type { ProgramInterviewer } from '../../../shared/yndsedp'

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

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 text-slate-900">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-lg">
        <div className="mb-6 flex items-center gap-3">
          <img
            src="/assets/images/logo.png"
            alt="DYO Swat"
            className="h-11 w-11 rounded-xl border border-slate-200 object-contain p-1"
            onError={(e) => {
              e.currentTarget.style.display = 'none'
            }}
          />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              District Youth Office Swat
            </p>
            <h1 className="text-xl font-bold text-slate-900">DYO Swat Interview Desk</h1>
          </div>
        </div>

        {error ? (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        ) : null}

        {step === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Interviewer Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="interviewer@dyoswat.pk"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              {submitting ? 'Signing in...' : 'Sign In to Interview Desk'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                First-time sign-in requires changing your temporary password before opening the Interview Desk.
              </span>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                New Password (min 8 chars)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              {submitting ? 'Updating Password...' : 'Save Password & Enter Desk'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
