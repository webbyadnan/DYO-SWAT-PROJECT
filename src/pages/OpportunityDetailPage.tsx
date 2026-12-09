import { ArrowRight } from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router-dom'
import ButtonLink from '../components/ui/ButtonLink'
import { opportunityStatusClassNames } from '../components/opportunities/opportunityStyles'
import { opportunities } from '../data/opportunitiesData'
import './OpportunityDetailPage.css'
import type { PublicOpportunity } from '../../shared/publicContent'
import PublicDataState from '../components/content/PublicDataState'
import { opportunityFromApi } from '../lib/publicContentAdapters'
import { usePublicContent } from '../lib/publicApi'
import { YNDSEDP_PROGRAM_SLUG } from '../../shared/yndsedp'

const legacyNextGenSlug = 'youth-next-gen-digital-skill-hub'

export default function OpportunityDetailPage() {
  const { opportunityId } = useParams<{ opportunityId: string }>()

  if (opportunityId === legacyNextGenSlug || opportunityId === YNDSEDP_PROGRAM_SLUG) {
    return (
      <Navigate
        to={`/opportunities?program=${encodeURIComponent(YNDSEDP_PROGRAM_SLUG)}`}
        replace
      />
    )
  }

  return <OpportunityDetailContent opportunityId={opportunityId} />
}

function OpportunityDetailContent({ opportunityId }: { opportunityId: string | undefined }) {
  const request = usePublicContent<PublicOpportunity | null>(
    opportunityId ? `/api/public/opportunities/${encodeURIComponent(opportunityId)}` : '/api/public/opportunities/invalid',
    null,
  )
  const opportunity = request.data
    ? opportunityFromApi(request.data)
    : opportunities.find((item) => item.id === opportunityId)

  if (!opportunity) {
    return (
      <>
        <section className="inner-hero">
          <div>
            <p className="eyebrow">Opportunities</p>
            <h1>Opportunity not found</h1>
            <p className="inner-hero__lead">
              This opportunity may have closed or the link may be incorrect.
            </p>
          </div>
        </section>
        <section className="content-shell">
          <ButtonLink to="/opportunities" variant="dark">
            Back to opportunities
          </ButtonLink>
        </section>
      </>
    )
  }

  const { detail } = opportunity

  return (
    <>
      <section className="inner-hero inner-hero--split">
        <div>
          <p className="eyebrow">{detail.eyebrow}</p>
          <h1>{opportunity.title}</h1>
          <p className="inner-hero__lead">{detail.lead}</p>
        </div>
        <aside className="inner-hero__aside">
          <strong>Application status</strong>
          <p>
            <span className={opportunityStatusClassNames[opportunity.status]}>
              {opportunity.statusLabel}
            </span>
          </p>
        </aside>
      </section>

      <section className="content-shell detail-layout">
        <div className="detail-content">
          <PublicDataState error={request.error} isLoading={request.isLoading} />
          {detail.note ? (
            <div className="prototype-note">
              <strong>{detail.note.strong}</strong>
              <span>{detail.note.text}</span>
            </div>
          ) : null}

          <section>
            <h2>About this opportunity</h2>
            <p>{detail.about}</p>
            {detail.learnings ? (
              <>
                <h3>What participants will learn</h3>
                <ul>
                  {detail.learnings.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </>
            ) : null}
          </section>

          {detail.eligibility ? (
            <section>
              <h2>Eligibility</h2>
              <ul>
                {detail.eligibility.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ) : null}

          {detail.documents ? (
            <section>
              <h2>Required documents</h2>
              <ul>
                {detail.documents.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ) : null}

          {detail.selectionSteps ? (
            <section>
              <h2>How selection works</h2>
              <ol>
                {detail.selectionSteps.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ol>
            </section>
          ) : null}

          <section>
            <h2>Questions</h2>
            <p>
              For accessibility needs, document questions or application support, contact DYO Swat
              before submitting.
            </p>
            <Link className="text-link text-link--contact" to="/contact">
              Contact the office
              <ArrowRight className="ui-icon" aria-hidden="true" />
            </Link>
          </section>
        </div>

        <aside className="detail-sidebar" aria-label="Opportunity summary">
          {detail.sidebarFacts.map((fact) => (
            <div className="detail-sidebar__section" key={fact.label}>
              <span>{fact.label}</span>
              <strong>{fact.value}</strong>
            </div>
          ))}
          {detail.applyAction ? (
            <div className="detail-sidebar__section">
              <ButtonLink
                to={
                  detail.applyAction.to === '/apply'
                    ? `/apply?opportunity=${encodeURIComponent(opportunity.id)}`
                    : detail.applyAction.to
                }
                variant="dark"
              >
                {detail.applyAction.label}
              </ButtonLink>
            </div>
          ) : null}
          <div className="detail-sidebar__section">
            <ButtonLink to="/application-status" variant="default">
              Check application status
            </ButtonLink>
          </div>
        </aside>
      </section>
    </>
  )
}
