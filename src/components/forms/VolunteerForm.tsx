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
  availabilityOptions,
  preferredContactOptions,
  volunteerInterestOptions,
} from '../../data/formsData'

export default function VolunteerForm() {
  const { reference, submitted, handleSubmit } = useMockSubmission('volunteer')
  const messageRef = useScrollToMessage(submitted)

  return (
    <form className="form-shell form-shell--readable" onSubmit={handleSubmit}>
      <PrototypeNote title="Prototype form">
        The final system will include consent, safeguarding controls and role-specific
        communications.
      </PrototypeNote>

      <FormSection title="Your information">
        <div className="form-grid">
          <TextField label="Full name" name="fullName" autoComplete="name" required />
          <TextField label="Phone number" name="phone" type="tel" autoComplete="tel" required />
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
        <FormSubmitButton>Join volunteer pool</FormSubmitButton>
      </FormActions>

      <SubmissionMessage
        visible={submitted}
        title="Prototype volunteer registration received."
        reference={reference}
        messageRef={messageRef}
      />
    </form>
  )
}
