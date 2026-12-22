import { PageHero, SectionHeader } from "../components/media/MediaPageParts";
import { GALLERY_PHOTOS } from "../data/galleryData";
import type { PublicGalleryAlbum } from "../../shared/publicContent";
import type { PublicPage } from "../lib/publicContentAdapters";
import { usePublicContent } from "../lib/publicApi";
import PublicDataState from "../components/content/PublicDataState";
import PublicDataSkeleton from "../components/content/PublicDataSkeleton";
import EventMediaCarousel from "../components/events/EventMediaCarousel";
import './GalleryPage.css'

export default function GalleryPage() {
  const request = usePublicContent<PublicPage<PublicGalleryAlbum> | null>('/api/public/galleries?pageSize=100', null)
  const fallbackAlbums = GALLERY_PHOTOS.reduce<Array<{ id: string; title: string; description: string; items: Array<{ url: string; altText: string }> }>>((albums, photo, index) => {
    const group = Math.floor(index / 5)
    const current = albums[group] ?? { id: `fallback-${group}`, title: photo.category, description: photo.title, items: [] }
    current.items.push({ url: photo.src, altText: photo.alt })
    albums[group] = current
    return albums
  }, [])
  const albums: Array<{ id: string; title: string; description: string; items: Array<{ url: string; altText: string }> }> = request.isLive
    ? (request.data?.items ?? []).map(album => ({
        id: album.id,
        title: album.title,
        description: album.description,
        items: album.items.length ? album.items : album.cover ? [album.cover] : [],
      }))
    : fallbackAlbums

  return (
    <>
      <PageHero
        eyebrow="Photo record"
        title="Gallery"
        lead="A visual record of learning sessions, public programs and youth engagement shared through official DYO Swat channels."
      />

      <section className="content-shell">
        <PublicDataState error={request.error} isLoading={request.isLoading} />
        <SectionHeader
          eyebrow="Recent photos"
          title="Inside DYO activities."
          action={{ label: "Official Facebook gallery", href: "https://www.facebook.com/dyoswat/photos" }}
        />
        {request.isLoading ? (
          <PublicDataSkeleton variant="gallery-cards" count={4} label="Loading gallery photos" />
        ) : (
          <>
            <div className="activity-gallery-grid">
              {albums.map((album) => {
                const images = album.items
                return <article className="activity-gallery-card" key={album.id}>
                  <EventMediaCarousel images={images.map(image => ({ url: image.url, alt: image.altText || album.title }))} badge={`${images.length} photos`} />
                  <div><h3>{album.title}</h3><p>{album.description}</p><span>Use the arrows or dots to browse this activity.</span></div>
                </article>
              })}
            </div>
            {albums.length === 0 && <p role="status">No gallery photos are currently published.</p>}
          </>
        )}
      </section>
    </>
  );
}
