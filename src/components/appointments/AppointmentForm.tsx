import { useState, type FormEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import { mentors } from '../../data/mentorsData'
import { appointmentRequestTypes, type AppointmentRequestType } from '../../data/servicesData'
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

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const prefix = mode === 'mentor' ? 'APT' : 'REQ'
    setReference(`${prefix}-${Math.floor(100000 + Math.random() * 900000)}`)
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

        {mode === 'mentor' ? (
          <label className="choice-item">
            <input type="checkbox" name="consent" required />
            <span>I understand this is a demo booking and DYO will confirm availability.</span>
          </label>
        ) : null}

        <div className="form-actions">
          <button className="button button--dark" type="submit">
            {mode === 'mentor' ? 'Request appointment' : 'Submit request'}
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
          <strong>{mode === 'mentor' ? 'Appointment request received.' : 'Prototype request received.'}</strong>
          {mode === 'mentor' ? (
            <p>
              Your demo reference is <span className="reference-number">{reference ?? ''}</span>. DYO
              will contact you after review.
            </p>
          ) : (
            <span className="reference-number">{reference ?? ''}</span>
          )}
        </div>
      </section>
    </form>
  )
}
