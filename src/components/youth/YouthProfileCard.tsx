import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck } from "lucide-react";
import type { YouthProfile } from "../../data/youthContent";
import "./YouthProfileCard.css";

/** Shared youth profile card used by all four Youth of Swat pages. */
export default function YouthProfileCard({ number, category, title, text, link, id, portrait }: YouthProfile) {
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
