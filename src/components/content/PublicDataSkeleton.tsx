import type { ReactNode } from 'react'
import './PublicDataSkeleton.css'

export type PublicDataSkeletonVariant =
  | 'cards'
  | 'media-cards'
  | 'gallery-cards'
  | 'contact-cards'
  | 'rows'
  | 'event-rows'
  | 'officer'
  | 'timeline'
  | 'spotlight'

interface PublicDataSkeletonProps {
  variant: PublicDataSkeletonVariant
  count?: number
  label?: string
}

const defaultLabels: Record<PublicDataSkeletonVariant, string> = {
  cards: 'Loading records',
  'media-cards': 'Loading activity',
  'gallery-cards': 'Loading gallery photos',
  'contact-cards': 'Loading visit information',
  rows: 'Loading updates',
  'event-rows': 'Loading events',
  officer: 'Loading current officer',
  timeline: 'Loading former officers',
  spotlight: 'Loading leader spotlight',
}

const defaultCounts: Partial<Record<PublicDataSkeletonVariant, number>> = {
  cards: 6,
  'media-cards': 6,
  'gallery-cards': 4,
  'contact-cards': 3,
  rows: 5,
  'event-rows': 3,
  timeline: 2,
  spotlight: 4,
}

function Line({ modifier }: { modifier?: string }) {
  return (
    <span className={`public-data-skeleton__line${modifier ? ` public-data-skeleton__line--${modifier}` : ''}`} />
  )
}

export default function PublicDataSkeleton({ variant, count, label }: PublicDataSkeletonProps) {
  const items = Array.from({ length: count ?? defaultCounts[variant] ?? 1 }, (_, index) => index)
  let content: ReactNode

  switch (variant) {
    case 'cards':
      content = (
        <div className="public-data-skeleton__grid public-data-skeleton__grid--cards" aria-hidden="true">
          {items.map((index) => (
            <div className="public-data-skeleton__card" key={index}>
              <span className="public-data-skeleton__badge" />
              <Line modifier="title" />
              <Line />
              <Line modifier="medium" />
              <Line modifier="short" />
              <Line modifier="footer" />
            </div>
          ))}
        </div>
      )
      break
    case 'media-cards':
      content = (
        <div className="public-data-skeleton__grid public-data-skeleton__grid--media" aria-hidden="true">
          {items.map((index) => (
            <div className="public-data-skeleton__card public-data-skeleton__card--media" key={index}>
              <span className="public-data-skeleton__media" />
              <div className="public-data-skeleton__body">
                <Line modifier="meta" />
                <Line modifier="title" />
                <Line />
                <Line modifier="short" />
              </div>
            </div>
          ))}
        </div>
      )
      break
    case 'gallery-cards':
      content = (
        <div className="public-data-skeleton__grid public-data-skeleton__grid--gallery" aria-hidden="true">
          {items.map((index) => (
            <div className="public-data-skeleton__card public-data-skeleton__card--gallery" key={index}>
              <span className="public-data-skeleton__media" />
              <div className="public-data-skeleton__body">
                <Line modifier="title" />
                <Line />
                <Line modifier="medium" />
                <Line modifier="link" />
              </div>
            </div>
          ))}
        </div>
      )
      break
    case 'contact-cards':
      content = (
        <div className="public-data-skeleton__grid public-data-skeleton__grid--contact" aria-hidden="true">
          {items.map((index) => (
            <div className="public-data-skeleton__contact-card" key={index}>
              <Line modifier="meta" />
              <Line modifier="title" />
              <Line />
              <Line modifier="short" />
            </div>
          ))}
        </div>
      )
      break
    case 'rows':
      content = (
        <div className="public-data-skeleton__rows" aria-hidden="true">
          {items.map((index) => (
            <div className="public-data-skeleton__row" key={index}>
              <span className="public-data-skeleton__meta-block" />
              <div className="public-data-skeleton__row-copy">
                <Line modifier="title" />
                <Line />
                <Line modifier="short" />
              </div>
            </div>
          ))}
        </div>
      )
      break
    case 'event-rows':
      content = (
        <div className="public-data-skeleton__rows public-data-skeleton__rows--events" aria-hidden="true">
          {items.map((index) => (
            <div className="public-data-skeleton__event-row" key={index}>
              <span className="public-data-skeleton__date" />
              <div className="public-data-skeleton__row-copy">
                <Line modifier="title" />
                <Line />
                <Line modifier="short" />
              </div>
              <span className="public-data-skeleton__pill" />
            </div>
          ))}
        </div>
      )
      break
    case 'officer':
      content = (
        <div className="public-data-skeleton__officer" aria-hidden="true">
          <span className="public-data-skeleton__officer-image" />
          <div className="public-data-skeleton__officer-body">
            <Line modifier="heading" />
            <Line modifier="badge-line" />
            <Line />
            <Line />
            <Line modifier="medium" />
            <div className="public-data-skeleton__facts">
              <span />
              <span />
              <span />
            </div>
            <Line modifier="link" />
          </div>
        </div>
      )
      break
    case 'timeline':
      content = (
        <div className="public-data-skeleton__timeline" aria-hidden="true">
          {items.map((index) => (
            <div className="public-data-skeleton__timeline-row" key={index}>
              <span className="public-data-skeleton__marker" />
              <div className="public-data-skeleton__row-copy">
                <Line modifier="meta" />
                <Line modifier="title" />
                <Line />
                <Line modifier="short" />
              </div>
            </div>
          ))}
        </div>
      )
      break
    case 'spotlight':
      content = (
        <div className="public-data-skeleton__spotlight" aria-hidden="true">
          <div className="public-data-skeleton__spotlight-heading">
            <Line modifier="meta" />
            <Line modifier="title" />
          </div>
          <div className="public-data-skeleton__spotlight-viewport">
            <div className="public-data-skeleton__spotlight-card">
              <span className="public-data-skeleton__media public-data-skeleton__spotlight-media" />
              <div className="public-data-skeleton__body">
                <Line modifier="meta" />
                <Line modifier="title" />
                <Line modifier="medium" />
                <Line />
                <Line modifier="short" />
              </div>
            </div>
            <div className="public-data-skeleton__spotlight-roster">
              {items.map((index) => (
                <div className="public-data-skeleton__spotlight-preview" key={index}>
                  <span className="public-data-skeleton__media" />
                  <div className="public-data-skeleton__body">
                    <Line modifier="title" />
                    <Line modifier="short" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )
      break
  }

  return (
    <div className="public-data-skeleton" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label ?? defaultLabels[variant]}</span>
      {content}
    </div>
  )
}
