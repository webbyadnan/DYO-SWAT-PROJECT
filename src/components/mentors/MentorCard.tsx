import { ArrowRight } from 'lucide-react'
import type { Mentor } from '../../data/mentorsData'
import './MentorCard.css'

interface MentorCardProps {
  mentor: Mentor
  onBook: () => void
}

export default function MentorCard({ mentor, onBook }: MentorCardProps) {
  const toneClass = mentor.tone === 'default' ? '' : ` mentor-avatar--${mentor.tone}`

  return (
    <article className="mentor-profile-card mentor-card">
      <div className="mentor-profile-card__head">
        <span className={`mentor-avatar${toneClass}`}>{mentor.initials}</span>
        <div>
          <span className="demo-badge">{mentor.isDemo === false ? 'Verified mentor' : 'Demo profile'}</span>
          <h3>{mentor.name}</h3>
          <p>{mentor.role}</p>
        </div>
      </div>
      <p>{mentor.summary}</p>
      <dl>
        <div>
          <dt>Format</dt>
          <dd>{mentor.format}</dd>
        </div>
        <div>
          <dt>Available</dt>
          <dd>{mentor.availability}</dd>
        </div>
        <div>
          <dt>Session</dt>
          <dd>{mentor.session}</dd>
        </div>
      </dl>
      <button className="button button--dark mentor-card__action" type="button" onClick={onBook}>
        Book appointment
        <ArrowRight className="ui-icon" aria-hidden="true" />
      </button>
    </article>
  )
}
