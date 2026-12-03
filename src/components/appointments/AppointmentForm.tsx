import { useState, type FormEvent } from 'react'
import { mentors } from '../../data/mentorsData'
import { appointmentRequestTypes, type AppointmentRequestType } from '../../data/servicesData'
import { createAppointment, PublicSubmissionError } from '../../lib/publicSubmissionsApi'
import '../forms/FormCard.css'
import '../forms/FormReadability.css'
import DatePickerField from '../forms/DatePickerField'
import FormStepper from '../forms/FormStepper'
import { CheckboxField, FormActions, FormSubmitButton, SelectField, TextareaField, TextField } from '../forms/FormControls'

const sessionSlots = ['10:00 AM – 10:30 AM', '12:00 PM – 12:30 PM', '3:00 PM – 3:30 PM']
const sessionOptions = sessionSlots.map((label) => ({ label, value: label }))
const requestOptions = appointmentRequestTypes.map((label) => ({ label, value: label }))

export type AppointmentFormMode = 'mentor' | 'service'
export type AppointmentFormAppearance = 'default' | 'card'

interface AppointmentFormProps {
  mode: AppointmentFormMode
  defaultMentorId?: string
  defaultRequestType?: AppointmentRequestType
  showHeading?: boolean
  appearance?: AppointmentFormAppearance
}

export default function AppointmentForm({
  mode,
  defaultMentorId,
  defaultRequestType,
  showHeading = false,
  appearance = 'default',
}: AppointmentFormProps) {
  const [step, setStep] = useState(0)
  const [reference, setReference] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    if (!form.reportValidity()) return
    const data = new FormData(form)
    const selectedRequest = String(data.get('requestType') ?? '')
    const requestType = mode === 'mentor'
      ? 'mentor_appointment'
      : selectedRequest === 'Psychosocial guidance'
        ? 'psychosocial_guidance'
        : selectedRequest === 'Business incubation' || selectedRequest === 'Ehsaas Naujawan guidance'
          ? 'business_guidance'
          : 'career_counselling'
    const preferredDate = String(data.get('date') ?? '')
    const selectedSlot = String(data.get('slot') ?? '')
    const message = String(data.get('message') ?? '')
    setSubmitting(true)
    setError(null)
    setFieldErrors({})
    try {
      const receipt = await createAppointment({
        fullName: String(data.get('name') ?? ''),
        phone: String(data.get('phone') ?? ''),
        email: String(data.get('email') ?? ''),
        ...(mode === 'mentor' && data.get('mentor') ? { mentorId: String(data.get('mentor')) } : {}),
        requestType,
        preferredAt: preferredDate ? `${preferredDate}T09:00:00+05:00` : undefined,
        message: [selectedRequest, selectedSlot, message].filter(Boolean).join(' · '),
        acceptedPrivacy: data.get('consent') === 'on',
        website: '',
      })
      setReference(receipt.referenceNumber)
      form.reset()
      setStep(0)
    } catch (submissionError) {
      if (submissionError instanceof PublicSubmissionError) {
        setError(submissionError.message)
        const nextErrors: Record<string, string> = {}
        for (const fieldError of submissionError.fieldErrors) nextErrors[fieldError.path] = fieldError.message
        setFieldErrors(nextErrors)
      } else {
        setError('The request could not be submitted. Please try again.')
        setFieldErrors({})
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className={`form-shell form-shell--readable${appearance === 'card' ? ' form-shell--card' : ''}`} onSubmit={handleSubmit}>
      {showHeading ? <p className="form-intro">Complete the three short steps. Fields marked required must be completed.</p> : null}
      <FormStepper
        step={step}
        onStepChange={setStep}
        steps={[
          {
            shortTitle: 'Request',
            title: mode === 'mentor' ? 'Choose your mentor' : 'Choose a service',
            content: <div className="form-grid">
              {mode === 'mentor' ? <SelectField
                label="Mentor"
                name="mentor"
                defaultValue={defaultMentorId ?? ''}
                options={[
                  ...(defaultMentorId && !mentors.some((mentor) => mentor.id === defaultMentorId) ? [{ value: defaultMentorId, label: 'Selected verified mentor' }] : []),
                  ...mentors.map((mentor) => ({ value: mentor.id, label: `${mentor.name} — ${mentor.role}` })),
                ]}
                placeholder="Choose a mentor"
                required
              /> : <SelectField label="Request type" name="requestType" defaultValue={defaultRequestType ?? ''} options={requestOptions} placeholder="Select service" required />}
              <TextField label="Full name" name="name" autoComplete="name" required />
              <TextField label="Phone number" name="phone" type="tel" autoComplete="tel" required />
              <TextField label="Email address (optional)" name="email" type="email" autoComplete="email" />
            </div>,
          },
          {
            shortTitle: 'Schedule',
            title: 'Preferred schedule',
            content: <div className="form-grid">
              <DatePickerField label="Preferred date" name="date" min={new Date().toISOString().slice(0, 10)} required />
              {mode === 'mentor' ? <SelectField label="Preferred session" name="slot" options={sessionOptions} placeholder="Select a time" required /> : null}
            </div>,
          },
          {
            shortTitle: 'Submit',
            title: 'Request details and consent',
            content: <>
              <div className="form-grid"><TextareaField label={mode === 'mentor' ? 'What would you like guidance about?' : 'Request details'} name="message" fullWidth rows={4} required placeholder={mode === 'mentor' ? 'Tell the mentor your main question or goal.' : 'Describe the support or facility you need.'} /></div>
              <div className="choice-grid"><CheckboxField name="consent" required>I agree that DYO Swat may use these details to review this request and contact me.</CheckboxField></div>
            </>,
          },
        ]}
        finalActions={<FormActions>
          <FormSubmitButton disabled={submitting || (mode === 'mentor' && !defaultMentorId && mentors.length === 0)}>{submitting ? 'Submitting…' : mode === 'mentor' ? 'Request appointment' : 'Submit request'}</FormSubmitButton>
          {appearance === 'default' ? <span>No account required</span> : null}
        </FormActions>}
      />

      <div
        className="form-message"
        data-visible={reference ? 'true' : 'false'}
        role="status"
        aria-live="polite"
      >
        <strong>{mode === 'mentor' ? 'Appointment request received.' : 'Service request received.'}</strong>
        <p>Your reference is <span className="reference-number">{reference ?? ''}</span>. DYO will contact you after review.</p>
      </div>
      <div className="form-message" data-visible={error ? 'true' : 'false'} role="alert"><strong>Request not submitted</strong><p>{error}</p>{Object.keys(fieldErrors).length > 0 ? <ul className="form-field-errors">{Object.entries(fieldErrors).map(([path, message]) => <li key={path}><strong>{path}</strong>: {message}</li>)}</ul> : null}</div>
    </form>
  )
}
