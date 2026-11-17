import { useMemo, useState } from 'react'
import OpportunityCard from '../components/opportunities/OpportunityCard'
import ProgramCard from '../components/opportunities/ProgramCard'
import PublicDataState from '../components/content/PublicDataState'
import {
  opportunities,
  opportunityCategoryOptions,
  opportunityStatusOptions,
  type OpportunityCategory,
  type OpportunityStatus,
} from '../data/opportunitiesData'
import { programs } from '../data/programsData'
import type { PublicOpportunity, PublicProgram } from '../../shared/publicContent'
import type { PublicPage } from '../lib/publicContentAdapters'
import { opportunityFromApi, programFromApi } from '../lib/publicContentAdapters'
import { usePublicContent } from '../lib/publicApi'

export default function OpportunitiesPage() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<OpportunityCategory | 'all'>('all')
  const [status, setStatus] = useState<OpportunityStatus | 'all'>('all')
  const opportunityRequest = usePublicContent<PublicPage<PublicOpportunity> | null>(
    '/api/public/opportunities?pageSize=100',
    null,
  )
  const programRequest = usePublicContent<PublicPage<PublicProgram> | null>(
    '/api/public/programs?pageSize=100',
    null,
  )
  const availableOpportunities = useMemo(
    () => opportunityRequest.data?.items.map(opportunityFromApi) ?? opportunities,
    [opportunityRequest.data],
  )
  const availablePrograms = useMemo(
    () => programRequest.data?.items.map(programFromApi) ?? programs,
    [programRequest.data],
  )

  const filteredOpportunities = useMemo(() => {
    const search = query.trim().toLowerCase()

    return availableOpportunities.filter((opportunity) => {
      const matchesCategory = category === 'all' || opportunity.category === category
      const matchesStatus = status === 'all' || opportunity.status === status
      const searchText = [
        opportunity.title,
        opportunity.description,
        opportunity.categoryLabel,
        opportunity.statusLabel,
        ...opportunity.facts.flatMap((fact) => [fact.label, fact.value]),
      ]
        .join(' ')
        .toLowerCase()
      const matchesSearch = !search || searchText.includes(search)

      return matchesCategory && matchesStatus && matchesSearch
    })
  }, [availableOpportunities, query, category, status])

  return (
    <>
      <section className="inner-hero inner-hero--split">
        <div>
          <p className="eyebrow">Registrations and program areas</p>
          <h1>Opportunities &amp; programs</h1>
          <p className="inner-hero__lead">
            Search current registrations first, then explore the longer DYO program areas behind them.
          </p>
        </div>
        <aside className="inner-hero__aside">
          <strong>No account required</strong>
          <p>
            Check eligibility, apply through a mobile-friendly form and use your reference number to
            track the application.
          </p>
        </aside>
      </section>

      <section className="content-shell">
        <PublicDataState
          error={opportunityRequest.error ?? programRequest.error}
          isLoading={opportunityRequest.isLoading || programRequest.isLoading}
        />
        {!opportunityRequest.isLive ? (
          <div className="prototype-note">
            <strong>First-print prototype</strong>
            <span>
              The beautician course below is taken from the official DYO Swat Facebook announcement.
              Other pathway cards show how future admin-managed listings will appear.
            </span>
          </div>
        ) : null}

        <div className="directory-toolbar" aria-label="Opportunity filters">
          <label className="field-label">
            <span>Search opportunities</span>
            <input
              className="field-control"
              type="search"
              placeholder="Search by title, organizer or location"
              style={{ fontSize: '1rem' }}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <label className="field-label">
            <span>Category</span>
            <select
              className="field-select"
              style={{ fontSize: '1rem' }}
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as OpportunityCategory | 'all')
              }
            >
              {opportunityCategoryOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field-label">
            <span>Status</span>
            <select
              className="field-select"
              style={{ fontSize: '1rem' }}
              value={status}
              onChange={(event) => setStatus(event.target.value as OpportunityStatus | 'all')}
            >
              {opportunityStatusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <p className="result-summary" aria-live="polite">
          {filteredOpportunities.length} opportunities shown
        </p>

        <div className="opportunity-grid">
          {filteredOpportunities.map((opportunity) => (
            <OpportunityCard key={opportunity.id} opportunity={opportunity} />
          ))}
        </div>

        <div
          className="empty-state"
          data-visible={String(filteredOpportunities.length === 0)}
        >
          <h2>No matching opportunities</h2>
          <p>Try a different search term, category or status.</p>
        </div>
      </section>

      <section
        className="content-shell content-shell--soft"
        id="programs"
        aria-labelledby="programs-title"
      >
        <div className="content-shell__header">
          <div>
            <p className="eyebrow">Longer initiatives</p>
            <h2 id="programs-title">Explore program areas.</h2>
          </div>
          <p>Programs continue over time; open batches appear in the directory above.</p>
        </div>
        <div className="program-grid program-grid--compact">
          {availablePrograms.map((program) => (
            <ProgramCard key={program.id} program={program} />
          ))}
        </div>
      </section>
    </>
  )
}
