import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Lock,
  LogOut,
  Moon,
  RefreshCw,
  Search,
  Sun,
  UserCheck,
} from 'lucide-react'
import { getAdminAccessToken } from '../../lib/adminSession'
import {
  YNDSEDP_INTERVIEW_STATUSES,
  YNDSEDP_PROGRAM_SLUG,
  YNDSEDP_STATUSES,
  type ProgramApplication,
  type ProgramInterviewer,
} from '../../../shared/yndsedp'
import { INTERVIEWER_PROFILE_KEY, INTERVIEWER_TOKEN_KEY } from './InterviewerLoginPage'

const THEME_STORAGE_KEY = 'dyo_interview_desk_theme'

async function resolveAuthHeader(): Promise<string | null> {
  const intToken = localStorage.getItem(INTERVIEWER_TOKEN_KEY)
  if (intToken) return `Bearer ${intToken}`
  try {
    const adminToken = await getAdminAccessToken()
    return adminToken ? `Bearer ${adminToken}` : null
  } catch {
    return null
  }
}

export default function InterviewDeskPage() {
  const navigate = useNavigate()
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark'
  })
  const [actorLabel, setActorLabel] = useState<string>('Interviewer')
  const [programs, setPrograms] = useState<Array<{ slug: string; title: string }>>([
    { slug: YNDSEDP_PROGRAM_SLUG, title: 'YNDSEDP' },
  ])
  const [programSlug, setProgramSlug] = useState<string>(YNDSEDP_PROGRAM_SLUG)
  const [latestBatch, setLatestBatch] = useState<number>(4)

  // Search-first lookup (350ms debounce, min 2 chars, limit 50)
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [results, setResults] = useState<ProgramApplication[]>([])
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // Selected candidate & claim/eval state
  const [selected, setSelected] = useState<ProgramApplication | null>(null)
  const [readOnlyCompleted, setReadOnlyCompleted] = useState(false)
  const [interviewStatus, setInterviewStatus] = useState<'Pending' | 'Appeared' | 'Absent'>('Appeared')
  const [commScore, setCommScore] = useState(7)
  const [techScore, setTechScore] = useState(7)
  const [commitScore, setCommitScore] = useState(7)
  const [decisionStatus, setDecisionStatus] = useState<string>('Interviewed')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  }, [theme])

  useEffect(() => {
    let mounted = true
    async function verifySession() {
      const intToken = localStorage.getItem(INTERVIEWER_TOKEN_KEY)
      if (intToken) {
        const res = await fetch('/api/interviewer-auth/me', {
          headers: { Authorization: `Bearer ${intToken}` },
        })
        if (!res.ok) {
          localStorage.removeItem(INTERVIEWER_TOKEN_KEY)
          localStorage.removeItem(INTERVIEWER_PROFILE_KEY)
          if (mounted) navigate('/admin/interviewer/login', { replace: true })
          return
        }
        const data = (await res.json()) as { interviewer: ProgramInterviewer }
        if (data.interviewer.must_change_password) {
          if (mounted) navigate('/admin/interviewer/login', { replace: true })
          return
        }
        if (mounted) setActorLabel(`${data.interviewer.full_name} (${data.interviewer.role_title})`)
      } else {
        const header = await resolveAuthHeader()
        if (!header) {
          if (mounted) navigate('/admin/interviewer/login', { replace: true })
          return
        }
        if (mounted) setActorLabel('DYO Administrator')
      }

      const authHeader = await resolveAuthHeader()
      if (!authHeader) return
      const [listRes, batchRes] = await Promise.all([
        fetch('/api/programs/list-admin', { headers: { Authorization: authHeader } }),
        fetch(`/api/programs/batches?program_slug=${encodeURIComponent(programSlug)}`, {
          headers: { Authorization: authHeader },
        }),
      ])
      if (listRes.ok) {
        const listJson = (await listRes.json()) as { programs?: Array<{ slug: string; title: string }> }
        if (mounted && Array.isArray(listJson.programs) && listJson.programs.length > 0) {
          setPrograms(listJson.programs)
        }
      }
      if (batchRes.ok) {
        const batchJson = (await batchRes.json()) as { latest_batch: number }
        if (mounted) setLatestBatch(batchJson.latest_batch)
      }
    }
    void verifySession()
    return () => {
      mounted = false
    }
  }, [navigate, programSlug])

  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < 2) {
      setResults([])
      return
    }

    const timer = window.setTimeout(async () => {
      setSearching(true)
      setError(null)
      try {
        const authHeader = await resolveAuthHeader()
        if (!authHeader) {
          navigate('/admin/interviewer/login', { replace: true })
          return
        }
        const params = new URLSearchParams({
          program_slug: programSlug,
          search: trimmed,
          limit: '50',
          page: '1',
        })
        const res = await fetch(`/api/programs/applications?${params.toString()}`, {
          headers: { Authorization: authHeader },
        })
        const data = (await res.json()) as {
          applications?: ProgramApplication[]
          latest_batch?: number
          error?: string
          code?: string
        }
        if (res.status === 403 && data.code === 'MUST_CHANGE_PASSWORD') {
          navigate('/admin/interviewer/login', { replace: true })
          return
        }
        if (!res.ok) throw new Error(data.error || 'Search failed')
        setResults(data.applications ?? [])
        if (data.latest_batch) setLatestBatch(data.latest_batch)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to search applicants.')
      } finally {
        setSearching(false)
      }
    }, 350)

    return () => window.clearTimeout(timer)
  }, [query, programSlug, navigate])

  function hydrateEvalForm(app: ProgramApplication) {
    setInterviewStatus(
      app.interview_status === 'Absent'
        ? 'Absent'
        : app.interview_status === 'Pending'
          ? 'Appeared'
          : 'Appeared',
    )
    setCommScore(app.interview_rubric.communication ?? 7)
    setTechScore(app.interview_rubric.technical ?? 7)
    setCommitScore(app.interview_rubric.commitment ?? 7)
    setDecisionStatus(app.status === 'Applied' ? 'Interviewed' : app.status)
    setNotes(app.interview_notes || '')
  }

  async function handleSelectApplicant(app: ProgramApplication) {
    setError(null)
    setNotice(null)

    const isCompleted = app.interview_status === 'Appeared' || app.interview_status === 'Absent'
    if (isCompleted) {
      setSelected(app)
      setReadOnlyCompleted(true)
      hydrateEvalForm(app)
      return
    }

    await claimAndOpen(app)
  }

  async function claimAndOpen(app: ProgramApplication) {
    setError(null)
    setNotice(null)
    try {
      const authHeader = await resolveAuthHeader()
      if (!authHeader) return
      const res = await fetch(`/api/programs/applications/${app.id}/interview-claim`, {
        method: 'POST',
        headers: { Authorization: authHeader },
      })
      const data = (await res.json()) as { application?: ProgramApplication; error?: string }
      if (!res.ok || !data.application) {
        throw new Error(data.error || 'Could not claim applicant for interview.')
      }
      setSelected(data.application)
      setReadOnlyCompleted(false)
      hydrateEvalForm(data.application)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Claim lock failed.')
    }
  }

  async function handleReleaseAndBack() {
    if (selected && !readOnlyCompleted) {
      try {
        const authHeader = await resolveAuthHeader()
        if (authHeader) {
          await fetch(`/api/programs/applications/${selected.id}/interview-claim`, {
            method: 'DELETE',
            headers: { Authorization: authHeader },
          })
        }
      } catch {
        // Ignore release errors
      }
    }
    setSelected(null)
    setReadOnlyCompleted(false)
  }

  async function handleSaveEvaluation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selected) return
    setSaving(true)
    setError(null)

    try {
      const authHeader = await resolveAuthHeader()
      if (!authHeader) return

      const isAbsent = interviewStatus === 'Absent'
      const res = await fetch(`/api/programs/applications/${selected.id}/interview`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: authHeader,
        },
        body: JSON.stringify({
          interview_status: interviewStatus,
          status: isAbsent ? 'Rejected' : decisionStatus,
          interview_rubric: isAbsent
            ? { communication: 0, technical: 0, commitment: 0 }
            : {
                communication: commScore,
                technical: techScore,
                commitment: commitScore,
              },
          interview_notes: notes.trim() || null,
        }),
      })
      const data = (await res.json()) as { application?: ProgramApplication; error?: string }
      if (!res.ok || !data.application) {
        throw new Error(data.error || 'Failed to save interview evaluation.')
      }

      setResults((prev) => prev.map((r) => (r.id === data.application!.id ? data.application! : r)))
      setNotice(`Saved evaluation for ${data.application.registration_id} (${data.application.full_name}).`)
      setSelected(null)
      setReadOnlyCompleted(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save evaluation.')
    } finally {
      setSaving(false)
    }
  }

  function handleSignOut() {
    localStorage.removeItem(INTERVIEWER_TOKEN_KEY)
    localStorage.removeItem(INTERVIEWER_PROFILE_KEY)
    navigate('/admin/interviewer/login', { replace: true })
  }

  const isDark = theme === 'dark'
  const totalScore = interviewStatus === 'Absent' ? 0 : commScore + techScore + commitScore

  return (
    <div
      className={`min-h-screen transition-colors ${
        isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* Top Bar: Left Sign Out | Center Title/Logo | Right Theme Toggle */}
      <header
        className={`sticky top-0 z-20 border-b px-4 py-3 backdrop-blur ${
          isDark ? 'border-slate-800 bg-slate-900/90' : 'border-slate-200 bg-white/90'
        }`}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleSignOut}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
              isDark
                ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>

          <div className="text-center">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-emerald-500" />
              <span className="text-sm font-bold sm:text-base">DYO Swat Interview Desk</span>
              {programs.length > 1 ? (
                <select
                  aria-label="Select training program"
                  value={programSlug}
                  onChange={(e) => {
                    setProgramSlug(e.target.value)
                    setSelected(null)
                    setResults([])
                  }}
                  className={`rounded-lg border px-2 py-0.5 text-xs font-semibold ${
                    isDark ? 'border-slate-700 bg-slate-800 text-slate-100' : 'border-slate-300 bg-white text-slate-800'
                  }`}
                >
                  {programs.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.slug === YNDSEDP_PROGRAM_SLUG ? 'YNDSEDP' : p.title}
                    </option>
                  ))}
                </select>
              ) : null}
              <span className="rounded-full bg-emerald-600/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-500">
                Batch {latestBatch}
              </span>
            </div>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Signed in as {actorLabel}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label="Toggle theme"
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
              isDark
                ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {isDark ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5" />}
            {isDark ? 'Light' : 'Dark'}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl p-4 sm:p-6">
        {error ? (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-400">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        {notice ? (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
        ) : null}

        {!selected ? (
          <div className="space-y-5">
            <div
              className={`rounded-2xl border p-5 ${
                isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white shadow-sm'
              }`}
            >
              <label className="mb-2 block text-sm font-semibold">
                Find Candidate in Batch {latestBatch}
              </label>
              <div className="relative">
                <Search className="absolute top-3.5 left-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Type at least 2 characters: Registration ID, Name, Father Name, CNIC, or WhatsApp..."
                  className={`w-full rounded-xl border py-3 pr-4 pl-10 text-sm focus:border-emerald-500 focus:outline-none ${
                    isDark
                      ? 'border-slate-700 bg-slate-950 text-white'
                      : 'border-slate-300 bg-slate-50 text-slate-900'
                  }`}
                />
              </div>
              <p className={`mt-2 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {searching
                  ? 'Searching...'
                  : query.trim().length < 2
                    ? 'Enter at least 2 characters to search.'
                    : `Found ${results.length} matching candidate(s) in Batch ${latestBatch}.`}
              </p>
            </div>

            {results.length > 0 ? (
              <div className="grid gap-3">
                {results.map((app) => {
                  const completed = app.interview_status === 'Appeared' || app.interview_status === 'Absent'
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => void handleSelectApplicant(app)}
                      className={`flex w-full items-center justify-between gap-4 rounded-2xl border p-4 text-left transition ${
                        isDark
                          ? 'border-slate-800 bg-slate-900 hover:border-emerald-500/60'
                          : 'border-slate-200 bg-white hover:border-emerald-500 shadow-sm'
                      }`}
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-emerald-500">
                            {app.registration_id}
                          </span>
                          <span className="font-semibold">{app.full_name}</span>
                          <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            S/O {app.father_name}
                          </span>
                        </div>
                        <div className={`mt-1 text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                          {app.course_applied} • {app.cnic || app.whatsapp || '-'}
                        </div>
                      </div>
                      <div className="text-right text-xs">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold ${
                            completed
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'bg-amber-500/20 text-amber-400'
                          }`}
                        >
                          {completed ? <UserCheck className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                          {app.interview_status}
                          {app.interview_score !== null ? ` (${app.interview_score}/30)` : ''}
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            ) : null}
          </div>
        ) : (
          <div
            className={`rounded-2xl border p-6 ${
              isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white shadow-sm'
            }`}
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/40 pb-4">
              <button
                type="button"
                onClick={() => void handleReleaseAndBack()}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-500 hover:underline"
              >
                <ArrowLeft className="h-4 w-4" /> Back to Search
              </button>
              {readOnlyCompleted ? (
                <button
                  type="button"
                  onClick={() => void claimAndOpen(selected)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-500"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Re-interview
                </button>
              ) : (
                <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-400">
                  15-min Claim Lock Active
                </span>
              )}
            </div>

            <div className="mb-6 grid gap-4 rounded-xl border border-slate-700/40 p-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-slate-400">Registration ID</p>
                <p className="font-mono font-bold text-emerald-500">{selected.registration_id}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Applicant & Father</p>
                <p className="font-semibold">
                  {selected.full_name} (S/O {selected.father_name})
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Course & Qualification</p>
                <p className="text-sm">
                  {selected.course_applied} • {selected.qualification || '-'}
                </p>
              </div>
            </div>

            {readOnlyCompleted ? (
              <div className="space-y-3 text-sm">
                <p>
                  <strong>Interview Status:</strong> {selected.interview_status}
                </p>
                <p>
                  <strong>Score:</strong> {selected.interview_score ?? '-'}/30
                </p>
                <p>
                  <strong>Decision:</strong> {selected.status}
                </p>
                <p>
                  <strong>Interviewer:</strong> {selected.interviewer_name || '-'}
                </p>
                <p>
                  <strong>Remarks:</strong> {selected.interview_notes || 'No remarks recorded.'}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSaveEvaluation} className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-400">
                      Attendance
                    </label>
                    <select
                      value={interviewStatus}
                      onChange={(e) => {
                        const val = e.target.value as 'Pending' | 'Appeared' | 'Absent'
                        setInterviewStatus(val)
                        if (val === 'Absent') {
                          setCommScore(0)
                          setTechScore(0)
                          setCommitScore(0)
                          setDecisionStatus('Rejected')
                        }
                      }}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm ${
                        isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-300 bg-white'
                      }`}
                    >
                      {YNDSEDP_INTERVIEW_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-400">
                      Final Decision
                    </label>
                    <select
                      disabled={interviewStatus === 'Absent'}
                      value={interviewStatus === 'Absent' ? 'Rejected' : decisionStatus}
                      onChange={(e) => setDecisionStatus(e.target.value)}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm disabled:opacity-60 ${
                        isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-300 bg-white'
                      }`}
                    >
                      {YNDSEDP_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Rubric 0-30 */}
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 flex justify-between text-xs font-semibold">
                      <span>Communication (0–10)</span>
                      <span>{interviewStatus === 'Absent' ? 0 : commScore}</span>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      disabled={interviewStatus === 'Absent'}
                      value={interviewStatus === 'Absent' ? 0 : commScore}
                      onChange={(e) => setCommScore(Number(e.target.value))}
                      className="w-full accent-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 flex justify-between text-xs font-semibold">
                      <span>Technical Readiness (0–10)</span>
                      <span>{interviewStatus === 'Absent' ? 0 : techScore}</span>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      disabled={interviewStatus === 'Absent'}
                      value={interviewStatus === 'Absent' ? 0 : techScore}
                      onChange={(e) => setTechScore(Number(e.target.value))}
                      className="w-full accent-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 flex justify-between text-xs font-semibold">
                      <span>Commitment (0–10)</span>
                      <span>{interviewStatus === 'Absent' ? 0 : commitScore}</span>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      disabled={interviewStatus === 'Absent'}
                      value={interviewStatus === 'Absent' ? 0 : commitScore}
                      onChange={(e) => setCommitScore(Number(e.target.value))}
                      className="w-full accent-emerald-500"
                    />
                  </div>
                </div>

                <div className="rounded-xl bg-emerald-600/15 px-4 py-3 text-sm font-semibold text-emerald-400">
                  Total Rubric Score: {totalScore} / 30
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-400">
                    Interviewer Remarks
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional notes about candidate strengths, readiness, or remarks..."
                    className={`w-full rounded-xl border p-3 text-sm ${
                      isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-300 bg-white'
                    }`}
                  />
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => void handleReleaseAndBack()}
                    className="rounded-xl border border-slate-600 px-4 py-2.5 text-sm font-semibold"
                  >
                    Cancel & Release Claim
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : 'Save Evaluation'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
