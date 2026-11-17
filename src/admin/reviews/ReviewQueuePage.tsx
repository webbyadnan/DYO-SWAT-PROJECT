import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import * as Avatar from '@radix-ui/react-avatar'
import {
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Database,
  FilterX,
  LockKeyhole,
  RefreshCw,
  Search,
} from 'lucide-react'
import { adminSectionPath } from '../adminPaths'
import {
  getDemoScenario,
  getReviewSummary,
  getTypeOptions,
  listReviews,
  setDemoScenario,
  ReviewAdapterError,
  type DemoScenario,
} from './reviewAdapter'
import { ConsentIndicator, DocumentIndicator, QueueSkeleton, ReviewStatePanel, StatusBadge } from './ReviewParts'
import {
  formatDate,
  getRecordType,
  reviewKindConfig,
  type ReviewKind,
  type ReviewRecord,
} from './reviewTypes'
import './ReviewPages.css'

type QueueLoadState = 'loading' | 'ready' | 'error' | 'permission-denied'

export default function ReviewQueuePage({ kind }: { kind: ReviewKind }) {
  const config = reviewKindConfig[kind]
  const Icon = config.icon
  const [records, setRecords] = useState<ReviewRecord[]>([])
  const [loadState, setLoadState] = useState<QueueLoadState>('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [type, setType] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [scenario, setScenario] = useState<DemoScenario>(getDemoScenario())
  const [reloadToken, setReloadToken] = useState(0)
  const [summary, setSummary] = useState(() => getReviewSummary(kind))
  const [requestId] = useState(() => `REQ-DEMO-${Math.floor(Math.random() * 900000 + 100000)}`)
  const typeOptions = getTypeOptions(kind)
  const hasFilters =
    searchInput.trim().length > 0 ||
    status !== 'all' ||
    type !== 'all' ||
    dateFrom.length > 0 ||
    dateTo.length > 0

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim())
    }, 250)

    return () => {
      window.clearTimeout(timer)
    }
  }, [searchInput])

  useEffect(() => {
    let cancelled = false
    setLoadState('loading')
    setErrorMessage('')

    listReviews({ kind, search, status, type, dateFrom, dateTo })
      .then((rows) => {
        if (cancelled) {
          return
        }

        setRecords(rows)
        setLoadState('ready')
        setSummary(
          getDemoScenario() === 'empty'
            ? { total: 0, awaiting: 0, decided: 0, consentPending: 0 }
            : getReviewSummary(kind),
        )
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return
        }

        if (error instanceof ReviewAdapterError) {
          setErrorMessage(error.message)
          setLoadState(error.code === 'permission_denied' ? 'permission-denied' : 'error')
        } else {
          setErrorMessage('An unexpected error occurred while loading review records.')
          setLoadState('error')
        }
      })

    return () => {
      cancelled = true
    }
  }, [kind, search, status, type, dateFrom, dateTo, reloadToken])

  const refresh = () => {
    setReloadToken((token) => token + 1)
  }

  const resetFilters = () => {
    setSearchInput('')
    setSearch('')
    setStatus('all')
    setType('all')
    setDateFrom('')
    setDateTo('')
  }

  const clearDemoState = () => {
    setDemoScenario('normal')
    setScenario('normal')
    refresh()
  }

  const changeScenario = (next: DemoScenario) => {
    setDemoScenario(next)
    setScenario(next)
    refresh()
  }

  return (
    <main className="ops-main ops-review">
      <header className="ops-section-head">
        <div>
          <span className="ops-kicker">
            <Icon size={14} aria-hidden="true" />
            {config.eyebrow}
          </span>
          <h1>{config.title}</h1>
          <p>{config.description}</p>
        </div>
        <div className="ops-actions">
          <button className="ops-button ops-button--secondary" type="button" onClick={refresh}>
            <RefreshCw size={15} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </header>

      <section className="ops-section-stats ops-review-summary" aria-label="Queue summary">
        <article>
          <span>Total records</span>
          <strong>{summary.total}</strong>
          <small>
            <Database size={13} aria-hidden="true" />
            Typed demo adapter
          </small>
        </article>
        <article>
          <span>Awaiting decision</span>
          <strong>{summary.awaiting}</strong>
          <small>
            <Clock3 size={13} aria-hidden="true" />
            In the active queue
          </small>
        </article>
        <article>
          <span>Decided</span>
          <strong>{summary.decided}</strong>
          <small>
            <CheckCircle2 size={13} aria-hidden="true" />
            Approved, rejected or archived
          </small>
        </article>
        <article>
          <span>Consent pending</span>
          <strong>{summary.consentPending}</strong>
          <small>
            <LockKeyhole size={13} aria-hidden="true" />
            Publication stays blocked
          </small>
        </article>
      </section>

      <section className="ops-panel ops-review-filters" aria-label={`${config.title} filters`}>
        <div className="ops-review-filters__grid">
          <label className="ops-review-field">
            <span>Search</span>
            <span className="ops-search">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Reference, name or city"
              />
            </span>
          </label>
          <label className="ops-review-field">
            <span>Status</span>
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="all">All statuses</option>
              {config.statuses.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label className="ops-review-field">
            <span>{config.typeLabel}</span>
            <select value={type} onChange={(event) => setType(event.target.value)}>
              <option value="all">All {config.typeLabel.toLowerCase()} options</option>
              {typeOptions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="ops-review-field">
            <span>Submitted from</span>
            <input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} />
          </label>
          <label className="ops-review-field">
            <span>Submitted to</span>
            <input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
          </label>
        </div>
        <div className="ops-review-filters__foot">
          <span className="ops-review-count">
            {loadState === 'ready'
              ? `${records.length} matching record${records.length === 1 ? '' : 's'}`
              : 'Loading records…'}
          </span>
          <button
            className="ops-button ops-button--secondary"
            type="button"
            onClick={resetFilters}
            disabled={!hasFilters}
          >
            <FilterX size={15} aria-hidden="true" />
            Clear filters
          </button>
          <label className="ops-review-scenario">
            <span>Preview state</span>
            <select
              value={scenario}
              onChange={(event) => changeScenario(event.target.value as DemoScenario)}
            >
              <option value="normal">Normal</option>
              <option value="empty">Empty</option>
              <option value="permission-denied">Permission denied</option>
              <option value="error">Error</option>
            </select>
          </label>
        </div>
      </section>

      <section className="ops-panel ops-review-list">
        <div className="ops-panel__head">
          <div>
            <span className="ops-kicker">Review queue</span>
            <h2>{config.navLabel} records</h2>
            <p>Newest submissions first. All records in this preview are synthetic.</p>
          </div>
          <div className="ops-actions">
            <button className="ops-button ops-button--secondary" type="button" onClick={refresh}>
              <RefreshCw size={15} aria-hidden="true" />
              Refresh
            </button>
          </div>
        </div>

        {loadState === 'loading' ? <QueueSkeleton /> : null}

        {loadState === 'permission-denied' ? (
          <ReviewStatePanel
            variant="permission"
            title="Permission denied"
            message={errorMessage}
            requestId={requestId}
            onRetry={refresh}
            onReset={clearDemoState}
          />
        ) : null}

        {loadState === 'error' ? (
          <ReviewStatePanel
            variant="error"
            title="Records could not be loaded"
            message={errorMessage}
            requestId={requestId}
            onRetry={refresh}
            onReset={clearDemoState}
          />
        ) : null}

        {loadState === 'ready' && records.length === 0 ? (
          <ReviewStatePanel
            variant="empty"
            title={scenario === 'empty' ? 'No records in this demo state' : 'No records match these filters'}
            message={
              scenario === 'empty'
                ? 'The demo adapter is returning an empty queue. Clear the preview state to restore the sample records.'
                : 'Adjust or clear the search and filters to see more records.'
            }
            onReset={scenario === 'empty' ? clearDemoState : resetFilters}
            resetLabel={scenario === 'empty' ? 'Clear demo state' : 'Clear filters'}
          />
        ) : null}

        {loadState === 'ready' && records.length > 0 ? (
          <div className="ops-table-wrap">
            <table className="ops-table ops-review-table">
              <thead>
                <tr>
                  <th>Applicant</th>
                  <th>Reference</th>
                  <th>{config.typeLabel}</th>
                  <th>Consent</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>
                    <span className="ops-visually-hidden">Open record</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.id}>
                    <td data-label="Applicant">
                      <span className="ops-applicant">
                        <Avatar.Root className="ops-avatar">
                          <Avatar.Fallback>{record.applicantInitials}</Avatar.Fallback>
                        </Avatar.Root>
                        <span>
                          <strong>{record.applicantName}</strong>
                          <small>
                            {record.city} · {record.phoneMasked}
                          </small>
                          <DocumentIndicator count={record.documents.length} />
                        </span>
                      </span>
                    </td>
                    <td data-label="Reference">
                      <code>{record.reference}</code>
                    </td>
                    <td data-label={config.typeLabel}>{getRecordType(record)}</td>
                    <td data-label="Consent">
                      <ConsentIndicator given={record.consent.given} />
                    </td>
                    <td data-label="Submitted">
                      <span className="ops-muted">
                        <Clock3 size={14} aria-hidden="true" />
                        {formatDate(record.submittedAt)}
                      </span>
                    </td>
                    <td data-label="Status">
                      <StatusBadge kind={record.kind} status={record.status} />
                    </td>
                    <td>
                      <Link
                        className="ops-icon ops-icon--quiet"
                        to={adminSectionPath(config.slug, record.id)}
                        aria-label={`Open ${record.reference}`}
                      >
                        <ArrowUpRight size={16} aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <p className="ops-note">
        Typed demo adapter — records are synthetic and contact data is masked. Status changes and notes are
        simulated in memory and never saved to a database.
      </p>
    </main>
  )
}
