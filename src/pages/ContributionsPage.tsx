import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Heart } from "lucide-react";
import { PageHero } from "../components/organization/OrganizationParts";
import {
  CheckboxField,
  FormActions,
  FormSection,
  FormSubmitButton,
  SelectField,
  TextareaField,
  TextField,
} from "../components/forms/FormControls";
import { CONTRIBUTION_CARDS, CONTRIBUTION_TYPES } from "../data/organizationContent";
import { createContactMessage, PublicSubmissionError } from "../lib/publicSubmissionsApi";
import "./ContributionsPage.css";

const contributionTypeOptions = CONTRIBUTION_TYPES.map((label) => ({ label, value: label }));

export default function ContributionsPage() {
  const [reference, setReference] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const type = String(data.get('type') ?? 'Contribution enquiry');
    const organisation = String(data.get('organisation') ?? '').trim();
    setSubmitting(true);
    setError(null);
    try {
      const receipt = await createContactMessage({
        fullName: String(data.get('name') ?? ''),
        phone: String(data.get('phone') ?? ''),
        messageType: 'contact',
        subject: type,
        message: [organisation ? `Organisation: ${organisation}` : '', String(data.get('message') ?? '')].filter(Boolean).join('\n'),
        acceptedPrivacy: data.get('privacy') === 'on',
        website: '',
      });
      setReference(receipt.referenceNumber);
      form.reset();
    } catch (submissionError) {
      setError(submissionError instanceof PublicSubmissionError ? submissionError.message : 'The enquiry could not be submitted.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageHero
        eyebrow="Support and partnership"
        title="Contributions"
        lead="See DYO’s institutional role and find clear routes for volunteering, community participation, sponsorship and donation enquiries."
        asideTitle="No online payments"
        asideText="This form accepts an enquiry only. Any financial contribution must follow official government approval and receipt procedures."
      />

      <section className="content-shell">
        <div className="contribution-grid">
          {CONTRIBUTION_CARDS.map((card) => (
            <article key={card.number}>
              <Heart className="ui-icon" aria-hidden="true" strokeWidth={1.8} />
              <span>{card.number}</span>
              <h2>{card.title}</h2>
              <p>{card.text}</p>
              {card.link && (
                <Link className="contribution-card__link" to={card.link.to}>
                  {card.link.label}
                  <ArrowRight className="ui-icon" aria-hidden="true" strokeWidth={1.8} />
                </Link>
              )}
            </article>
          ))}
        </div>
      </section>

      <section className="content-shell content-shell--soft">
        <div className="content-shell__header">
          <div>
            <p className="eyebrow">Contribution enquiry</p>
            <h2>Start a reviewed conversation.</h2>
          </div>
        </div>

        <form className="form-shell form-shell--readable" onSubmit={handleSubmit}>
          <FormSection
            title="Your enquiry"
            description="Tell the office how you or your organisation would like to participate."
          >
            <div className="form-grid">
              <TextField label="Full name" name="name" autoComplete="name" required />
              <TextField label="Phone number" name="phone" type="tel" autoComplete="tel" required />
              <SelectField
                label="Contribution type"
                name="type"
                options={contributionTypeOptions}
                placeholder="Choose one"
                required
              />
              <TextField label="Organisation (optional)" name="organisation" autoComplete="organization" />
              <TextareaField
                label="Message"
                name="message"
                rows={5}
                fullWidth
                required
                placeholder="Explain your proposal, available support and intended youth benefit."
              />
              <div className="choice-grid field-label--full">
                <CheckboxField name="privacy" required>
                  I agree that DYO Swat may use these details to review and respond to this enquiry.
                </CheckboxField>
              </div>
            </div>

            <FormActions>
              <FormSubmitButton disabled={submitting}>
                {submitting ? 'Sending…' : 'Send enquiry'}
              </FormSubmitButton>
              <span>Submission creates an enquiry, not an approval or payment.</span>
            </FormActions>
          </FormSection>

          {reference && (
            <div className="form-message is-visible" role="status">
              <strong>Enquiry recorded.</strong>
              <p>
                Your reference is <span className="reference-number">{reference}</span>. DYO review is
                required before any next step.
              </p>
            </div>
          )}
          {error && <div className="form-message is-visible" role="alert"><strong>Enquiry not sent.</strong><p>{error}</p></div>}
        </form>
      </section>
    </>
  );
}
