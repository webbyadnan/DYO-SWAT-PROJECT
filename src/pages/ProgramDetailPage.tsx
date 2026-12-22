import { Link, useParams } from 'react-router-dom'
import ButtonLink from '../components/ui/ButtonLink'
import { programs } from '../data/programsData'
import type { PublicProgram } from '../../shared/publicContent'
import PublicDataState from '../components/content/PublicDataState'
import PublicRouteSkeleton from '../components/layout/PublicRouteSkeleton'
import { programFromApi } from '../lib/publicContentAdapters'
import { usePublicContent } from '../lib/publicApi'

export default function ProgramDetailPage() {
  const { programId } = useParams<{ programId: string }>()
  const request = usePublicContent<PublicProgram | null>(
    programId ? `/api/public/programs/${encodeURIComponent(programId)}` : '/api/public/programs/invalid',
    null,
  )
  const program = request.data
    ? programFromApi(request.data, 0)
    : programs.find((item) => item.id === programId)

  if (request.isLoading) return <PublicRouteSkeleton />

  if (!program) {
    return (
      <>
        <section className="inner-hero">
          <div>
            <p className="eyebrow">Programs</p>
            <h1>Program not found</h1>
            <p className="inner-hero__lead">
              This program may have moved or the link may be incorrect.
            </p>
          </div>
        </section>
        <section className="content-shell">
          <ButtonLink to="/opportunities" variant="dark">
            Back to opportunities
          </ButtonLink>
        </section>
      </>
    )
  }

  const { detail } = program

  if (!detail) {
    return (
      <>
        <section className="inner-hero">
          <p className="eyebrow">Program area</p>
          <h1>{program.title}</h1>
          <p className="inner-hero__lead">{program.summary}</p>
        </section>
        <section className="content-shell">
          <div className="prototype-note">
            <strong>Program area record</strong>
            <span>
              Batch dates, trainers and venue details will be added by DYO administrators.
            </span>
          </div>
          <div className="detail-content">
            <section>
              <h2>Program overview</h2>
              <p>{program.summary}</p>
            </section>
            <section>
              <h2>Active batches</h2>
              <p>Open batches appear in the opportunities directory.</p>
              <ButtonLink to="/opportunities" variant="dark">
                View active batches
              </ButtonLink>
            </section>
          </div>
        </section>
      </>
    )
  }

  return (
    <>
      <section className="inner-hero">
        <p className="eyebrow">{detail.eyebrow}</p>
        <h1>{detail.title}</h1>
        <p className="inner-hero__lead">{detail.lead}</p>
      </section>

      <section className="content-shell detail-layout">
        <div className="detail-content">
          <PublicDataState error={request.error} isLoading={request.isLoading} />
          <section>
            <h2>Program objectives</h2>
            <p>{detail.objectives}</p>
          </section>

          <section>
            <h2>Program components</h2>
            <ul>
              {detail.components.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section>
            <h2>Batch history</h2>
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Batch</th>
                    <th>Period</th>
                    <th>Trainer</th>
                    <th>Venue</th>
                    <th>Completion report</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.batches.map((batch) => (
                    <tr key={batch.batch}>
                      <td>{batch.batch}</td>
                      <td>{batch.period}</td>
                      <td>{batch.trainer}</td>
                      <td>{batch.venue}</td>
                      <td>
                        {batch.reportTo ? (
                          <Link to={batch.reportTo}>{batch.reportLabel}</Link>
                        ) : (
                          batch.reportLabel
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2>Partners and trainers</h2>
            <p>{detail.partnersText}</p>
          </section>
        </div>

        <aside className="detail-sidebar">
          {detail.sidebarFacts.map((fact) => (
            <div className="detail-sidebar__section" key={fact.label}>
              <span>{fact.label}</span>
              <strong>{fact.value}</strong>
            </div>
          ))}
          <div className="detail-sidebar__section">
            <ButtonLink to={detail.action.to} variant="dark">
              {detail.action.label}
            </ButtonLink>
          </div>
        </aside>
      </section>
    </>
  )
}
