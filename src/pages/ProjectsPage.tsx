import { Folder } from "lucide-react";
import { ArrowLink, ExternalLink, PageHero, PrototypeNote } from "../components/organization/OrganizationParts";
import { PROJECTS } from "../data/organizationContent";

export default function ProjectsPage() {
  return (
    <>
      <PageHero
        eyebrow="District initiatives"
        title="Projects"
        lead="A first-print selection of documented DYO Swat initiatives, linked to official Directorate records."
        asideTitle="Official-source prototype"
        asideText="Each record shows how the final website can preserve objectives, dates, reach, outcomes and supporting reports."
      />

      <section className="content-shell">
        <div className="content-shell__header">
          <div>
            <p className="eyebrow">Documented portfolio</p>
            <h2>Projects and public action.</h2>
          </div>
          <ArrowLink className="button" to="/archive">
            Completed work
          </ArrowLink>
        </div>

        <PrototypeNote
          title="Verified public records"
          text="These examples come from Directorate of Youth Affairs KP reports and event records."
        />

        <div className="project-grid">
          {PROJECTS.map((project) => (
            <article className="project-card" key={project.title}>
              <Folder className="ui-icon" aria-hidden="true" strokeWidth={1.8} />
              <div>
                <span className="status-label">{project.status}</span>
                <span className="project-code">{project.code}</span>
              </div>
              <h3>{project.title}</h3>
              <p>{project.text}</p>
              <dl>
                {project.facts.map((fact) => (
                  <div key={fact.label}>
                    <dt>{fact.label}</dt>
                    <dd>{fact.value}</dd>
                  </div>
                ))}
              </dl>
              <ExternalLink href={project.reportUrl}>Official report →</ExternalLink>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
