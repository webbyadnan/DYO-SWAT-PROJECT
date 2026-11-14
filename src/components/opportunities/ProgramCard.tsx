import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Program } from '../../data/programsData'
import './ProgramCard.css'

interface ProgramCardProps {
  program: Program
}

export default function ProgramCard({ program }: ProgramCardProps) {
  return (
    <article className="program-card program-card--readable">
      <span className="program-card__number">{program.number}</span>
      <h2>{program.title}</h2>
      <p>{program.summary}</p>
      <Link to={`/programs/${program.id}`}>
        <span>Program details</span>
        <ArrowRight className="ui-icon" aria-hidden="true" />
      </Link>
    </article>
  )
}
