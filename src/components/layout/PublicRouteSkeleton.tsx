import './PublicRouteSkeleton.css'

export default function PublicRouteSkeleton() {
  return (
    <div className="public-route-skeleton" aria-busy="true" aria-label="Loading page content">
      <section className="public-route-skeleton__hero">
        <span className="public-route-skeleton__line public-route-skeleton__line--eyebrow" />
        <span className="public-route-skeleton__line public-route-skeleton__line--title" />
        <span className="public-route-skeleton__line" />
        <span className="public-route-skeleton__line public-route-skeleton__line--short" />
      </section>
      <section className="public-route-skeleton__content">
        <span className="public-route-skeleton__card" />
        <span className="public-route-skeleton__card" />
        <span className="public-route-skeleton__card" />
      </section>
      <span className="sr-only" role="status">Loading page content…</span>
    </div>
  )
}
