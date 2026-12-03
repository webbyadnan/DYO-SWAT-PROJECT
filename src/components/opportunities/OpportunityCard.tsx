import { useLayoutEffect, useRef, useState } from 'react'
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
  const [expanded, setExpanded] = useState(false)
  const [canExpand, setCanExpand] = useState(false)
  const descriptionRef = useRef<HTMLParagraphElement>(null)
  const descriptionId = `opportunity-description-${opportunity.id}`

  useLayoutEffect(() => {
    if (expanded) return

    const element = descriptionRef.current
    if (!element) return

    const measure = () => setCanExpand(element.scrollHeight > element.clientHeight + 1)
    measure()

    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [expanded, opportunity.description])

  return (
    <article className={`opportunity-card${toneClass} opportunity-card--readable`}>
      {opportunity.image && <figure className="opportunity-card__media"><img src={opportunity.image.src} alt={opportunity.image.alt} loading="lazy" /></figure>}
      <div className="opportunity-card__top">
        <span className="opportunity-card__category">{opportunity.categoryLabel}</span>
        <span className={opportunityStatusClassNames[opportunity.status]}>{opportunity.statusLabel}</span>
      </div>
      <h2>{opportunity.title}</h2>
      <p
        ref={descriptionRef}
        id={descriptionId}
        className={`opportunity-card__description${expanded ? ' is-expanded' : ''}`}
      >
        {opportunity.description}
      </p>
      {canExpand && (
        <button
          className="opportunity-card__more"
          type="button"
          aria-expanded={expanded}
          aria-controls={descriptionId}
          aria-label={`${expanded ? 'Hide' : 'Show'} full description for ${opportunity.title}`}
          onClick={() => setExpanded((current) => !current)}
        >
          {expanded ? 'Less' : 'More'}
        </button>
      )}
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
