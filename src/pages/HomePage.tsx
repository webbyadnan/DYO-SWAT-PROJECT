import { useEffect, useMemo, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import ButtonLink from '../components/ui/ButtonLink'
import HeroLeadersCarousel from '../components/home/HeroLeadersCarousel'
import YndsedpRegistrationCard from '../components/home/YndsedpRegistrationCard'
import { homeEvents, registrations, type Registration } from '../data/homeData'
import type { PublicEvent, PublicGalleryAlbum, PublicHomepageSettings, PublicOpportunity } from '../../shared/publicContent'
import type { PublicPage } from '../lib/publicContentAdapters'
import { usePublicContent } from '../lib/publicApi'
import { YNDSEDP_PROGRAM_SLUG } from '../../shared/yndsedp'
import './HomePage.css'

interface RegistrationCardProps {
  item: Registration
}

const homepageDefaults: PublicHomepageSettings = {
  heroEyebrow: 'A public platform for young Swat',
  heroTitleLineOne: 'Move your idea',
  heroTitleLineTwo: 'forward.',
  intro: 'Discover training, career support, events and community programs organized around what you want to do next.',
  primaryActionLabel: 'Explore opportunities',
  primaryActionUrl: '/opportunities',
  secondaryActionLabel: 'Visit Jawan Markaz',
  secondaryActionUrl: '/jawan-markaz',
  tertiaryActionLabel: 'About DYO Swat',
  tertiaryActionUrl: '/about',
  tickerItems: ['Career guidance', 'IT training', 'Entrepreneurship', 'Creative programs', 'Volunteer action'],
  featuredEyebrow: 'From the field',
  featuredTitle: 'Digital skills, in practice.',
  featuredSummary: 'A real session from the district, alongside the training and digital skill pathways currently open to young people.',
  featuredActionLabel: 'Check current registrations',
  featuredActionUrl: '/opportunities',
  featuredImage: null,
  storyEyebrow: 'Youth in action',
  storyTitle: 'Swat’s young people are learning, leading and building.',
  storySummary: 'Every registration should lead somewhere meaningful: a skill practised, an idea tested, a voice heard or a young person connected to the right support.',
  storyImage: null,
  storyPrimaryActionLabel: 'Meet talented youth',
  storyPrimaryActionUrl: '/talented-youth',
  storySecondaryActionLabel: 'Explore emerging youth',
  storySecondaryActionUrl: '/emerging-youth',
  registrationOpportunityIds: [],
  leaders: [],
}

const fallbackLeaderImages = [
  'https://ik.imagekit.io/DYOSWAT/dyo-swat/home/hero-leaders/dc-swat-adnan-ibrar.png',
  'https://ik.imagekit.io/DYOSWAT/dyo-swat/home/hero-leaders/dyo-swat-haider-ali.png',
  'https://ik.imagekit.io/DYOSWAT/dyo-swat/home/hero-leaders/dyo-director-dr-noman.png',
]

function useImagesReady(urls: string[]) {
  const key = useMemo(() => [...new Set(urls.filter(Boolean))].join('|'), [urls])
  const [readyKey, setReadyKey] = useState('')

  useEffect(() => {
    let active = true
    const sources = key ? key.split('|') : []

    if (!sources.length) {
      setReadyKey(key)
      return () => { active = false }
    }

    void Promise.all(sources.map((source) => new Promise<void>((resolve) => {
      const image = new Image()
      const timeout = window.setTimeout(resolve, 8000)
      const finish = () => { window.clearTimeout(timeout); resolve() }
      image.onload = finish
      image.onerror = finish
      image.src = source
      if (image.complete) finish()
    }))).then(() => {
      if (active) setReadyKey(key)
    })

    return () => { active = false }
  }, [key])

  return readyKey === key
}

function HomePageLoading() {
  return (
    <div className="home-content-loading" aria-busy="true" aria-label="Loading the latest DYO Swat homepage">
      <section className="home-content-loading__hero">
        <span className="home-content-loading__line home-content-loading__line--short" />
        <span className="home-content-loading__line home-content-loading__line--title" />
        <span className="home-content-loading__line" />
        <span className="home-content-loading__line home-content-loading__line--medium" />
      </section>
      <section className="content-shell home-content-loading__cards">
        <span /><span /><span />
      </section>
      <span className="sr-only" role="status">Loading the latest published content…</span>
    </div>
  )
}

function RegistrationCard({ item }: RegistrationCardProps) {
  return (
    <article className={`reg-row reg-row--${item.tone}`}>
      <figure className="reg-row__media">
        <img src={item.image} alt={item.imageAlt} loading="eager" />
        <span className="reg-row__number">{item.id}</span>
        <span className="status-label reg-row__status">{item.status}</span>
      </figure>
      <div className="reg-row__body">
        <span className="reg-row__category">{item.category}</span>
        <h3>{item.title}</h3>
        <p className="reg-row__description">{item.description}</p>
        <dl className="reg-row__facts">
          {item.facts.map(([term, detail]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{detail}</dd>
            </div>
          ))}
        </dl>
        <div className="reg-row__footer">
          <span className="reg-row__caption">{item.caption}</span>
          <Link className="reg-row__cta" to={item.to}>
            {item.action} <ArrowRight className="ui-icon" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  )
}

function registrationFromApi(item: PublicOpportunity, index: number): Registration {
  const deadline = item.applicationDeadline
    ? new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(item.applicationDeadline))
    : 'Contact DYO'
  const category = item.category.toLowerCase()
  const title = item.title.toLowerCase()
  const isYndsedp = item.slug === YNDSEDP_PROGRAM_SLUG
  const image = item.cover?.url || (isYndsedp
    ? '/assets/images/programs/digital-skills-in-practice.jpg'
    : title.includes('talent registry')
      ? '/assets/images/programs/youth-talent-registry.jpg'
      : title.includes('digital') || category.includes('digital')
        ? '/assets/images/programs/digital-skills-in-practice.jpg'
        : registrations[index % registrations.length]?.image ?? '/assets/images/gallery/dyo-activity-02.jpg')
  const imageAlt = item.cover?.altText || (isYndsedp
    ? 'Young people learning practical digital skills with a trainer in Swat'
    : title.includes('talent registry')
      ? 'Young men from Swat presenting talents in art, music, sport, writing and content creation'
      : title.includes('digital') || category.includes('digital')
        ? 'Young men learning practical digital skills with a trainer in Swat'
        : `DYO Swat activity for ${item.title}`)
  return {
    id: String(index + 1).padStart(2, '0'), tone: isYndsedp ? 'digital' : category.includes('talent') ? 'talent' : 'digital',
    kind: isYndsedp ? 'yndsedp' : undefined,
    programSlug: isYndsedp ? YNDSEDP_PROGRAM_SLUG : undefined,
    status: item.status === 'open' ? 'Open' : item.status, category: item.category, title: item.title,
    image, imageAlt, description: item.summary || item.description,
    facts: [['Age', item.minimumAge || item.maximumAge ? `${item.minimumAge ?? 'Any'} to ${item.maximumAge ?? 'Any'}` : 'See eligibility'], ['Location', item.location || 'District Swat'], ['Gender', item.genderRequirement === 'any' ? 'All' : item.genderRequirement], ['Deadline', deadline]],
    caption: item.organizer || 'District Youth Office Swat', action: category.includes('talent') ? 'Register' : 'Apply',
    to: isYndsedp
      ? `/opportunities?program=${YNDSEDP_PROGRAM_SLUG}`
      : category.includes('talent')
        ? '/register'
        : `/apply?opportunity=${encodeURIComponent(item.slug)}`,
  }
}

