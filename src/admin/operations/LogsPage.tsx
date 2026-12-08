import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock3,
  Download,
  FilterX,
  History,
  RefreshCw,
  Search,
  ShieldCheck,
  Printer,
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
  const [selectedIds, setSelectedIds] = useState<string[]>([])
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
    setSelectedIds([])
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
    setSelectedIds([])
  }

  const visibleEntries = view === 'audit-log' ? auditEntries : historyEntries
  const exportEntries = selectedIds.length
    ? visibleEntries.filter(entry => selectedIds.includes(entry.id))
    : visibleEntries
  const allVisibleSelected = visibleEntries.length > 0 && visibleEntries.every(entry => selectedIds.includes(entry.id))

  const toggleSelected = (id: string) => {
    setSelectedIds(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id])
  }

  const toggleAllVisible = () => {
    setSelectedIds(current => allVisibleSelected
      ? current.filter(id => !visibleEntries.some(entry => entry.id === id))
      : Array.from(new Set([...current, ...visibleEntries.map(entry => entry.id)])))
  }

  const csvValue = (value: string) => `"${value.replaceAll('"', '""')}"`

  const downloadCsv = () => {
    if (!exportEntries.length) return
    const rows = exportEntries.map(entry => view === 'audit-log' && 'action' in entry
      ? [entry.at, entry.administrator, entry.action, entry.entityType, entry.entityReference, entry.outcome, entry.requestId, entry.detail]
      : 'toStatus' in entry
        ? [entry.at, entry.actor, entry.entityType, entry.entityReference, entry.fromStatus, entry.toStatus, entry.requestId, entry.note ?? '']
        : [])
    const headers = view === 'audit-log'
      ? ['Timestamp', 'Administrator', 'Action', 'Entity type', 'Reference', 'Outcome', 'Request', 'Detail']
      : ['Timestamp', 'Actor', 'Entity type', 'Reference', 'From status', 'To status', 'Request', 'Note']
    const blob = new Blob([[headers, ...rows].map(row => row.map(value => csvValue(String(value))).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `dyo-${view}-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const printEntries = () => {
    if (!exportEntries.length) return
    const report = window.open('', '_blank')
    if (!report) return
    const rows = exportEntries.map(entry => {
      const values = view === 'audit-log' && 'action' in entry
        ? [entry.at, entry.administrator, entry.action, entry.entityType, entry.entityReference, entry.outcome, entry.requestId]
        : 'toStatus' in entry
          ? [entry.at, entry.actor, entry.entityType, entry.entityReference, `${entry.fromStatus} → ${entry.toStatus}`, entry.requestId]
          : []
      return `<tr>${values.map(value => `<td>${String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')}</td>`).join('')}</tr>`
    }).join('')
    const headers = view === 'audit-log'
      ? ['Timestamp', 'Administrator', 'Action', 'Entity', 'Reference', 'Outcome', 'Request']
      : ['Timestamp', 'Actor', 'Entity', 'Reference', 'Transition', 'Request']
    report.document.write(`<title>DYO ${config.title}</title><style>body{font:13px Arial;padding:28px;color:#172522}h1{font-size:22px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #cfd8d5;padding:8px;text-align:left;vertical-align:top}th{background:#edf5f3}@media print{button{display:none}}</style><h1>DYO Swat — ${config.title}</h1><p>Generated ${new Date().toLocaleString()}</p><table><thead><tr>${headers.map(header => `<th>${header}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table><script>window.onload=()=>window.print()<\/script>`)
    report.document.close()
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
          <button className="ops-button ops-button--secondary" type="button" onClick={downloadCsv} disabled={!exportEntries.length}>
            <Download size={15} aria-hidden="true" />Export CSV
          </button>
          <button className="ops-button ops-button--secondary" type="button" onClick={printEntries} disabled={!exportEntries.length}>
            <Printer size={15} aria-hidden="true" />Print / save PDF
          </button>
          <button className="ops-button ops-button--secondary" type="button" onClick={refresh}>
            <RefreshCw size={15} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </header>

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
            {loadState === 'ready' ? `${total} matching entries` : 'Log entries'}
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
                    <th><input type="checkbox" aria-label="Select all visible status entries" checked={allVisibleSelected} onChange={toggleAllVisible} /></th>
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
                      selected={selectedIds.includes(entry.id)}
                      onSelect={() => toggleSelected(entry.id)}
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
                    <th><input type="checkbox" aria-label="Select all visible audit entries" checked={allVisibleSelected} onChange={toggleAllVisible} /></th>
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
                      selected={selectedIds.includes(entry.id)}
                      onSelect={() => toggleSelected(entry.id)}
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
          ? 'Audit entries are append-only.'
          : 'Status history is generated from request workflows and confirmed notification retries.'}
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
  selected,
  onSelect,
  onToggle,
}: {
  entry: StatusHistoryLogEntry
  expanded: boolean
  selected: boolean
  onSelect: () => void
  onToggle: () => void
}) {
  return (
    <>
      <tr>
        <td><input type="checkbox" aria-label={`Select ${entry.entityReference}`} checked={selected} onChange={onSelect} /></td>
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
          <td colSpan={8}>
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
  selected,
  onSelect,
  onToggle,
}: {
  entry: AuditLogEntry
  expanded: boolean
  selected: boolean
  onSelect: () => void
  onToggle: () => void
}) {
  const OutcomeIcon = entry.outcome === 'success' ? CheckCircle2 : entry.outcome === 'denied' ? ShieldCheck : AlertTriangle

  return (
    <>
      <tr>
        <td><input type="checkbox" aria-label={`Select ${entry.entityReference}`} checked={selected} onChange={onSelect} /></td>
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
          <td colSpan={8}>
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
                  <p>This action did not change a tracked workflow field.</p>
                )}
                <small>{entry.ipMasked !== 'Not stored' ? `Masked address ${entry.ipMasked} · ` : ''}Request {entry.requestId}</small>
              </div>
            </div>
          </td>
        </tr>
      ) : null}
    </>
  )
}
