import { useState, type FormEvent } from 'react'
import {
  FormActions,
  FormMessage,
  FormSection,
  FormSubmitButton,
  TextField,
} from './FormControls'
import { mockApplicationStatusSteps } from '../../data/formsData'
import { useScrollToMessage } from './useMockSubmission'

export default function ApplicationStatusForm() {
  const [checked, setChecked] = useState(false)
  const messageRef = useScrollToMessage(checked)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!event.currentTarget.reportValidity()) {
      return
    }

    setChecked(true)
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
        </FormSection>

        <FormActions>
          <FormSubmitButton>Check status</FormSubmitButton>
        </FormActions>
      </form>

      <FormMessage visible={checked} messageRef={messageRef}>
        <strong>Prototype status result</strong>
        <span className="reference-number">Under review</span>
        <p>
          Your application has been received and is awaiting administrative review. No action is
          required at this stage.
        </p>
        <div className="deadline-list">
          {mockApplicationStatusSteps.map((step) => (
            <div className="deadline-row" key={step.step}>
              <div className="deadline-row__date">
                <strong>{step.step}</strong>
                Step
              </div>
              <div>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>
              <span className="deadline-row__status">{step.status}</span>
            </div>
          ))}
        </div>
      </FormMessage>
    </>
  )
}
