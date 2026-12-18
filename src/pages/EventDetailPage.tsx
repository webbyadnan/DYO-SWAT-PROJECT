import { Link, useParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { PageHero, PrototypeNote } from "../components/media/MediaPageParts";
import { findEvent } from "../data/eventsData";
import type { PublicEvent } from "../../shared/publicContent";
import PublicDataState from "../components/content/PublicDataState";
import { eventFromApi } from "../lib/publicContentAdapters";
import { usePublicContent } from "../lib/publicApi";
import PublicRouteSkeleton from "../components/layout/PublicRouteSkeleton";
import EventMediaCarousel from "../components/events/EventMediaCarousel";

export default function EventDetailPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const request = usePublicContent<PublicEvent | null>(
    eventId ? `/api/public/events/${encodeURIComponent(eventId)}` : "/api/public/events/invalid",
    null,
  );
  const event = request.data ? eventFromApi(request.data) : findEvent(eventId);

  if (request.isLoading && !event) return <PublicRouteSkeleton />;

  if (!event) {
    return (
      <section className="content-shell">
        <div className="content-shell__header">
          <div>
            <p className="eyebrow">Event details</p>
            <h2>Event not found</h2>
          </div>
        </div>
        <p>This event may have been removed or the link may be incorrect.</p>
        <Link className="button button--dark" to="/events">
          Back to events
          <ArrowRight className="ui-icon" aria-hidden="true" strokeWidth={1.8} />
        </Link>
      </section>
    );
  }

  const detail = event.detail ?? {};
  const statusText = event.status === "completed" ? "Completed" : "Upcoming";
  const facts = detail.facts ?? [
    { label: "Category", value: event.category },
    { label: "Status", value: statusText },
  ];
  const arrow = <ArrowRight className="ui-icon" aria-hidden="true" strokeWidth={1.8} />;

  return (
    <>
      <PageHero
        eyebrow={detail.eyebrow ?? event.category}
        title={event.title}
        lead={detail.lead ?? event.summary}
        asideTitle={detail.registration ? "Registration" : "Status"}
        asideChildren={
          detail.registration ? (
            <p>
              <span className="status-label">{detail.registration.status}</span> · {detail.registration.note}
            </p>
          ) : (
            <p>
              <span className="status-label">{statusText}</span>
            </p>
          )
        }
      />

      <section className="content-shell detail-layout">
        <div className="detail-content">
          <PublicDataState error={request.error} isLoading={request.isLoading} />
          {detail.note && <PrototypeNote title={detail.note.title} text={detail.note.text} />}

          {(event.images?.length || event.image) && (
            <EventMediaCarousel
              className="event-detail-carousel"
              images={event.images?.length ? event.images : [{ url: event.image ?? '', alt: event.alt ?? '' }]}
            />
          )}

          {detail.sections?.map((section) => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              {section.paragraphs?.map((p) => <p key={p}>{p}</p>)}
              {section.items && (
                <ul>
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
              {section.link?.to && (
                <Link className="text-link" to={section.link.to}>
                  {section.link.label}
                </Link>
              )}
              {section.link?.url && (
                <a className="text-link" href={section.link.url} target="_blank" rel="noreferrer">
                  {section.link.label}
                </a>
              )}
            </section>
          ))}

          {event.officialSource && (
            <section>
              <h2>Official record</h2>
              <p>Read the official source for this {event.status === "completed" ? "activity" : "event"}.</p>
              <a className="text-link" href={event.officialSource.url} target="_blank" rel="noreferrer">
                {event.officialSource.label}
              </a>
            </section>
          )}
        </div>

        <aside className="detail-sidebar">
          {facts.map((fact) => (
            <div className="detail-sidebar__section" key={fact.label}>
              <span>{fact.label}</span>
              <strong>{fact.value}</strong>
            </div>
          ))}
          {detail.register ? (
            <div className="detail-sidebar__section">
              <Link className="button button--dark" to={detail.register.to}>
                {detail.register.label}
                {arrow}
              </Link>
            </div>
          ) : (
            event.officialSource && (
              <div className="detail-sidebar__section">
                <a className="button button--dark" href={event.officialSource.url} target="_blank" rel="noreferrer">
                  View official source
                  {arrow}
                </a>
              </div>
            )
          )}
        </aside>
      </section>
    </>
  );
}
