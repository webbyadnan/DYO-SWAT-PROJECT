import { Folder } from "lucide-react";
import { ArrowLink, ExternalLink, PageHero, PrototypeNote } from "../components/organization/OrganizationParts";
import { PROJECTS } from "../data/organizationContent";
import type { PublicProject } from "../../shared/publicContent";
import type { PublicPage } from "../lib/publicContentAdapters";
import { usePublicContent } from "../lib/publicApi";
import PublicDataState from "../components/content/PublicDataState";

function projectPeriod(project: PublicProject): string {
  const format = (value: string | null): string => value
    ? new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value))
    : 'To be confirmed'
  return project.endsOn ? `${format(project.startsOn)} – ${format(project.endsOn)}` : format(project.startsOn)
}

export default function ProjectsPage() {
  const request = usePublicContent<PublicPage<PublicProject> | null>('/api/public/projects?pageSize=100', null)
  const projects = request.isLive && request.data ? request.data.items : null
  return (
    <>
      <PageHero
        eyebrow="District initiatives"
        title="Projects"
        lead="A selection of documented DYO Swat initiatives linked to official Directorate records."
        asideTitle="Official records"
        asideText="Each record preserves available objectives, dates, reach, outcomes and supporting reports."
      />

      <section className="content-shell">
        <PublicDataState error={request.error} isLoading={request.isLoading} />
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
          text="These records come from Directorate of Youth Affairs KP reports and event records."
        />

        <div className="project-grid">
          {(projects ?? PROJECTS).map((project) => (
            <article className="project-card" key={project.title}>
              <Folder className="ui-icon" aria-hidden="true" strokeWidth={1.8} />
              <div>
                <span className="status-label">{'status' in project ? project.status : 'Published'}</span>
                <span className="project-code">{'code' in project ? project.code : projectPeriod(project)}</span>
              </div>
              <h3>{project.title}</h3>
              <p>{'text' in project ? project.text : project.summary || project.description}</p>
              <dl>
                {('facts' in project ? project.facts : [
                  { label: 'Period', value: projectPeriod(project) },
                  { label: 'Record', value: 'Published by DYO Swat' },
                ]).map((fact) => (
                  <div key={fact.label}>
                    <dt>{fact.label}</dt>
                    <dd>{fact.value}</dd>
                  </div>
                ))}
              </dl>
              {'reportUrl' in project ? <ExternalLink href={project.reportUrl}>Official report →</ExternalLink> : null}
            </article>
          ))}
        </div>
        {!request.isLoading && projects?.length === 0 && <p role="status">No projects are currently published.</p>}
      </section>
    </>
  );
}
