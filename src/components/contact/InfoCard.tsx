import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { Facebook, Instagram, Mail, MapPin, Building2, Phone, Clock, Share2 } from 'lucide-react'
import { TikTokBrandIcon, XBrandIcon } from '../ui/SocialBrandIcons'
import type { ContactLink, InfoCardData, SocialPlatform } from '../../data/contactData'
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

    case 'social':
      return <Share2 className="ui-icon" aria-hidden="true" strokeWidth={1.8} />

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

function socialLinkIcon(platform: SocialPlatform) {
  switch (platform) {
    case 'facebook':
      return <Facebook className="ui-icon info-card__social-icon" aria-hidden="true" />

    case 'x':
      return <XBrandIcon className="ui-icon ui-icon--brand info-card__social-icon" />

    case 'instagram':
      return <Instagram className="ui-icon info-card__social-icon" aria-hidden="true" />

    case 'tiktok':
      return <TikTokBrandIcon className="ui-icon ui-icon--brand info-card__social-icon" />
  }
}

export default function InfoCard({ card, headingLevel = 'h2' }: InfoCardProps) {
  const Heading = headingLevel
  const links = card.links ?? (card.link ? [card.link] : [])
  const singleLink = links.length === 1 && !links[0].icon ? links[0] : null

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
      {singleLink ? (
        <p className="info-card__link">
          <InfoCardLink link={singleLink} />
        </p>
      ) : links.length > 0 ? (
        <ul className="info-card__links">
          {links.map((link) => (
            <li key={`${link.icon ?? 'link'}-${link.href}`}>
              {link.icon ? socialLinkIcon(link.icon) : null}
              <InfoCardLink link={link} />
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  )
}
