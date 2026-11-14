import { ArrowLeft, Construction } from 'lucide-react'
import { Link } from 'react-router-dom'

interface MigrationPlaceholderProps {
  title: string
  description: string
}

export default function MigrationPlaceholder({ title, description }: MigrationPlaceholderProps) {
  return (
    <main id="main-content">
      <section className="inner-hero">
        <div>
          <p className="eyebrow">React migration</p>
          <h1>{title}</h1>
          <p className="inner-hero__lead">{description}</p>
        </div>
      </section>
      <section className="content-shell">
        <div className="prototype-note">
          <Construction aria-hidden="true" />
          <div>
            <strong>This route is prepared for its React page component.</strong>
            <span>The approved content remains available in the static prototype until this page is migrated.</span>
          </div>
        </div>
        <Link className="button button--dark" to="/">
          <ArrowLeft aria-hidden="true" /> Home
        </Link>
      </section>
    </main>
  )
}
