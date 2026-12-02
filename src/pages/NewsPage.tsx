import { useMemo } from "react";
import { PageHero, SectionHeader } from "../components/media/MediaPageParts";
import NewsCard from "../components/news/NewsCard";
import FacebookPostCard from "../components/news/FacebookPostCard";
import MediaCard from "../components/gallery/MediaCard";
import {
  FACEBOOK_HIGHLIGHTS,
  MEDIA_ALBUMS,
  NEWS_UPDATES,
} from "../data/newsData";
import type { PublicNewsPost } from "../../shared/publicContent";
import type { PublicPage } from "../lib/publicContentAdapters";
import { newsFromApi } from "../lib/publicContentAdapters";
import { usePublicContent } from "../lib/publicApi";
import PublicDataState from "../components/content/PublicDataState";

export default function NewsPage() {
  const request = usePublicContent<PublicPage<PublicNewsPost> | null>("/api/public/news?pageSize=100", null);
  const updates = useMemo(
    () => request.data?.items.map(newsFromApi) ?? NEWS_UPDATES,
    [request.data],
  );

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

        <div className="update-list">
          {updates.map((update) => (
            <NewsCard key={update.title} update={update} />
          ))}
          {updates.length === 0 && <p role="status">No news updates are currently published.</p>}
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
