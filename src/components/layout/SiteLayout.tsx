import { ArrowRight } from 'lucide-react'
import { Link, Outlet } from 'react-router-dom'
import SiteHeader from './SiteHeader'
import SiteFooter from './SiteFooter'
import './SiteLayout.css'

export default function SiteLayout() {
  return (
    <>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <div className="service-bar">
        <span>District Youth Office · Swat</span>
        <span className="service-bar__secondary">Serving young people aged 15 to 29</span>
      </div>
      <SiteHeader />
      <div className="announcement-banner">
        <strong>Notice</strong>
        <span>Confirm dates and seats before applying.</span>
        <Link className="announcement-banner__link" to="/opportunities">
          <span className="announcement-banner__label">View current openings</span>
          <ArrowRight className="ui-icon" aria-hidden="true" />
        </Link>
      </div>
      <main id="main-content" tabIndex={-1}>
        <Outlet />
      </main>
      <SiteFooter />
    </>
  )
}
