import { useState, type FormEvent } from 'react'
import {
  FormActions,
  FormMessage,
  FormSection,
  FormSubmitButton,
  TextField,
} from './FormControls'
import { useScrollToMessage } from './useScrollToMessage'
import { findApplicationStatus, PublicSubmissionError, type ApplicationStatusResult } from '../../lib/publicSubmissionsApi'

export default function ApplicationStatusForm() {
  const [result, setResult] = useState<ApplicationStatusResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const messageRef = useScrollToMessage(Boolean(result || error))

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    if (!form.reportValidity()) return
    const data = new FormData(form)
    setSubmitting(true)
    setError(null)
    setResult(null)
    try {
      setResult(await findApplicationStatus({
        referenceNumber: String(data.get('reference') ?? ''),
        phone: String(data.get('phone') ?? ''),
      }))
    } catch (submissionError) {
      setError(submissionError instanceof PublicSubmissionError
        ? submissionError.message
        : 'The application status could not be checked. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <form className="form-shell form-shell--readable" onSubmit={handleSubmit}>
        <FormSection title="Application details">
          <div className="form-grid">
            <TextField
              label="Reference number"
              name="reference"
              placeholder="DYO-SWT-2026-0000"
              required
            />
            <TextField
              label="Phone number"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="03XX XXXXXXX"
              required
            />
          </div>

          <FormActions>
            <FormSubmitButton disabled={submitting}>{submitting ? 'Checking…' : 'Check status'}</FormSubmitButton>
          </FormActions>
        </FormSection>
      </form>

      <FormMessage visible={Boolean(result)} messageRef={messageRef}>
        <strong>Application status</strong>
        <span className="reference-number">{result?.status.replaceAll('_', ' ')}</span>
        <p>{result?.publicMessage ?? 'Your application is recorded. Keep your reference number private.'}</p>
        {result ? <p>Reference: {result.referenceNumber}</p> : null}
      </FormMessage>
      <FormMessage visible={Boolean(error)} messageRef={messageRef}>
        <strong>Status unavailable</strong><p>{error}</p>
      </FormMessage>
    </>
  )
}
