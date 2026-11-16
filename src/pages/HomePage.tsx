import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import ButtonLink from '../components/ui/ButtonLink'
import { homeEvents, registrations, type Registration } from '../data/homeData'
import './HomePage.css'

interface RegistrationCardProps {
  item: Registration
}

function RegistrationCard({ item }: RegistrationCardProps) {
  return (
    <article className={`registration-card registration-card--${item.tone}`}>
      <div className="registration-card__top"><span className="registration-card__number">{item.id}</span><span className="status-label">{item.status}</span></div>
      <figure className="registration-card__media"><img src={item.image} alt={item.imageAlt} /><figcaption>{item.category} · DYO Swat</figcaption></figure>
      <span className="registration-card__category">{item.category}</span>
      <h3>{item.title}</h3>
      <p>{item.description}</p>
      <dl className="registration-card__facts">
        {item.facts.map(([term, detail]) => <div key={term}><dt>{term}</dt><dd>{detail}</dd></div>)}
      </dl>
      <div className="registration-card__footer"><span>{item.caption}</span><Link className="registration-card__cta" to={item.to}>{item.action} <ArrowRight className="ui-icon" aria-hidden="true" /></Link></div>
    </article>
  )
}

export default function HomePage() {
  return (
    <main id="main-content">
      <section className="hero">
        <div className="hero__copy">
          <p className="eyebrow">A public platform for young Swat</p>
          <h1 id="hero-title"><span className="hero-title__line">Move your idea</span> <span className="hero-title__line">forward.</span></h1>
          <p className="hero__lead">Discover training, career support, events and community programs organized around what you want to do next.</p>
          <div className="hero__actions">
            <ButtonLink to="/opportunities">Explore opportunities</ButtonLink>
            <ButtonLink to="/jawan-markaz" variant="lime">Visit Jawan Markaz</ButtonLink>
            <ButtonLink to="/about">About DYO Swat</ButtonLink>
          </div>
        </div>

        <div className="service-ticker" aria-label="Available service categories">
          {['Career guidance', 'IT training', 'Entrepreneurship', 'Creative programs', 'Volunteer action'].map((item) => <span key={item}>{item}</span>)}
        </div>

        <aside className="featured-opportunity" aria-labelledby="featured-title">
          <div>
            <p className="eyebrow">From the field</p>
            <h2 id="featured-title">Digital skills, in practice.</h2>
            <figure className="featured-opportunity__media">
              <img src="/assets/images/gallery/dyo-activity-02.jpg" alt="Young people taking part in a DYO Swat learning session" />
              <figcaption>Skills session · DYO Swat</figcaption>
            </figure>
            <p className="featured-opportunity__summary">A real session from the district, alongside the training and digital skill pathways currently open to young people.</p>
          </div>
          <Link className="text-link text-link--with-icon" to="/opportunities">Check current registrations <ArrowRight className="ui-icon" aria-hidden="true" /></Link>
        </aside>
      </section>

      <section className="content-shell" aria-labelledby="open-title">
        <div className="content-shell__header">
          <div><p className="eyebrow">Open registrations</p><h2 id="open-title">Available now</h2></div>
          <ButtonLink to="/opportunities">Browse all opportunities</ButtonLink>
        </div>
        <div className="prototype-note"><strong>Official source + prototype pathways</strong><span>Program availability and deadlines will be managed through the DYO admin panel.</span></div>
        <div className="registration-grid">{registrations.map((item) => <RegistrationCard key={item.id} item={item} />)}</div>
      </section>

      <section className="updates-section page-section" id="events" aria-labelledby="updates-title">
        <div className="section-heading section-heading--split">
          <div><p className="eyebrow">Current activity</p><h2 id="updates-title">What is happening now.</h2></div>
          <p>Official DYO announcements and recently documented public activity.</p>
        </div>
        <div className="home-event-grid">
          {homeEvents.map((event) => (
            <article className="home-event-card" key={event.title}>
              <Link className="home-event-card__media" to="/events"><img src={`/assets/images/gallery/${event.image}`} alt="DYO Swat youth activity" /><span className="event-state">{event.state}</span></Link>
              <div className="home-event-card__body"><p className="home-event-card__date">{event.date}</p><h3>{event.title}</h3><p>{event.text}</p><Link to="/events">Activity details <span aria-hidden="true">→</span></Link></div>
            </article>
          ))}
        </div>
        <div className="home-events__footer"><ButtonLink to="/events">View complete calendar</ButtonLink></div>
      </section>

      <section className="content-shell content-shell--soft home-visual-story" aria-labelledby="story-title">
        <div className="home-story-card">
          <figure><img src="/assets/images/gallery/dyo-activity-06.jpg" alt="Young people gathered during an official DYO Swat activity" /></figure>
          <div className="home-story-card__copy"><p className="eyebrow">Youth in action</p><h2 id="story-title">Swat’s young people are learning, leading and building.</h2><p>Every registration should lead somewhere meaningful: a skill practised, an idea tested, a voice heard or a young person connected to the right support.</p><div className="home-story-card__links"><ButtonLink to="/talented-youth">Meet talented youth</ButtonLink><Link className="text-link text-link--with-icon" to="/emerging-youth">Explore emerging youth <ArrowRight className="ui-icon" aria-hidden="true" /></Link></div></div>
        </div>
        <div className="home-gallery-preview">
          <div className="content-shell__header"><div><p className="eyebrow">From the field</p><h2>Recent moments.</h2></div><Link className="text-link text-link--with-icon text-link--gallery" to="/gallery">Open gallery <ArrowRight className="ui-icon" aria-hidden="true" /></Link></div>
          <div className="home-gallery-grid">{['01', '02', '04', '05'].map((number) => <Link to="/gallery" key={number}><img src={`/assets/images/gallery/dyo-activity-${number}.jpg`} alt="DYO Swat field activity" /></Link>)}</div>
        </div>
      </section>
    </main>
  )
}
