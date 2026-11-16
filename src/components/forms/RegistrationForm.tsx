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
import { genderOptions, talentCategoryOptions } from '../../data/formsData'

export default function RegistrationForm() {
  const { reference, submitted, handleSubmit } = useMockSubmission('registration')
  const messageRef = useScrollToMessage(submitted)

  return (
    <form className="form-shell form-shell--readable" onSubmit={handleSubmit}>
      <PrototypeNote title="Prototype form">
        Submission is demonstrated locally. A secure database and document storage will be
        connected during the application phase.
      </PrototypeNote>

      <FormSection
        title="Personal information"
        description="Used only to verify eligibility and contact you about relevant opportunities."
      >
        <div className="form-grid">
          <TextField label="Full name" name="fullName" autoComplete="name" required />
          <TextField label="Phone number" name="phone" type="tel" autoComplete="tel" required />
          <TextField label="Date of birth" name="dob" type="date" required />
          <SelectField
            label="Gender"
            name="gender"
            options={genderOptions}
            placeholder="Select"
            required
          />
          <TextField label="Tehsil" name="tehsil" required />
          <TextField label="Village / city" name="location" required />
        </div>
      </FormSection>

      <FormSection title="Talent categories" description="Select every category that applies.">
        <CheckboxGroup
          name="talent"
          options={talentCategoryOptions}
          ariaLabel="Talent categories"
        />
      </FormSection>

      <FormSection title="Your work and achievements">
        <div className="form-grid">
          <TextareaField
            label="Short profile"
            name="profile"
            fullWidth
            required
            placeholder="Tell us about your skills, work, achievements or goals."
          />
          <TextField
            label="Portfolio or social link"
            name="portfolio"
            type="url"
            placeholder="https://"
          />
          <TextField
            label="Supporting file"
            name="document"
            type="file"
            hint="Optional in this prototype."
          />
        </div>
      </FormSection>

      <FormSection title="Privacy and consent">
        <div className="choice-grid">
          <CheckboxField name="accuracyConsent" required>
            I confirm that this information is accurate and I agree that DYO Swat may review it for
            youth-program planning.
          </CheckboxField>
          <CheckboxField name="publishConsent">
            If selected, DYO may contact me separately to request permission before publishing my
            profile.
          </CheckboxField>
        </div>
      </FormSection>

      <FormActions>
        <FormSubmitButton>Submit talent profile</FormSubmitButton>
        <ButtonLink to="/application-status" variant="default">
          Check existing submission
        </ButtonLink>
      </FormActions>

      <SubmissionMessage
        visible={submitted}
        title="Prototype submission received."
        reference={reference}
        messageRef={messageRef}
        note="Save this reference number. In the live system, confirmation will also be sent by email or SMS."
      />
    </form>
  )
}
