import { PageHero, SectionHeader } from "../components/media/MediaPageParts";
import EventCard from "../components/events/EventCard";
import MediaCard from "../components/gallery/MediaCard";
import { EVENTS } from "../data/eventsData";
import type { PublicEvent } from "../../shared/publicContent";
import type { PublicPage } from "../lib/publicContentAdapters";
import { eventFromApi } from "../lib/publicContentAdapters";
import { usePublicContent } from "../lib/publicApi";
import PublicDataState from "../components/content/PublicDataState";

export default function EventsPage() {
  const request = usePublicContent<PublicPage<PublicEvent> | null>("/api/public/events?pageSize=100", null);
  const records = request.data?.items.map(eventFromApi) ?? EVENTS;
  const upcoming = records.filter((e) => e.status === "upcoming");
  const recent = records.filter((e) => e.status === "completed");

  return (
    <>
      <PageHero
        eyebrow="Public activity"
        title="Events"
        lead="A concise schedule of current activities and documented public events from official DYO Swat and Directorate sources."
        asideTitle="Verified public records"
        asideText="Dates, venues and audience figures are shown only where an official public record confirms them."
      />

      <section className="content-shell" id="upcoming-events">
        <PublicDataState error={request.error} isLoading={request.isLoading} />
        <SectionHeader eyebrow="Upcoming" title="Next confirmed activity" />
        <div className="deadline-list">
          {upcoming.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
        {!request.isLoading && upcoming.length === 0 && <p role="status">No upcoming events are published.</p>}
      </section>

      <section className="content-shell content-shell--soft" id="recent-activity">
        <SectionHeader
          eyebrow="Recent activity"
          title="Reports, learning and participation"
          action={{ label: "Open full gallery", to: "/gallery" }}
        />
        <div className="media-grid">
          {recent.map((event) => (
            <MediaCard
              key={event.id}
              image={event.image}
              alt={event.alt}
              category={event.category}
              title={event.title}
              text={event.summary}
              link={event.officialSource}
            />
          ))}
        </div>
        {!request.isLoading && recent.length === 0 && <p role="status">No completed events are published.</p>}
      </section>
    </>
  );
}
