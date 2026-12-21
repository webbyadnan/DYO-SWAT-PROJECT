import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { PublicHomepageLeader } from '../../../shared/publicContent'
import './HeroLeadersCarousel.css'

interface HeroLeader {
  id: string
  name: string
  title: string
  message: string
  image: string
  imageAlt: string
  imagePosition?: string
}

export type CarouselProfile = HeroLeader

const defaultLabels = {
  eyebrow: 'From the office',
  heading: 'Leadership messages',
  regionLabel: 'Messages from District Youth Office Swat leadership',
  rosterLabel: 'Other leadership messages',
  dotPrefix: 'Show message from',
  statusPrefix: 'Showing a message from',
}

type CarouselLabels = typeof defaultLabels

// Temporary hero copy; replace with approved messages when available.
const fallbackLeaders: HeroLeader[] = [
  {
    id: 'adnan-ibrar',
    name: 'Adnan Ibrar',
    title: 'Deputy Commissioner Swat',
    message:
      'DYO Swat connects young people with practical guidance, training and opportunities across the district.',
    image:
      'https://ik.imagekit.io/DYOSWAT/dyo-swat/home/hero-leaders/dc-swat-adnan-ibrar.png',
    imageAlt: 'Adnan Ibrar, Deputy Commissioner Swat',
  },
  {
    id: 'haider-ali',
    name: 'Mr. Haider Ali',
    title: 'District Youth Officer Swat',
    message:
      'Through this platform, young people can find support, share their work and take the next step with confidence.',
    image:
      'https://ik.imagekit.io/DYOSWAT/dyo-swat/uploads/Haider-Ali.jpeg',
    imageAlt: 'Haider Ali, District Youth Officer Swat',
  },
  {
    id: 'dr-noman',
    name: 'Dr. Noman Mujahid',
    title: 'Director Youth Affairs Khyber Pakhtunkhwa',
    message:
      'Our priority is to make youth participation visible, structured and useful for every community in Swat.',
    image:
      '/assets/images/leaders/kp-director-noman-mujahid.jpg',
    imageAlt: 'Dr. Noman Mujahid, Director Youth Affairs Khyber Pakhtunkhwa',
    imagePosition: 'center 42%',
  },
  {
    id: 'faisal-karim-kundi',
    name: 'Faisal Karim Kundi',
    title: 'Governor Khyber Pakhtunkhwa',
    message:
      'Young people are Khyber Pakhtunkhwa’s greatest asset. Expanding access to skills, entrepreneurship and civic participation will help them compete, contribute and lead.',
    image: '/assets/images/leaders/kp-governor-faisal-karim-kundi.jpg',
    imageAlt: 'Faisal Karim Kundi, Governor Khyber Pakhtunkhwa',
    imagePosition: 'center 35%',
  },
  {
    id: 'sarfaraz-ali',
    name: 'Dr. Sarfaraz Ali',
    title: 'Advisor to the Governor on Sports & Youth Affairs',
    message:
      'Every young person should have equitable access to education, skills, entrepreneurship, innovation and meaningful participation, including youth in remote and underserved districts.',
    image: '/assets/images/leaders/kp-advisor-sarfaraz-ali.jpg',
    imageAlt: 'Dr. Sarfaraz Ali, Advisor to the Governor on Sports and Youth Affairs',
    imagePosition: 'center 42%',
  },
  {
    id: 'muhammad-asif',
    name: 'Muhammad Asif',
    title: 'Secretary Sports & Youth Affairs Khyber Pakhtunkhwa',
    message:
      'Our responsibility is to equip young people with the resources, opportunities and support they need to thrive and help shape a prosperous future.',
    image: '/assets/images/leaders/kp-secretary-muhammad-asif.jpg',
    imageAlt: 'Muhammad Asif, Secretary Sports and Youth Affairs Khyber Pakhtunkhwa',
    imagePosition: 'center 42%',
  },
]

