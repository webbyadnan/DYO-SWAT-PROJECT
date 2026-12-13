import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Program } from '../../data/programsData'
import './ProgramCard.css'

interface ProgramCardProps {
  program: Program
}

export default function ProgramCard({ program }: ProgramCardProps) {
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
          <Link to={`/programs/${program.id}`} className="prog-tile__action">
            {action}
          </Link>
        </div>
    </article>
  )
}
