import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  Clock3,
  Database,
  FilterX,
  LockKeyhole,
  RefreshCw,
  RotateCcw,
  Search,
} from 'lucide-react'
import { adminSectionPath } from '../adminPaths'
import {
  describeAdapterError,
  getDemoScenario,
  getNotificationSummary,
  listNotifications,
  retryNotification,
  setDemoScenario,
  type DemoScenario,
} from './operationsAdapter'
import {
  ConfirmDialog,
  DeliveryBadge,
  InlineNotice,
  OpsSkeleton,
  OpsStatePanel,
  ScenarioControl,
} from './OperationsParts'
import {
  canRetryNotification,
  notificationChannels,
  notificationStates,
  type NotificationRecord,
} from './operationsTypes'
import '../reviews/ReviewPages.css'
import './OperationsPages.css'

type LoadState = 'loading' | 'ready' | 'error' | 'permission-denied'

export default function NotificationsPage() {
  const [records, setRecords] = useState<NotificationRecord[]>([])
  const [loadState, setLoadState] = useState<LoadState>('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [errorRequestId, setErrorRequestId] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [channel, setChannel] = useState('all')
  const [state, setState] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [scenario, setScenario] = useState<DemoScenario>(getDemoScenario())
  const [reloadToken, setReloadToken] = useState(0)
  const [summary, setSummary] = useState(() => getNotificationSummary())
  const [confirmRecord, setConfirmRecord] = useState<NotificationRecord | null>(null)
  const [busy, setBusy] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const hasFilters = searchInput.trim().length > 0 || channel !== 'all' || state !== 'all' || dateFrom.length > 0 || dateTo.length > 0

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
    setErrorRequestId(null)

    listNotifications({ search, channel, state, dateFrom, dateTo })
      .then((rows) => {
        if (cancelled) {
          return
        }

        setRecords(rows)
        setLoadState('ready')
        setSummary(
          getDemoScenario() === 'empty'
            ? { total: 0, delivered: 0, needsAttention: 0, queued: 0 }
            : getNotificationSummary(),
        )
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return
        }

        const described = describeAdapterError(error, 'An unexpected error occurred while loading delivery records.')
        setErrorMessage(described.message)
        setErrorRequestId(described.requestId)
        setLoadState(described.code === 'permission_denied' ? 'permission-denied' : 'error')
      })

    return () => {
      cancelled = true
    }
  }, [search, channel, state, dateFrom, dateTo, reloadToken])

  const refresh = () => {
    setReloadToken((token) => token + 1)
  }

  const resetFilters = () => {
    setSearchInput('')
    setSearch('')
    setChannel('all')
    setState('all')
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

  const runRetry = async () => {
    if (!confirmRecord) {
      return
    }

    const record = confirmRecord
    setBusy(true)
    setActionError('')
    setSaveMessage('')

    try {
      const updated = await retryNotification(record.id)
      setRecords((current) => current.map((item) => (item.id === updated.id ? updated : item)))
      setSummary(getNotificationSummary())
      setSaveMessage(
        `Retry queued in demo memory for ${updated.reference}. Tracking request ${updated.requestId}.`,
      )
    } catch (error: unknown) {
      const described = describeAdapterError(error, 'The retry could not be queued. Nothing was stored.')
      setActionError(described.requestId ? `${described.message} Request ${described.requestId}.` : described.message)
    } finally {
      setBusy(false)
      setConfirmRecord(null)
    }
  }

  return (
    <main className="ops-main ops-review ops-operations">
      <header className="ops-section-head">
        <div>
          <span className="ops-kicker"><Bell size={14} aria-hidden="true" />Operations log</span>
          <h1>Notification delivery records</h1>
          <p>Inspect delivery state, failure reasons and recipient-safe summaries before confirming a retry.</p>
        </div>
        <div className="ops-actions">
          <button className="ops-button ops-button--secondary" type="button" onClick={refresh}>
            <RefreshCw size={15} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </header>

      <section className="ops-section-stats ops-review-summary" aria-label="Delivery summary">
        <article>
          <span>Total messages</span>
          <strong>{summary.total}</strong>
          <small><Database size={13} aria-hidden="true" /> Typed demo adapter</small>
        </article>
        <article>
          <span>Delivered</span>
          <strong>{summary.delivered}</strong>
          <small><CheckCircle2 size={13} aria-hidden="true" /> Provider confirmed</small>
        </article>
        <article>
          <span>Needs attention</span>
          <strong>{summary.needsAttention}</strong>
          <small><AlertTriangle size={13} aria-hidden="true" /> Failed or bounced</small>
        </article>
        <article>
          <span>Queued / sending</span>
          <strong>{summary.queued}</strong>
          <small><Clock3 size={13} aria-hidden="true" /> Awaiting confirmation</small>
        </article>
      </section>

      <section className="ops-panel ops-review-filters" aria-label="Notification filters">
        <div className="ops-review-filters__grid">
          <label className="ops-review-field">
            <span>Search</span>
            <span className="ops-search">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Reference, template or recipient"
              />
            </span>
          </label>
          <label className="ops-review-field">
            <span>Channel</span>
            <select value={channel} onChange={(event) => setChannel(event.target.value)}>
              <option value="all">All channels</option>
              {notificationChannels.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
          </label>
          <label className="ops-review-field">
            <span>Delivery state</span>
            <select value={state} onChange={(event) => setState(event.target.value)}>
              <option value="all">All states</option>
              {notificationStates.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
          </label>
          <label className="ops-review-field">
            <span>Created from</span>
            <input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} />
          </label>
          <label className="ops-review-field">
            <span>Created to</span>
            <input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
          </label>
        </div>
        <div className="ops-review-filters__foot">
          <span className="ops-review-count">
            {loadState === 'ready'
              ? `${records.length} matching delivery record${records.length === 1 ? '' : 's'}`
              : 'Loading delivery records…'}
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
          <ScenarioControl value={scenario} onChange={changeScenario} />
        </div>
      </section>

      <section className="ops-panel ops-review-list">
        <div className="ops-panel__head">
          <div>
            <span className="ops-kicker">Delivery log</span>
            <h2>Notification records</h2>
            <p>Recipients are masked. Provider credentials and tokens are never stored in these records.</p>
          </div>
        </div>

        {saveMessage ? <div className="ops-list-notice"><InlineNotice variant="success" message={saveMessage} onDismiss={() => setSaveMessage('')} /></div> : null}
        {actionError ? <div className="ops-list-notice"><InlineNotice variant="error" message={actionError} onDismiss={() => setActionError('')} /></div> : null}

        {loadState === 'loading' ? <OpsSkeleton /> : null}

        {loadState === 'permission-denied' ? (
          <OpsStatePanel
            variant="permission"
            title="Permission denied"
            message={errorMessage}
            requestId={errorRequestId ?? undefined}
            onRetry={refresh}
            onReset={clearDemoState}
          />
        ) : null}

        {loadState === 'error' ? (
          <OpsStatePanel
            variant="error"
            title="Delivery records could not be loaded"
            message={errorMessage}
            requestId={errorRequestId ?? undefined}
            onRetry={refresh}
            onReset={clearDemoState}
          />
        ) : null}

        {loadState === 'ready' && records.length === 0 ? (
          <OpsStatePanel
            variant="empty"
            title={scenario === 'empty' ? 'No messages in this demo state' : 'No messages match these filters'}
            message={
              scenario === 'empty'
                ? 'The demo adapter is returning an empty delivery log. Clear the preview state to restore the sample records.'
                : 'Adjust or clear the search and filters to see more delivery records.'
            }
            onReset={scenario === 'empty' ? clearDemoState : resetFilters}
            resetLabel={scenario === 'empty' ? 'Clear demo state' : 'Clear filters'}
          />
        ) : null}

        {loadState === 'ready' && records.length > 0 ? (
          <div className="ops-table-wrap">
            <table className="ops-table ops-review-table ops-operations-table">
              <thead>
                <tr>
                  <th>Message</th>
                  <th>Channel</th>
                  <th>Recipient</th>
                  <th>Related record</th>
                  <th>State</th>
                  <th>Failure reason</th>
                  <th>Attempts</th>
                  <th><span className="ops-visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.id}>
                    <td data-label="Message">
                      <strong>{record.template}</strong>
                      <small className="ops-table-sub"><code>{record.reference}</code></small>
                    </td>
                    <td data-label="Channel">{record.channel.replaceAll('_', ' ')}</td>
                    <td data-label="Recipient">
                      <span className="ops-recipient"><LockKeyhole size={12} aria-hidden="true" />{record.recipientMasked}</span>
                    </td>
                    <td data-label="Related record">{record.relatedReference}</td>
                    <td data-label="State"><DeliveryBadge state={record.state} /></td>
                    <td data-label="Failure reason">
                      {record.failureReason ? (
                        <span className="ops-failure-cell" title={record.failureReason}>
                          <strong>{record.failureCode ?? 'Failure'}</strong>
                          <small>{record.failureReason}</small>
                        </span>
                      ) : (
                        <span className="ops-muted">None</span>
                      )}
                    </td>
                    <td data-label="Attempts">{record.attempts}</td>
                    <td>
                      <span className="ops-row-actions">
                        {canRetryNotification(record) ? (
                          <button
                            className="ops-icon ops-icon--quiet"
                            type="button"
                            onClick={() => { setActionError(''); setConfirmRecord(record) }}
                            aria-label={`Retry ${record.reference}`}
                            title="Retry delivery"
                          >
                            <RotateCcw size={15} aria-hidden="true" />
                          </button>
                        ) : null}
                        <Link
                          className="ops-icon ops-icon--quiet"
                          to={adminSectionPath('notifications', record.id)}
                          aria-label={`Open ${record.reference}`}
                        >
                          <ArrowUpRight size={16} aria-hidden="true" />
                        </Link>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <ConfirmDialog
        open={confirmRecord !== null}
        title={`Retry ${confirmRecord?.reference ?? ''}?`}
        lead="Retries are simulated. In production this calls a server-side endpoint after an active-admin check."
        body={
          confirmRecord
            ? `The ${confirmRecord.channel} message to ${confirmRecord.recipientMasked} will be queued again after failure “${confirmRecord.failureCode ?? 'unknown'}”. The previous failure is kept in this record's history.`
            : 'Confirm the retry.'
        }
        confirmLabel="Confirm retry"
        busyLabel="Retrying…"
        tone="primary"
        busy={busy}
        titleId="operations-retry-confirm-title"
        onClose={() => setConfirmRecord(null)}
        onConfirm={() => { void runRetry() }}
      />

      <p className="ops-note">
        Typed demo adapter — delivery attempts and tracking request IDs are simulated. Suppressed messages
        cannot be retried.
      </p>
    </main>
  )
}
