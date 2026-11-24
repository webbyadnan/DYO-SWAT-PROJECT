import { useState, type FormEvent } from 'react'
import ButtonLink from '../ui/ButtonLink'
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
import { genderOptions, talentCategoryOptions } from '../../data/formsData'
import { createYouthRegistration, PublicSubmissionError } from '../../lib/publicSubmissionsApi'
import DatePickerField from './DatePickerField'
import FormStepper from './FormStepper'
import { useSwatLocationOptions } from '../../lib/formOptions'

export default function RegistrationForm() {
  const [reference, setReference] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [tehsil, setTehsil] = useState('')
  const locations = useSwatLocationOptions()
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
      const biography = String(data.get('profile') ?? '').trim()
      const portfolio = String(data.get('portfolio') ?? '').trim()
      const receipt = await createYouthRegistration({
        fullName: String(data.get('fullName') ?? ''),
        phone: String(data.get('phone') ?? ''),
        email: String(data.get('email') ?? ''),
        dateOfBirth: String(data.get('dob') ?? ''),
        gender: String(data.get('gender') ?? ''),
        address: [data.get('tehsil'), data.get('location')].filter(Boolean).join(', '),
        district: 'Swat',
        biography: portfolio ? `${biography}\nPortfolio: ${portfolio}` : biography,
        talents: data.getAll('talent').map((category) => ({ category: String(category), details: biography })),
        consentToPublish: data.get('publishConsent') === 'on',
        acceptedPrivacy: data.get('accuracyConsent') === 'on',
        website: '',
      })
      setReference(receipt.referenceNumber)
      form.reset()
      setTehsil('')
    } catch (submissionError) {
      const message = submissionError instanceof PublicSubmissionError
        ? submissionError.message
        : 'The registration could not be submitted. Please try again.'
      setError(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="form-shell form-shell--readable" onSubmit={handleSubmit}>
      <FormStepper
        steps={[
          {
            shortTitle: 'About you',
            title: 'Personal and residence details',
            description: 'Used only to verify eligibility and contact you about relevant opportunities.',
            content: <div className="form-grid">
              <TextField label="Full name" name="fullName" autoComplete="name" required />
              <TextField label="Phone number" name="phone" type="tel" autoComplete="tel" required />
              <TextField label="Email address (optional)" name="email" type="email" autoComplete="email" />
              <DatePickerField label="Date of birth" name="dob" max={new Date().toISOString().slice(0, 10)} required />
              <SelectField label="Gender" name="gender" options={genderOptions} placeholder="Select gender" required />
              <SelectField label="Tehsil" name="tehsil" options={locations.tehsils} placeholder="Select tehsil" value={tehsil} onChange={(event) => setTehsil(event.target.value)} required />
              <SelectField label="Village / city" name="location" options={locations.localitiesByTehsil[tehsil] ?? []} placeholder={tehsil ? 'Select village or city' : 'Select tehsil first'} disabled={!tehsil} required />
            </div>,
          },
          {
            shortTitle: 'Talent',
            title: 'Talent, work and achievements',
            content: <>
              <CheckboxGroup name="talent" options={talentCategoryOptions} ariaLabel="Talent categories" />
              <div className="form-grid">
                <TextareaField label="Short profile" name="profile" fullWidth required placeholder="Tell us about your skills, work, achievements or goals." />
                <TextField label="Portfolio or social link" name="portfolio" type="url" placeholder="https://" />
              </div>
            </>,
          },
          {
            shortTitle: 'Consent',
            title: 'Privacy and submission',
            content: <div className="choice-grid">
              <CheckboxField name="accuracyConsent" required>I confirm that this information is accurate and DYO Swat may review it for youth-program planning.</CheckboxField>
              <CheckboxField name="publishConsent">DYO may contact me separately to request permission before publishing my profile.</CheckboxField>
            </div>,
          },
        ]}
        finalActions={<FormActions>
          <FormSubmitButton disabled={submitting}>{submitting ? 'Submitting…' : 'Submit talent profile'}</FormSubmitButton>
          <ButtonLink to="/application-status" variant="default">Check existing submission</ButtonLink>
        </FormActions>}
      />

      <SubmissionMessage
        visible={submitted}
        title="Talent profile received."
        reference={reference}
        messageRef={messageRef}
        note="Save this reference number. If you supplied an email address, a confirmation will be sent there."
      />
      <FormMessage visible={Boolean(error)}><strong>Submission not completed</strong><p>{error}</p></FormMessage>
    </form>
  )
}
