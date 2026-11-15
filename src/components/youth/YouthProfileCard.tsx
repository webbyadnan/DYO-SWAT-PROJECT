import { Link } from "react-router-dom";
import { BadgeCheck } from "lucide-react";
import type { YouthProfile } from "../../data/youthContent";

/** Shared youth profile card used by all four Youth of Swat pages. */
export default function YouthProfileCard({ number, category, title, text, link, id }: YouthProfile) {
  return (
    <article className="youth-profile" id={id}>
      <BadgeCheck className="ui-icon" aria-hidden="true" strokeWidth={1.8} />
      <div className="profile-placeholder">{number}</div>
      <span className="profile-category">{category}</span>
      <h3>{title}</h3>
      <p>{text}</p>
      {link && <Link to={link.to}>{link.label}</Link>}
    </article>
  );
}
