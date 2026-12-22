import {
  ArrowLink,
  OfficerFeature,
  OfficerTimelineItem,
  PageHero,
} from "../components/organization/OrganizationParts";
import { CURRENT_OFFICER, FORMER_OFFICERS } from "../data/organizationContent";
import type { PublicOfficer } from "../../shared/publicContent";
import type { PublicPage } from "../lib/publicContentAdapters";
import { officersFromApi } from "../lib/publicContentAdapters";
import { usePublicContent } from "../lib/publicApi";
import PublicDataState from "../components/content/PublicDataState";
import PublicDataSkeleton from "../components/content/PublicDataSkeleton";
import "./OfficialsPage.css";

export default function OfficialsPage() {
  const request = usePublicContent<PublicPage<PublicOfficer> | null>("/api/public/officers?pageSize=100", null);
  const mapped = officersFromApi(request.data?.items ?? []);
  const currentOfficer = request.data
    ? mapped.current
      ? {
          ...CURRENT_OFFICER,
          ...mapped.current,
          portraitUrl: mapped.current.portraitUrl ?? CURRENT_OFFICER.portraitUrl,
          portraitAlt: mapped.current.portraitAlt ?? CURRENT_OFFICER.portraitAlt,
        }
      : null
    : request.error
      ? CURRENT_OFFICER
      : null;
  const formerOfficers = request.data ? mapped.former : request.error ? FORMER_OFFICERS : [];

  return (
    <>
      <PageHero
        eyebrow="Public record"
        title="Leadership & officers"
        lead="A verified public record of the current District Youth Officer and former office holders, maintained by DYO administration."
      />

      {/* id="current-officer" must stay: About page and other links jump here (/officials#current-officer) */}
      <section className="content-shell" id="current-officer">
        <PublicDataState error={request.error} isLoading={request.isLoading} />
        <div className="content-shell__header">
          <div>
            <p className="eyebrow">Current office holder</p>
            <h2>District Youth Officer, Swat</h2>
          </div>
          <span className="record-status">Official directory record</span>
        </div>
        {request.isLoading ? (
          <PublicDataSkeleton variant="officer" label="Loading current officer" />
        ) : currentOfficer ? (
          <OfficerFeature officer={currentOfficer} />
        ) : (
          <p role="status">No current officer record is published.</p>
        )}
      </section>

      <section className="content-shell content-shell--soft">
        <div className="content-shell__header">
          <div>
            <p className="eyebrow">Institutional memory</p>
            <h2>Former officers</h2>
          </div>
          <p>Only officers supported by an official public record are named.</p>
        </div>
        {request.isLoading ? (
          <PublicDataSkeleton variant="timeline" count={2} label="Loading former officers" />
        ) : (
          <div className="officer-timeline">
            {formerOfficers.map((entry) => (
              <OfficerTimelineItem key={entry.number} entry={entry} />
            ))}
            {formerOfficers.length === 0 && <p role="status">No former officer records are published.</p>}
          </div>
        )}
      </section>

      <section className="content-shell">
        <div className="cta-panel">
          <div>
            <p className="eyebrow">Office records</p>
            <h2>Looking for an initiative from a previous tenure?</h2>
            <p>Browse the public archive by project, activity and year.</p>
          </div>
          <ArrowLink className="button button--dark" to="/archive">
            Open the archive
          </ArrowLink>
        </div>
      </section>
    </>
  );
}
