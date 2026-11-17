import { YouthHero, SectionHeader, PrototypeNote, ProfileGrid, ArrowLink } from "../components/youth/YouthPageParts";
import { FEATURED_PROFILES, PUBLICATION_STEPS, DEMO_NOTES } from "../data/youthContent";
import type { PublicYouthProfile } from "../../shared/publicContent";
import type { PublicPage } from "../lib/publicContentAdapters";
import { youthProfileFromApi } from "../lib/publicContentAdapters";
import { usePublicContent } from "../lib/publicApi";
import PublicDataState from "../components/content/PublicDataState";

export default function YouthProfilesPage() {
  const request = usePublicContent<PublicPage<PublicYouthProfile> | null>("/api/public/youth-profiles?pageSize=100", null);
  const profiles = request.data?.items.map(youthProfileFromApi) ?? FEATURED_PROFILES;

  return (
    <>
      <YouthHero
        split={false}
        eyebrow="Emerging & talented youth"
        title="Youth profiles"
        lead="Selected profiles celebrate achievement, creativity, enterprise, service and talent—only after review and explicit permission to publish."
        asideTitle="Private by default"
        asideText="Registration does not make a profile public. DYO staff review every entry and publish only approved information with consent."
      />
      <section className="content-shell">
        <PublicDataState error={request.error} isLoading={request.isLoading} />
        <SectionHeader
          eyebrow="Featured profiles"
          title="Stories approved for public display."
          action={{ to: "/register", label: "Submit your profile" }}
        />
        {!request.isLive ? <PrototypeNote {...DEMO_NOTES.profiles} /> : null}
        <ProfileGrid profiles={profiles} />
        {!request.isLoading && profiles.length === 0 && <p role="status">No youth profiles are currently published.</p>}
      </section>

      <section className="content-shell content-shell--soft">
        <div className="content-shell__header">
          <div>
            <p className="eyebrow">Publication safeguards</p>
            <h2>How a profile becomes public.</h2>
          </div>
          <ArrowLink className="button" to="/mentors">Explore mentors</ArrowLink>
        </div>
        <ol className="process-list">
          {PUBLICATION_STEPS.map((s) => (
            <li key={s.number}>
              <span>{s.number}</span>
              <div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
