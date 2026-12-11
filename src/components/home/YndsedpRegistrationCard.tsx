import { useState } from 'react'
import { ArrowRight, Clock, Wallet } from 'lucide-react'
import {
  DEFAULT_YNDSEDP_CONTENT,
  YNDSEDP_PROGRAM_SLUG,
  type YndsedpProgramContent,
} from '../../../shared/yndsedp'
import type { Registration } from '../../data/homeData'
import { yndsedpProgram } from '../../data/yndsedpProgram'
import { useYndsedpConfig } from '../../lib/yndsedpPublic'
import ProgramDetailApplyModal from '../opportunities/ProgramDetailApplyModal'

interface YndsedpRegistrationCardProps {
  item: Registration
}

function eligibilityText(content: YndsedpProgramContent): string {
  const lines = Array.from(
    new Set(
      content.courses
        .map((course) => course.eligibility.trim())
        .filter((line) => line.length > 0),
    ),
  )
  return lines.length ? lines.join(' · ') : 'Youth & entrepreneurs of District Swat'
}

/** Homepage "Available now" row for YNDSEDP. Uses the admin-managed program
 *  config so the Apply action appears only while admissions are open. */
export default function YndsedpRegistrationCard({ item }: YndsedpRegistrationCardProps) {
  const { config, loading } = useYndsedpConfig(YNDSEDP_PROGRAM_SLUG)
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<'detail' | 'apply'>('detail')

  const content = config?.content ?? DEFAULT_YNDSEDP_CONTENT
  const applicationsOpen = config?.formStatus === 'open'
  const description = content.description || content.subtitle
  const location = content.location || 'Near Grassy Ground, DYO Office, Swat'
  const organizer = content.organizer || 'District Administration & District Youth Affairs Swat'
  const statusLabel = loading
    ? 'Checking admissions'
    : applicationsOpen
      ? 'Admissions open'
      : 'Admissions closed'
  const statusClass = applicationsOpen
    ? 'status-label'
    : 'status-label status-label--closed'

  function openModal(nextMode: 'detail' | 'apply') {
    setMode(nextMode)
    setOpen(true)
  }

  return (
    <>
      <article className={`reg-row reg-row--${item.tone} reg-row--ynd`}>
        <figure className="reg-row__media">
          <img src={item.image} alt={item.imageAlt} loading="eager" />
          <span className="reg-row__number">{item.id}</span>
          <span className={`${statusClass} reg-row__status`}>{statusLabel}</span>
        </figure>
        <div className="reg-row__body">
          <span className="reg-row__category">{item.category}</span>
          <h3>{content.title}</h3>
          <p className="reg-row__description">{description}</p>
          <dl className="reg-row__facts">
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
          <p className="reg-row__chips">
            <span>
              <Clock aria-hidden="true" /> {content.duration || 'One month'}
            </span>
            <span>
              <Wallet aria-hidden="true" /> {content.fee || 'Free'}
            </span>
          </p>
          <div className="reg-row__footer">
            <span className="reg-row__caption">{item.caption}</span>
            <div className="reg-row__actions">
              <button
                type="button"
                className="reg-row__ghost"
                onClick={() => openModal('detail')}
                aria-haspopup="dialog"
              >
                Details
              </button>
              {applicationsOpen ? (
                <button
                  type="button"
                  className="reg-row__cta"
                  onClick={() => openModal('apply')}
                  aria-haspopup="dialog"
                >
                  Apply <ArrowRight className="ui-icon" aria-hidden="true" />
                </button>
              ) : null}
            </div>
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
