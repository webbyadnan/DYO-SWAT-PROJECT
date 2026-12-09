import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Lock,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react'
import { getAdminAccessToken } from '../../lib/adminSession'
import {
  YNDSEDP_INTERVIEW_STATUSES,
  YNDSEDP_PROGRAM_SLUG,
  YNDSEDP_STATUSES,
  type ProgramApplication,
  type ProgramBatchSummary,
  type ProgramInterviewer,
} from '../../../shared/yndsedp'
import { INTERVIEWER_PROFILE_KEY, INTERVIEWER_TOKEN_KEY } from './InterviewerLoginPage'
import './InterviewDesk.css'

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

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'DY'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

export default function InterviewDeskPage() {
  const navigate = useNavigate()
  const [booting, setBooting] = useState(true)
  const [welcomeName, setWelcomeName] = useState<string>('Interviewer')
  const [programs, setPrograms] = useState<Array<{ slug: string; title: string }>>([
    { slug: YNDSEDP_PROGRAM_SLUG, title: 'YNDSEDP' },
  ])
  const [programSlug, setProgramSlug] = useState<string>(YNDSEDP_PROGRAM_SLUG)
  const [latestBatch, setLatestBatch] = useState<number>(4)
  const [latestBatchCount, setLatestBatchCount] = useState<number>(0)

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
    let mounted = true
    async function verifySession() {
      try {
        const intToken = localStorage.getItem(INTERVIEWER_TOKEN_KEY)
        if (intToken) {
          const res = await fetch('/api/interviewer-auth/me', {
            headers: { Authorization: `Bearer ${intToken}` },
          })
          if (!res.ok) {
            localStorage.removeItem(INTERVIEWER_TOKEN_KEY)
            localStorage.removeItem(INTERVIEWER_PROFILE_KEY)
            if (mounted) navigate('/interviewer/login', { replace: true })
            return
          }
          const data = (await res.json()) as { interviewer: ProgramInterviewer }
          if (data.interviewer.must_change_password) {
            if (mounted) navigate('/interviewer/login', { replace: true })
            return
          }
          if (mounted) setWelcomeName(data.interviewer.full_name)
        } else {
          const header = await resolveAuthHeader()
          if (!header) {
            if (mounted) navigate('/interviewer/login', { replace: true })
            return
          }
          if (mounted) setWelcomeName('DYO Staff')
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
          const batchJson = (await batchRes.json()) as {
            latest_batch: number
            batches?: ProgramBatchSummary[]
          }
          if (mounted) {
            setLatestBatch(batchJson.latest_batch)
            const match = batchJson.batches?.find((b) => b.batch_number === batchJson.latest_batch)
            setLatestBatchCount(match?.count ?? 0)
          }
        }
      } catch {
        if (mounted) setError('Unable to open the interview desk. Please refresh or sign in again.')
      } finally {
        if (mounted) setBooting(false)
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
          navigate('/interviewer/login', { replace: true })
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
          navigate('/interviewer/login', { replace: true })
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
    navigate('/interviewer/login', { replace: true })
  }

  const totalScore = interviewStatus === 'Absent' ? 0 : commScore + techScore + commitScore

  if (booting) {
    return (
      <div className="interview-boot" role="status" aria-live="polite">
        <div className="interview-boot__card">
          <span className="interview-boot__ring">
            <img
              src="/assets/images/District Youth Affairs Swat Logo.png"
              alt="District Youth Affairs Swat"
            />
          </span>
          <h1>Opening the YNDSEDP Interview Desk</h1>
          <p>Verifying your session and loading the current interview batch.</p>
          <span className="interview-boot__bar" aria-hidden="true" />
        </div>
      </div>
    )
  }

  return (
    <div className="interview-desk text-slate-900">
      {/* Branded top bar: sign out, DYO mark, current program and batch, user. */}
      <header className="interview-desk__header">
        <div className="interview-desk__header-inner">
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 btn"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Sign out
          </button>

          <div className="interview-desk__brand">
            <span className="interview-desk__mark">
              <img
                src="/assets/images/District Youth Affairs Swat Logo.png"
                alt=""
              />
            </span>
            <div className="interview-desk__brand-copy">
              <small>District Youth Affairs Swat</small>
              <strong>YNDSEDP Interview Desk</strong>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {programs.length > 1 ? (
                <select
                  aria-label="Select training program"
                  value={programSlug}
                  onChange={(e) => {
                    setProgramSlug(e.target.value)
                    setSelected(null)
                    setResults([])
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-0.5 text-xs font-semibold text-slate-800"
                >
                  {programs.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.slug === YNDSEDP_PROGRAM_SLUG ? 'YNDSEDP' : p.title}
                    </option>
                  ))}
                </select>
              ) : null}
            </div>
          </div>

          <div className="text-right text-xxs font-semibold text-slate-700 ">
            Welcome, <span className="text-emerald-700">{welcomeName}</span>
          </div>
        </div>
      </header>

      <main className="interview-desk__main">
        {error ? (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        {notice ? (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
        ) : null}

        {!selected ? (
          <div className="space-y-6">
            {/* Candidate Lookup Card (Reference Images 3 & 4) */}
            <section className="interview-desk__lookup interview-desk__reveal p-6 text-center sm:p-8">
              <p className="interview-desk__eyebrow">
                <Search aria-hidden="true" /> Candidate lookup
              </p>
              <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Find the applicant you are interviewing.
              </h1>
              <p className="mt-2 text-sm text-slate-600">
                Search using a name, registration number, email, father name, CNIC, phone number or course.
              </p>

              <div className="mx-auto mt-6 flex max-w-3xl flex-col gap-3 sm:flex-row sm:items-center">
                <div className="interview-desk__search flex-1">
                  <Search aria-hidden="true" />
                  <input
                    type="text"
                    autoFocus
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search candidate records..."
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700">
                  <Users className="h-4 w-4 text-slate-500" />
                  Batch {latestBatch} · {latestBatchCount}
                </div>
              </div>

              <div className="mx-auto mt-4 flex max-w-3xl items-center justify-between text-xs text-slate-500">
                <span className="rounded-md bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                  Batch {latestBatch}
                </span>
                <span>
                  {searching
                    ? 'Searching...'
                    : query.trim().length < 2
                      ? 'Type at least 2 characters to search'
                      : `${results.length} candidate${results.length === 1 ? '' : 's'} found`}
                </span>
              </div>
            </section>

            {/* Results 2-Column Grid (Reference Image 4) */}
            {results.length > 0 ? (
              <div className="grid gap-3 md:grid-cols-2">
                {results.map((app, index) => {
                  const completed = app.interview_status === 'Appeared' || app.interview_status === 'Absent'
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => void handleSelectApplicant(app)}
                      className="interview-result flex items-center justify-between gap-3 p-4 text-left"
                      style={{ '--i': index } as CSSProperties}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-xs font-bold text-emerald-700">
                          {initialsOf(app.full_name)}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate font-bold text-slate-900">{app.full_name}</div>
                          <div className="truncate text-xs text-slate-500">
                            {app.registration_id} · {app.course_applied}
                          </div>
                          <div className="truncate text-xs text-slate-500">
                            Father: {app.father_name}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                            completed
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {completed ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <Lock className="h-3.5 w-3.5" />
                          )}
                          {completed ? 'Interview completed' : 'Pending'}
                        </span>
                        <ChevronRight className="h-4 w-4 text-slate-400" />
                      </div>
                    </button>
                  )
                })}
              </div>
            ) : null}
          </div>
        ) : (
          <div className="interview-desk__reveal rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <button
                type="button"
                onClick={() => void handleReleaseAndBack()}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:underline btn"
              >
                <ArrowLeft className="h-4 w-4" /> Back to Candidate Lookup
              </button>
              {readOnlyCompleted ? (
                <button
                  type="button"
                  onClick={() => void claimAndOpen(selected)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Re-interview
                </button>
              ) : (
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  15-min Claim Lock Active
                </span>
              )}
            </div>

            <div className="mb-6 grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-slate-500">Registration ID</p>
                <p className="font-mono font-bold text-emerald-700">{selected.registration_id}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Applicant &amp; Father</p>
                <p className="font-semibold text-slate-900">
                  {selected.full_name} (S/O {selected.father_name})
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Course &amp; Qualification</p>
                <p className="text-sm text-slate-700">
                  {selected.course_applied} · {selected.qualification || '-'}
                </p>
              </div>
            </div>

            {readOnlyCompleted ? (
              <div className="space-y-3 text-sm text-slate-700">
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
                    <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600">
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
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                    >
                      {YNDSEDP_INTERVIEW_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600">
                      Final Decision
                    </label>
                    <select
                      disabled={interviewStatus === 'Absent'}
                      value={interviewStatus === 'Absent' ? 'Rejected' : decisionStatus}
                      onChange={(e) => setDecisionStatus(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 disabled:opacity-60"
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
                    <label className="mb-1 flex justify-between text-xs font-semibold text-slate-700">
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
                      className="w-full accent-emerald-700"
                    />
                  </div>
                  <div>
                    <label className="mb-1 flex justify-between text-xs font-semibold text-slate-700">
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
                      className="w-full accent-emerald-700"
                    />
                  </div>
                  <div>
                    <label className="mb-1 flex justify-between text-xs font-semibold text-slate-700">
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
                      className="w-full accent-emerald-700"
                    />
                  </div>
                </div>

                <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
                  Total Rubric Score: {totalScore} / 30
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600">
                    Interviewer Remarks
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional notes about candidate strengths, readiness, or remarks..."
                    className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900"
                  />
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => void handleReleaseAndBack()}
                    className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 btn"
                  >
                    Cancel &amp; Release Claim
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 btn"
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
