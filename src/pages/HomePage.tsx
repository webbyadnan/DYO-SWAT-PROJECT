import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import ButtonLink from '../components/ui/ButtonLink'
import HeroLeadersCarousel from '../components/home/HeroLeadersCarousel'
import { homeEvents, registrations, type Registration } from '../data/homeData'
import type { PublicEvent, PublicGalleryAlbum, PublicOpportunity } from '../../shared/publicContent'
import type { PublicPage } from '../lib/publicContentAdapters'
import { usePublicContent } from '../lib/publicApi'
import './HomePage.css'

interface RegistrationCardProps {
  item: Registration
}

function RegistrationCard({ item }: RegistrationCardProps) {
  const [expanded, setExpanded] = useState(false)
  const [canExpand, setCanExpand] = useState(false)
  const descriptionRef = useRef<HTMLParagraphElement>(null)
  const descriptionId = `registration-description-${item.id}`

  useLayoutEffect(() => {
    if (expanded) return

    const element = descriptionRef.current
    if (!element) return

    const measure = () => setCanExpand(element.scrollHeight > element.clientHeight + 1)
    measure()

    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [expanded, item.description])

  return (
    <article className={`registration-card registration-card--${item.tone}`}>
      <div className="registration-card__top"><span className="registration-card__number">{item.id}</span><span className="status-label">{item.status}</span></div>
      <figure className="registration-card__media"><img src={item.image} alt={item.imageAlt} /><figcaption>{item.category} · DYO Swat</figcaption></figure>
      <span className="registration-card__category">{item.category}</span>
      <h3>{item.title}</h3>
      <p
        ref={descriptionRef}
        id={descriptionId}
        className={`registration-card__description${expanded ? ' is-expanded' : ''}`}
      >
        {item.description}
      </p>
      {canExpand && (
        <button
          className="registration-card__more"
          type="button"
          aria-expanded={expanded}
          aria-controls={descriptionId}
          aria-label={`${expanded ? 'Hide' : 'Show'} full description for ${item.title}`}
          onClick={() => setExpanded((current) => !current)}
        >
          {expanded ? 'Less' : 'More'}
        </button>
      )}
      <dl className="registration-card__facts">
        {item.facts.map(([term, detail]) => <div key={term}><dt>{term}</dt><dd>{detail}</dd></div>)}
      </dl>
      <div className="registration-card__footer"><span>{item.caption}</span><Link className="registration-card__cta" to={item.to}>{item.action} <ArrowRight className="ui-icon" aria-hidden="true" /></Link></div>
    </article>
  )
}

function registrationFromApi(item: PublicOpportunity, index: number): Registration {
  const deadline = item.applicationDeadline
    ? new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(item.applicationDeadline))
    : 'Contact DYO'
  const category = item.category.toLowerCase()
  const title = item.title.toLowerCase()
  const image = title.includes('talent registry')
    ? '/assets/images/programs/youth-talent-registry.jpg'
    : title.includes('digital') || category.includes('digital')
      ? '/assets/images/programs/youth-next-gen-digital-hub.jpg'
      : registrations[index % registrations.length]?.image ?? '/assets/images/gallery/dyo-activity-02.jpg'
  const imageAlt = title.includes('talent registry')
    ? 'Young men from Swat presenting talents in art, music, sport, writing and content creation'
    : title.includes('digital') || category.includes('digital')
      ? 'Young men learning practical digital skills with a trainer in Swat'
      : `DYO Swat activity for ${item.title}`
  return {
    id: String(index + 1).padStart(2, '0'), tone: category.includes('talent') ? 'talent' : 'digital',
    status: item.status === 'open' ? 'Open' : item.status, category: item.category, title: item.title,
    image, imageAlt, description: item.summary || item.description,
    facts: [['Age', item.minimumAge || item.maximumAge ? `${item.minimumAge ?? 'Any'} to ${item.maximumAge ?? 'Any'}` : 'See eligibility'], ['Location', item.location || 'District Swat'], ['Gender', item.genderRequirement === 'any' ? 'All' : item.genderRequirement], ['Deadline', deadline]],
    caption: item.organizer || 'District Youth Office Swat', action: category.includes('talent') ? 'Register' : 'Apply',
    to: category.includes('talent') ? '/register' : `/opportunities/${item.slug}`,
  }
}

