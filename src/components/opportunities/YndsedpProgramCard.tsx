import { useState } from 'react'
import { ArrowRight, Clock, Users, Wallet } from 'lucide-react'
import {
  DEFAULT_YNDSEDP_CONTENT,
  YNDSEDP_PROGRAM_SLUG,
  type YndsedpProgramContent,
} from '../../../shared/yndsedp'
import { yndsedpProgram } from '../../data/yndsedpProgram'
import { useYndsedpConfig } from '../../lib/yndsedpPublic'
import ProgramDetailApplyModal from './ProgramDetailApplyModal'
import './YndsedpProgramCard.css'

interface YndsedpProgramCardProps {
  /** Opens the detail modal immediately, used by the legacy slug redirect. */
  defaultOpen?: boolean
}

function eligibilityText(content: YndsedpProgramContent): string {
  const lines = Array.from(
    new Set(
      content.courses
        .map((course) => course.eligibility.trim())
        .filter((line) => line.length > 0),
    ),
  )
  return lines.length
    ? lines.join(' · ')
    : 'Youth and entrepreneurs of District Swat (male & female)'
}

export default function YndsedpProgramCard({ defaultOpen = false }: YndsedpProgramCardProps) {
  const { config, loading } = useYndsedpConfig(YNDSEDP_PROGRAM_SLUG)
  const [open, setOpen] = useState(defaultOpen)
  const [mode, setMode] = useState<'detail' | 'apply'>('detail')

  const content = config?.content ?? DEFAULT_YNDSEDP_CONTENT
  const formStatus = config?.formStatus
  const applicationsOpen = formStatus === 'open'
  const description = content.description || content.subtitle
  const location = content.location || 'Near Grassy Ground, DYO Office, Swat'
  const organizer = content.organizer || 'District Administration & District Youth Affairs Swat'
  const statusClass = applicationsOpen
    ? 'status-label'
    : 'status-label status-label--closed'
  const statusLabel = loading
    ? 'Checking admissions'
    : applicationsOpen
      ? 'Admissions open'
      : 'Admissions closed'

  function openModal(nextMode: 'detail' | 'apply') {
    setMode(nextMode)
    setOpen(true)
  }

  return (
    <>
      <article className="opp-row opp-row--lime ynd-row">
        <figure className="opp-row__media">
          <img
            src="/assets/images/programs/digital-skills-in-practice.jpg"
            alt="Young people learning practical digital skills with a trainer in Swat"
            loading="lazy"
          />
        </figure>

        <div className="opp-row__body">
          <div className="opp-row__meta">
            <span className="opp-row__category">Courses &amp; training</span>
            <span className={statusClass}>{statusLabel}</span>
          </div>
          <h2>{content.title}</h2>
          <p className="opp-row__description">{description}</p>
          <dl className="opp-row__facts">
            <div>
              <dt>Eligibility</dt>
              <dd>{eligibilityText(content)}</dd>
            </div>
            <div>
              <dt>Gender</dt>
              <dd>Male &amp; Female</dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>{location}</dd>
            </div>
            <div>
              <dt>Organizer</dt>
              <dd>{organizer}</dd>
            </div>
          </dl>
          <p className="opp-row__chips">
            <span>
              <Clock aria-hidden="true" /> {content.duration || 'One month'}
            </span>
            <span>
              <Wallet aria-hidden="true" /> {content.fee || 'Free'}
            </span>
            {applicationsOpen ? (
              <span>
                <Users aria-hidden="true" /> Applications open
              </span>
            ) : null}
          </p>
        </div>

        <div className="opp-row__aside">
          <span className="opp-row__aside-label">Program</span>
          <div className="opp-row__actions">
            <button
              type="button"
              className="button"
              onClick={() => openModal('detail')}
              aria-haspopup="dialog"
            >
              Details <ArrowRight className="ui-icon" aria-hidden="true" />
            </button>
            {applicationsOpen ? (
              <button
                type="button"
                className="button button--dark"
                onClick={() => openModal('apply')}
                aria-haspopup="dialog"
              >
                Apply <ArrowRight className="ui-icon" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      </article>
      <ProgramDetailApplyModal
        program={yndsedpProgram}
        open={open}
        initialMode={mode}
        onClose={() => setOpen(false)}
      />
    </>
  )
}
