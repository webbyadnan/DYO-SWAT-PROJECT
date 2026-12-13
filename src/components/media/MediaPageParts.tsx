import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

export function ExternalLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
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
  asideChildren?: ReactNode;
}

export function PageHero({ eyebrow, title, lead, asideTitle, asideText, asideChildren }: PageHeroProps) {
  return (
    <section className={asideTitle ? "inner-hero inner-hero--split" : "inner-hero"}>
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="inner-hero__lead">{lead}</p>
      </div>
      {asideTitle ? <aside className="inner-hero__aside">
        <strong>{asideTitle}</strong>
        {asideChildren ?? <p>{asideText}</p>}
      </aside> : null}
    </section>
  );
}

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  note?: string;
  action?: { label: string; to?: string; href?: string };
}

export function SectionHeader({ eyebrow, title, note, action }: SectionHeaderProps) {
  const arrow = <ArrowRight className="ui-icon" aria-hidden="true" strokeWidth={1.8} />;
  return (
    <div className="content-shell__header">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
      </div>
      {note && <p>{note}</p>}
      {action?.to && (
        <Link className="button" to={action.to}>
          {action.label}
          {arrow}
        </Link>
      )}
      {action?.href && (
        <ExternalLink className="button" href={action.href}>
          {action.label}
          {arrow}
        </ExternalLink>
      )}
    </div>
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
