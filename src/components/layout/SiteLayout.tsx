import { Outlet } from 'react-router-dom'
import SiteHeader from './SiteHeader'
import SiteFooter from './SiteFooter'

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
        <a href="/opportunities">View current openings →</a>
      </div>
      <Outlet />
      <SiteFooter />
    </>
  )
}
