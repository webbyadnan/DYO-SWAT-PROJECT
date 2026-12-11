import { useState, type FormEvent } from 'react'
import { Clock3, Trash2 } from 'lucide-react'
import {
  FormActions,
  FormMessage,
  FormSection,
  FormSubmitButton,
  TextField,
} from './FormControls'
import { useScrollToMessage } from './useScrollToMessage'
import { findApplicationStatus, PublicSubmissionError, type ApplicationStatusResult } from '../../lib/publicSubmissionsApi'
import { clearRecentSubmissions, readRecentSubmissions, submissionKindLabel } from '../../lib/submissionHistory'
import './ApplicationStatusForm.css'

export default function ApplicationStatusForm() {
  const [result, setResult] = useState<ApplicationStatusResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [reference, setReference] = useState('')
  const [recentSubmissions, setRecentSubmissions] = useState(readRecentSubmissions)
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
          {recentSubmissions.length ? (
            <div className="recent-submissions">
              <div className="recent-submissions__heading">
                <div><Clock3 aria-hidden="true" /><span><strong>Recent submissions on this device</strong><small>Select a reference, then enter the same phone number used to submit.</small></span></div>
                <button type="button" onClick={() => { clearRecentSubmissions(); setRecentSubmissions([]) }}>
                  <Trash2 aria-hidden="true" /> Clear
                </button>
              </div>
              <div className="recent-submissions__list">
                {recentSubmissions.map((item) => (
                  <button type="button" key={item.referenceNumber} onClick={() => setReference(item.referenceNumber)}>
                    <strong>{item.referenceNumber}</strong>
                    <span>{submissionKindLabel(item.kind)} · {new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(item.submittedAt))}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          <div className="form-grid">
            <TextField
              label="Reference number"
              name="reference"
              placeholder="DYO-SWT-2026-0000"
              value={reference}
              onChange={(event) => setReference(event.target.value)}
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
