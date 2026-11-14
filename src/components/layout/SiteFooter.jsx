import { Link } from 'react-router-dom'

export default function SiteFooter() {
  return (
    <footer className="site-footer" id="contact">
      <div className="site-footer__brand">
        <img className="brand__logo brand__logo--footer" src="/assets/images/dyo-swat-logo.png" alt="" />
        <div><strong>District Youth Office Swat</strong><p>Youth opportunity, participation and public service.</p></div>
      </div>
      <div className="site-footer__columns">
        <div><span>Office</span><p>Sports Complex near Grassy Ground<br />Saidu Sharif, Swat<br /><Link to="/contact">Directions &amp; office details</Link></p></div>
        <div><span>Contact</span><p><a href="mailto:youthofficeswat@gmail.com">youthofficeswat@gmail.com</a><br /><a href="tel:0946728395">0946-728395</a><br /><a href="https://www.facebook.com/dyoswat" target="_blank" rel="noreferrer">Official Facebook</a><br /><Link to="/contact">Contact form</Link></p></div>
        <div><span>Youth of Swat</span><p><Link to="/emerging-youth">Emerging Youth</Link><br /><Link to="/talented-youth">Talented Youth</Link><br /><Link to="/opportunities">Training programs</Link><br /><Link to="/register">Register talent</Link></p></div>
        <div><span>Explore</span><p><Link to="/">Home</Link><br /><Link to="/officials">Leaders</Link><br /><Link to="/projects">Projects</Link><br /><Link to="/events">Events</Link><br /><Link to="/gallery">Gallery</Link><br /><Link to="/services">Services</Link><br /><Link to="/about">About DYO</Link></p></div>
        <div><span>Applications</span><p><Link to="/opportunities">Open opportunities</Link><br /><Link to="/application-status">Check status</Link><br /><Link to="/volunteer">Volunteer</Link><br /><Link to="/jawan-markaz">Jawan Markaz</Link></p></div>
      </div>
      <div className="site-footer__bottom">
        <span>© {new Date().getFullYear()} District Youth Office Swat</span>
        <span>Prototype preview · Profiles publish only after review and consent.</span>
      </div>
    </footer>
  )
}