export default function HomePage() {
  const opportunityRequest = usePublicContent<PublicPage<PublicOpportunity> | null>('/api/public/opportunities?pageSize=3&status=open', null)
  const eventRequest = usePublicContent<PublicPage<PublicEvent> | null>('/api/public/events?pageSize=3&timing=all', null)
  const galleryRequest = usePublicContent<PublicPage<PublicGalleryAlbum> | null>('/api/public/galleries?pageSize=4', null)
  const registrationItems = opportunityRequest.data?.items.length
    ? opportunityRequest.data.items.map(registrationFromApi)
    : registrations
  const eventItems = eventRequest.data?.items.length ? eventRequest.data.items : null
  const galleryItems = galleryRequest.data?.items.flatMap((album) => album.items).slice(0, 4) ?? []

  return (
    <>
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
              <img src="/assets/images/programs/digital-skills-in-practice.jpg" alt="Young men learning practical computer and AI skills with a trainer in Swat" />
              <figcaption>Skills session · DYO Swat</figcaption>
            </figure>
            <p className="featured-opportunity__summary">A real session from the district, alongside the training and digital skill pathways currently open to young people.</p>
          </div>
          <Link className="text-link text-link--with-icon" to="/opportunities">Check current registrations <ArrowRight className="ui-icon" aria-hidden="true" /></Link>
        </aside>

        <HeroLeadersCarousel />
      </section>

      <section className="content-shell" aria-labelledby="open-title">
        <div className="content-shell__header">
          <div><p className="eyebrow">Open registrations</p><h2 id="open-title">Available now</h2></div>
          <ButtonLink to="/opportunities">Browse all opportunities</ButtonLink>
        </div>
        <div className="prototype-note"><strong>Official DYO information</strong><span>Confirm current availability and deadlines before applying.</span></div>
        <div className="registration-grid">{registrationItems.map((item) => <RegistrationCard key={item.id} item={item} />)}</div>
      </section>

      <section className="updates-section page-section" id="events" aria-labelledby="updates-title">
        <div className="section-heading section-heading--split">
          <div><p className="eyebrow">Current activity</p><h2 id="updates-title">What is happening now.</h2></div>
          <p>Official DYO announcements and recently documented public activity.</p>
        </div>
        <div className="home-event-grid">
          {(eventItems ?? homeEvents).map((event) => (
            <article className="home-event-card" key={event.title}>
              <Link className="home-event-card__media" to="/events"><img src={'cover' in event && event.cover?.url ? event.cover.url : `/assets/images/gallery/${'image' in event ? event.image : 'dyo-activity-04.jpg'}`} alt={'cover' in event ? event.cover?.altText || event.title : 'DYO Swat youth activity'} /><span className="event-state">{'state' in event ? event.state : new Date(event.startsAt).getTime() >= Date.now() ? 'Upcoming' : 'Completed'}</span></Link>
              <div className="home-event-card__body"><p className="home-event-card__date">{'date' in event ? event.date : new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(event.startsAt))}</p><h3>{event.title}</h3><p>{'text' in event ? event.text : event.summary}</p><Link to="/events">Activity details <span aria-hidden="true">→</span></Link></div>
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
          <div className="home-gallery-grid">{galleryItems.length > 0
            ? galleryItems.map((asset) => <Link to="/gallery" key={asset.id}><img src={asset.url} alt={asset.altText} /></Link>)
            : ['01', '02', '04', '05'].map((number) => <Link to="/gallery" key={number}><img src={`/assets/images/gallery/dyo-activity-${number}.jpg`} alt="DYO Swat field activity" /></Link>)}</div>
        </div>
      </section>
    </>
  )
}
