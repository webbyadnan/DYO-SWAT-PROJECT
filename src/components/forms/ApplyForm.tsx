import { useState, type FormEvent } from 'react'
import ButtonLink from '../ui/ButtonLink'
import {
  CheckboxField,
  CheckboxGroup,
  FormActions,
  FormSection,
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
import { getApplyOpportunity } from '../../data/opportunitiesData'
import { createApplication, PublicSubmissionError, uploadApplicationDocuments } from '../../lib/publicSubmissionsApi'
import { useScrollToMessage } from './useScrollToMessage'

interface ApplyFormProps {
  opportunityId?: string
}

export default function ApplyForm({ opportunityId }: ApplyFormProps) {
  const opportunity = getApplyOpportunity(opportunityId)
  const [reference, setReference] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const messageRef = useScrollToMessage(reference !== null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    if (!form.reportValidity() || !opportunity) return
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
    try {
      const uploaded = await uploadApplicationDocuments(selectedFiles)
      const receipt = await createApplication({
        opportunitySlug: opportunity.id,
        fullName: String(data.get('name') ?? ''),
        guardianName: String(data.get('guardian') ?? ''),
        dateOfBirth: String(data.get('dob') ?? ''),
        gender: String(data.get('gender') ?? ''),
        phone: String(data.get('phone') ?? ''),
        email: String(data.get('email') ?? ''),
        address: [data.get('address'), data.get('city'), data.get('tehsil')].filter(Boolean).join(', '),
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
    } catch (submissionError) {
      setError(submissionError instanceof PublicSubmissionError ? submissionError.message : 'The application could not be submitted. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="form-shell form-shell--readable" onSubmit={handleSubmit}>
      {opportunity ? (
        <input type="hidden" name="opportunity" value={opportunity.id} />
      ) : null}

      <FormSection
        title="1. Eligibility confirmation"
        description="Confirm the basic criteria before completing the application."
      >
        <CheckboxGroup
          name="eligibility"
          options={eligibilityConfirmationOptions}
          ariaLabel="Eligibility confirmation"
          required
        />
      </FormSection>

      <FormSection title="2. Applicant information">
        <div className="form-grid">
          <TextField label="Full name" name="name" autoComplete="name" required />
          <TextField label="Father / guardian name" name="guardian" required />
          <TextField label="CNIC or Form-B number" name="identity" required />
          <TextField label="Date of birth" name="dob" type="date" required />
          <SelectField
            label="Gender"
            name="gender"
            options={genderOptions}
            placeholder="Select"
            required
          />
          <TextField label="Highest education" name="education" required />
        </div>
      </FormSection>

      <FormSection title="3. Contact and location">
        <div className="form-grid">
          <TextField label="Phone number" name="phone" type="tel" autoComplete="tel" required />
          <TextField label="Email address" name="email" type="email" autoComplete="email" />
          <TextField label="Tehsil" name="tehsil" required />
          <TextField label="Village / city" name="city" required />
          <TextareaField label="Postal address" name="address" fullWidth required />
        </div>
      </FormSection>

      <FormSection title="4. Motivation and documents">
        <div className="form-grid">
          <TextareaField
            label="Why do you want to join?"
            name="motivation"
            fullWidth
            required
          />
          <TextField label="CNIC / Form-B copy" name="identityFile" type="file" accept="application/pdf,image/jpeg,image/png" required />
          <TextField label="Recent photograph" name="photo" type="file" accept="image/jpeg,image/png" required />
          <TextField
            label="Supporting certificate"
            name="certificate"
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            hint="Only when requested by the opportunity."
          />
          <SelectField
            label="Confirmation method"
            name="confirmation"
            options={applicationConfirmationOptions}
            required
          />
        </div>
      </FormSection>

      <FormSection title="5. Declaration">
        <div className="choice-grid">
          <CheckboxField name="declaration" required>
            I confirm that the information and documents provided are accurate. I understand that
            false information may result in rejection.
          </CheckboxField>
        </div>
      </FormSection>

      <FormActions>
        <FormSubmitButton disabled={submitting}>{submitting ? 'Uploading securely…' : 'Submit application'}</FormSubmitButton>
        <ButtonLink
          to={opportunity ? `/opportunities/${opportunity.id}` : '/opportunities'}
          variant="default"
        >
          Review opportunity
        </ButtonLink>
      </FormActions>

      <SubmissionMessage visible={reference !== null} title="Application received." reference={reference} messageRef={messageRef} note="Save this reference number to check your application status." />
      <FormMessage visible={Boolean(error)}><strong>Application not completed</strong><p>{error}</p></FormMessage>

    </form>
  )
}
