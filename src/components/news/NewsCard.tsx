import { Link } from "react-router-dom";
import type { NewsUpdate } from "../../data/newsData";

/** Row in the News & notices update list. */
export default function NewsCard({ update }: { update: NewsUpdate }) {
  return (
    <article>
      <span className="update-list__type">{update.type}</span>
      <div>
        <h3>{update.title}</h3>
        <p>{update.text}</p>
      </div>
      {update.link ? (
        <Link to={update.link.to}>{update.link.label}</Link>
      ) : (
        <span className="link-pending">{update.pendingLabel}</span>
      )}
    </article>
  );
}
