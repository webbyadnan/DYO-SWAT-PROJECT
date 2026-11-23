import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Heart } from "lucide-react";
import { PageHero } from "../components/organization/OrganizationParts";
import { CONTRIBUTION_CARDS, CONTRIBUTION_TYPES } from "../data/organizationContent";
import { createContactMessage, PublicSubmissionError } from "../lib/publicSubmissionsApi";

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
              {card.link && <Link to={card.link.to}>{card.link.label}</Link>}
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

        <form className="form-shell" onSubmit={handleSubmit}>
          <section className="form-section">
            <h2>Your enquiry</h2>
            <p>Tell the office how you or your organisation would like to participate.</p>
            <div className="form-grid">
              <label className="field-label">
                Full name
                <input className="field-control" name="name" required />
              </label>
              <label className="field-label">
                Phone number
                <input className="field-control" name="phone" type="tel" required />
              </label>
              <label className="field-label">
                Contribution type
                <select className="field-select" name="type" required defaultValue="">
                  <option value="">Choose one</option>
                  {CONTRIBUTION_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                Organisation (optional)
                <input className="field-control" name="organisation" />
              </label>
              <label className="field-label field-label--full">
                Message
                <textarea
                  className="field-textarea"
                  name="message"
                  required
                  placeholder="Explain your proposal, available support and intended youth benefit."
                />
              </label>
              <label className="choice-item field-label--full">
                <input type="checkbox" name="privacy" required />
                <span>I agree that DYO Swat may use these details to review and respond to this enquiry.</span>
              </label>
            </div>
          </section>

          <div className="form-actions">
            <button className="button button--dark" type="submit" disabled={submitting}>
              {submitting ? 'Sending…' : 'Send enquiry'}
              <ArrowRight className="ui-icon" aria-hidden="true" strokeWidth={1.8} />
            </button>
            <span>Submission creates an enquiry, not an approval or payment.</span>
          </div>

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
