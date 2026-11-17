import { ArrowLeft, ArrowRight, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import './NotFoundPage.css'

export default function NotFoundPage() {
  return (
    <section className="inner-hero inner-hero--split not-found" aria-labelledby="not-found-title">
      <div>
        <p className="eyebrow">Page not found</p>
        <h1 id="not-found-title">This page is not available.</h1>
        <p className="inner-hero__lead">
          The link may be outdated, or the page may have moved while the DYO Swat platform was updated.
        </p>
        <div className="button-row">
          <Link className="button button--dark" to="/">
            <ArrowLeft className="ui-icon" aria-hidden="true" /> Back to home
          </Link>
          <Link className="button" to="/opportunities">
            <Search className="ui-icon" aria-hidden="true" /> Browse opportunities
          </Link>
        </div>
      </div>
      <aside className="inner-hero__aside">
        <span className="eyebrow">Need help?</span>
        <strong>Contact DYO Swat</strong>
        <p>Use the contact page for office details, directions and general questions.</p>
        <Link className="text-link not-found__contact" to="/contact">
          Open contact page
          <ArrowRight className="ui-icon" aria-hidden="true" />
        </Link>
      </aside>
    </section>
  )
}
