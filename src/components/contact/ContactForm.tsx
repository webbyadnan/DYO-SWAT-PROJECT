import { useState, type FormEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import '../forms/FormReadability.css'
import './ContactForm.css'

const contactSubjects = [
  'Opportunity support',
  'Service request',
  'Partnership or sponsorship',
  'Facility request',
  'Complaint',
  'Suggestion',
  'Other',
] as const

export default function ContactForm() {
  const [reference, setReference] = useState<string | null>(null)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setReference(`MSG-${Math.floor(100000 + Math.random() * 900000)}`)
  }

  return (
    <form className="form-shell form-shell--readable form-shell--contact" onSubmit={handleSubmit}>
      <div className="form-section">
        <div className="form-grid">
          <label className="field-label">
            <span>Full name</span>
            <input className="field-control" name="name" autoComplete="name" required />
          </label>

          <label className="field-label">
            <span>Phone number</span>
            <input className="field-control" name="phone" type="tel" autoComplete="tel" required />
          </label>

          <label className="field-label">
            <span>Email</span>
            <input className="field-control" name="email" type="email" autoComplete="email" />
          </label>

          <label className="field-label">
            <span>Subject</span>
            <select className="field-select" name="subject" defaultValue="" required>
              <option value="">Select</option>
              {contactSubjects.map((subject) => (
                <option key={subject} value={subject}>
                  {subject}
                </option>
              ))}
            </select>
          </label>

          <label className="field-label field-label--full">
            <span>Message</span>
            <textarea className="field-textarea" name="message" rows={5} required />
          </label>
        </div>

        <div className="form-actions">
          <button className="button button--dark" type="submit">
            Send message
            <ArrowRight className="ui-icon" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        className="form-message"
        data-visible={reference ? 'true' : 'false'}
        role="status"
        aria-live="polite"
      >
        <strong>Prototype message received.</strong>
        <span className="reference-number">{reference ?? ''}</span>
        <p>In production, this reference will be sent to your phone or email.</p>
      </div>
    </form>
  )
}
