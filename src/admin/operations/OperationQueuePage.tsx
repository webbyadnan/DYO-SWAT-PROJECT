import { useEffect, useState } from 'react'
import * as Avatar from '@radix-ui/react-avatar'
import {
  Archive,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Database,
  FilterX,
  RefreshCw,
  Search,
} from 'lucide-react'
import { ListPagination } from '../reviews/ReviewParts'
import {
  describeAdapterError,
  listOperations,
  OPERATIONS_PAGE_SIZE,
  type OperationSummary,
} from './operationsAdapter'
import { OpsStatePanel, OpsSkeleton, OpsStatusBadge, ResponseBadge } from './OperationsParts'
import {
  formatDate,
  getRecordType,
  operationKindConfig,
  responseStatuses,
  operationStatuses,
  UNASSIGNED,
  type OperationKind,
  type OperationRecord,
} from './operationsTypes'
import '../reviews/ReviewPages.css'
import './OperationsPages.css'

type QueueLoadState = 'loading' | 'ready' | 'error' | 'permission-denied'

export default function OperationQueuePage({ kind, onOpenRecord }: { kind: OperationKind; onOpenRecord?: (recordId: string) => void }) {
  const config = operationKindConfig[kind]
  const Icon = config.icon
  const [records, setRecords] = useState<OperationRecord[]>([])
  const [loadState, setLoadState] = useState<QueueLoadState>('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [errorRequestId, setErrorRequestId] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [responseStatus, setResponseStatus] = useState('all')
  const [type, setType] = useState('all')
  const [assignee, setAssignee] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [includeArchived, setIncludeArchived] = useState(false)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [reloadToken, setReloadToken] = useState(0)
  const [summary, setSummary] = useState<OperationSummary>({
    total: 0,
    awaiting: 0,
    needsResponse: 0,
    archived: 0,
  })
  const [typeOptions, setTypeOptions] = useState<string[]>([])
  const [assigneeOptions, setAssigneeOptions] = useState<Array<{ id: string; label: string }>>([])
  const hasFilters =
    searchInput.trim().length > 0 ||
    status !== 'all' ||
    responseStatus !== 'all' ||
    type !== 'all' ||
    assignee !== 'all' ||
    dateFrom.length > 0 ||
    dateTo.length > 0 ||
    includeArchived

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 250)

    return () => {
      window.clearTimeout(timer)
    }
  }, [searchInput])

  useEffect(() => {
    let cancelled = false
    setLoadState('loading')
    setErrorMessage('')
    setErrorRequestId(null)

    listOperations({
      kind,
      search,
      status,
      responseStatus,
      type,
      assignee,
      dateFrom,
      dateTo,
      includeArchived,
      page,
      pageSize: OPERATIONS_PAGE_SIZE,
    })
      .then((result) => {
        if (cancelled) {
          return
        }

        setRecords(result.items)
        setSummary(result.summary)
        setTypeOptions(result.typeOptions)
        setAssigneeOptions(result.assigneeOptions)
        setTotal(result.total)
        setLoadState('ready')
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return
        }

        const described = describeAdapterError(
          error,
          'An unexpected error occurred while loading service requests.',
        )
        setErrorMessage(described.message)
        setErrorRequestId(described.requestId)
        setLoadState(described.code === 'permission_denied' ? 'permission-denied' : 'error')
      })

    return () => {
      cancelled = true
    }
  }, [kind, search, status, responseStatus, type, assignee, dateFrom, dateTo, includeArchived, page, reloadToken])

  const refresh = () => {
    setReloadToken((token) => token + 1)
  }

  const changeFilter = (update: () => void) => {
    update()
    setPage(1)
  }

  const resetFilters = () => {
    setSearchInput('')
    setSearch('')
    setStatus('all')
    setResponseStatus('all')
    setType('all')
    setAssignee('all')
    setDateFrom('')
    setDateTo('')
    setIncludeArchived(false)
    setPage(1)
  }

  return (
    <main className="ops-main ops-review ops-operations">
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
          <span>Active requests</span>
          <strong>{summary.total}</strong>
          <small><Database size={13} aria-hidden="true" /> Protected API</small>
        </article>
        <article>
          <span>Awaiting action</span>
          <strong>{summary.awaiting}</strong>
          <small><Clock3 size={13} aria-hidden="true" /> In the active queue</small>
        </article>
        <article>
          <span>Needs response</span>
          <strong>{summary.needsResponse}</strong>
          <small><CheckCircle2 size={13} aria-hidden="true" /> Not started or drafting</small>
        </article>
        <article>
          <span>Archived</span>
          <strong>{summary.archived}</strong>
          <small><Archive size={13} aria-hidden="true" /> Kept for records</small>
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
                placeholder={config.searchPlaceholder}
              />
            </span>
          </label>
          <label className="ops-review-field">
            <span>Status</span>
            <select
              value={status}
              onChange={(event) => changeFilter(() => setStatus(event.target.value))}
            >
              <option value="all">All statuses</option>
              {operationStatuses.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
          </label>
          <label className="ops-review-field">
            <span>Response status</span>
            <select
              value={responseStatus}
              onChange={(event) => changeFilter(() => setResponseStatus(event.target.value))}
            >
              <option value="all">All response states</option>
              {responseStatuses.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
          </label>
          <label className="ops-review-field">
            <span>{config.typeLabel}</span>
            <select
              value={type}
              onChange={(event) => changeFilter(() => setType(event.target.value))}
            >
              <option value="all">All options</option>
              {typeOptions.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className="ops-review-field">
            <span>Assigned to</span>
            <select
              value={assignee}
              onChange={(event) => changeFilter(() => setAssignee(event.target.value))}
            >
              <option value="all">Anyone</option>
              {assigneeOptions.map((item) => <option key={item.id} value={item.label}>{item.label}</option>)}
            </select>
          </label>
          <label className="ops-review-field">
            <span>Received from</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(event) => changeFilter(() => setDateFrom(event.target.value))}
            />
          </label>
          <label className="ops-review-field">
            <span>Received to</span>
            <input
              type="date"
              value={dateTo}
              onChange={(event) => changeFilter(() => setDateTo(event.target.value))}
            />
          </label>
          <label className="ops-archive-toggle">
            <input
              type="checkbox"
              checked={includeArchived}
              onChange={(event) => changeFilter(() => setIncludeArchived(event.target.checked))}
            />
            <span>Include archived</span>
          </label>
        </div>
        <div className="ops-review-filters__foot">
          <span className="ops-review-count">
            {loadState === 'ready'
              ? `${total} matching request${total === 1 ? '' : 's'}`
              : 'Protected service requests'}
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
        </div>
      </section>

      <section className="ops-panel ops-review-list">
        <div className="ops-panel__head">
          <div>
            <span className="ops-kicker">Request queue</span>
            <h2>{config.navLabel}</h2>
            <p>Newest requests first. Contact details are masked.</p>
          </div>
        </div>

        {loadState === 'loading' ? <OpsSkeleton /> : null}

        {loadState === 'permission-denied' ? (
          <OpsStatePanel
            variant="permission"
            title="Permission denied"
            message={errorMessage}
            requestId={errorRequestId ?? undefined}
            onRetry={refresh}
          />
        ) : null}

        {loadState === 'error' ? (
          <OpsStatePanel
            variant="error"
            title="Requests could not be loaded"
            message={errorMessage}
            requestId={errorRequestId ?? undefined}
            onRetry={refresh}
          />
        ) : null}

        {loadState === 'ready' && records.length === 0 ? (
          <OpsStatePanel
            variant="empty"
            title="No requests match these filters"
            message="Adjust or clear the search and filters to see more requests."
            onReset={resetFilters}
            resetLabel="Clear filters"
          />
        ) : null}

        {loadState === 'ready' && records.length > 0 ? (
          <>
            <div className="ops-table-wrap">
              <table className="ops-table ops-review-table ops-operations-table">
                <thead>
                  <tr>
                    <th>Requester</th>
                    <th>Reference</th>
                    <th>{config.typeLabel}</th>
                    <th>Assigned to</th>
                    <th>Received</th>
                    <th>Status</th>
                    <th>Response</th>
                    <th><span className="ops-visually-hidden">Open request</span></th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((record) => (
                    <tr key={record.id}>
                      <td data-label="Requester">
                        <span className="ops-applicant">
                          <Avatar.Root className="ops-avatar">
                            <Avatar.Fallback>{record.requesterInitials}</Avatar.Fallback>
                          </Avatar.Root>
                          <span>
                            <strong>{record.requesterName}</strong>
                            <small>{record.subject}</small>
                            <small>{record.location} · {record.phoneMasked}</small>
                          </span>
                        </span>
                      </td>
                      <td data-label="Reference"><code>{record.reference}</code></td>
                      <td data-label={config.typeLabel}>{getRecordType(record)}</td>
                      <td data-label="Assigned to">
                        <span className={record.assignedTo === UNASSIGNED ? 'ops-muted' : ''}>
                          {record.assignedTo}
                        </span>
                      </td>
                      <td data-label="Received">
                        <span className="ops-muted"><Clock3 size={14} aria-hidden="true" />{formatDate(record.submittedAt)}</span>
                      </td>
                      <td data-label="Status"><OpsStatusBadge status={record.status} /></td>
                      <td data-label="Response"><ResponseBadge value={record.responseStatus} /></td>
                      <td>
                        <button
                          className="ops-icon ops-icon--quiet"
                          type="button"
                          onClick={() => onOpenRecord?.(record.id)}
                          aria-label={`Open ${record.reference}`}
                        >
                          <ArrowUpRight size={16} aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ListPagination
              page={page}
              pageSize={OPERATIONS_PAGE_SIZE}
              total={total}
              onPageChange={setPage}
              noun="requests"
            />
          </>
        ) : null}
      </section>

      <p className="ops-note">
        Protected internal API — requests, summaries and assignment options are loaded from the active
        administrator session. Contact details are masked.
      </p>
    </main>
  )
}
