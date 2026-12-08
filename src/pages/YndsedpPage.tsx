import { useEffect, useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  GraduationCap,
  Lock,
  MessageCircle,
  Search,
  Sparkles,
  Upload,
  Users,
} from 'lucide-react'
import {
  DEFAULT_YNDSEDP_CONTENT,
  YNDSEDP_GENDERS,
  YNDSEDP_PROGRAM_SLUG,
  YNDSEDP_QUALIFICATIONS,
  formatCnic,
  type ProgramApplicationPublicStatus,
  type YndsedpFormStatus,
  type YndsedpProgramContent,
} from '../../shared/yndsedp'

interface AdmitCardData {
  registration_id: string
  full_name: string
  father_name: string
  course_applied: string
  batch_number: number
  interview_date: string | null
}

const ADMIT_CARD_STORAGE_KEY = 'yndsedp_admit_card_v1'

export default function YndsedpPage() {
  const { programSlug: routeSlug } = useParams<{ programSlug?: string }>()
  const programSlug = routeSlug || YNDSEDP_PROGRAM_SLUG
  const [formStatus, setFormStatus] = useState<YndsedpFormStatus>('closed')
  const [content, setContent] = useState<YndsedpProgramContent>(DEFAULT_YNDSEDP_CONTENT)
  const [latestBatch, setLatestBatch] = useState<number>(4)
  const [loadingConfig, setLoadingConfig] = useState(true)

  // Form fields
  const [courseApplied, setCourseApplied] = useState(DEFAULT_YNDSEDP_CONTENT.courses[0]?.title || '')
  const [fullName, setFullName] = useState('')
  const [fatherName, setFatherName] = useState('')
  const [cnic, setCnic] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [email, setEmail] = useState('')
  const [gender, setGender] = useState<(typeof YNDSEDP_GENDERS)[number]>('Male')
  const [qualification, setQualification] = useState<(typeof YNDSEDP_QUALIFICATIONS)[number]>('Intermediate')
  const [confirmation, setConfirmation] = useState(false)

  // Domicile upload state
  const [domicileFile, setDomicileFile] = useState<File | null>(null)
  const [domicileUrl, setDomicileUrl] = useState<string | null>(null)
  const [domicileFilename, setDomicileFilename] = useState<string | null>(null)
  const [uploadingDomicile, setUploadingDomicile] = useState(false)

  // Submission & Admit card
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [admitCard, setAdmitCard] = useState<AdmitCardData | null>(() => {
    try {
      const saved = sessionStorage.getItem(ADMIT_CARD_STORAGE_KEY)
      return saved ? (JSON.parse(saved) as AdmitCardData) : null
    } catch {
      return null
    }
  })
  const [waJoined, setWaJoined] = useState(false)

  // Status Tracker
  const [statusQuery, setStatusQuery] = useState('')
  const [checkingStatus, setCheckingStatus] = useState(false)
  const [statusResult, setStatusResult] = useState<ProgramApplicationPublicStatus | null>(null)
  const [statusError, setStatusError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    fetch(`/api/programs/config?program_slug=${encodeURIComponent(programSlug)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Failed to load program configuration')
        return res.json() as Promise<{
          form_status: YndsedpFormStatus
          content: YndsedpProgramContent
          latest_batch: number
        }>
      })
      .then((data) => {
        if (!active) return
        setFormStatus(data.form_status)
        setContent(data.content)
        setLatestBatch(data.latest_batch)
        if (data.content.courses[0]?.title) {
          setCourseApplied(data.content.courses[0].title)
        }
      })
      .catch(() => {
        // Fallback to default content & closed status if config endpoint unavailable
      })
      .finally(() => {
        if (active) setLoadingConfig(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!admitCard) {
      setWaJoined(false)
      return
    }
    try {
      setWaJoined(localStorage.getItem(`yndsedp_wa_joined_${admitCard.registration_id}`) === '1')
    } catch {
      setWaJoined(false)
    }
  }, [admitCard])

  async function handleDomicileUpload(file: File) {
    setDomicileFile(file)
    setSubmitError(null)
    if (file.size > 10 * 1024 * 1024) {
      setSubmitError('Domicile file must be 10 MB or smaller.')
      setDomicileFile(null)
      return
    }

    setUploadingDomicile(true)
    try {
      const authRes = await fetch('/api/programs/domicile-upload-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
        }),
      })
      const authJson = (await authRes.json()) as {
        signedUrl?: string
        domicileUrl?: string
        error?: string
      }
      if (!authRes.ok || !authJson.signedUrl || !authJson.domicileUrl) {
        throw new Error(authJson.error || 'Could not authorize domicile upload.')
      }

      const uploadRes = await fetch(authJson.signedUrl, {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file,
      })
      if (!uploadRes.ok) {
        throw new Error('Failed to upload domicile document to storage.')
      }

      setDomicileUrl(authJson.domicileUrl)
      setDomicileFilename(file.name)
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Domicile upload failed.')
      setDomicileFile(null)
      setDomicileUrl(null)
      setDomicileFilename(null)
    } finally {
      setUploadingDomicile(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitError(null)
    setSubmitting(true)

    try {
      const res = await fetch('/api/programs/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          program_slug: programSlug,
          course_applied: courseApplied,
          full_name: fullName.trim(),
          father_name: fatherName.trim(),
          cnic: cnic.trim(),
          whatsapp: whatsapp.trim(),
          email: email.trim().toLowerCase(),
          gender,
          qualification,
          domicile_url: domicileUrl,
          domicile_filename: domicileFilename,
          confirmation,
        }),
      })

      const data = (await res.json()) as {
        application?: AdmitCardData
        error?: string
      }

      if (!res.ok || !data.application) {
        throw new Error(data.error || 'Application submission failed.')
      }

      const card: AdmitCardData = {
        registration_id: data.application.registration_id,
        full_name: data.application.full_name,
        father_name: data.application.father_name,
        course_applied: data.application.course_applied,
        batch_number: data.application.batch_number,
        interview_date: data.application.interview_date,
      }
      try {
        sessionStorage.setItem(ADMIT_CARD_STORAGE_KEY, JSON.stringify(card))
      } catch {
        // Ignore storage quota errors
      }
      setAdmitCard(card)
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit application.')
    } finally {
      setSubmitting(false)
    }
  }

  function handleJoinWhatsapp() {
    if (!admitCard) return
    try {
      localStorage.setItem(`yndsedp_wa_joined_${admitCard.registration_id}`, '1')
    } catch {
      // Ignore storage errors
    }
    setWaJoined(true)
    window.open(content.whatsappGroupUrl || content.closedNotice.whatsappUrl, '_blank', 'noopener,noreferrer')
  }

  function handleDismissAdmitCard() {
    if (!waJoined) return
    try {
      sessionStorage.removeItem(ADMIT_CARD_STORAGE_KEY)
    } catch {
      // Ignore
    }
    setAdmitCard(null)
  }

  async function handleStatusCheck(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const q = statusQuery.trim()
    if (q.length < 3) {
      setStatusError('Please enter at least 3 characters (Registration ID, CNIC, WhatsApp, or Email).')
      return
    }
    setStatusError(null)
    setStatusResult(null)
    setCheckingStatus(true)

    try {
      const res = await fetch(
        `/api/programs/status-check/${encodeURIComponent(q)}?program_slug=${encodeURIComponent(programSlug)}`,
      )
      const data = (await res.json()) as {
        application?: ProgramApplicationPublicStatus
        error?: string
      }
      if (!res.ok || !data.application) {
        throw new Error(data.error || 'No matching application found.')
      }
      setStatusResult(data.application)
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Status check failed.')
    } finally {
      setCheckingStatus(false)
    }
  }

  return (
    <>
      <section className="inner-hero inner-hero--split">
        <div>
          <p className="eyebrow">{content.badge}</p>
          <h1>{content.title}</h1>
          <p className="inner-hero__lead">{content.subtitle}</p>
        </div>
        <aside className="inner-hero__aside">
          <strong>Current Cohort: Batch {latestBatch}</strong>
          <p>
            Admissions status:{' '}
            <span className="font-semibold text-emerald-700">
              {loadingConfig ? 'Checking...' : formStatus === 'open' ? 'OPEN (Accepting Applications)' : 'CLOSED'}
            </span>
          </p>
        </aside>
      </section>

      <section className="content-shell space-y-10">
        {/* Course Catalog */}
        <div>
          <div className="mb-5 flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-emerald-700" />
            <h2 className="text-xl font-bold text-slate-900">Active Program Tracks</h2>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {content.courses.map((course) => (
              <article
                key={course.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                    <Sparkles className="h-3.5 w-3.5" />
                    {course.code}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                    <Clock className="h-3.5 w-3.5 text-emerald-700" />
                    {course.timing}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900">{course.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{course.focus}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {course.topics.map((topic) => (
                    <span
                      key={topic}
                      className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
                <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <Users className="h-4 w-4 text-emerald-700" />
                  <span>{course.eligibility}</span>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Admit Card (if submitted) */}
        {admitCard ? (
          <div className="rounded-2xl border-2 border-emerald-600 bg-emerald-50/70 p-6 shadow-md">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-3 py-1 text-xs font-semibold text-white">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Registration Confirmed • Batch {admitCard.batch_number}
                </span>
                <h2 className="mt-2 text-2xl font-bold text-slate-900">
                  Admit Card: {admitCard.registration_id}
                </h2>
                <p className="text-sm text-slate-600">
                  Save or screenshot your Registration ID for interview verification and status tracking.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDismissAdmitCard}
                disabled={!waJoined}
                title={waJoined ? 'Close admit card' : 'Please join the WhatsApp group first'}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {!waJoined && <Lock className="h-3.5 w-3.5" />}
                Done / Close
              </button>
            </div>

            <div className="mt-5 grid gap-4 rounded-xl bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-xs font-medium text-slate-500">Applicant Name</p>
                <p className="font-semibold text-slate-900">{admitCard.full_name}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Father Name</p>
                <p className="font-semibold text-slate-900">{admitCard.father_name}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Course Applied</p>
                <p className="font-semibold text-slate-900">{admitCard.course_applied}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Batch & Interview Date</p>
                <p className="font-semibold text-slate-900">
                  Batch {admitCard.batch_number} ({admitCard.interview_date || 'TBA'})
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-white px-4 py-3">
              <p className="text-sm text-slate-700">
                <strong>Step Required:</strong> Join the official DYO Swat WhatsApp Group for interview schedule updates before closing this card.
              </p>
              <button
                type="button"
                onClick={handleJoinWhatsapp}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                <MessageCircle className="h-4 w-4" />
                Join Official WhatsApp Group
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : null}

        {/* Registration Form OR Closed Notice */}
        {!loadingConfig && formStatus === 'closed' ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 md:p-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
              <AlertCircle className="h-3.5 w-3.5" />
              {content.closedNotice.badge}
            </span>
            <h2 className="mt-3 text-2xl font-bold text-slate-900">{content.closedNotice.title}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-700">
              {content.closedNotice.message}
            </p>
            <ul className="mt-4 space-y-2 text-sm text-slate-700">
              {content.closedNotice.bullets.map((bullet) => (
                <li key={bullet} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
            <div className="mt-6">
              <a
                href={content.closedNotice.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                <MessageCircle className="h-4 w-4" />
                {content.closedNotice.whatsappLabel}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        ) : !loadingConfig && !admitCard ? (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8"
          >
            <div className="mb-6">
              <h2 className="text-xl font-bold text-slate-900">
                Public Course Registration (Batch {latestBatch})
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Complete all required fields accurately. Your CNIC and WhatsApp number can only be used once for this program.
              </p>
            </div>

            {submitError ? (
              <div className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            ) : null}

            <div className="grid gap-5 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                  Select Course *
                </label>
                <select
                  required
                  value={courseApplied}
                  onChange={(e) => setCourseApplied(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                >
                  {content.courses.map((c) => (
                    <option key={c.title} value={c.title}>
                      {c.title} ({c.timing})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="As per CNIC / B-Form"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                  Father Name *
                </label>
                <input
                  type="text"
                  required
                  value={fatherName}
                  onChange={(e) => setFatherName(e.target.value)}
                  placeholder="Father / Guardian name"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                  CNIC / B-Form Number *
                </label>
                <input
                  type="text"
                  required
                  inputMode="numeric"
                  value={cnic}
                  onChange={(e) => setCnic(formatCnic(e.target.value))}
                  placeholder="15602-1234567-1"
                  maxLength={15}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                  Active WhatsApp Number *
                </label>
                <input
                  type="tel"
                  required
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="03XXXXXXXXX or +923XXXXXXXXX"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                    Gender *
                  </label>
                  <select
                    required
                    value={gender}
                    onChange={(e) => setGender(e.target.value as (typeof YNDSEDP_GENDERS)[number])}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  >
                    {YNDSEDP_GENDERS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                    Qualification *
                  </label>
                  <select
                    required
                    value={qualification}
                    onChange={(e) =>
                      setQualification(e.target.value as (typeof YNDSEDP_QUALIFICATIONS)[number])
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  >
                    {YNDSEDP_QUALIFICATIONS.map((q) => (
                      <option key={q} value={q}>
                        {q}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                  Domicile Certificate / Residence Proof (Optional, PDF/DOC/Image ≤ 10 MB)
                </label>
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-700 hover:border-emerald-500">
                  <span className="inline-flex items-center gap-2">
                    <Upload className="h-4 w-4 text-emerald-700" />
                    {uploadingDomicile
                      ? 'Uploading...'
                      : domicileFile
                        ? `${domicileFile.name} (Uploaded)`
                        : 'Click to upload domicile certificate'}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) void handleDomicileUpload(f)
                    }}
                  />
                </label>
              </div>

              <div className="md:col-span-2">
                <label className="flex items-start gap-2.5 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    required
                    checked={confirmation}
                    onChange={(e) => setConfirmation(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-700"
                  />
                  <span>
                    I confirm that all information provided above is accurate and I belong to District Swat.
                  </span>
                </label>
              </div>
            </div>

            <div className="mt-6">
              <button
                type="submit"
                disabled={submitting || uploadingDomicile}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                <FileText className="h-4 w-4" />
                {submitting ? 'Submitting Application...' : 'Submit YNDSEDP Application'}
              </button>
            </div>
          </form>
        ) : null}

        {/* Public Application Status Tracker (Always visible) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
          <div className="mb-4 flex items-center gap-2">
            <Search className="h-5 w-5 text-emerald-700" />
            <h2 className="text-xl font-bold text-slate-900">Check Application Status</h2>
          </div>
          <p className="mb-4 text-sm text-slate-600">
            Enter your Registration ID (e.g. <code>YNDS-2026-0644</code> or <code>DE001</code>), CNIC, WhatsApp number, or Email address.
          </p>

          <form onSubmit={handleStatusCheck} className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={statusQuery}
              onChange={(e) => setStatusQuery(e.target.value)}
              placeholder="Registration ID, CNIC (XXXXX-XXXXXXX-X), WhatsApp, or Email"
              className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={checkingStatus}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              <Search className="h-4 w-4" />
              {checkingStatus ? 'Checking...' : 'Check Status'}
            </button>
          </form>

          {statusError ? (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {statusError}
            </div>
          ) : null}

          {statusResult ? (
            <div className="mt-5 grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-xs font-medium text-slate-500">Registration ID</p>
                <p className="font-bold text-slate-900">{statusResult.registration_id}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Applicant</p>
                <p className="font-semibold text-slate-900">{statusResult.full_name}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Course & Batch</p>
                <p className="font-semibold text-slate-900">
                  {statusResult.course_applied} (Batch {statusResult.batch_number})
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Status & Interview</p>
                <p className="font-semibold text-emerald-800">
                  {statusResult.status} • Interview: {statusResult.interview_status}
                  {statusResult.interview_date ? ` (${statusResult.interview_date})` : ''}
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </>
  )
}