export default function HomePage() {
  const homepageRequest = usePublicContent<PublicHomepageSettings | null>('/api/public/homepage', null)
  const opportunityRequest = usePublicContent<PublicPage<PublicOpportunity> | null>('/api/public/opportunities?pageSize=100&status=open', null)
  const eventRequest = usePublicContent<PublicPage<PublicEvent> | null>('/api/public/events?pageSize=3&timing=all', null)
  const galleryRequest = usePublicContent<PublicPage<PublicGalleryAlbum> | null>('/api/public/galleries?pageSize=4', null)
  const initialContentLoading = [homepageRequest, opportunityRequest, eventRequest, galleryRequest]
    .some((request) => request.isLoading && !request.isLive)
  const homepageSource = homepageRequest.data ?? homepageDefaults
  const homepage = Object.fromEntries(Object.entries(homepageDefaults).map(([key, value]) => [
    key,
    homepageSource[key as keyof PublicHomepageSettings] || value,
  ])) as unknown as PublicHomepageSettings
  const openOpportunities = opportunityRequest.data?.items ?? []
  const selectedOpportunities = homepage.registrationOpportunityIds
    .map((id) => openOpportunities.find((item) => item.id === id))
    .filter((item): item is PublicOpportunity => Boolean(item))
  const remainingOpportunities = openOpportunities.filter((item) => !selectedOpportunities.some((selected) => selected.id === item.id))
  const orderedOpportunities = [...selectedOpportunities, ...remainingOpportunities].slice(0, 3)
  const registrationItems = orderedOpportunities.length
    ? orderedOpportunities.map(registrationFromApi)
    : registrations
  const eventItems = eventRequest.data?.items.length ? eventRequest.data.items : null
  const galleryItems = galleryRequest.data?.items.flatMap((album) => album.items).slice(0, 4) ?? []
  const criticalImageUrls = useMemo(() => [
    homepage.featuredImage?.url || '/assets/images/programs/digital-skills-in-practice.jpg',
    ...(homepage.leaders.length
      ? homepage.leaders.map((leader, index) => leader.portrait?.url || fallbackLeaderImages[index] || fallbackLeaderImages[0])
      : fallbackLeaderImages),
    ...registrationItems.map((item) => item.image),
  ], [homepage.featuredImage?.url, homepage.leaders, registrationItems])
  const criticalImagesReady = useImagesReady(criticalImageUrls)

  if (initialContentLoading || !criticalImagesReady) return <HomePageLoading />

  return (
    <>
      <section className="hero">
        <div className="hero__copy">
          <p className="eyebrow">{homepage.heroEyebrow}</p>
          <h1 id="hero-title"><span className="hero-title__line">{homepage.heroTitleLineOne}</span> <span className="hero-title__line">{homepage.heroTitleLineTwo}</span></h1>
          <p className="hero__lead">{homepage.intro}</p>
          <div className="hero__actions">
            <ButtonLink to={homepage.primaryActionUrl}>{homepage.primaryActionLabel}</ButtonLink>
            <ButtonLink to={homepage.secondaryActionUrl} variant="lime">{homepage.secondaryActionLabel}</ButtonLink>
            <ButtonLink to={homepage.tertiaryActionUrl}>{homepage.tertiaryActionLabel}</ButtonLink>
          </div>
        </div>

        <div className="service-ticker" aria-label="Available service categories">
          {homepage.tickerItems.map((item) => <span key={item}>{item}</span>)}
        </div>

        <aside className="featured-opportunity" aria-labelledby="featured-title">
          <div>
            <p className="eyebrow">{homepage.featuredEyebrow}</p>
            <h2 id="featured-title">{homepage.featuredTitle}</h2>
            <figure className="featured-opportunity__media">
              <img src={homepage.featuredImage?.url || '/assets/images/programs/digital-skills-in-practice.jpg'} alt={homepage.featuredImage?.altText || 'Young men learning practical computer and AI skills with a trainer in Swat'} style={homepage.featuredImage?.objectPosition ? { objectPosition: homepage.featuredImage.objectPosition } : undefined} />
              <figcaption>Skills session · DYO Swat</figcaption>
            </figure>
            <p className="featured-opportunity__summary">{homepage.featuredSummary}</p>
          </div>
          <Link className="text-link text-link--with-icon" to={homepage.featuredActionUrl}>{homepage.featuredActionLabel} <ArrowRight className="ui-icon" aria-hidden="true" /></Link>
        </aside>

        <HeroLeadersCarousel leaders={homepage.leaders} />
      </section>

      <section className="content-shell" aria-labelledby="open-title">
        <div className="content-shell__header">
          <div><p className="eyebrow">Open registrations</p><h2 id="open-title">Available now</h2></div>
          <ButtonLink to="/opportunities">Browse all opportunities</ButtonLink>
        </div>
        <div className="prototype-note"><strong>Official DYO information</strong><span>Confirm current availability and deadlines before applying.</span></div>
        <div className="registration-grid registration-grid--rows">{registrationItems.map((item) => (
          item.kind === 'yndsedp'
            ? <YndsedpRegistrationCard key={item.id} item={item} />
            : <RegistrationCard key={item.id} item={item} />
        ))}</div>
      </section>

      <section className="updates-section page-section" id="events" aria-labelledby="updates-title">
        <div className="section-heading section-heading--split">
          <div><p className="eyebrow">Current activity</p><h2 id="updates-title">What is happening now.</h2></div>
          <p>Official DYO announcements and recently documented public activity.</p>
        </div>
        <div className="home-event-grid">
          {(eventItems ?? homeEvents).map((event) => {
            const state = 'state' in event ? event.state : event.startsAt && new Date(event.startsAt).getTime() >= Date.now() ? 'Upcoming' : 'Completed'
            const target = 'slug' in event && event.slug ? `/events/${event.slug}` : state.toLowerCase() === 'upcoming' ? '/events#upcoming-events' : '/events#recent-activity'
            return (
              <article className="home-event-card" key={event.title}>
                <Link className="home-event-card__media" to={target}><img src={'cover' in event && event.cover?.url ? event.cover.url : `/assets/images/gallery/${'image' in event ? event.image : 'dyo-activity-04.jpg'}`} alt={'cover' in event ? event.cover?.altText || event.title : 'DYO Swat youth activity'} /><span className="event-state">{state}</span></Link>
                <div className="home-event-card__body"><p className="home-event-card__date">{'date' in event ? event.date : event.startsAt ? new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(event.startsAt)) : 'Date to be announced'}</p><h3>{event.title}</h3><p>{'text' in event ? event.text : event.summary}</p><ButtonLink to={target}>Show more</ButtonLink></div>
              </article>
            )
          })}
        </div>
        <div className="home-events__footer"><ButtonLink to="/events">View all events</ButtonLink></div>
      </section>

      <section className="content-shell content-shell--soft home-visual-story" aria-labelledby="story-title">
        <div className="home-story-card">
          <figure><img src={homepage.storyImage?.url || '/assets/images/gallery/dyo-activity-06.jpg'} alt={homepage.storyImage?.altText || 'Young people gathered during an official DYO Swat activity'} style={homepage.storyImage?.objectPosition ? { objectPosition: homepage.storyImage.objectPosition } : undefined} /></figure>
          <div className="home-story-card__copy"><p className="eyebrow">{homepage.storyEyebrow}</p><h2 id="story-title">{homepage.storyTitle}</h2><p>{homepage.storySummary}</p><div className="home-story-card__links"><ButtonLink to={homepage.storyPrimaryActionUrl}>{homepage.storyPrimaryActionLabel}</ButtonLink><Link className="text-link text-link--with-icon" to={homepage.storySecondaryActionUrl}>{homepage.storySecondaryActionLabel} <ArrowRight className="ui-icon" aria-hidden="true" /></Link></div></div>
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
