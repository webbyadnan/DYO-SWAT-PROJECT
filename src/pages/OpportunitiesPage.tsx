import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { RotateCcw, SlidersHorizontal } from 'lucide-react'
import OpportunityCard from '../components/opportunities/OpportunityCard'
import ProgramCard from '../components/opportunities/ProgramCard'
import YndsedpProgramCard from '../components/opportunities/YndsedpProgramCard'
import DirectoryToolbar from '../components/content/DirectoryToolbar'
import PublicDataState from '../components/content/PublicDataState'
import PublicDataSkeleton from '../components/content/PublicDataSkeleton'
import {
  opportunities,
  opportunityCategoryOptions,
  opportunityStatusOptions,
  type Opportunity,
  type OpportunityCategory,
  type OpportunityStatus,
} from '../data/opportunitiesData'
import { programs } from '../data/programsData'
import { yndsedpProgram, yndsedpProgramSummary } from '../data/yndsedpProgram'
import type { PublicOpportunity, PublicProgram } from '../../shared/publicContent'
import type { PublicPage } from '../lib/publicContentAdapters'
import { opportunityFromApi, programFromApi } from '../lib/publicContentAdapters'
import { usePublicContent } from '../lib/publicApi'
import { YNDSEDP_PROGRAM_SLUG } from '../../shared/yndsedp'
import ModalDialog from '../components/ui/ModalDialog'
import './OpportunitiesPage.css'

const excludedDedicatedProgramSlugs = new Set([
  YNDSEDP_PROGRAM_SLUG,
  'youth-next-gen-digital-skill-hub',
])

const yndsedpOpportunity: Opportunity = {
  id: YNDSEDP_PROGRAM_SLUG,
  category: 'training',
  categoryLabel: 'Courses & training',
  status: 'open',
  statusLabel: 'Program',
  tone: 'lime',
  title: yndsedpProgram.title,
  description: yndsedpProgramSummary,
  facts: [
    { label: 'Eligibility', value: 'Youth & entrepreneurs of District Swat' },
    { label: 'Gender', value: 'Male & Female' },
    { label: 'Location', value: 'Near Grassy Ground, DYO Office, Swat' },
    { label: 'Organizer', value: 'District Administration & District Youth Affairs Swat' },
  ],
  actions: [],
  detail: {
    eyebrow: 'Courses & training',
    lead: yndsedpProgramSummary,
    about: yndsedpProgramSummary,
    sidebarFacts: [],
  },
}

export default function OpportunitiesPage() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<OpportunityCategory | 'all'>('all')
  const [status, setStatus] = useState<OpportunityStatus | 'all'>('all')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [searchParams] = useSearchParams()
  const autoOpenYndsedp = searchParams.get('program') === YNDSEDP_PROGRAM_SLUG
  const opportunityRequest = usePublicContent<PublicPage<PublicOpportunity> | null>(
    '/api/public/opportunities?pageSize=100',
    null,
  )
  const programRequest = usePublicContent<PublicPage<PublicProgram> | null>(
    '/api/public/programs?pageSize=100',
    null,
  )
  const isLoading = opportunityRequest.isLoading || programRequest.isLoading
  const availableOpportunities = useMemo(() => {
    const records = opportunityRequest.data?.items.map(opportunityFromApi) ?? opportunities
    return [
      yndsedpOpportunity,
      ...records.filter((opportunity) => !excludedDedicatedProgramSlugs.has(opportunity.id)),
    ]
  }, [opportunityRequest.data])
  const availablePrograms = useMemo(() => {
    const apiPrograms =
      programRequest.data?.items
        .map((item, index) => programFromApi(item, index))
        .filter((program) => !excludedDedicatedProgramSlugs.has(program.id)) ?? []
    const standardPrograms = apiPrograms.length
      ? apiPrograms
      : programs.filter((program) => !excludedDedicatedProgramSlugs.has(program.id))
    return [yndsedpProgram, ...standardPrograms]
  }, [programRequest.data])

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
      <section className="inner-hero">
        <div>
          <p className="eyebrow">Registrations and program areas</p>
          <h1>Opportunities &amp; programs</h1>
          <p className="inner-hero__lead">
            Search current registrations first, then explore the longer DYO program areas behind them.
          </p>
        </div>
      </section>

      <section className="content-shell">
        <PublicDataState
          error={opportunityRequest.error ?? programRequest.error}
          isLoading={isLoading}
        />

        {isLoading ? (
          <PublicDataSkeleton variant="cards" count={6} label="Loading opportunities and programs" />
        ) : (
          <>
            <div className="opportunity-filter-bar">
              <p className="result-summary" aria-live="polite">
                {filteredOpportunities.length} opportunities shown
              </p>
              <button className="button opportunity-filter-button" type="button" onClick={() => setFiltersOpen(true)}>
                <SlidersHorizontal className="ui-icon" aria-hidden="true" /> Filters
                {(query || category !== 'all' || status !== 'all') ? <span aria-label="Active filters">•</span> : null}
              </button>
            </div>

            <ModalDialog
              open={filtersOpen}
              onClose={() => setFiltersOpen(false)}
              eyebrow="Opportunity directory"
              title="Search and filter"
              lead="Narrow the current opportunities by keyword, category or status."
              titleId="opportunity-filters-title"
            >
              <div className="opportunity-filter-modal">
                <DirectoryToolbar
                  ariaLabel="Opportunity filters"
                  searchLabel="Search opportunities"
                  searchPlaceholder="Search by title, organizer or location"
                  searchValue={query}
                  onSearchChange={setQuery}
                  filters={[
                    {
                      label: 'Category',
                      value: category,
                      options: opportunityCategoryOptions.map(({ value, label }) => ({ value, label })),
                      onChange: (next) => setCategory(next as OpportunityCategory | 'all'),
                    },
                    {
                      label: 'Status',
                      value: status,
                      options: opportunityStatusOptions.map(({ value, label }) => ({ value, label })),
                      onChange: (next) => setStatus(next as OpportunityStatus | 'all'),
                    },
                  ]}
                />
                <div className="opportunity-filter-modal__actions">
                  <button className="button" type="button" onClick={() => { setQuery(''); setCategory('all'); setStatus('all') }}>
                    <RotateCcw className="ui-icon" aria-hidden="true" /> Reset
                  </button>
                  <button className="button button--dark" type="button" onClick={() => setFiltersOpen(false)}>
                    View {filteredOpportunities.length} results
                  </button>
                </div>
              </div>
            </ModalDialog>

            <div className="opportunity-grid opportunity-grid--records">
              {filteredOpportunities.map((opportunity) =>
                opportunity.id === YNDSEDP_PROGRAM_SLUG ? (
                  <YndsedpProgramCard key={opportunity.id} defaultOpen={autoOpenYndsedp} />
                ) : (
                  <OpportunityCard key={opportunity.id} opportunity={opportunity} />
                ),
              )}
            </div>

            <div
              className="empty-state"
              data-visible={String(filteredOpportunities.length === 0)}
            >
              <h2>No matching opportunities</h2>
              <p>Try a different search term, category or status.</p>
            </div>
          </>
        )}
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
        {programRequest.isLoading ? (
          <PublicDataSkeleton variant="cards" count={3} label="Loading program areas" />
        ) : (
          <div className="program-grid program-grid--compact program-grid--tiles">
            {availablePrograms.map((program) => (
              <ProgramCard key={program.id} program={program} />
            ))}
          </div>
        )}
      </section>
    </>
  )
}
