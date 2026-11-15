import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Archive } from "lucide-react";
import { PageHero } from "../components/organization/OrganizationParts";
import { ARCHIVE_ENTRIES, ARCHIVE_TYPES } from "../data/organizationContent";

export default function ArchivePage() {
  const [query, setQuery] = useState("");
  const [type, setType] = useState(ARCHIVE_TYPES[0]);

  const entries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ARCHIVE_ENTRIES.filter((entry) => {
      const matchesType = type === ARCHIVE_TYPES[0] || entry.type === type;
      const matchesQuery =
        !q || [entry.title, entry.year, entry.category, entry.text].some((v) => v.toLowerCase().includes(q));
      return matchesType && matchesQuery;
    });
  }, [query, type]);

  return (
    <>
      <PageHero
        eyebrow="Public records"
        title="Archive"
        lead="Completed sessions, seminars, camps, study tours, educational visits, training programs and workshops—organised by year and record type."
        asideTitle="Verified records"
        asideText="Reports, attendance figures, partners, photographs and documents will be attached by authorised administrators."
      />

      <section className="content-shell">
        <div className="content-shell__header">
          <div>
            <p className="eyebrow">Browse records</p>
            <h2>Recent archive entries.</h2>
          </div>
          <span className="record-status">Admin managed</span>
        </div>

        <div className="archive-tools">
          <label className="field-label">
            Search archive
            <input
              className="field-control"
              type="search"
              placeholder="Search title, year or activity type"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label className="field-label">
            Record type
            <select className="field-select" value={type} onChange={(e) => setType(e.target.value)}>
              {ARCHIVE_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="archive-list">
          {entries.map((entry) => (
            <article key={entry.title}>
              <Archive className="ui-icon" aria-hidden="true" strokeWidth={1.8} />
              <time dateTime={entry.year}>{entry.year}</time>
              <div>
                <span className="profile-category">{entry.category}</span>
                <h3>{entry.title}</h3>
                <p>{entry.text}</p>
              </div>
              <Link to={entry.link.to}>{entry.link.label}</Link>
            </article>
          ))}
          {entries.length === 0 && <p role="status">No archive records match your search.</p>}
        </div>
      </section>
    </>
  );
}
