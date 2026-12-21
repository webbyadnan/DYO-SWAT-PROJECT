import { Facebook, Instagram, Mail, MapPin, MessageSquareText, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'
import { TikTokBrandIcon, XBrandIcon } from '../ui/SocialBrandIcons'
import { SOCIAL_PROFILE_URLS } from '../../data/contactData'
import './SiteFooter.css'

export default function SiteFooter() {
  return (
    <footer className="site-footer" id="contact">
      <div className="site-footer__branding">
        <div className="site-footer__brand">
          <img className="brand__logo brand__logo--footer" src="/assets/images/dyo-swat-logo-footer.png" alt="District Youth Affairs Swat logo" />
          <div><strong>District Youth Affairs Swat</strong><p>Youth opportunity, participation and public service.</p></div>
        </div>
        <a className="site-footer__brand-link" href="https://www.gfixdigital.com/" target="_blank" rel="noopener noreferrer">
          <div className="site-footer__brand site-footer__brand--gfix">
            <img className="brand__logo brand__logo--footer" src="/assets/images/GFix Digital Logo.png" alt="GFix Digital Logo" />
            <div><strong>Powered By GFix Digital</strong><p>Complete Digital Solutions For Businesses & Future Creators.</p></div>
          </div>
        </a>
      </div>
      <div className="site-footer__columns">
        <div><span>Explore</span><p><Link to="/">Home</Link><br /><Link to="/officials">Leaders</Link><br /><Link to="/projects">Projects</Link><br /><Link to="/events">Events</Link><br /><Link to="/gallery">Gallery</Link><br /><Link to="/services">Services</Link><br /><Link to="/about">About DYO</Link></p></div>
        <div><span>Youth of Swat</span><p><Link to="/emerging-youth">Emerging Youth</Link><br /><Link to="/talented-youth">Talented Youth</Link><br /><Link to="/opportunities">Training programs</Link><br /><Link to="/register">Register talent</Link></p></div>
        <div><span>Applications</span><p><Link to="/opportunities">Open opportunities</Link><br /><Link to="/application-status">Check status</Link><br /><Link to="/volunteer">Volunteer</Link><br /><Link to="/jawan-markaz">Jawan Markaz</Link></p></div>
        <div>
          <span>Contact</span>
          <p className="site-footer__list">
            <span className="site-footer__item">
              <Mail className="ui-icon" aria-hidden="true" />
              <a
                href="https://mail.google.com/mail/?view=cm&fs=1&to=youthofficeswat%40gmail.com"
                target="_blank"
                rel="noopener noreferrer"
              >
                youthofficeswat@gmail.com
              </a>
            </span>
            <span className="site-footer__item">
              <Phone className="ui-icon" aria-hidden="true" />
              <a href="tel:03365842012">0336-5842012</a>
            </span>
            <span className="site-footer__item">
              <MessageSquareText className="ui-icon" aria-hidden="true" />
              <Link to="/contact">Contact form</Link>
            </span>
            <span className="site-footer__item">
              <Facebook className="ui-icon" aria-hidden="true" />
              <a href={SOCIAL_PROFILE_URLS.facebook} target="_blank" rel="noreferrer">Official Facebook</a>
            </span>
            <span className="site-footer__item">
              <XBrandIcon className="ui-icon ui-icon--brand" />
              <a href={SOCIAL_PROFILE_URLS.x} target="_blank" rel="noreferrer">Official X (Twitter)</a>
            </span>
            <span className="site-footer__item">
              <Instagram className="ui-icon" aria-hidden="true" />
              <a href={SOCIAL_PROFILE_URLS.instagram} target="_blank" rel="noreferrer">Official Instagram</a>
            </span>
            <span className="site-footer__item">
              <TikTokBrandIcon className="ui-icon ui-icon--brand" />
              <a href={SOCIAL_PROFILE_URLS.tiktok} target="_blank" rel="noreferrer">Official TikTok</a>
            </span>
          </p>
        </div>
        <div>
          <span>Office</span>
          <p className="site-footer__list">
            <span className="site-footer__item">
              <MapPin className="ui-icon" aria-hidden="true" />
              <span>
                Sports Complex near Grassy Ground<br />
                Saidu Sharif, Swat<br />
                <Link to="/contact">Directions &amp; office details</Link>
              </span>
            </span>
          </p>
        </div>
      </div>
      <div className="site-footer__bottom">
        <span>© {new Date().getFullYear()} District Youth Office Swat</span>
        <span>Youth profiles publish only after review and consent.</span>
      </div>
    </footer>
  )
}
