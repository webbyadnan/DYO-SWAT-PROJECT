import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Opportunity } from '../../data/opportunitiesData'
import { opportunityStatusClassNames } from './opportunityStyles'
import './OpportunityCard.css'

interface OpportunityCardProps {
  opportunity: Opportunity
}

export default function OpportunityCard({ opportunity }: OpportunityCardProps) {
  const hasMedia = Boolean(opportunity.image)
  const hasActions = opportunity.actions.length > 0

  return (
    <article
      className={`opp-row opp-row--${opportunity.tone}${hasMedia ? '' : ' opp-row--no-media'}`}
    >
      {opportunity.image && (
        <figure className="opp-row__media">
          <img src={opportunity.image.src} alt={opportunity.image.alt} loading="lazy" />
        </figure>
      )}

      <div className="opp-row__body">
        <div className="opp-row__meta">
          <span className="opp-row__category">{opportunity.categoryLabel}</span>
          <span className={opportunityStatusClassNames[opportunity.status]}>
            {opportunity.statusLabel}
          </span>
        </div>
        <h2>{opportunity.title}</h2>
        <p className="opp-row__description">{opportunity.description}</p>
        <dl className="opp-row__facts">
          {opportunity.facts.map((fact) => (
            <div key={fact.label}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {hasActions && (
        <div className="opp-row__aside">
          <span className="opp-row__aside-label">Take action</span>
          <div className="opp-row__actions">
            {opportunity.actions.map((action) => {
              const actionClass = action.variant === 'dark' ? 'button button--dark' : 'button'

              if (action.href) {
                return (
                  <a
                    key={action.label}
                    className={actionClass}
                    href={action.href}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {action.label}
                    <ArrowRight className="ui-icon" aria-hidden="true" />
                  </a>
                )
              }

              return (
                <Link
                  key={action.label}
                  className={actionClass}
                  to={
                    action.to === '/apply'
                      ? `/apply?opportunity=${encodeURIComponent(opportunity.id)}`
                      : action.to ?? '/opportunities'
                  }
                >
                  {action.label}
                  <ArrowRight className="ui-icon" aria-hidden="true" />
                </Link>
              )
            })}
          </div>
        </div>
      )}
    </article>
  )
}
