import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import './EventMediaCarousel.css'

export interface EventCarouselImage {
  url: string
  alt: string
}

interface EventMediaCarouselProps {
  images: EventCarouselImage[]
  className?: string
  linkTo?: string
  badge?: string
}

export default function EventMediaCarousel({ images, className = '', linkTo, badge }: EventMediaCarouselProps) {
  const usable = images.filter(image => Boolean(image.url)).slice(0, 5)
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (usable.length < 2 || paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => setActive(current => (current + 1) % usable.length), 3000)
    return () => window.clearInterval(timer)
  }, [paused, usable.length])

  useEffect(() => setActive(current => Math.min(current, Math.max(0, usable.length - 1))), [usable.length])

  if (!usable.length) return null

  const move = (direction: -1 | 1) => setActive(current => (current + direction + usable.length) % usable.length)

  const image = <img src={usable[active].url} alt={usable[active].alt} loading="lazy" />

  return (
    <div
      className={`event-media-carousel ${className}`.trim()}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {linkTo ? <Link to={linkTo}>{image}</Link> : image}
      {badge && <span className="event-media-carousel__badge">{badge}</span>}
      {usable.length > 1 && (
        <>
        <button className="event-media-carousel__arrow event-media-carousel__arrow--previous" type="button" aria-label="Previous photo" onClick={() => move(-1)}><ChevronLeft aria-hidden="true" /></button>
        <button className="event-media-carousel__arrow event-media-carousel__arrow--next" type="button" aria-label="Next photo" onClick={() => move(1)}><ChevronRight aria-hidden="true" /></button>
        <div className="event-media-carousel__dots" aria-label="Activity photos">
          {usable.map((item, index) => (
            <button
              key={`${item.url}-${index}`}
              type="button"
              aria-label={`Show photo ${index + 1} of ${usable.length}`}
              aria-current={index === active ? 'true' : undefined}
              onClick={() => setActive(index)}
            />
          ))}
        </div>
        </>
      )}
    </div>
  )
}
