import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Landmark } from "lucide-react";
import type { FormerOfficerEntry, Officer } from "../../data/organizationContent";

export function ArrowLink({ to, className, children }: { to: string; className?: string; children: ReactNode }) {
  return (
    <Link className={className} to={to}>
      {children}
      <ArrowRight className="ui-icon" aria-hidden="true" strokeWidth={1.8} />
    </Link>
  );
}

export function ExternalLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  if (href.startsWith('/')) return <Link className={className} to={href}>{children}</Link>;
  return (
    <a className={className} href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

interface PageHeroProps {
  eyebrow: string;
  title: string;
  lead: string;
  asideTitle?: string;
  asideText?: string;
}

/** Hero with optional aside. Pass no aside for the simple About-style hero. */
export function PageHero({ eyebrow, title, lead, asideTitle, asideText }: PageHeroProps) {
  return (
    <section className="inner-hero">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="inner-hero__lead">{lead}</p>
      </div>
      {asideTitle && (
        <aside className="inner-hero__aside">
          <strong>{asideTitle}</strong>
          <p>{asideText}</p>
        </aside>
      )}
    </section>
  );
}

export function PrototypeNote({ title, text }: { title: string; text: string }) {
  return (
    <div className="prototype-note">
      <strong>{title}</strong>
      <span>{text}</span>
    </div>
  );
}

/** Large card for the officer currently serving. */
export function OfficerFeature({ officer }: { officer: Officer }) {
  return (
    <article className="officer-feature">
      <Landmark className="ui-icon" aria-hidden="true" strokeWidth={1.8} />
      {officer.portraitUrl ? (
        <img src={officer.portraitUrl} alt={officer.portraitAlt ?? `${officer.name}, ${officer.office ?? 'DYO Swat'}`} />
      ) : (
        <div className="profile-placeholder profile-placeholder--pending" aria-hidden="true">
          <span>Photo pending verification</span>
        </div>
      )}
      <div>
        <h3 className="officer-name">{officer.name}</h3>
        <span className="status-label">Currently serving</span>
        <p>{officer.summary}</p>
        <dl className="record-facts">
          <div>
            <dt>Office</dt>
            <dd>{officer.office}</dd>
          </div>
          {officer.email ? (
            <div>
              <dt>Email</dt>
              <dd>
                <a
                  href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(officer.email)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {officer.email}
                </a>
              </dd>
            </div>
          ) : null}
          <div>
            <dt>Focus</dt>
            <dd>{officer.focus}</dd>
          </div>
        </dl>
        <ExternalLink className="text-link text-link--officials-contact" href={officer.sourceUrl}>
          {officer.sourceLabel}
          <ArrowRight className="ui-icon" aria-hidden="true" strokeWidth={1.8} />
        </ExternalLink>
      </div>
    </article>
  );
}

/** Timeline row for former officers. */
export function OfficerTimelineItem({ entry }: { entry: FormerOfficerEntry }) {
  return (
    <article>
      <span className="timeline-marker">{entry.number}</span>
      <div>
        <p className="eyebrow">{entry.eyebrow}</p>
        <h3 className="officer-name">{entry.name}</h3>
        <p>{entry.text}</p>
        {entry.link && (
          <ExternalLink className="text-link" href={entry.link.url}>
            {entry.link.label}
            <ArrowRight className="ui-icon" aria-hidden="true" strokeWidth={1.8} />
          </ExternalLink>
        )}
      </div>
    </article>
  );
}
