import {
  ArrowLink,
  OfficerFeature,
  OfficerTimelineItem,
  PageHero,
} from "../components/organization/OrganizationParts";
import { CURRENT_OFFICER, FORMER_OFFICERS } from "../data/organizationContent";

export default function OfficialsPage() {
  return (
    <>
      <PageHero
        eyebrow="Public record"
        title="Leadership & officers"
        lead="A verified public record of the current District Youth Officer and former office holders, maintained by DYO administration."
        asideTitle="Administrative record"
        asideText="Names, tenure dates, photographs and achievements will only be published after official verification."
      />

      {/* id="current-officer" must stay: About page and other links jump here (/officials#current-officer) */}
      <section className="content-shell" id="current-officer">
        <div className="content-shell__header">
          <div>
            <p className="eyebrow">Current office holder</p>
            <h2>District Youth Officer, Swat</h2>
          </div>
          <span className="record-status">Official directory record</span>
        </div>
        <OfficerFeature officer={CURRENT_OFFICER} />
      </section>

      <section className="content-shell content-shell--soft">
        <div className="content-shell__header">
          <div>
            <p className="eyebrow">Institutional memory</p>
            <h2>Former officers</h2>
          </div>
          <p>Only officers supported by an official public record are named.</p>
        </div>
        <div className="officer-timeline">
          {FORMER_OFFICERS.map((entry) => (
            <OfficerTimelineItem key={entry.number} entry={entry} />
          ))}
        </div>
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
