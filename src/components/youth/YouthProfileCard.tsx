import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck } from "lucide-react";
import { useState } from 'react'
import ModalDialog from '../ui/ModalDialog'
import type { YouthProfile } from "../../data/youthContent";
import "./YouthProfileCard.css";

/** Shared youth profile card used by all four Youth of Swat pages. */
export default function YouthProfileCard({ number, category, title, text, link, id, portrait, publicDetails }: YouthProfile) {
  const [open, setOpen] = useState(false)
  const [imageFailed, setImageFailed] = useState(false)
  if (publicDetails) return (
    <article className="youth-profile youth-profile--directory" id={id}>
      <button type="button" className="youth-profile__open" onClick={() => setOpen(true)} aria-haspopup="dialog">
        {portrait && !imageFailed ? <img className="youth-profile__avatar" src={portrait.url} alt="" loading="lazy" decoding="async" onError={() => setImageFailed(true)} />
          : <span className="youth-profile__avatar youth-profile__avatar--initials">{title.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>}
        <span className="profile-category">{category}</span>
        <strong>{title}</strong>
        <span className="youth-profile__summary">{text}</span>
        <span className="youth-profile__view">View profile <ArrowRight aria-hidden="true" /></span>
      </button>
      {open ? <ModalDialog open onClose={() => setOpen(false)} eyebrow="Youth profile" title={title} titleId={`youth-profile-${id}-title`}>
        <div className="youth-profile__details">
          {portrait && !imageFailed ? <img className="youth-profile__avatar" src={portrait.url} alt={portrait.altText} onError={() => setImageFailed(true)} /> : null}
          <p className="profile-category">{category}</p>
          {publicDetails.biography ? <><h3>About</h3><p>{publicDetails.biography}</p></> : null}
          {publicDetails.achievements ? <><h3>Work and achievements</h3><p>{publicDetails.achievements}</p></> : null}
          {publicDetails.talents.map((talent) => <div key={talent.category}><h3>{talent.category}</h3>{talent.details ? <p>{talent.details}</p> : null}</div>)}
        </div>
      </ModalDialog> : null}
    </article>
  )
  return (
    <article className="youth-profile" id={id}>
      <BadgeCheck className="ui-icon" aria-hidden="true" strokeWidth={1.8} />
      {portrait ? (
        <div className="profile-placeholder profile-placeholder--image">
          <img src={portrait.url} alt={portrait.altText || `${title} portrait`} loading="lazy" decoding="async" />
        </div>
      ) : <div className="profile-placeholder">{number}</div>}
      <span className="profile-category">{category}</span>
      <h3>{title}</h3>
      <p>{text}</p>
      {link && (
        <Link className="youth-profile__link" to={link.to}>
          {link.label}
          <ArrowRight className="ui-icon" aria-hidden="true" strokeWidth={1.8} />
        </Link>
      )}
    </article>
  );
}