export default function HeroLeadersCarousel({
  leaders: managedLeaders = [],
  profiles,
  labels: labelOverrides,
  className,
}: {
  leaders?: PublicHomepageLeader[]
  profiles?: CarouselProfile[]
  labels?: Partial<CarouselLabels>
  className?: string
}) {
  const labels = { ...defaultLabels, ...labelOverrides }
  const leaders: HeroLeader[] = profiles?.length
    ? profiles
    : managedLeaders.length > 0
      ? managedLeaders.map((leader, index) => ({
          id: leader.id || `managed-leader-${index}`,
          name: leader.name,
          title: leader.title,
          message: leader.message,
          image: leader.portrait?.url || fallbackLeaders[index]?.image || fallbackLeaders[0].image,
          imageAlt: leader.portrait?.altText || `${leader.name}, ${leader.title}`,
          imagePosition: leader.portrait?.objectPosition || fallbackLeaders[index]?.imagePosition,
        }))
      : fallbackLeaders
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const rosterItemRefs = useRef<Record<string, HTMLButtonElement | null>>({})

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(media.matches)

    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (paused || reducedMotion) return

    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % leaders.length)
    }, 10000)

    return () => window.clearInterval(timer)
  }, [leaders.length, paused, reducedMotion])

  useEffect(() => {
    const activeId = leaders[active]?.id
    if (!activeId) return
    rosterItemRefs.current[activeId]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [active, leaders])

  const move = (direction: -1 | 1) => {
    setActive((current) => (current + direction + leaders.length) % leaders.length)
  }
  const activeLeader = leaders[active] ?? leaders[0]
  const otherLeaders = [...leaders.slice(active + 1), ...leaders.slice(0, active)]

  return (
    <section
      className={className ? `hero-carousel ${className}` : 'hero-carousel'}
      role="region"
      aria-roledescription="carousel"
      aria-label={labels.regionLabel}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false)
      }}
    >
      <div className="hero-carousel__heading">
        <span aria-hidden="true" />
        <p>{labels.eyebrow}</p>
        <h2>{labels.heading}</h2>
      </div>
      <div className="hero-carousel__viewport">
        <button
          className="hero-carousel__arrow hero-carousel__arrow--prev"
          type="button"
          aria-label="Previous message"
          onClick={() => move(-1)}
        >
          <ChevronLeft className="ui-icon" aria-hidden="true" />
        </button>
        <button
          className="hero-carousel__arrow hero-carousel__arrow--next"
          type="button"
          aria-label="Next message"
          onClick={() => move(1)}
        >
          <ChevronRight className="ui-icon" aria-hidden="true" />
        </button>

        <article className="hero-carousel__card" key={activeLeader.id} data-profile-id={activeLeader.id}>
          <figure className="hero-carousel__media">
            <img src={activeLeader.image} alt={activeLeader.imageAlt} loading="eager" style={activeLeader.imagePosition ? { objectPosition: activeLeader.imagePosition } : undefined} />
          </figure>
          <div className="hero-carousel__active-copy">
            <div className="hero-carousel__identity">
              <h3>{activeLeader.name}</h3>
              <p className="hero-carousel__title">{activeLeader.title}</p>
            </div>
            <p className="hero-carousel__message">{activeLeader.message}</p>
          </div>
        </article>

        <div className="hero-carousel__roster" aria-label={labels.rosterLabel}>
          {otherLeaders.map((leader) => {
            const index = leaders.findIndex((candidate) => candidate.id === leader.id)
            return (
              <button
                className="hero-carousel__preview"
                type="button"
                key={leader.id}
                ref={(node) => { rosterItemRefs.current[leader.id] = node }}
                onClick={() => setActive(index)}
              >
                <img src={leader.image} alt="" loading="lazy" style={leader.imagePosition ? { objectPosition: leader.imagePosition } : undefined} />
                <span><strong>{leader.name}</strong><small>{leader.title}</small></span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="hero-carousel__controls">
        <div className="hero-carousel__dots" role="group" aria-label="Choose a message">
          {leaders.map((leader, index) => (
            <button
              className="hero-carousel__dot"
              key={leader.id}
              type="button"
              aria-label={`${labels.dotPrefix} ${leader.name}`}
              aria-current={index === active ? 'true' : undefined}
              onClick={() => setActive(index)}
            />
          ))}
        </div>
        <span className="hero-carousel__status" aria-live="polite">
          {labels.statusPrefix} {leaders[active]?.name}
        </span>
      </div>
    </section>
  )
}
