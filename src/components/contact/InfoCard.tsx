import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { Mail, Facebook, MapPin, Building2, Phone, Clock } from 'lucide-react'
import type { ContactLink, InfoCardData } from '../../data/contactData'
import './InfoCard.css'

function InfoCardLink({ link }: { link: ContactLink }) {
  if (link.href.startsWith('/')) {
    return <Link to={link.href}>{link.label}</Link>
  }

  return (
    <a
      href={link.href}
      target={link.external ? '_blank' : undefined}
      rel={link.external ? 'noreferrer' : undefined}
    >
      {link.label}
    </a>
  )
}

interface InfoCardProps {
  card: InfoCardData
  headingLevel?: 'h2' | 'h3'
}

function cardIcon(cardId: string) {
  switch (cardId) {
    case 'visit':
      return <Building2 className="ui-icon" aria-hidden="true" strokeWidth={1.8} />

    case 'email':
      return <Mail className="ui-icon" aria-hidden="true" strokeWidth={1.8} />

    case 'facebook':
      return <Facebook className="ui-icon" aria-hidden="true" strokeWidth={1.8} />

    case 'phone':
      return <Phone className="ui-icon" aria-hidden="true" strokeWidth={1.8} />

    case 'timings':
      return <Clock className="ui-icon" aria-hidden="true" strokeWidth={1.8} />

    case 'directions':
      return <MapPin className="ui-icon" aria-hidden="true" strokeWidth={1.8} />

    default:
      return null
  }
}

export default function InfoCard({ card, headingLevel = 'h2' }: InfoCardProps) {
  const Heading = headingLevel

  return (
    <article className="contact-card info-card">
      <span className="info-card__label">
        {cardIcon(card.id)}
        {card.label}
      </span>
      <Heading>{card.title}</Heading>
      {card.lines.length > 0 ? (
        <p>
          {card.lines.map((line, index) => (
            <Fragment key={line}>
              {index > 0 ? <br /> : null}
              {line}
            </Fragment>
          ))}
        </p>
      ) : null}
      {card.link ? (
        <p className="info-card__link">
          <InfoCardLink link={card.link} />
        </p>
      ) : null}
    </article>
  )
}
