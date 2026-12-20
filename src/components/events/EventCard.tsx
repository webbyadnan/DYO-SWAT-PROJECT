import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { EventRecord } from "../../data/eventsData";
import "./EventCard.css";

/** Row in the "Upcoming" list. The whole event links to its detail page; the official post link lives on the detail page. */
export default function EventCard({ event }: { event: EventRecord }) {
  const detailPath = `/events/${event.id}`;
  return (
    <article className="deadline-row">
      <div className="deadline-row__date">
        <strong>{event.date?.day}</strong>
        {event.date?.monthYear}
      </div>
      <div>
        <h3>
          <Link to={detailPath}>{event.title}</Link>
        </h3>
        <p>{event.summary}</p>
      </div>
      <span className="deadline-row__status">{event.statusLabel}</span>
      <Link className="deadline-row__more" to={detailPath} aria-label={`Read more about ${event.title}`}>
        <strong>Read more</strong>
        <ArrowRight className="ui-icon" aria-hidden="true" />
      </Link>
    </article>
  );
}
