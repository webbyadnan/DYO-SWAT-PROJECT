import ButtonLink from '../ui/ButtonLink'
import {
  CheckboxField,
  CheckboxGroup,
  FormActions,
  FormSection,
  FormSubmitButton,
  PrototypeNote,
  SelectField,
  SubmissionMessage,
  TextField,
  TextareaField,
} from './FormControls'
import { useMockSubmission, useScrollToMessage } from './useMockSubmission'
import {
  applicationConfirmationOptions,
  eligibilityConfirmationOptions,
  genderOptions,
} from '../../data/formsData'
import { getApplyOpportunity } from '../../data/opportunitiesData'

interface ApplyFormProps {
  opportunityId?: string
}

export default function ApplyForm({ opportunityId }: ApplyFormProps) {
  const { reference, submitted, handleSubmit } = useMockSubmission('application')
  const messageRef = useScrollToMessage(submitted)
  const opportunity = getApplyOpportunity(opportunityId)

  return (
    <form className="form-shell form-shell--readable" onSubmit={handleSubmit}>
      {opportunity ? (
        <input type="hidden" name="opportunity" value={opportunity.id} />
      ) : null}

      <PrototypeNote title="Static prototype">
        {opportunity ? <>Selected opportunity: {opportunity.title}. </> : null}
        No information is transmitted or stored yet. The production form will use secure storage
        and server-side validation.
      </PrototypeNote>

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
          <TextField label="CNIC / Form-B copy" name="identityFile" type="file" required />
          <TextField label="Recent photograph" name="photo" type="file" required />
          <TextField
            label="Supporting certificate"
            name="certificate"
            type="file"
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
        <FormSubmitButton>Submit application</FormSubmitButton>
        <ButtonLink
          to={opportunity ? `/opportunities/${opportunity.id}` : '/opportunities'}
          variant="default"
        >
          Review opportunity
        </ButtonLink>
      </FormActions>

      <SubmissionMessage
        visible={submitted}
        title="Prototype application submitted."
        reference={reference}
        messageRef={messageRef}
        note={
          opportunity
            ? `Application for ${opportunity.title}. Save this reference number. The live system will also send it by your selected confirmation method.`
            : 'Save this reference number. The live system will also send it by your selected confirmation method.'
        }
      >
        <ButtonLink to="/application-status" variant="default">
          Check application status
        </ButtonLink>
      </SubmissionMessage>
    </form>
  )
}
