import { useState, type FormEvent } from 'react'
import { createContactMessage, PublicSubmissionError } from '../../lib/publicSubmissionsApi'
import '../forms/FormReadability.css'
import FormStepper from '../forms/FormStepper'
import { CheckboxField, FormActions, FormSubmitButton, SelectField, TextareaField, TextField } from '../forms/FormControls'
import '../forms/FormCard.css'

const contactSubjects = [
  'Opportunity support',
  'Service request',
  'Partnership or sponsorship',
  'Facility request',
  'Complaint',
  'Suggestion',
  'Other',
] as const
const subjectOptions = contactSubjects.map((label) => ({ label, value: label }))

export default function ContactForm() {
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
    const subject = String(data.get('subject') ?? '')
    setSubmitting(true)
    setError(null)
    setFieldErrors({})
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
      setStep(0)
    } catch (submissionError) {
      if (submissionError instanceof PublicSubmissionError) {
        setError(submissionError.message)
        const nextErrors: Record<string, string> = {}
        for (const fieldError of submissionError.fieldErrors) nextErrors[fieldError.path] = fieldError.message
        setFieldErrors(nextErrors)
      } else {
        setError('The message could not be submitted. Please try again.')
        setFieldErrors({})
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="form-shell form-shell--readable form-shell--card" onSubmit={handleSubmit}>
      <FormStepper
        step={step}
        onStepChange={setStep}
        steps={[
          {
            shortTitle: 'Contact',
            title: 'Your contact details',
            content: <div className="form-grid">
              <TextField label="Full name" name="name" autoComplete="name" required />
              <TextField label="Phone number" name="phone" type="tel" autoComplete="tel" required />
              <TextField label="Email address (optional)" name="email" type="email" autoComplete="email" />
            </div>,
          },
          {
            shortTitle: 'Message',
            title: 'What can DYO help with?',
            content: <div className="form-grid">
              <SelectField label="Subject" name="subject" options={subjectOptions} placeholder="Select a subject" required />
              <TextareaField label="Message" name="message" rows={5} fullWidth required />
            </div>,
          },
          {
            shortTitle: 'Submit',
            title: 'Review and consent',
            content: <div className="choice-grid"><CheckboxField name="privacy" required>I agree that DYO Swat may use these details to review and respond to my message.</CheckboxField></div>,
          },
        ]}
        finalActions={<FormActions><FormSubmitButton disabled={submitting}>{submitting ? 'Sending…' : 'Send message'}</FormSubmitButton></FormActions>}
      />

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
        {Object.keys(fieldErrors).length > 0 ? (
          <ul className="form-field-errors">
            {Object.entries(fieldErrors).map(([path, message]) => (
              <li key={path}><strong>{path}</strong>: {message}</li>
            ))}
          </ul>
        ) : null}
      </div>
    </form>
  )
}
