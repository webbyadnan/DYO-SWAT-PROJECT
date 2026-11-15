import { PageHero, SectionHeader } from "../components/media/MediaPageParts";
import GalleryCard from "../components/gallery/GalleryCard";
import { GALLERY_PHOTOS } from "../data/galleryData";

export default function GalleryPage() {
  return (
    <>
      <PageHero
        eyebrow="Photo record"
        title="Gallery"
        lead="A visual record of learning sessions, public programs and youth engagement shared through official DYO Swat channels."
        asideTitle="Prototype gallery"
        asideText="These photos come from public posts by District Youth Affairs Swat. Captions and albums can later be managed from the admin panel."
      />

      <section className="content-shell">
        <SectionHeader
          eyebrow="Recent photos"
          title="Inside DYO activities."
          action={{ label: "Official Facebook gallery", href: "https://www.facebook.com/dyoswat/photos" }}
        />
        <div className="gallery-grid">
          {GALLERY_PHOTOS.map((photo) => (
            <GalleryCard key={photo.src} photo={photo} />
          ))}
        </div>
      </section>
    </>
  );
}
