import { useState } from 'react'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Program } from '../../data/programsData'
import { YNDSEDP_PROGRAM_SLUG } from '../../../shared/yndsedp'
import ProgramDetailApplyModal from './ProgramDetailApplyModal'
import './ProgramCard.css'

interface ProgramCardProps {
  program: Program
}

export default function ProgramCard({ program }: ProgramCardProps) {
  const [modalOpen, setModalOpen] = useState(false)
  const isYndsedp = program.id === YNDSEDP_PROGRAM_SLUG
  const action = (
    <>
      View details <ArrowRight className="ui-icon" aria-hidden="true" />
    </>
  )

  return (
    <>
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
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="prog-tile__action"
            >
              {action}
            </button>
          ) : (
            <Link to={`/programs/${program.id}`} className="prog-tile__action">
              {action}
            </Link>
          )}
        </div>
      </article>
      {isYndsedp ? (
        <ProgramDetailApplyModal
          program={program}
          open={modalOpen}
          onClose={() => setModalOpen(false)}
        />
      ) : null}
    </>
  )
}
