import { useSearchParams } from 'react-router-dom'
import ApplyForm from '../components/forms/ApplyForm'
import { getApplyOpportunity } from '../data/opportunitiesData'

export default function ApplyPage() {
  const [searchParams] = useSearchParams()
  const opportunity = getApplyOpportunity(searchParams.get('opportunity'))

  return (
    <main id="main-content">
      <section className="inner-hero inner-hero--split">
        <div>
          <p className="eyebrow">Application form</p>
          <h1>Apply for an opportunity</h1>
          <p className="inner-hero__lead">
            Check eligibility, provide your details, upload required documents and receive a
            reference number without creating an account.
          </p>
        </div>
        <aside className="inner-hero__aside">
          <strong>Selected opportunity</strong>
          <p>{opportunity ? `${opportunity.title} — DYO Swat` : 'DYO Swat opportunity'}</p>
        </aside>
      </section>

      <section className="content-shell">
        <ApplyForm opportunityId={opportunity?.id} />
      </section>
    </main>
  )
}
