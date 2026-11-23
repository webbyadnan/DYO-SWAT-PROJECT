import { useState, type FormEvent } from 'react'
import {
  CheckboxField,
  CheckboxGroup,
  FormActions,
  FormSection,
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

export default function VolunteerForm() {
  const [reference, setReference] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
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
    } catch (submissionError) {
      setError(submissionError instanceof PublicSubmissionError
        ? submissionError.message
        : 'The volunteer registration could not be submitted. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="form-shell form-shell--readable" onSubmit={handleSubmit}>
      <FormSection title="Your information">
        <div className="form-grid">
          <TextField label="Full name" name="fullName" autoComplete="name" required />
          <TextField label="Phone number" name="phone" type="tel" autoComplete="tel" required />
          <TextField label="Email address (optional)" name="email" type="email" autoComplete="email" />
          <TextField label="Date of birth" name="dob" type="date" required />
          <TextField label="Tehsil" name="tehsil" required />
        </div>
      </FormSection>

      <FormSection title="Areas of interest">
        <CheckboxGroup
          name="interests"
          options={volunteerInterestOptions}
          ariaLabel="Areas of interest"
        />
      </FormSection>

      <FormSection title="Availability and skills">
        <div className="form-grid">
          <SelectField
            label="Typical availability"
            name="availability"
            options={availabilityOptions}
            placeholder="Select"
            required
          />
          <SelectField
            label="Preferred contact"
            name="preferredContact"
            options={preferredContactOptions}
          />
          <TextareaField label="Skills or experience" name="skills" fullWidth />
        </div>
      </FormSection>

      <FormSection title="Code of conduct">
        <div className="choice-grid">
          <CheckboxField name="conductConsent" required>
            I agree to follow DYO instructions, safeguarding requirements and the code of conduct
            for approved volunteer activities.
          </CheckboxField>
        </div>
      </FormSection>

      <FormActions>
        <FormSubmitButton disabled={submitting}>{submitting ? 'Submitting…' : 'Join volunteer pool'}</FormSubmitButton>
      </FormActions>

      <SubmissionMessage
        visible={submitted}
        title="Volunteer registration received."
        reference={reference}
        messageRef={messageRef}
      />
      <FormMessage visible={Boolean(error)}><strong>Submission not completed</strong><p>{error}</p></FormMessage>
    </form>
  )
}
