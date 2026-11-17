import { useMemo, useState } from "react";
import { PageHero, SectionHeader } from "../components/media/MediaPageParts";
import NewsCard from "../components/news/NewsCard";
import FacebookPostCard from "../components/news/FacebookPostCard";
import MediaCard from "../components/gallery/MediaCard";
import {
  FACEBOOK_HIGHLIGHTS,
  MEDIA_ALBUMS,
  NEWS_CATEGORIES,
  NEWS_UPDATES,
  NEWS_YEARS,
} from "../data/newsData";
import type { PublicNewsPost } from "../../shared/publicContent";
import type { PublicPage } from "../lib/publicContentAdapters";
import { newsFromApi } from "../lib/publicContentAdapters";
import { usePublicContent } from "../lib/publicApi";
import PublicDataState from "../components/content/PublicDataState";

export default function NewsPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(NEWS_CATEGORIES[0]);
  const [year, setYear] = useState(NEWS_YEARS[0]);
  const request = usePublicContent<PublicPage<PublicNewsPost> | null>("/api/public/news?pageSize=100", null);
  const availableUpdates = useMemo(
    () => request.data?.items.map(newsFromApi) ?? NEWS_UPDATES,
    [request.data],
  );

  const updates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return availableUpdates.filter((u) => {
      const matchesCategory = category === NEWS_CATEGORIES[0] || u.category === category;
      const matchesYear = year === NEWS_YEARS[0] || u.year === year;
      const matchesQuery = !q || [u.title, u.text, u.type].some((v) => v.toLowerCase().includes(q));
      return matchesCategory && matchesYear && matchesQuery;
    });
  }, [availableUpdates, query, category, year]);

  return (
    <>
      <PageHero
        eyebrow="Official information archive"
        title="News & notices"
        lead="Find verified announcements, activity reports, press releases, galleries and downloadable documents without relying on a social-media timeline."
        asideTitle="Facebook highlights"
        asideText="Selected social updates can appear here, but the website remains the primary searchable public record."
      />

      <section className="content-shell">
        <PublicDataState error={request.error} isLoading={request.isLoading} />
        <div className="directory-toolbar">
          <label className="field-label">
            <span>Search updates</span>
            <input
              className="field-control"
              type="search"
              placeholder="Search notices, reports or activities"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label className="field-label">
            <span>Category</span>
            <select className="field-select" value={category} onChange={(e) => setCategory(e.target.value)}>
              {NEWS_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="field-label">
            <span>Year</span>
            <select className="field-select" value={year} onChange={(e) => setYear(e.target.value)}>
              {NEWS_YEARS.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="update-list">
          {updates.map((update) => (
            <NewsCard key={update.title} update={update} />
          ))}
          {updates.length === 0 && <p role="status">No updates match your search.</p>}
        </div>
      </section>

      {/* id="media" is linked from the update list and Facebook highlights (/news#media) */}
      <section className="content-shell content-shell--soft" id="media">
        <SectionHeader
          eyebrow="Photo and video galleries"
          title="Activity media"
          note="Albums remain attached to the relevant event or report, with captions and partner acknowledgements."
        />
        <div className="media-grid">
          {MEDIA_ALBUMS.map((album) => (
            <MediaCard key={album.title} visual={album.visual} title={album.title} text={album.text} />
          ))}
        </div>
      </section>

      <section className="content-shell">
        <SectionHeader
          eyebrow="From Facebook"
          title="Latest highlights"
          action={{ label: "Visit official Facebook", href: "https://www.facebook.com/dyoswat" }}
        />
        <div className="facebook-feed">
          {FACEBOOK_HIGHLIGHTS.map((post) => (
            <FacebookPostCard key={post.title} post={post} />
          ))}
        </div>
      </section>
    </>
  );
}
