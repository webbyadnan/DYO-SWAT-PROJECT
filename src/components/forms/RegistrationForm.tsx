import { useRef, useState, type FormEvent } from 'react'
import { AlertTriangle, CheckCircle2, FileText, Trash2 } from 'lucide-react'
import ButtonLink from '../ui/ButtonLink'
import {
  CheckboxField,
  CheckboxDropdownGroup,
  FormActions,
  FormSubmitButton,
  SelectField,
  TextField,
  TextareaField,
} from './FormControls'
import { genderOptions, talentCategoryOptions } from '../../data/formsData'
import { createYouthRegistration, discardYouthCvUpload, discardYouthPhotoUpload, PublicSubmissionError, uploadYouthCv, uploadYouthPhoto } from '../../lib/publicSubmissionsApi'
import YouthPhotoField from './YouthPhotoField'
import DatePickerField from './DatePickerField'
import FormStepper from './FormStepper'
import { useSwatLocationOptions } from '../../lib/formOptions'
import ModalDialog from '../ui/ModalDialog'
import './RegistrationForm.css'

const cvAllowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
const cvMaxBytes = 5 * 1024 * 1024

function normalizePortfolioUrl(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return ''
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}

export default function RegistrationForm() {
  const [reference, setReference] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [errorRequestId, setErrorRequestId] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [tehsil, setTehsil] = useState('')
  const [step, setStep] = useState(0)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [accuracyConsent, setAccuracyConsent] = useState(false)
  const [publishConsent, setPublishConsent] = useState(false)
  const [agreeAll, setAgreeAll] = useState(false)
  const [cvFile, setCvFile] = useState<File | null>(null)
  const [photo, setPhoto] = useState<File | null>(null)
  const [photoProcessing, setPhotoProcessing] = useState(false)
  const [cvProgress, setCvProgress] = useState<number | null>(null)
  const [cvError, setCvError] = useState<string | null>(null)
  const cvInputRef = useRef<HTMLInputElement>(null)
  const locations = useSwatLocationOptions()
  const resultOpen = reference !== null || error !== null

  const clearCv = () => {
    setCvFile(null)
    setCvProgress(null)
    setCvError(null)
    if (cvInputRef.current) cvInputRef.current.value = ''
  }

  const closeResult = () => {
    setReference(null)
    setError(null)
    setErrorRequestId(null)
  }

  const handleAgreeAll = (checked: boolean) => {
    setAgreeAll(checked)
    setAccuracyConsent(checked)
    setPublishConsent(checked)
  }

  const handleAccuracy = (checked: boolean) => {
    setAccuracyConsent(checked)
    setAgreeAll(checked && publishConsent)
  }

  const handlePublish = (checked: boolean) => {
    setPublishConsent(checked)
    setAgreeAll(checked && accuracyConsent)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (photoProcessing || submitting) return
    const form = event.currentTarget
    if (!form.reportValidity()) return
    const data = new FormData(form)
    const talents = data.getAll('talent').map((category) => String(category))
    if (talents.length === 0) {
      setError('Select at least one talent, work or achievement category.')
      setStep(1)
      return
    }
    if (cvFile && !cvAllowedTypes.includes(cvFile.type)) {
      setCvError('CV must be a PDF or Word document.')
      return
    }
    if (cvFile && cvFile.size > cvMaxBytes) {
      setCvError('CV must be 5 MB or smaller.')
      return
    }

    setSubmitting(true)
    setError(null)
    setErrorRequestId(null)
    setFieldErrors({})
    setCvError(null)
    let pendingCvPath: string | null = null
    let pendingPhotoPath: string | null = null
    try {
      const photoMetadata = photo ? await uploadYouthPhoto(photo) : undefined
      pendingPhotoPath = photoMetadata?.storagePath ?? null
      let cvMetadata: { originalFilename: string; mimeType: string; sizeBytes: number; storagePath: string } | undefined
      if (cvFile) {
        setCvProgress(1)
        const uploaded = await uploadYouthCv(cvFile, setCvProgress)
        pendingCvPath = uploaded.storagePath
        setCvProgress(100)
        cvMetadata = {
          originalFilename: uploaded.originalFilename,
          mimeType: uploaded.mimeType,
          sizeBytes: uploaded.sizeBytes,
          storagePath: uploaded.storagePath,
        }
      }
      const biography = String(data.get('profile') ?? '').trim()
      const portfolio = normalizePortfolioUrl(String(data.get('portfolio') ?? ''))
      const receipt = await createYouthRegistration({
        fullName: String(data.get('fullName') ?? ''),
        phone: String(data.get('phone') ?? ''),
        email: String(data.get('email') ?? ''),
        dateOfBirth: String(data.get('dob') ?? ''),
        gender: String(data.get('gender') ?? ''),
        tehsil: String(data.get('tehsil') ?? ''),
        locality: String(data.get('location') ?? ''),
        district: 'Swat',
        biography: portfolio ? `${biography}\nPortfolio: ${portfolio}` : biography,
        achievements: String(data.get('achievements') ?? ''),
        talents: talents.map((category) => ({ category, details: biography })),
        cv: cvMetadata,
        photo: photoMetadata,
        consentToPublish: publishConsent,
        acceptedPrivacy: accuracyConsent,
        website: '',
      })
      setReference(receipt.referenceNumber)
      pendingCvPath = null
      pendingPhotoPath = null
      form.reset()
      setTehsil('')
      setAccuracyConsent(false)
      setPublishConsent(false)
      setAgreeAll(false)
      setCvFile(null)
      setPhoto(null)
      setCvProgress(null)
      if (cvInputRef.current) cvInputRef.current.value = ''
      setStep(0)
    } catch (submissionError) {
      if (pendingCvPath) await discardYouthCvUpload(pendingCvPath).catch(() => undefined)
      if (pendingPhotoPath) await discardYouthPhotoUpload(pendingPhotoPath).catch(() => undefined)
      if (submissionError instanceof PublicSubmissionError) {
        setError(submissionError.message)
        setErrorRequestId(submissionError.requestId)
        const nextErrors: Record<string, string> = {}
        for (const fieldError of submissionError.fieldErrors) nextErrors[fieldError.path] = fieldError.message
        setFieldErrors(nextErrors)
        const stepForField: Record<string, number> = {
          fullName: 0, phone: 0, email: 0, dateOfBirth: 0, gender: 0, address: 0, tehsil: 0,
          biography: 1, achievements: 1, talents: 1, cv: 1,
          acceptedPrivacy: 2, consentToPublish: 2,
        }
        const firstField = submissionError.fieldErrors[0]?.path
        if (firstField && stepForField[firstField] !== undefined) setStep(stepForField[firstField])
      } else {
        setError('The registration could not be submitted. Please try again.')
        setErrorRequestId(null)
        setFieldErrors({})
      }
      setCvProgress(null)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="form-shell form-shell--readable" onSubmit={handleSubmit}>
      <FormStepper
        step={step}
        onStepChange={setStep}
        steps={[
          {
            shortTitle: 'About you',
            title: 'Personal and residence details',
            description: 'Used only to verify eligibility and contact you about relevant opportunities.',
            content: <div className="form-grid">
              <TextField label="Full name" name="fullName" autoComplete="name" required />
              <TextField label="Phone number" name="phone" type="tel" autoComplete="tel" required />
              <TextField label="Email address" name="email" type="email" autoComplete="email" required />
              <DatePickerField label="Date of birth" name="dob" max={new Date().toISOString().slice(0, 10)} required />
              <SelectField label="Gender" name="gender" options={genderOptions} placeholder="Select gender" required />
              <SelectField label="Tehsil" name="tehsil" options={locations.tehsils} placeholder="Select tehsil" value={tehsil} onChange={(event) => setTehsil(event.target.value)} required />
              <SelectField label="Village / city" name="location" options={locations.localitiesByTehsil[tehsil] ?? []} placeholder={tehsil ? 'Select village or city' : 'Select tehsil first'} disabled={!tehsil} required />
            </div>,
          },
          {
            shortTitle: 'Talent',
            title: 'Talent, work and achievements',
            content: <>
              <CheckboxDropdownGroup name="talent" options={talentCategoryOptions} ariaLabel="Talent categories" minimumOne />
              <div className="form-grid">
                <YouthPhotoField file={photo} onChange={setPhoto} onProcessing={setPhotoProcessing} />
                <TextareaField label="Short profile" name="profile" fullWidth required minLength={10} maxLength={3000} showCharacterCount hint="Write at least 10 characters. This profile remains private until DYO review and consent." placeholder="Tell us about your skills, work, achievements or goals." />
                <TextareaField label="Talent, work and achievements" name="achievements" fullWidth required minLength={10} maxLength={3000} showCharacterCount hint="Write at least 10 characters about your strongest work, award or contribution." placeholder="Describe your strongest work, achievements, awards or community contribution." />
                <TextField label="Portfolio or social link (Optional)" name="portfolio" type="text" inputMode="url" pattern="(https?://.*|www\..*)" hint="Use https://example.com or www.example.com." placeholder="www.example.com" />
                <label className="field-label field-label--full">
                  <span>CV (Optional)</span>
                  <input
                    ref={cvInputRef}
                    type="file"
                    name="cvFile"
                    accept="application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={(event) => {
                      const file = event.target.files?.[0] ?? null
                      setCvFile(file)
                      setCvError(null)
                      if (file && !cvAllowedTypes.includes(file.type)) setCvError('CV must be a PDF or Word document.')
                      else if (file && file.size > cvMaxBytes) setCvError('CV must be 5 MB or smaller.')
                    }}
                    className="field-control"
                  />
                  {cvFile ? (
                    <span className="cv-file-summary">
                      <span className="cv-file-summary__details">
                        <FileText aria-hidden="true" />
                        <span><strong>{cvFile.name}</strong><small>{Math.round(cvFile.size / 1024)} KB · PDF or Word document</small></span>
                      </span>
                      <button type="button" className="cv-file-summary__remove" onClick={clearCv} disabled={submitting}>
                        <Trash2 aria-hidden="true" /> Remove
                      </button>
                    </span>
                  ) : <span className="field-help">PDF or Word, up to 5 MB.</span>}
                  {cvProgress !== null ? (
                    <span className="cv-upload-progress" role="status">
                      <span><span>Uploading securely</span><strong>{cvProgress}%</strong></span>
                      <progress max="100" value={cvProgress}>{cvProgress}%</progress>
                    </span>
                  ) : null}
                  {cvError ? <span className="field-help" role="alert">{cvError}</span> : null}
                </label>
              </div>
            </>,
          },
          {
            shortTitle: 'Consent',
            title: 'Privacy and submission',
            content: <div className="choice-grid registration-consent">
              <CheckboxField name="agreeAll" checked={agreeAll} onChange={(event) => handleAgreeAll(event.target.checked)}>Agree to all</CheckboxField>
              <CheckboxField name="accuracyConsent" checked={accuracyConsent} onChange={(event) => handleAccuracy(event.target.checked)} required>I confirm that this information is accurate and DYO Swat may review it for youth program planning.</CheckboxField>
              <CheckboxField name="publishConsent" checked={publishConsent} onChange={(event) => handlePublish(event.target.checked)}>I consent to DYO publishing my reviewed profile, including my optional photo, on the public website.</CheckboxField>
            </div>,
          },
        ]}
        finalActions={<FormActions>
          <FormSubmitButton disabled={submitting || photoProcessing}>{submitting ? 'Submitting…' : 'Submit talent profile'}</FormSubmitButton>
          <ButtonLink to="/application-status" variant="default">Check existing submission</ButtonLink>
        </FormActions>}
      />
      <ModalDialog
        open={resultOpen}
        onClose={closeResult}
        eyebrow={reference ? 'Submission complete' : 'Action needed'}
        title={reference ? 'Talent profile received' : 'Submission not completed'}
        lead={reference ? 'Your private profile has been sent to DYO Swat for review.' : 'Your information is still in the form, so you can correct the issue and try again.'}
        titleId="talent-registration-result-title"
      >
        <div className={`submission-result ${reference ? 'submission-result--success' : 'submission-result--error'}`}>
          {reference ? <CheckCircle2 aria-hidden="true" /> : <AlertTriangle aria-hidden="true" />}
          <div>
            {reference ? (
              <>
                <p>Your reference number</p>
                <strong className="submission-result__reference">{reference}</strong>
                <p>Save this number to check your status. A confirmation will also be sent to the email address you provided.</p>
              </>
            ) : (
              <>
                <p>{error}</p>
                {Object.keys(fieldErrors).length > 0 ? (
                  <ul className="form-field-errors">
                    {Object.entries(fieldErrors).map(([path, message]) => <li key={path}><strong>{path}</strong>: {message}</li>)}
                  </ul>
                ) : null}
                {errorRequestId ? <small>Support reference: {errorRequestId}</small> : null}
              </>
            )}
          </div>
        </div>
        <div className="submission-result__actions">
          {reference ? <ButtonLink to="/application-status" variant="default">Check status</ButtonLink> : null}
          <button type="button" className="button button--dark" onClick={closeResult}>{reference ? 'Done' : 'Return to form'}</button>
        </div>
      </ModalDialog>
    </form>
  )
}
