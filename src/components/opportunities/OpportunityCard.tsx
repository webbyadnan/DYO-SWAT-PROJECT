import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Opportunity } from '../../data/opportunitiesData'
import { opportunityStatusClassNames, opportunityToneClassName } from './opportunityStyles'
import './OpportunityCard.css'

interface OpportunityCardProps {
  opportunity: Opportunity
}

export default function OpportunityCard({ opportunity }: OpportunityCardProps) {
  const toneClass = opportunityToneClassName(opportunity.tone)

  return (
    <article className={`opportunity-card${toneClass} opportunity-card--readable`}>
      <div className="opportunity-card__top">
        <span className="opportunity-card__category">{opportunity.categoryLabel}</span>
        <span className={opportunityStatusClassNames[opportunity.status]}>{opportunity.statusLabel}</span>
      </div>
      <h2>{opportunity.title}</h2>
      <p>{opportunity.description}</p>
      <div className="opportunity-facts">
        {opportunity.facts.map((fact) => (
          <div key={fact.label}>
            <span>{fact.label}</span>
            <strong>{fact.value}</strong>
          </div>
        ))}
      </div>
      <div className="opportunity-card__actions">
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
                {action.label}<ArrowRight className="ui-icon" aria-hidden="true" />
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
              {action.label}<ArrowRight className="ui-icon" aria-hidden="true" />
            </Link>
          )
        })}
      </div>
    </article>
  )
}
