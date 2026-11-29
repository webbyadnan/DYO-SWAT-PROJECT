import { PageHero, SectionHeader } from "../components/media/MediaPageParts";
import GalleryCard from "../components/gallery/GalleryCard";
import { GALLERY_PHOTOS } from "../data/galleryData";
import type { PublicGalleryAlbum } from "../../shared/publicContent";
import type { PublicPage } from "../lib/publicContentAdapters";
import { usePublicContent } from "../lib/publicApi";
import PublicDataState from "../components/content/PublicDataState";

export default function GalleryPage() {
  const request = usePublicContent<PublicPage<PublicGalleryAlbum> | null>('/api/public/galleries?pageSize=100', null)
  const livePhotos = request.data?.items.flatMap((album) => album.items.map((asset, index) => ({
    src: asset.url,
    alt: asset.altText,
    category: album.title,
    title: asset.caption || album.description || album.title,
    variant: index === 0 ? 'wide' as const : undefined,
    sourceUrl: 'https://www.facebook.com/dyoswat/photos',
  }))) ?? []
  const photos = request.isLive ? livePhotos : GALLERY_PHOTOS

  return (
    <>
      <PageHero
        eyebrow="Photo record"
        title="Gallery"
        lead="A visual record of learning sessions, public programs and youth engagement shared through official DYO Swat channels."
        asideTitle="Official activity photos"
        asideText="These photos come from public posts by District Youth Affairs Swat and are reviewed before publication."
      />

      <section className="content-shell">
        <PublicDataState error={request.error} isLoading={request.isLoading} />
        <SectionHeader
          eyebrow="Recent photos"
          title="Inside DYO activities."
          action={{ label: "Official Facebook gallery", href: "https://www.facebook.com/dyoswat/photos" }}
        />
        <div className="gallery-grid">
          {photos.map((photo) => (
            <GalleryCard key={photo.src} photo={photo} />
          ))}
        </div>
        {!request.isLoading && photos.length === 0 && <p role="status">No gallery photos are currently published.</p>}
      </section>
    </>
  );
}
