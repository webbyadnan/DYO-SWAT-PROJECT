import { useState, type FormEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import { createContactMessage, PublicSubmissionError } from '../../lib/publicSubmissionsApi'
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
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    if (!form.reportValidity()) return
    const data = new FormData(form)
    const subject = String(data.get('subject') ?? '')
    setSubmitting(true)
    setError(null)
    try {
      const receipt = await createContactMessage({
        fullName: String(data.get('name') ?? ''),
        phone: String(data.get('phone') ?? ''),
        email: String(data.get('email') ?? ''),
        messageType: subject === 'Complaint' ? 'complaint' : subject === 'Suggestion' ? 'suggestion' : 'contact',
        subject,
        message: String(data.get('message') ?? ''),
        acceptedPrivacy: data.get('privacy') === 'on',
        website: '',
      })
      setReference(receipt.referenceNumber)
      form.reset()
    } catch (submissionError) {
      setError(submissionError instanceof PublicSubmissionError
        ? submissionError.message
        : 'The message could not be submitted. Please try again.')
    } finally {
      setSubmitting(false)
    }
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
          <label className="choice-item field-label--full">
            <input type="checkbox" name="privacy" required />
            <span>I agree that DYO Swat may use these details to review and respond to my message.</span>
          </label>
        </div>

        <div className="form-actions">
          <button className="button button--dark" type="submit" disabled={submitting}>
            {submitting ? 'Sending…' : 'Send message'}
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
        <strong>Message received.</strong>
        <span className="reference-number">{reference ?? ''}</span>
        <p>Save this reference for any follow-up with the office.</p>
      </div>
      <div className="form-message" data-visible={error ? 'true' : 'false'} role="alert">
        <strong>Message not sent</strong><p>{error}</p>
      </div>
    </form>
  )
}
