import { useState, type FormEvent } from 'react'
import {
  CheckboxField,
  CheckboxGroup,
  FormActions,
  FormSubmitButton,
  FormMessage,
  SelectField,
  SubmissionMessage,
  TextField,
  TextareaField,
} from './FormControls'
import { useScrollToMessage } from './useScrollToMessage'
import {
  availabilityOptions,
  preferredContactOptions,
  volunteerInterestOptions,
} from '../../data/formsData'
import { createVolunteerRegistration, PublicSubmissionError } from '../../lib/publicSubmissionsApi'
import DatePickerField from './DatePickerField'
import FormStepper from './FormStepper'

export default function VolunteerForm() {
  const [step, setStep] = useState(0)
  const [reference, setReference] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const submitted = reference !== null
  const messageRef = useScrollToMessage(submitted)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    if (!form.reportValidity()) return
    const data = new FormData(form)
    setSubmitting(true)
    setError(null)
    setFieldErrors({})
    try {
      const receipt = await createVolunteerRegistration({
        fullName: String(data.get('fullName') ?? ''),
        phone: String(data.get('phone') ?? ''),
        email: String(data.get('email') ?? ''),
        dateOfBirth: String(data.get('dob') ?? ''),
        interests: data.getAll('interests').map(String),
        availability: String(data.get('availability') ?? ''),
        skills: String(data.get('skills') ?? ''),
        acceptedPrivacy: data.get('conductConsent') === 'on',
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
        setError('The volunteer registration could not be submitted. Please try again.')
        setFieldErrors({})
      }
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
            title: 'Your information',
            content: <div className="form-grid">
              <TextField label="Full name" name="fullName" autoComplete="name" required />
              <TextField label="Phone number" name="phone" type="tel" autoComplete="tel" required />
              <TextField label="Email address (optional)" name="email" type="email" autoComplete="email" />
              <DatePickerField label="Date of birth" name="dob" max={new Date().toISOString().slice(0, 10)} required />
            </div>,
          },
          {
            shortTitle: 'Interests',
            title: 'Volunteer interests',
            description: 'Choose every area where you would like to contribute.',
            content: <CheckboxGroup name="interests" options={volunteerInterestOptions} ariaLabel="Areas of interest" minimumOne />,
          },
          {
            shortTitle: 'Submit',
            title: 'Availability, skills and consent',
            content: <>
              <div className="form-grid">
                <SelectField label="Typical availability" name="availability" options={availabilityOptions} placeholder="Select availability" required />
                <SelectField label="Preferred contact" name="preferredContact" options={preferredContactOptions} />
                <TextareaField label="Skills or experience" name="skills" fullWidth />
              </div>
              <div className="choice-grid"><CheckboxField name="conductConsent" required>I agree to follow DYO instructions, safeguarding requirements and the code of conduct.</CheckboxField></div>
            </>,
          },
        ]}
        finalActions={<FormActions><FormSubmitButton disabled={submitting}>{submitting ? 'Submitting…' : 'Join volunteer pool'}</FormSubmitButton></FormActions>}
      />

      <SubmissionMessage
        visible={submitted}
        title="Volunteer registration received."
        reference={reference}
        messageRef={messageRef}
      />
      <FormMessage visible={Boolean(error)}>
        <strong>Submission not completed</strong>
        <p>{error}</p>
        {Object.keys(fieldErrors).length > 0 ? (
          <ul className="form-field-errors">
            {Object.entries(fieldErrors).map(([path, message]) => (
              <li key={path}><strong>{path}</strong>: {message}</li>
            ))}
          </ul>
        ) : null}
      </FormMessage>
    </form>
  )
}
