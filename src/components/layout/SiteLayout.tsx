import { ArrowRight } from 'lucide-react'
import { Link, Outlet } from 'react-router-dom'
import SiteHeader from './SiteHeader'
import SiteFooter from './SiteFooter'
import SitePromotionPopup from './SitePromotionPopup'
import PublicVisitIntro from './PublicVisitIntro'
import PublicContentBoundary from './PublicContentBoundary'
import PublicImageLoading from './PublicImageLoading'
import type { PublicWebsiteSettings } from '../../../shared/publicContent'
import { usePublicContent } from '../../lib/publicApi'
import './SiteLayout.css'

export default function SiteLayout() {
  const website = usePublicContent<PublicWebsiteSettings>('/api/public/website', {
    siteName: 'District Youth Office Swat', metaTitle: '', metaDescription: '', keywords: '', socialImage: '',
    googleSiteVerification: '', facebookUrl: 'https://www.facebook.com/dyoswat', instagramUrl: '',
    banner: 'Explore current opportunities, registrations and event updates across DYO Swat.', bannerState: 'Visible',
    bannerActionLabel: 'See current opportunities', bannerActionUrl: '/opportunities',
    popupState: 'Hidden', popupTitle: '', popupDescription: '', popupActionLabel: '', popupActionUrl: '', popupImage: null,
  }).data
  return (
    <>
      <PublicVisitIntro />
      <PublicImageLoading />
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <div className="service-bar">
        <span>District Youth Office · Swat</span>
        <span className="service-bar__secondary">Serving young people aged 15 to 29</span>
      </div>
      <SiteHeader />
      <SitePromotionPopup promotion={website} />
      {website.bannerState === 'Visible' && <div className="announcement-banner">
        <strong>Notice</strong>
        <span>{website.banner || 'Confirm dates and seats before applying.'}</span>
        <Link className="announcement-banner__link" to={website.bannerActionUrl || '/opportunities'}>
          <span className="announcement-banner__label">{website.bannerActionLabel || 'View current openings'}</span>
          <ArrowRight className="ui-icon" aria-hidden="true" />
        </Link>
      </div>}
      <main id="main-content" tabIndex={-1}>
        <PublicContentBoundary><Outlet /></PublicContentBoundary>
      </main>
      <SiteFooter />
    </>
  )
}
