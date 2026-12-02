import { useEffect, useState, type CSSProperties } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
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

// Temporary hero copy; replace with approved messages when available.
const leaders: HeroLeader[] = [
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
    id: 'dr-noman',
    name: 'Dr. Noman Mujahid',
    title: 'Director Youth Affairs khyber Pakhtunkhwa',
    message:
      'Our priority is to make youth participation visible, structured and useful for every community in Swat.',
    image:
      'https://ik.imagekit.io/DYOSWAT/dyo-swat/home/hero-leaders/dyo-director-dr-noman.png',
    imageAlt: 'Dr. Noman, Director of the District Youth Affairs Khyber Pakhtunkhwa',
    imagePosition: 'center 68%',
  },
  {
    id: 'haider-ali',
    name: 'Haider Ali',
    title: 'District Youth Office Swat',
    message:
      'Through this platform, young people can find support, share their work and take the next step with confidence.',
    image:
      'https://ik.imagekit.io/DYOSWAT/dyo-swat/home/hero-leaders/dyo-swat-haider-ali.png',
    imageAlt: 'Haider Ali from the District Youth Office Swat',
  },
]

function offsetFor(index: number, active: number, count: number): number {
  let offset = index - active

  if (offset > 1) offset -= count
  if (offset < -1) offset += count

  return offset
}

export default function HeroLeadersCarousel() {
  const [active, setActive] = useState(1)
  const [paused, setPaused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)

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
    }, 5200)

    return () => window.clearInterval(timer)
  }, [paused, reducedMotion])

  const move = (direction: -1 | 1) => {
    setActive((current) => (current + direction + leaders.length) % leaders.length)
  }

  return (
    <section
      className="hero-carousel"
      role="region"
      aria-roledescription="carousel"
      aria-label="Messages from District Youth Office Swat leadership"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false)
      }}
    >
      <div className="hero-carousel__viewport">
        {leaders.map((leader, index) => {
          const isActive = index === active
          const offset = offsetFor(index, active, leaders.length)

          return (
            <article
              className="hero-carousel__card"
              key={leader.id}
              data-active={String(isActive)}
              aria-hidden={!isActive}
              style={{ '--offset': offset } as CSSProperties}
            >
              <div className="hero-carousel__identity">
                <h2>{leader.name}</h2>
                <p className="hero-carousel__title">{leader.title}</p>
              </div>
              <figure className="hero-carousel__media">
                <img
                  src={leader.image}
                  alt={leader.imageAlt}
                  loading="lazy"
                  style={leader.imagePosition ? { objectPosition: leader.imagePosition } : undefined}
                />
              </figure>
              <p className="hero-carousel__message">{leader.message}</p>
            </article>
          )
        })}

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
      </div>

      <div className="hero-carousel__controls">
        <div className="hero-carousel__dots" role="group" aria-label="Choose a message">
          {leaders.map((leader, index) => (
            <button
              className="hero-carousel__dot"
              key={leader.id}
              type="button"
              aria-label={`Show message from ${leader.name}`}
              aria-current={index === active ? 'true' : undefined}
              onClick={() => setActive(index)}
            />
          ))}
        </div>
        <span className="hero-carousel__status" aria-live="polite">
          Showing a message from {leaders[active]?.name}
        </span>
      </div>
    </section>
  )
}
