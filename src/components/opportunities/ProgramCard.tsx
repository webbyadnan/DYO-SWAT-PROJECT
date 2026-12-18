import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Program } from '../../data/programsData'
import { YNDSEDP_PROGRAM_SLUG } from '../../../shared/yndsedp'
import { useYndsedpModal } from './YndsedpModalProvider'
import './ProgramCard.css'

interface ProgramCardProps {
  program: Program
}

export default function ProgramCard({ program }: ProgramCardProps) {
  const { openDetail } = useYndsedpModal()
  const isYndsedp = program.id === YNDSEDP_PROGRAM_SLUG
  const action = (
    <>
      View details <ArrowRight className="ui-icon" aria-hidden="true" />
    </>
  )

  return (
    <article className="prog-tile">
      <div className="prog-tile__top">
        <span className="prog-tile__number">{program.number}</span>
        <span className="prog-tile__glyph" aria-hidden="true">
          <ArrowUpRight />
        </span>
      </div>
      <h2>{program.title}</h2>
      <p>{program.summary}</p>
      <div className="prog-tile__footer">
        <span className="prog-tile__eyebrow">Program area</span>
        {isYndsedp ? (
          <button type="button" onClick={openDetail} className="prog-tile__action" aria-haspopup="dialog">
            {action}
          </button>
        ) : (
          <Link to={`/programs/${program.id}`} className="prog-tile__action">
            {action}
          </Link>
        )}
      </div>
    </article>
  )
}
