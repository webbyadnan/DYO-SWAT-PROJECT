import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import YouthProfileCard from "./YouthProfileCard";
import type { YouthProfile } from "../../data/youthContent";

interface YouthHeroProps {
  eyebrow: string;
  title: string;
  lead: string;
  asideTitle?: string;
  asideText?: string;
  split?: boolean;
}

export function YouthHero({ eyebrow, title, lead, asideTitle, asideText, split = true }: YouthHeroProps) {
  return (
    <section className={split && asideTitle ? "inner-hero inner-hero--split" : "inner-hero"}>
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="inner-hero__lead">{lead}</p>
      </div>
      {asideTitle ? <aside className="inner-hero__aside">
        <strong>{asideTitle}</strong>
        <p>{asideText}</p>
      </aside> : null}
    </section>
  );
}

export function ArrowLink({ to, className, children }: { to: string; className?: string; children: ReactNode }) {
  return (
    <Link className={className} to={to}>
      {children}
      <ArrowRight className="ui-icon" aria-hidden="true" strokeWidth={1.8} />
    </Link>
  );
}

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  titleId?: string;
  action?: { to: string; label: string };
}

export function SectionHeader({ eyebrow, title, titleId, action }: SectionHeaderProps) {
  return (
    <div className="content-shell__header">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 id={titleId}>{title}</h2>
      </div>
      {action && (
        <ArrowLink className="button button--dark" to={action.to}>
          {action.label}
        </ArrowLink>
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

export function ProfileGrid({ profiles }: { profiles: YouthProfile[] }) {
  return (
    <div className="profile-grid">
      {profiles.map((p) => (
        <YouthProfileCard key={p.id ?? `${p.category}-${p.number}`} {...p} />
      ))}
    </div>
  );
}

interface CtaPanelProps {
  eyebrow: string;
  title: string;
  text: string;
  to: string;
  label: string;
}

export function CtaPanel({ eyebrow, title, text, to, label }: CtaPanelProps) {
  return (
    <section className="content-shell content-shell--soft">
      <div className="cta-panel">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
        <ArrowLink className="button button--paper" to={to}>
          {label}
        </ArrowLink>
      </div>
    </section>
  );
}
