import { useState, type FormEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import { mentors } from '../../data/mentorsData'
import { appointmentRequestTypes, type AppointmentRequestType } from '../../data/servicesData'
import { createAppointment, PublicSubmissionError } from '../../lib/publicSubmissionsApi'
import '../forms/FormReadability.css'

const sessionSlots = ['10:00 AM – 10:30 AM', '12:00 PM – 12:30 PM', '3:00 PM – 3:30 PM']

export type AppointmentFormMode = 'mentor' | 'service'

interface AppointmentFormProps {
  mode: AppointmentFormMode
  defaultMentorId?: string
  defaultRequestType?: AppointmentRequestType
  showHeading?: boolean
}

export default function AppointmentForm({
  mode,
  defaultMentorId,
  defaultRequestType,
  showHeading = false,
}: AppointmentFormProps) {
  const [reference, setReference] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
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
    try {
      const receipt = await createAppointment({
        fullName: String(data.get('name') ?? ''),
        phone: String(data.get('phone') ?? ''),
        email: String(data.get('email') ?? ''),
        ...(mode === 'mentor' ? { mentorId: String(data.get('mentor') ?? '') } : {}),
        requestType,
        preferredAt: preferredDate ? `${preferredDate}T09:00:00+05:00` : undefined,
        message: [selectedRequest, selectedSlot, message].filter(Boolean).join(' · '),
        acceptedPrivacy: data.get('consent') === 'on',
        website: '',
      })
      setReference(receipt.referenceNumber)
      form.reset()
    } catch (submissionError) {
      setError(submissionError instanceof PublicSubmissionError
        ? submissionError.message
        : 'The request could not be submitted. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="form-shell form-shell--readable" onSubmit={handleSubmit}>
      <section className="form-section">
        {showHeading ? (
          <>
            <h2>Your appointment request</h2>
            <p>Fields marked required must be completed.</p>
          </>
        ) : null}

        <div className="form-grid">
          {mode === 'mentor' ? (
            <label className="field-label">
              <span>Mentor</span>
              <select
                className="field-select"
                name="mentor"
                defaultValue={defaultMentorId ?? ''}
                required
              >
                <option value="">Choose a mentor</option>
                {defaultMentorId && !mentors.some((mentor) => mentor.id === defaultMentorId) ? (
                  <option value={defaultMentorId}>Selected verified mentor</option>
                ) : null}
                {mentors.map((mentor) => (
                  <option key={mentor.id} value={mentor.id}>
                    {mentor.name} — {mentor.role}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <label className="field-label">
            <span>Full name</span>
            <input className="field-control" name="name" autoComplete="name" required />
          </label>

          <label className="field-label">
            <span>Phone number</span>
            <input className="field-control" name="phone" type="tel" autoComplete="tel" required />
          </label>

          {mode === 'service' ? (
            <label className="field-label">
              <span>Request type</span>
              <select
                className="field-select"
                name="requestType"
                defaultValue={defaultRequestType ?? ''}
                required
              >
                <option value="">Select service</option>
                {appointmentRequestTypes.map((requestType) => (
                  <option key={requestType} value={requestType}>
                    {requestType}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {mode === 'mentor' ? (
            <label className="field-label">
              <span>Email (optional)</span>
              <input className="field-control" name="email" type="email" autoComplete="email" />
            </label>
          ) : null}

          <label className="field-label">
            <span>Preferred date</span>
            <input className="field-control" name="date" type="date" required />
          </label>

          {mode === 'mentor' ? (
            <label className="field-label">
              <span>Preferred session</span>
              <select className="field-select" name="slot" defaultValue="" required>
                <option value="">Select a time</option>
                {sessionSlots.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <label className="field-label field-label--full">
            <span>
              {mode === 'mentor' ? 'What would you like guidance about?' : 'Request details'}
            </span>
            <textarea
              className="field-textarea"
              name="message"
              rows={5}
              required
              placeholder={
                mode === 'mentor'
                  ? 'Tell the mentor your main question or goal.'
                  : 'Describe the support or facility you need.'
              }
            />
          </label>
        </div>

        <label className="choice-item">
          <input type="checkbox" name="consent" required />
          <span>I agree that DYO Swat may use these details to review this request and contact me.</span>
        </label>

        <div className="form-actions">
          <button className="button button--dark" type="submit" disabled={submitting || (mode === 'mentor' && !defaultMentorId && mentors.length === 0)}>
            {submitting ? 'Submitting…' : mode === 'mentor' ? 'Request appointment' : 'Submit request'}
            <ArrowRight className="ui-icon" aria-hidden="true" />
          </button>
          <span>No account required</span>
        </div>

        <div
          className="form-message"
          data-visible={reference ? 'true' : 'false'}
          role="status"
          aria-live="polite"
        >
          <strong>{mode === 'mentor' ? 'Appointment request received.' : 'Service request received.'}</strong>
          <p>Your reference is <span className="reference-number">{reference ?? ''}</span>. DYO will contact you after review.</p>
        </div>
        <div className="form-message" data-visible={error ? 'true' : 'false'} role="alert"><strong>Request not submitted</strong><p>{error}</p></div>
      </section>
    </form>
  )
}
