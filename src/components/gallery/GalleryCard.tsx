import type { GalleryPhoto } from "../../data/galleryData";

/** Photo card for the Gallery page. */
export default function GalleryCard({ photo }: { photo: GalleryPhoto }) {
  const className = ["gallery-card", photo.variant && `gallery-card--${photo.variant}`].filter(Boolean).join(" ");
  return (
    <figure className={className}>
      <a href={photo.src} target="_blank" rel="noreferrer">
        <img src={photo.src} alt={photo.alt} loading="lazy" />
      </a>
      <figcaption>
        <span>{photo.category}</span>
        <strong>{photo.title}</strong>
        <a href={photo.sourceUrl} target="_blank" rel="noreferrer">
          View source post →
        </a>
      </figcaption>
    </figure>
  );
}
