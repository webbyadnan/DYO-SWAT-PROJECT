import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock3,
  Database,
  FilterX,
  History,
  LockKeyhole,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react'
import { ListPagination } from '../reviews/ReviewParts'
import {
  describeAdapterError,
  listAuditLog,
  listStatusHistory,
  OPERATIONS_PAGE_SIZE,
} from './operationsAdapter'
import { OpsSkeleton, OpsStatePanel } from './OperationsParts'
import {
  formatDateTime,
  logViewConfig,
  type AuditLogEntry,
  type LogView,
  type StatusHistoryLogEntry,
} from './operationsTypes'
import '../reviews/ReviewPages.css'
import './OperationsPages.css'

type LoadState = 'loading' | 'ready' | 'error' | 'permission-denied'

export default function LogsPage({ view }: { view: LogView }) {
  const config = logViewConfig[view]
  const Icon = config.icon
  const [historyEntries, setHistoryEntries] = useState<StatusHistoryLogEntry[]>([])
  const [auditEntries, setAuditEntries] = useState<AuditLogEntry[]>([])
  const [loadState, setLoadState] = useState<LoadState>('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [errorRequestId, setErrorRequestId] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [entityType, setEntityType] = useState('all')
  const [actor, setActor] = useState('all')
  const [outcome, setOutcome] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [entityOptions, setEntityOptions] = useState<string[]>([])
  const [actorOptions, setActorOptions] = useState<string[]>([])
  const [reloadToken, setReloadToken] = useState(0)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const hasFilters = searchInput.trim().length > 0 || entityType !== 'all' || actor !== 'all' || outcome !== 'all' || dateFrom.length > 0 || dateTo.length > 0
  const rowCount = view === 'audit-log' ? auditEntries.length : historyEntries.length

  useEffect(() => {
    setSearchInput('')
    setSearch('')
    setEntityType('all')
    setActor('all')
    setOutcome('all')
    setDateFrom('')
    setDateTo('')
    setPage(1)
    setExpandedId(null)
  }, [view])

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

    const query = {
      view,
      search,
      entityType,
      actor,
      outcome,
      dateFrom,
      dateTo,
      page,
      pageSize: OPERATIONS_PAGE_SIZE,
    }

    const load = async () => {
      if (view === 'audit-log') {
        const result = await listAuditLog(query)
        if (cancelled) return
        setAuditEntries(result.items)
        setEntityOptions(result.entityTypes)
        setActorOptions(result.actors)
        setTotal(result.total)
        return
      }

      const result = await listStatusHistory(query)
      if (cancelled) return
      setHistoryEntries(result.items)
      setEntityOptions(result.entityTypes)
      setActorOptions(result.actors)
      setTotal(result.total)
    }

    load()
      .then(() => {
        if (!cancelled) setLoadState('ready')
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return
        }

        const described = describeAdapterError(error, 'An unexpected error occurred while loading the log.')
        setErrorMessage(described.message)
        setErrorRequestId(described.requestId)
        setLoadState(described.code === 'permission_denied' ? 'permission-denied' : 'error')
      })

    return () => {
      cancelled = true
    }
  }, [view, search, entityType, actor, outcome, dateFrom, dateTo, page, reloadToken])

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
    setEntityType('all')
    setActor('all')
    setOutcome('all')
    setDateFrom('')
    setDateTo('')
    setPage(1)
    setExpandedId(null)
  }

  return (
    <main className="ops-main ops-review ops-operations">
      <header className="ops-section-head">
        <div>
          <span className="ops-kicker"><Icon size={14} aria-hidden="true" />{config.eyebrow}</span>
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

      <div className="ops-log-safety">
        <LockKeyhole size={17} aria-hidden="true" />
        <p>
          <strong>Safe log fields only.</strong> This view stores the administrator, action, entity, timestamp,
          masked network address and field-level changes. Tokens, API keys, passwords, raw request bodies and
          full contact details are never written to it.
        </p>
      </div>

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
            <span>Entity type</span>
            <select
              value={entityType}
              onChange={(event) => changeFilter(() => setEntityType(event.target.value))}
            >
              <option value="all">All entities</option>
              {entityOptions.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className="ops-review-field">
            <span>{view === 'audit-log' ? 'Administrator' : 'Actor'}</span>
            <select
              value={actor}
              onChange={(event) => changeFilter(() => setActor(event.target.value))}
            >
              <option value="all">Everyone</option>
              {actorOptions.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          {view === 'audit-log' ? (
            <label className="ops-review-field">
              <span>Outcome</span>
              <select
                value={outcome}
                onChange={(event) => changeFilter(() => setOutcome(event.target.value))}
              >
                <option value="all">All outcomes</option>
                <option value="success">Success</option>
                <option value="denied">Denied</option>
                <option value="failure">Failure</option>
              </select>
            </label>
          ) : null}
          <label className="ops-review-field">
            <span>From</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(event) => changeFilter(() => setDateFrom(event.target.value))}
            />
          </label>
          <label className="ops-review-field">
            <span>To</span>
            <input
              type="date"
              value={dateTo}
              onChange={(event) => changeFilter(() => setDateTo(event.target.value))}
            />
          </label>
        </div>
        <div className="ops-review-filters__foot">
          <span className="ops-review-count">
            {loadState === 'ready' ? `${total} matching entries` : 'Protected log entries'}
          </span>
          <button className="ops-button ops-button--secondary" type="button" onClick={resetFilters} disabled={!hasFilters}>
            <FilterX size={15} aria-hidden="true" />
            Clear filters
          </button>
        </div>
      </section>

      <section className="ops-panel ops-review-list">
        <div className="ops-panel__head">
          <div>
            <span className="ops-kicker">Append-only view</span>
            <h2>{view === 'audit-log' ? 'Administrator actions' : 'Workflow transitions'}</h2>
            <p>Newest entries first. Rows can be expanded to see safe supporting detail.</p>
          </div>
        </div>

        {loadState === 'loading' ? <OpsSkeleton /> : null}

        {loadState === 'permission-denied' ? (
          <OpsStatePanel variant="permission" title="Permission denied" message={errorMessage} requestId={errorRequestId ?? undefined} onRetry={refresh} />
        ) : null}

        {loadState === 'error' ? (
          <OpsStatePanel variant="error" title="Log could not be loaded" message={errorMessage} requestId={errorRequestId ?? undefined} onRetry={refresh} />
        ) : null}

        {loadState === 'ready' && rowCount === 0 ? (
          <OpsStatePanel
            variant="empty"
            title="No entries match these filters"
            message="Adjust or clear the search and filters to see more log entries."
            onReset={resetFilters}
            resetLabel="Clear filters"
          />
        ) : null}

        {loadState === 'ready' && view === 'status-history' && historyEntries.length > 0 ? (
          <>
            <div className="ops-table-wrap">
              <table className="ops-table ops-review-table ops-operations-table ops-log-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Entity</th>
                    <th>Reference</th>
                    <th>Transition</th>
                    <th>Actor</th>
                    <th>Request</th>
                    <th><span className="ops-visually-hidden">Show detail</span></th>
                  </tr>
                </thead>
                <tbody>
                  {historyEntries.map((entry) => (
                    <HistoryLogRow
                      key={entry.id}
                      entry={entry}
                      expanded={expandedId === entry.id}
                      onToggle={() => setExpandedId(expandedId === entry.id ? null : entry.id)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
            <ListPagination
              page={page}
              pageSize={OPERATIONS_PAGE_SIZE}
              total={total}
              onPageChange={setPage}
              noun="entries"
            />
          </>
        ) : null}

        {loadState === 'ready' && view === 'audit-log' && auditEntries.length > 0 ? (
          <>
            <div className="ops-table-wrap">
              <table className="ops-table ops-review-table ops-operations-table ops-log-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Administrator</th>
                    <th>Action</th>
                    <th>Entity</th>
                    <th>Outcome</th>
                    <th>Request</th>
                    <th><span className="ops-visually-hidden">Show detail</span></th>
                  </tr>
                </thead>
                <tbody>
                  {auditEntries.map((entry) => (
                    <AuditLogRow
                      key={entry.id}
                      entry={entry}
                      expanded={expandedId === entry.id}
                      onToggle={() => setExpandedId(expandedId === entry.id ? null : entry.id)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
            <ListPagination
              page={page}
              pageSize={OPERATIONS_PAGE_SIZE}
              total={total}
              onPageChange={setPage}
              noun="entries"
            />
          </>
        ) : null}
      </section>

      <p className="ops-note">
        {view === 'audit-log'
          ? 'Audit entries are append-only and are written for protected administrator actions.'
          : 'Status history is generated from service-request workflows and confirmed notification retries.'}
        {' '}<Database size={13} aria-hidden="true" /> Protected internal API.
      </p>
    </main>
  )
}

function LogToggle({ expanded, onToggle }: { expanded: boolean; onToggle: () => void }) {
  return (
    <button
      className="ops-icon ops-icon--quiet"
      type="button"
      onClick={onToggle}
      aria-expanded={expanded}
      aria-label={expanded ? 'Hide entry detail' : 'Show entry detail'}
    >
      {expanded ? <ChevronDown size={16} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}
    </button>
  )
}

function HistoryLogRow({
  entry,
  expanded,
  onToggle,
}: {
  entry: StatusHistoryLogEntry
  expanded: boolean
  onToggle: () => void
}) {
  return (
    <>
      <tr>
        <td data-label="Timestamp">
          <span className="ops-muted"><Clock3 size={14} aria-hidden="true" />{formatDateTime(entry.at)}</span>
        </td>
        <td data-label="Entity">{entry.entityType}</td>
        <td data-label="Reference"><code>{entry.entityReference}</code></td>
        <td data-label="Transition">
          <span className="ops-transition"><span>{entry.fromStatus}</span><ChevronRight size={12} aria-hidden="true" /><strong>{entry.toStatus}</strong></span>
        </td>
        <td data-label="Actor">{entry.actor}</td>
        <td data-label="Request"><code>{entry.requestId}</code></td>
        <td><LogToggle expanded={expanded} onToggle={onToggle} /></td>
      </tr>
      {expanded ? (
        <tr className="ops-log-detail-row">
          <td colSpan={7}>
            <div className="ops-log-detail">
              <History size={15} aria-hidden="true" />
              <div>
                <strong>{entry.entityLabel}</strong>
                <p>{entry.note ?? 'No supporting note was recorded for this transition.'}</p>
                <small>Request {entry.requestId}</small>
              </div>
            </div>
          </td>
        </tr>
      ) : null}
    </>
  )
}

function AuditLogRow({
  entry,
  expanded,
  onToggle,
}: {
  entry: AuditLogEntry
  expanded: boolean
  onToggle: () => void
}) {
  const OutcomeIcon = entry.outcome === 'success' ? CheckCircle2 : entry.outcome === 'denied' ? ShieldCheck : AlertTriangle

  return (
    <>
      <tr>
        <td data-label="Timestamp">
          <span className="ops-muted"><Clock3 size={14} aria-hidden="true" />{formatDateTime(entry.at)}</span>
        </td>
        <td data-label="Administrator">
          <strong>{entry.administrator}</strong>
          <small className="ops-table-sub">{entry.role}</small>
        </td>
        <td data-label="Action">{entry.action}</td>
        <td data-label="Entity">
          {entry.entityType}
          <small className="ops-table-sub"><code>{entry.entityReference}</code></small>
        </td>
        <td data-label="Outcome">
          <span className={`ops-outcome ${entry.outcome === 'success' ? 'ops-outcome--meets' : entry.outcome === 'denied' ? 'ops-outcome--review' : 'ops-outcome--fail'}`}>
            <OutcomeIcon size={12} aria-hidden="true" />
            {entry.outcome}
          </span>
        </td>
        <td data-label="Request"><code>{entry.requestId}</code></td>
        <td><LogToggle expanded={expanded} onToggle={onToggle} /></td>
      </tr>
      {expanded ? (
        <tr className="ops-log-detail-row">
          <td colSpan={7}>
            <div className="ops-log-detail">
              <ShieldCheck size={15} aria-hidden="true" />
              <div>
                <strong>{entry.detail}</strong>
                {entry.changes.length > 0 ? (
                  <ul className="ops-audit-changes">
                    {entry.changes.map((change) => (
                      <li key={change.field}>
                        {change.field}: <span>{change.from}</span> → <strong>{change.to}</strong>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>No field values were changed.</p>
                )}
                <small>Masked address {entry.ipMasked} · Request {entry.requestId}</small>
              </div>
            </div>
          </td>
        </tr>
      ) : null}
    </>
  )
}
