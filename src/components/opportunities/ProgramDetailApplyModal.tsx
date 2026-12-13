import { useEffect, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  GraduationCap,
  Landmark,
  Lock,
  MapPin,
  MessageCircle,
  Search,
  ShieldCheck,
  Upload,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import ModalDialog from '../ui/ModalDialog'
import FormStepper from '../forms/FormStepper'
import { CheckboxField, FormMessage, SelectField, TextField } from '../forms/FormControls'
import type { Program } from '../../data/programsData'
import {
  DEFAULT_YNDSEDP_CONTENT,
  YNDSEDP_GENDERS,
  YNDSEDP_QUALIFICATIONS,
  extractApiErrorMessage,
  formatCnic,
  type ProgramApplicationPublicStatus,
  type YndsedpGender,
  type YndsedpProgramContent,
  type YndsedpQualification,
} from '../../../shared/yndsedp'
import { useYndsedpConfig } from '../../lib/yndsedpPublic'
import './ProgramDetailApplyModal.css'

interface AdmitCardData {
  registration_id: string
  full_name: string
  father_name: string
  course_applied: string
  batch_number: number
  interview_date: string | null
}

type ModalMode = 'detail' | 'apply' | 'admit'

interface ProgramDetailApplyModalProps {
  program: Program
  open: boolean
  onClose: () => void
  initialMode?: 'detail' | 'apply'
}

interface DetailFact {
  label: string
  value: string
  icon: LucideIcon
}

function formatProgramDate(value: string): string {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T00:00:00+05:00`)
    : new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'Asia/Karachi',
      }).format(date)
}

function CourseSummary({
  course,
  selectable = false,
  selected = false,
  onSelect,
}: {
  course: YndsedpProgramContent['courses'][number]
  selectable?: boolean
  selected?: boolean
  onSelect?: () => void
}) {
  const body = (
    <>
      <div className="ynd-course__top">
        <span className="ynd-course__code">{course.code}</span>
        {selectable ? (
          <span className="ynd-course__check" aria-hidden="true">
            {selected ? <Check /> : null}
          </span>
        ) : (
          <span className="ynd-course__code">Free</span>
        )}
      </div>
      <h3>{course.title}</h3>
      <p className="ynd-course__time">
        <Clock aria-hidden="true" /> {course.timing}
      </p>
      <p className="ynd-course__focus">{course.focus}</p>
      {course.topics.length ? (
        <p className="ynd-course__topics">Topics: {course.topics.join(' · ')}</p>
      ) : null}
      <p className="ynd-course__eligibility">Eligibility: {course.eligibility}</p>
    </>
  )

  if (!selectable) {
    return <article className="ynd-course">{body}</article>
  }

  return (
    <button
      type="button"
      className={`ynd-course ynd-course--selectable${selected ? ' is-selected' : ''}`}
      aria-pressed={selected}
      onClick={onSelect}
    >
      {body}
    </button>
  )
}

export default function ProgramDetailApplyModal({
  program,
  open,
  onClose,
  initialMode = 'detail',
}: ProgramDetailApplyModalProps) {
  const { config, loading: loadingConfig, error: configError } = useYndsedpConfig(program.id)
  const [mode, setMode] = useState<ModalMode>(initialMode)
  const [step, setStep] = useState(0)
  const [showStatusCheck, setShowStatusCheck] = useState(false)

  // Form fields
  const [courseApplied, setCourseApplied] = useState('')
  const [fullName, setFullName] = useState('')
  const [fatherName, setFatherName] = useState('')
  const [cnic, setCnic] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [email, setEmail] = useState('')
  const [gender, setGender] = useState<YndsedpGender>('Male')
  const [qualification, setQualification] = useState<YndsedpQualification>('Intermediate')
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
  const [statusRegistrationId, setStatusRegistrationId] = useState('')
  const [statusVerification, setStatusVerification] = useState('')
  const [checkingStatus, setCheckingStatus] = useState(false)
  const [statusResult, setStatusResult] = useState<ProgramApplicationPublicStatus | null>(null)
  const [statusError, setStatusError] = useState<string | null>(null)

  const content = config?.content ?? DEFAULT_YNDSEDP_CONTENT
  const courses = content.courses
  const formStatus = config?.formStatus ?? 'closed'
  const latestBatch = config?.latestBatch ?? 1
  const batchDeadline = config?.deadline ?? null
  const interviewDate = config?.interviewDate || content.interviewDate || null

  useEffect(() => {
    if (!open) return
    setMode(initialMode)
    setStep(0)
    setError(null)
    setAdmitCard(null)
    setShowStatusCheck(false)
    setStatusRegistrationId('')
    setStatusVerification('')
    setStatusResult(null)
    setStatusError(null)
  }, [open, initialMode])

  useEffect(() => {
    if (courses.length === 0) return
    setCourseApplied((current) =>
      courses.some((course) => course.title === current) ? current : courses[0].title,
    )
  }, [courses])

  useEffect(() => {
    if (open && mode === 'apply' && !loadingConfig && formStatus !== 'open') {
      setMode('detail')
    }
  }, [open, mode, loadingConfig, formStatus])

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

  const selectedCourse = courses.find((course) => course.title === courseApplied)
  const statusBadge = loadingConfig
    ? { className: 'ynd-status--loading', label: 'Checking admissions' }
    : formStatus === 'open'
      ? { className: 'ynd-status--open', label: 'Admissions open' }
      : { className: 'ynd-status--closed', label: 'Admissions closed' }

  const programDates = [content.startDate, content.endDate].filter(Boolean).join(' – ')
  const facts: DetailFact[] = []
  if (content.duration) facts.push({ label: 'Duration', value: content.duration, icon: Clock })
  if (content.classesSchedule) {
    facts.push({ label: 'Classes', value: content.classesSchedule, icon: Calendar })
  }
  if (programDates) facts.push({ label: 'Program dates', value: programDates, icon: Calendar })
  if (content.location) facts.push({ label: 'Location', value: content.location, icon: MapPin })
  if (content.fee) facts.push({ label: 'Course fee', value: content.fee, icon: Wallet })
  if (content.organizer) facts.push({ label: 'Organizer', value: content.organizer, icon: Landmark })
  if (interviewDate) facts.push({ label: 'Interview date', value: formatProgramDate(interviewDate), icon: Users })
  if (batchDeadline) {
    facts.push({ label: 'Application deadline', value: formatProgramDate(batchDeadline), icon: ShieldCheck })
  }

  const eligibilityLines = Array.from(
    new Set(
      courses
        .map((course) => course.eligibility.trim())
        .filter((eligibility) => eligibility.length > 0),
    ),
  )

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
      setError('Full name and father name are required.')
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
    if (!validateStepOne()) {
      setStep(1)
      return
    }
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
    const registrationId = statusRegistrationId.trim()
    const verificationValue = statusVerification.trim()
    if (registrationId.length < 6 || verificationValue.length < 6) {
      setStatusError('Enter your registration ID and the CNIC or WhatsApp number used to apply.')
      return
    }
    setStatusError(null)
    setStatusResult(null)
    setCheckingStatus(true)
    try {
      const res = await fetch('/api/programs/status-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          program_slug: program.id,
          registration_id: registrationId,
          verification_value: verificationValue,
        }),
      })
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
      // Ignore storage restrictions.
    }
    setWaJoined(true)
    window.open(
      content.whatsappGroupUrl || content.closedNotice.whatsappUrl,
      '_blank',
      'noopener,noreferrer',
    )
  }

  function startApplication() {
    setStep(0)
    setError(null)
    setMode('apply')
  }

  const statusCheck = showStatusCheck ? (
    <div className="ynd-status-check">
      <form onSubmit={handleStatusCheck}>
        <p className="field-label">Check application status</p>
        <div className="ynd-status-check__fields">
          <label>
            <span className="sr-only">Registration ID</span>
            <input
              id={`ynd-status-${program.id}`}
              className="field-control"
              type="text"
              value={statusRegistrationId}
              onChange={(event) => setStatusRegistrationId(event.target.value)}
              placeholder="Registration ID"
              autoComplete="off"
            />
          </label>
          <label>
            <span className="sr-only">CNIC or WhatsApp number</span>
            <input
              className="field-control"
              type="text"
              value={statusVerification}
              onChange={(event) => setStatusVerification(event.target.value)}
              placeholder="CNIC or WhatsApp number"
              autoComplete="off"
            />
          </label>
          <button className="button" type="submit" disabled={checkingStatus}>
            {checkingStatus ? 'Checking…' : 'Lookup'}
          </button>
        </div>
      </form>
      {statusError ? (
        <p className="ynd-alert" role="alert">
          <AlertCircle aria-hidden="true" /> {statusError}
        </p>
      ) : null}
      {statusResult ? (
        <div className="ynd-status-result">
          <strong>{statusResult.registration_id}</strong> — {statusResult.full_name} ·{' '}
          {statusResult.course_applied} (Batch {statusResult.batch_number}) ·{' '}
          <strong>{statusResult.status}</strong>
          {statusResult.interview_date ? ` · Interview: ${statusResult.interview_date}` : ''}
        </div>
      ) : null}
    </div>
  ) : null

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      size="wide"
      eyebrow={`District Youth Affairs Swat • Batch ${latestBatch}`}
      title={content.title || program.title}
      lead={mode === 'detail' ? content.subtitle || program.summary : undefined}
      titleId={`program-modal-${program.id}`}
    >
      <div className="ynd-modal">
        {configError ? (
          <p className="ynd-alert" role="alert">
            <AlertCircle aria-hidden="true" /> {configError}
          </p>
        ) : null}

        {mode === 'detail' ? (
          <>
            <div className="ynd-modal__meta">
              <span className="ynd-chip">
                <MapPin aria-hidden="true" /> {content.location || 'District Swat'}
              </span>
              {content.duration ? (
                <span className="ynd-chip">
                  <Clock aria-hidden="true" /> {content.duration}
                </span>
              ) : null}
              <span className={`ynd-status ${statusBadge.className}`}>{statusBadge.label}</span>
            </div>

            <div className="ynd-overview">
              <span className="ynd-overview__badge">{content.badge}</span>
              <p>{content.description || content.subtitle}</p>
            </div>

            {facts.length ? (
              <dl className="ynd-facts">
                {facts.map((fact) => (
                  <div className="ynd-fact" key={fact.label}>
                    <dt>
                      <fact.icon aria-hidden="true" /> {fact.label}
                    </dt>
                    <dd>{fact.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}

            <section>
              <h3 className="ynd-section-title">
                <GraduationCap aria-hidden="true" /> Courses offered
              </h3>
              <div className="ynd-courses">
                {courses.map((course) => (
                  <CourseSummary course={course} key={course.title} />
                ))}
              </div>
            </section>

            {eligibilityLines.length || content.importantNotice ? (
              <section className="ynd-eligibility">
                <h3 className="ynd-section-title">
                  <Users aria-hidden="true" /> Who can apply
                </h3>
                {eligibilityLines.length ? (
                  <ul>
                    {eligibilityLines.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                ) : null}
                {content.importantNotice ? <p>{content.importantNotice}</p> : null}
              </section>
            ) : null}

            {formStatus === 'open' ? (
              <div className="ynd-actions">
                <div>
                  <strong>Applications are open</strong>
                  <span>Choose a course first, then complete the short application.</span>
                </div>
                <button
                  type="button"
                  className="button button--dark"
                  onClick={startApplication}
                  disabled={loadingConfig}
                >
                  Apply for a course <ArrowRight className="ui-icon" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="ynd-closed">
                <strong>{content.closedNotice.title}</strong>
                <p>{content.closedNotice.message}</p>
                {content.closedNotice.bullets.length ? (
                  <ul>
                    {content.closedNotice.bullets.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : null}
                <div className="ynd-closed__actions">
                  <a
                    className="button button--dark"
                    href={content.closedNotice.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle className="ui-icon" aria-hidden="true" />{' '}
                    {content.closedNotice.whatsappLabel}
                  </a>
                  <button
                    type="button"
                    className="button"
                    onClick={() => setShowStatusCheck((current) => !current)}
                  >
                    <Search className="ui-icon" aria-hidden="true" /> Check application status
                  </button>
                </div>
              </div>
            )}

            {formStatus === 'open' ? (
              <div className="ynd-form-nav">
                <span />
                <button
                  type="button"
                  className="ynd-link"
                  onClick={() => setShowStatusCheck((current) => !current)}
                >
                  <Search aria-hidden="true" /> Already applied? Check status
                </button>
              </div>
            ) : null}

            {statusCheck}
          </>
        ) : mode === 'apply' ? (
          <>
            <div className="ynd-form-nav">
              <button
                type="button"
                className="ynd-link"
                onClick={() => {
                  setMode('detail')
                  setError(null)
                }}
              >
                <ArrowLeft aria-hidden="true" /> Program details
              </button>
              <span>
                {selectedCourse
                  ? `${selectedCourse.code} · ${selectedCourse.timing}`
                  : 'Select a course'}
              </span>
            </div>

            <form className="form-shell form-shell--readable" onSubmit={handleSubmitApplication}>
              <FormMessage visible={Boolean(error)}>
                <strong>Application not submitted</strong>
                <span>{error}</span>
              </FormMessage>

              <FormStepper
                step={step}
                onStepChange={setStep}
                steps={[
                  {
                    shortTitle: 'Course',
                    title: 'Choose your course',
                    description:
                      'Select the track you want to join. You can change it before submitting.',
                    content: (
                      <div className="ynd-courses" role="group" aria-label="Available courses">
                        {courses.map((course) => (
                          <CourseSummary
                            key={course.title}
                            course={course}
                            selectable
                            selected={courseApplied === course.title}
                            onSelect={() => setCourseApplied(course.title)}
                          />
                        ))}
                      </div>
                    ),
                  },
                  {
                    shortTitle: 'Details',
                    title: 'Applicant details',
                    description:
                      'Use the details printed on your CNIC / B-Form. They appear on your admit card.',
                    content: (
                      <div className="form-grid">
                        <TextField
                          label="Full name"
                          name="full_name"
                          autoComplete="name"
                          value={fullName}
                          onChange={(event) => setFullName(event.target.value)}
                          required
                        />
                        <TextField
                          label="Father name"
                          name="father_name"
                          value={fatherName}
                          onChange={(event) => setFatherName(event.target.value)}
                          required
                        />
                        <TextField
                          label="CNIC / B-Form number"
                          name="cnic"
                          inputMode="numeric"
                          placeholder="15602-1234567-1"
                          hint="Format: XXXXX-XXXXXXX-X"
                          value={cnic}
                          onChange={(event) => setCnic(formatCnic(event.target.value))}
                          maxLength={15}
                          required
                        />
                        <TextField
                          label="Active WhatsApp number"
                          name="whatsapp"
                          type="tel"
                          placeholder="03XXXXXXXXX"
                          hint="Interview invitations are sent to this number."
                          value={whatsapp}
                          onChange={(event) => setWhatsapp(event.target.value)}
                          required
                        />
                        <TextField
                          label="Email address"
                          name="email"
                          type="email"
                          autoComplete="email"
                          placeholder="you@example.com"
                          fullWidth
                          value={email}
                          onChange={(event) => setEmail(event.target.value)}
                          required
                        />
                      </div>
                    ),
                  },
                  {
                    shortTitle: 'Confirm',
                    title: 'Eligibility and confirmation',
                    description:
                      'Add eligibility details and an optional domicile document, then submit.',
                    content: (
                      <div className="form-grid">
                        <SelectField
                          label="Gender"
                          name="gender"
                          value={gender}
                          onChange={(event) => setGender(event.target.value as YndsedpGender)}
                          options={YNDSEDP_GENDERS.map((value) => ({ value, label: value }))}
                          required
                        />
                        <SelectField
                          label="Highest qualification"
                          name="qualification"
                          value={qualification}
                          onChange={(event) =>
                            setQualification(event.target.value as YndsedpQualification)
                          }
                          options={YNDSEDP_QUALIFICATIONS.map((value) => ({
                            value,
                            label: value,
                          }))}
                          required
                        />
                        <div className="field-label field-label--full">
                          <span>Domicile certificate / residence proof (optional)</span>
                          <label className="ynd-upload">
                            <span>
                              <Upload aria-hidden="true" />
                              {uploadingDomicile
                                ? 'Uploading…'
                                : domicileFile
                                  ? `${domicileFile.name} (uploaded)`
                                  : 'Upload PDF, DOC or image up to 10 MB'}
                            </span>
                            <input
                              type="file"
                              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
                              hidden
                              onChange={(event) => {
                                const file = event.target.files?.[0]
                                if (file) void handleDomicileUpload(file)
                              }}
                            />
                          </label>
                        </div>
                        <div className="field-label--full">
                          <CheckboxField
                            name="confirmation"
                            checked={confirmation}
                            onChange={(event) => setConfirmation(event.target.checked)}
                            required
                          >
                            I verify that all details are accurate, this program is 100% free, and
                            I understand selection is based on eligibility and available seats.
                          </CheckboxField>
                        </div>
                      </div>
                    ),
                  },
                ]}
                finalActions={
                  <button
                    type="submit"
                    className="button button--dark"
                    disabled={submitting || uploadingDomicile}
                  >
                    <FileText className="ui-icon" aria-hidden="true" />{' '}
                    {submitting ? 'Submitting…' : 'Submit application'}
                  </button>
                }
              />
            </form>
            <div className="ynd-apply-status">
              <p>Already submitted an application?</p>
              <button
                type="button"
                className="ynd-link"
                onClick={() => setShowStatusCheck((current) => !current)}
              >
                <Search aria-hidden="true" /> Check application status
              </button>
            </div>
            {statusCheck}
          </>
        ) : admitCard ? (
          <div className="ynd-admit">
            <div className="ynd-admit__top">
              <span className="ynd-admit__badge">
                <CheckCircle2 aria-hidden="true" /> Batch {admitCard.batch_number} confirmed
              </span>
              <button
                type="button"
                className="button"
                disabled={!waJoined}
                onClick={onClose}
                title={waJoined ? undefined : 'Join the WhatsApp group to finish'}
              >
                {!waJoined ? <Lock className="ui-icon" aria-hidden="true" /> : null} Done
              </button>
            </div>
            <h3>Registration number: {admitCard.registration_id}</h3>
            <dl className="ynd-facts">
              <div className="ynd-fact">
                <dt>Applicant</dt>
                <dd>
                  {admitCard.full_name} (S/O {admitCard.father_name})
                </dd>
              </div>
              <div className="ynd-fact">
                <dt>Course</dt>
                <dd>{admitCard.course_applied}</dd>
              </div>
              <div className="ynd-fact">
                <dt>Batch</dt>
                <dd>Batch {admitCard.batch_number}</dd>
              </div>
              <div className="ynd-fact">
                <dt>Interview date</dt>
                <dd>{admitCard.interview_date || interviewDate || 'TBA'}</dd>
              </div>
            </dl>
            <p>
              Join the official WhatsApp group for interview and class updates. The Done button
              unlocks after you join.
            </p>
            <div className="ynd-admit__actions">
              <button type="button" className="button button--dark" onClick={handleJoinWhatsapp}>
                <MessageCircle className="ui-icon" aria-hidden="true" /> Join official WhatsApp
                group <ExternalLink className="ui-icon" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </ModalDialog>
  )
}
