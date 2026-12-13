import { Link } from "react-router-dom";
import "./MediaCard.css";

interface MediaCardProps {
  // Photo card (Events page)
  image?: string;
  alt?: string;
  category?: string;
  // Placeholder card (News page albums)
  visual?: string;
  title: string;
  text: string;
  detailTo?: string; // internal detail page (title + "View details")
  link?: { label: string; url: string }; // external official source
}

/** Shared "media-card": either a photo or a text placeholder visual. */
export default function MediaCard({ image, alt, category, visual, title, text, detailTo, link }: MediaCardProps) {
  return (
    <article className="media-card">
      {image ? (
        <img className="media-card__image" src={image} alt={alt ?? ""} loading="lazy" />
      ) : (
        <div className="media-card__visual">{visual}</div>
      )}
      <div className="media-card__body">
        {category && <span>{category}</span>}
        <h3>{detailTo ? <Link to={detailTo}>{title}</Link> : title}</h3>
        <p className={detailTo ? "media-card__text media-card__text--clamped" : "media-card__text"}>
          {text}
        </p>
        {(detailTo || link) && (
          <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
            {detailTo && (
              <Link to={detailTo} aria-label={`Read more about ${title}`}>
                Read more →
              </Link>
            )}
            {link && (
              <a href={link.url} target="_blank" rel="noreferrer">
                {link.label}
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  );
}