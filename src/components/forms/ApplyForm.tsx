import { useState, type FormEvent } from 'react'
import ButtonLink from '../ui/ButtonLink'
import {
  CheckboxField,
  CheckboxGroup,
  FormActions,
  FormSubmitButton,
  FormMessage,
  SubmissionMessage,
  SelectField,
  TextField,
  TextareaField,
} from './FormControls'
import {
  applicationConfirmationOptions,
  eligibilityConfirmationOptions,
  genderOptions,
} from '../../data/formsData'
import { defaultApplyOpportunityId, getApplyOpportunity } from '../../data/opportunitiesData'
import { createApplication, PublicSubmissionError, uploadApplicationDocuments } from '../../lib/publicSubmissionsApi'
import { useScrollToMessage } from './useScrollToMessage'
import DatePickerField from './DatePickerField'
import FormStepper from './FormStepper'
import { useSwatLocationOptions } from '../../lib/formOptions'
import { resolveApplicationOpportunitySlug } from '../../../shared/submissions'

interface ApplyFormProps {
  opportunityId?: string
}

export default function ApplyForm({ opportunityId }: ApplyFormProps) {
  const opportunity = getApplyOpportunity(opportunityId)
  const [reference, setReference] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [tehsil, setTehsil] = useState('')
  const [step, setStep] = useState(0)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const locations = useSwatLocationOptions()
  const messageRef = useScrollToMessage(reference !== null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    if (!form.reportValidity()) return
    const opportunitySlug = resolveApplicationOpportunitySlug(opportunity?.id, opportunityId, defaultApplyOpportunityId)
    const data = new FormData(form)
    const selectedFiles: Array<{ category: 'identity' | 'photo' | 'certificate'; file: File }> = []
    const fileFields = [['identity', 'identityFile'], ['photo', 'photo'], ['certificate', 'certificate']] as const
    for (const [category, field] of fileFields) {
      const value = data.get(field)
      if (value instanceof File && value.size > 0) selectedFiles.push({ category, file: value })
    }
    const invalidFile = selectedFiles.find(({ file }) => !['application/pdf', 'image/jpeg', 'image/png'].includes(file.type) || file.size > 10 * 1024 * 1024)
    if (invalidFile) {
      setError('Documents must be PDF, JPG or PNG files no larger than 10 MB each.')
      return
    }

    setSubmitting(true)
    setError(null)
    setFieldErrors({})
    try {
      const uploaded = await uploadApplicationDocuments(selectedFiles)
      const receipt = await createApplication({
        opportunitySlug,
        fullName: String(data.get('name') ?? ''),
        guardianName: String(data.get('guardian') ?? ''),
        dateOfBirth: String(data.get('dob') ?? ''),
        gender: String(data.get('gender') ?? ''),
        phone: String(data.get('phone') ?? ''),
        email: String(data.get('email') ?? ''),
        tehsil: String(data.get('tehsil') ?? ''),
        locality: String(data.get('city') ?? ''),
        address: String(data.get('address') ?? ''),
        district: 'Swat',
        answers: {
          identityNumber: String(data.get('identity') ?? ''),
          education: String(data.get('education') ?? ''),
          motivation: String(data.get('motivation') ?? ''),
          confirmationMethod: String(data.get('confirmation') ?? ''),
        },
        documents: uploaded.map(({ token: _token, ...document }) => document),
        acceptedPrivacy: data.get('declaration') === 'on',
        website: '',
      })
      setReference(receipt.referenceNumber)
      form.reset()
      setTehsil('')
      setStep(0)
    } catch (submissionError) {
      if (submissionError instanceof PublicSubmissionError) {
        setError(submissionError.message)
        const nextErrors: Record<string, string> = {}
        for (const fieldError of submissionError.fieldErrors) nextErrors[fieldError.path] = fieldError.message
        setFieldErrors(nextErrors)
        const stepForField: Record<string, number> = {
          fullName: 0, guardianName: 0, dateOfBirth: 0, gender: 0, 'answers.identityNumber': 0, 'answers.education': 0,
          phone: 1, email: 1, tehsil: 1, locality: 1, address: 1,
          'answers.motivation': 2, documents: 2, acceptedPrivacy: 2, 'answers.confirmationMethod': 2,
        }
        const firstField = submissionError.fieldErrors[0]?.path
        if (firstField && stepForField[firstField] !== undefined) setStep(stepForField[firstField])
      } else {
        setError('The application could not be submitted. Please try again.')
        setFieldErrors({})
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="form-shell form-shell--readable" onSubmit={handleSubmit}>
      {opportunity ? (
        <input type="hidden" name="opportunity" value={opportunity.id} />
      ) : null}

      <FormStepper
        step={step}
        onStepChange={setStep}
        steps={[
          {
            shortTitle: 'Eligibility',
            title: 'Eligibility and identity',
            description: 'Confirm eligibility and provide the details used to identify your application.',
            content: <>
              <CheckboxGroup name="eligibility" options={eligibilityConfirmationOptions} ariaLabel="Eligibility confirmation" required />
              <div className="form-grid">
                <TextField label="Full name" name="name" autoComplete="name" required />
                <TextField label="Father / guardian name" name="guardian" required />
                <TextField label="CNIC or Form-B number" name="identity" required />
                <DatePickerField label="Date of birth" name="dob" max={new Date().toISOString().slice(0, 10)} required />
                <SelectField label="Gender" name="gender" options={genderOptions} placeholder="Select gender" required />
                <TextField label="Highest education" name="education" required />
              </div>
            </>,
          },
          {
            shortTitle: 'Residence',
            title: 'Contact and Swat residence',
            description: 'All fields are required because this opportunity is limited to District Swat residents.',
            content: <div className="form-grid">
              <TextField label="Phone number" name="phone" type="tel" autoComplete="tel" required />
              <TextField label="Email address" name="email" type="email" autoComplete="email" required />
              <SelectField label="Tehsil" name="tehsil" options={locations.tehsils} placeholder="Select tehsil" value={tehsil} onChange={(event) => setTehsil(event.target.value)} required />
              <SelectField label="Village / city" name="city" options={locations.localitiesByTehsil[tehsil] ?? []} placeholder={tehsil ? 'Select village or city' : 'Select tehsil first'} disabled={!tehsil} required />
              <TextareaField label="Postal address" name="address" fullWidth required />
            </div>,
          },
          {
            shortTitle: 'Submit',
            title: 'Motivation, documents and declaration',
            content: <>
              <div className="form-grid">
                <TextareaField label="Why do you want to join?" name="motivation" fullWidth required />
                <TextField label="CNIC / Form-B copy" name="identityFile" type="file" accept="application/pdf,image/jpeg,image/png" required />
                <TextField label="Recent photograph" name="photo" type="file" accept="image/jpeg,image/png" required />
                <TextField label="Supporting certificate" name="certificate" type="file" accept="application/pdf,image/jpeg,image/png" hint="Only when requested by the opportunity." />
                <SelectField label="Confirmation method" name="confirmation" options={applicationConfirmationOptions} required />
              </div>
              <div className="choice-grid">
                <CheckboxField name="declaration" required>I confirm that the information and documents provided are accurate.</CheckboxField>
              </div>
            </>,
          },
        ]}
        finalActions={<FormActions>
          <FormSubmitButton disabled={submitting}>{submitting ? 'Uploading securely…' : 'Submit application'}</FormSubmitButton>
          <ButtonLink to={opportunity ? `/opportunities/${opportunity.id}` : '/opportunities'} variant="default">Review opportunity</ButtonLink>
        </FormActions>}
      />

      <SubmissionMessage visible={reference !== null} title="Application received." reference={reference} messageRef={messageRef} note="Save this reference number to check your application status." />
      <FormMessage visible={Boolean(error)}>
        <strong>Application not completed</strong>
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
