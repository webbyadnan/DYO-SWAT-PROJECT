import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import type { Program } from '../../data/programsData'
import ProgramDetailApplyModal from './ProgramDetailApplyModal'
import './ProgramCard.css'

interface ProgramCardProps {
  program: Program
}

export default function ProgramCard({ program }: ProgramCardProps) {
  const [modalOpen, setModalOpen] = useState(false)

  return (
    <>
      <article className="program-card program-card--readable">
        <span className="program-card__number">{program.number}</span>
        <h2>{program.title}</h2>
        <p>{program.summary}</p>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 text-left font-semibold text-emerald-800 hover:underline"
        >
          <span>Program details</span>
          <ArrowRight className="ui-icon" aria-hidden="true" />
        </button>
      </article>
      <ProgramDetailApplyModal
        program={program}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
      />
    </>
  )
}
