import { useEffect, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  FileText,
  Lock,
  MapPin,
  MessageCircle,
  Search,
  ShieldCheck,
  Upload,
} from 'lucide-react'
import ModalDialog from '../ui/ModalDialog'
import type { Program } from '../../data/programsData'
import {
  DEFAULT_YNDSEDP_CONTENT,
  YNDSEDP_GENDERS,
  YNDSEDP_QUALIFICATIONS,
  extractApiErrorMessage,
  formatCnic,
  type ProgramApplicationPublicStatus,
  type YndsedpFormStatus,
  type YndsedpProgramContent,
} from '../../../shared/yndsedp'

interface AdmitCardData {
  registration_id: string
  full_name: string
  father_name: string
  course_applied: string
  batch_number: number
  interview_date: string | null
}

export default function ProgramDetailApplyModal({
  program,
  open,
  onClose,
}: {
  program: Program
  open: boolean
  onClose: () => void
}) {
  const [mode, setMode] = useState<'detail' | 'apply' | 'admit'>('detail')
  const [step, setStep] = useState<0 | 1>(0)
  const [loadingConfig, setLoadingConfig] = useState(false)
  const [formStatus, setFormStatus] = useState<YndsedpFormStatus>('closed')
  const [content, setContent] = useState<YndsedpProgramContent>(DEFAULT_YNDSEDP_CONTENT)
  const [latestBatch, setLatestBatch] = useState<number>(4)
  const [batchDeadline, setBatchDeadline] = useState<string | null>(null)
  const [interviewDate, setInterviewDate] = useState<string | null>(null)
  const [expandedCourse, setExpandedCourse] = useState<string | null>(null)

  // Form fields
  const [courseApplied, setCourseApplied] = useState('')
  const [fullName, setFullName] = useState('')
  const [fatherName, setFatherName] = useState('')
  const [cnic, setCnic] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [email, setEmail] = useState('')
  const [gender, setGender] = useState<(typeof YNDSEDP_GENDERS)[number]>('Male')
  const [qualification, setQualification] = useState<(typeof YNDSEDP_QUALIFICATIONS)[number]>('Intermediate')
  const [domicileFile, setDomicileFile] = useState<File | null>(null)
  const [domicileUrl, setDomicileUrl] = useState<string | null>(null)
  const [domicileFilename, setDomicileFilename] = useState<string | null>(null)
  const [uploadingDomicile, setUploadingDomicile] = useState(false)
  const [confirmation, setConfirmation] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [admitCard, setAdmitCard] = useState<AdmitCardData | null>(null)
  const [waJoined, setWaJoined] = useState(false)

  // Status check
  const [showStatusCheck, setShowStatusCheck] = useState(false)
  const [statusQuery, setStatusQuery] = useState('')
  const [checkingStatus, setCheckingStatus] = useState(false)
  const [statusResult, setStatusResult] = useState<ProgramApplicationPublicStatus | null>(null)
  const [statusError, setStatusError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setMode('detail')
    setStep(0)
    setError(null)
    setLoadingConfig(true)

    let active = true
    fetch(`/api/programs/config?program_slug=${encodeURIComponent(program.id)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Failed to load program config')
        return res.json() as Promise<{
          form_status: YndsedpFormStatus
          content: YndsedpProgramContent
          latest_batch: number
          deadline?: string | null
          interview_date?: string | null
        }>
      })
      .then((data) => {
        if (!active) return
        setFormStatus(data.form_status)
        setContent(data.content)
        setLatestBatch(data.latest_batch)
        setBatchDeadline(data.deadline ?? null)
        setInterviewDate(data.interview_date ?? data.content.interviewDate ?? null)
        setCourseApplied(data.content.courses[0]?.title || program.title)
      })
      .catch(() => {
        if (!active) return
        setCourseApplied(program.title)
      })
      .finally(() => {
        if (active) setLoadingConfig(false)
      })

    return () => {
      active = false
    }
  }, [open, program.id, program.title])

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
    setError(null)
    if (file.size > 10 * 1024 * 1024) {
      setError('Domicile file must be 10 MB or smaller.')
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
      const authJson = (await authRes.json().catch(() => ({}))) as {
        signedUrl?: string
        domicileUrl?: string
      }
      if (!authRes.ok || !authJson.signedUrl || !authJson.domicileUrl) {
        throw new Error(extractApiErrorMessage(authJson, 'Could not authorize domicile upload.'))
      }
      const uploadRes = await fetch(authJson.signedUrl, {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file,
      })
      if (!uploadRes.ok) throw new Error('Failed to upload domicile file.')
      setDomicileUrl(authJson.domicileUrl)
      setDomicileFilename(file.name)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Domicile upload failed.')
      setDomicileFile(null)
      setDomicileUrl(null)
      setDomicileFilename(null)
    } finally {
      setUploadingDomicile(false)
    }
  }

  function validateStepOne(): boolean {
    setError(null)
    if (fullName.trim().length < 2 || fatherName.trim().length < 2) {
      setError('Full Name and Father Name are required.')
      return false
    }
    if (!/^\d{5}-\d{7}-\d{1}$/.test(cnic.trim())) {
      setError('Please enter CNIC / B-Form in XXXXX-XXXXXXX-X format.')
      return false
    }
    if (whatsapp.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid active WhatsApp number.')
      return false
    }
    if (!email.includes('@')) {
      setError('Please enter a valid email address.')
      return false
    }
    return true
  }

  async function handleSubmitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const res = await fetch('/api/programs/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          program_slug: program.id,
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
      const data = (await res.json().catch(() => ({}))) as { application?: AdmitCardData }
      if (!res.ok || !data.application) {
        throw new Error(extractApiErrorMessage(data, 'Application submission failed.'))
      }
      setAdmitCard(data.application)
      setMode('admit')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit application.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleStatusCheck(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const q = statusQuery.trim()
    if (q.length < 3) {
      setStatusError('Enter at least 3 characters (Registration ID, CNIC, WhatsApp, or Email).')
      return
    }
    setStatusError(null)
    setStatusResult(null)
    setCheckingStatus(true)
    try {
      const res = await fetch(
        `/api/programs/status-check/${encodeURIComponent(q)}?program_slug=${encodeURIComponent(program.id)}`,
      )
      const data = (await res.json().catch(() => ({}))) as {
        application?: ProgramApplicationPublicStatus
      }
      if (!res.ok || !data.application) {
        throw new Error(extractApiErrorMessage(data, 'No matching application found.'))
      }
      setStatusResult(data.application)
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Status check failed.')
    } finally {
      setCheckingStatus(false)
    }
  }

  function handleJoinWhatsapp() {
    if (!admitCard) return
    try {
      localStorage.setItem(`yndsedp_wa_joined_${admitCard.registration_id}`, '1')
    } catch {
      // Ignore
    }
    setWaJoined(true)
    window.open(content.whatsappGroupUrl || content.closedNotice.whatsappUrl, '_blank', 'noopener,noreferrer')
  }

  const selectedCourseObj = content.courses.find((c) => c.title === courseApplied)

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      size="wide"
      eyebrow={`District Administration & DYO Swat • Batch ${latestBatch}`}
      title={program.title}
      lead={program.summary}
      titleId={`program-modal-${program.id}`}
    >
      {mode === 'detail' ? (
        <div className="space-y-4">
          {/* Meta strip: Location, Batch, Deadline & Auto Interview Date */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <MapPin className="h-3.5 w-3.5 text-emerald-700" /> District Swat
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Calendar className="h-3.5 w-3.5 text-emerald-700" />
              {batchDeadline ? `Deadline: ${batchDeadline} • ` : ''}
              Interview: <strong>{interviewDate || 'TBA'}</strong>
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 font-semibold ${
                formStatus === 'open'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {loadingConfig ? 'Checking...' : formStatus === 'open' ? 'Admissions Open' : 'Admissions Closed'}
            </span>
          </div>

          <div className="text-center">
            <span className="inline-block rounded-full bg-emerald-700 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
              District Youth Office Swat Initiative
            </span>
            <p className="mt-1.5 text-xs text-slate-600">
              Select a course track below to start your free application
            </p>
          </div>

          {/* Course Cards Grid (Reference Image 2 layout) */}
          <div className="grid gap-3 md:grid-cols-2">
            {content.courses.map((course) => {
              const isExpanded = expandedCourse === course.title
              return (
                <div
                  key={course.title}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-emerald-500"
                >
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold uppercase text-emerald-800">
                        {course.code}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <Check className="h-3.5 w-3.5" /> Free
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{course.title}</h3>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <Clock className="h-3.5 w-3.5" /> {course.timing}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">{course.focus}</p>

                    <button
                      type="button"
                      onClick={() => setExpandedCourse(isExpanded ? null : course.title)}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                    >
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                      />
                      Course Details
                    </button>

                    {isExpanded ? (
                      <div className="mt-2 space-y-1.5 rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-700">
                        <div>
                          <strong>Topics:</strong> {course.topics.join(', ')}
                        </div>
                        <div>
                          <strong>Eligibility:</strong> {course.eligibility}
                        </div>
                      </div>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    disabled={loadingConfig || formStatus !== 'open'}
                    onClick={() => {
                      setCourseApplied(course.title)
                      setMode('apply')
                      setStep(0)
                      setError(null)
                    }}
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    {formStatus === 'open' ? (
                      <>
                        Select &amp; Apply <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    ) : (
                      'Admissions Closed'
                    )}
                  </button>
                </div>
              )
            })}
          </div>

          {!loadingConfig && formStatus === 'closed' ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              <strong>{content.closedNotice.title}:</strong> {content.closedNotice.message}
              <div className="mt-2.5 flex flex-wrap gap-2">
                <a
                  href={content.closedNotice.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> {content.closedNotice.whatsappLabel}
                </a>
                <button
                  type="button"
                  onClick={() => setShowStatusCheck((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
                >
                  <Search className="h-3.5 w-3.5" /> Check Application Status
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                Govt. of Khyber Pakhtunkhwa &amp; DYO Swat • No Registration or Tuition Fee
              </span>
              <button
                type="button"
                onClick={() => setShowStatusCheck((v) => !v)}
                className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
              >
                <Search className="h-3.5 w-3.5" /> Check Application Status
              </button>
            </div>
          )}

          {showStatusCheck ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <form onSubmit={handleStatusCheck} className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={statusQuery}
                  onChange={(e) => setStatusQuery(e.target.value)}
                  placeholder="Registration ID, CNIC, WhatsApp, or Email"
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  disabled={checkingStatus}
                  className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  {checkingStatus ? 'Checking...' : 'Lookup'}
                </button>
              </form>
              {statusError ? <p className="mt-1.5 text-xs text-rose-700">{statusError}</p> : null}
              {statusResult ? (
                <div className="mt-2 rounded-lg bg-white p-2.5 text-xs border border-slate-200">
                  <strong>{statusResult.registration_id}</strong> — {statusResult.full_name} •{' '}
                  {statusResult.course_applied} (Batch {statusResult.batch_number}) •{' '}
                  <strong className="text-emerald-700">{statusResult.status}</strong>
                  {statusResult.interview_date ? ` • Interview: ${statusResult.interview_date}` : ''}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : mode === 'apply' ? (
        <form onSubmit={handleSubmitApplication} className="space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
            <button
              type="button"
              onClick={() => {
                if (step === 0) setMode('detail')
                else setStep(0)
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> {step === 0 ? 'Change course' : 'Back'}
            </button>
            <div className="text-xs font-semibold text-emerald-800">
              {selectedCourseObj ? `${selectedCourseObj.title} (${selectedCourseObj.timing})` : courseApplied} • Step{' '}
              {step + 1} of 2
            </div>
          </div>

          {error ? (
            <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          {step === 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Father Name *</label>
                <input
                  type="text"
                  required
                  value={fatherName}
                  onChange={(e) => setFatherName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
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
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Active WhatsApp Number *
                </label>
                <input
                  type="tel"
                  required
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="03XXXXXXXXX"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Email Address *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Gender *</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as (typeof YNDSEDP_GENDERS)[number])}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {YNDSEDP_GENDERS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Highest Qualification *
                </label>
                <select
                  value={qualification}
                  onChange={(e) =>
                    setQualification(e.target.value as (typeof YNDSEDP_QUALIFICATIONS)[number])
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {YNDSEDP_QUALIFICATIONS.map((q) => (
                    <option key={q} value={q}>
                      {q}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Domicile Certificate / Residence Proof (Optional, PDF/DOC/Image ≤ 10 MB)
                </label>
                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                  <span className="inline-flex items-center gap-2">
                    <Upload className="h-4 w-4 text-emerald-700" />
                    {uploadingDomicile
                      ? 'Uploading...'
                      : domicileFile
                        ? `${domicileFile.name} (Uploaded)`
                        : 'Click to upload domicile certificate (optional)'}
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
              <div className="sm:col-span-2">
                <label className="flex items-start gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    required
                    checked={confirmation}
                    onChange={(e) => setConfirmation(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-700"
                  />
                  <span>
                    I verify that all details provided are accurate, this program is 100% free, and I submit a free application.
                  </span>
                </label>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
            {step === 0 ? (
              <button
                type="button"
                onClick={() => {
                  if (validateStepOne()) setStep(1)
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                Continue <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting || uploadingDomicile}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                <FileText className="h-3.5 w-3.5" />
                {submitting ? 'Submitting...' : 'Submit Application'}
              </button>
            )}
          </div>
        </form>
      ) : admitCard ? (
        <div className="space-y-3.5 rounded-xl border border-emerald-500 bg-emerald-50/70 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-3 py-1 text-xs font-semibold text-white">
              <CheckCircle2 className="h-3.5 w-3.5" /> Batch {admitCard.batch_number} Confirmed
            </span>
            <button
              type="button"
              disabled={!waJoined}
              onClick={onClose}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-50"
            >
              {!waJoined && <Lock className="h-3 w-3" />} Done
            </button>
          </div>
          <h3 className="text-lg font-bold text-slate-900">
            Registration Number: {admitCard.registration_id}
          </h3>
          <div className="grid gap-2 rounded-lg bg-white p-3 text-xs sm:grid-cols-2">
            <div>
              <strong>Applicant:</strong> {admitCard.full_name} (S/O {admitCard.father_name})
            </div>
            <div>
              <strong>Course:</strong> {admitCard.course_applied}
            </div>
            <div>
              <strong>Batch:</strong> Batch {admitCard.batch_number}
            </div>
            <div>
              <strong>Interview Date:</strong> {admitCard.interview_date || interviewDate || 'TBA'}
            </div>
          </div>
          <button
            type="button"
            onClick={handleJoinWhatsapp}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            <MessageCircle className="h-4 w-4" />
            Join Official WhatsApp Group
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}
    </ModalDialog>
  )
}
