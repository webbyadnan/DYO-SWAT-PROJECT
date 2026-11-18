import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  CheckCircle2,
  Clock3,
  Info,
  LockKeyhole,
  RefreshCw,
  RotateCcw,
} from 'lucide-react'
import { adminSectionPath } from '../adminPaths'
import {
  describeAdapterError,
  getDemoScenario,
  getNotification,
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
  formatDateTime,
  getNotificationMeta,
  operationSlugForReference,
  type NotificationRecord,
} from './operationsTypes'
import '../reviews/ReviewPages.css'
import './OperationsPages.css'

type DetailLoadState = 'loading' | 'ready' | 'not-found' | 'error' | 'permission-denied'

export default function NotificationDetailPage({ recordId }: { recordId: string }) {
  const navigate = useNavigate()
  const [record, setRecord] = useState<NotificationRecord | null>(null)
  const [loadState, setLoadState] = useState<DetailLoadState>('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [errorRequestId, setErrorRequestId] = useState<string | null>(null)
  const [scenario, setScenario] = useState<DemoScenario>(getDemoScenario())
  const [reloadToken, setReloadToken] = useState(0)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoadState('loading')
    setErrorMessage('')
    setErrorRequestId(null)
    setSaveMessage('')
    setActionError('')

    getNotification(recordId)
      .then((found) => {
        if (cancelled) {
          return
        }

        if (!found) {
          setRecord(null)
          setLoadState('not-found')
          return
        }

        setRecord(found)
        setLoadState('ready')
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return
        }

        const described = describeAdapterError(error, 'An unexpected error occurred while loading this delivery record.')
        setErrorMessage(described.message)
        setErrorRequestId(described.requestId)
        setLoadState(described.code === 'permission_denied' ? 'permission-denied' : 'error')
      })

    return () => {
      cancelled = true
    }
  }, [recordId, reloadToken])

  const refresh = () => {
    setReloadToken((token) => token + 1)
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
    if (!record) {
      return
    }

    setBusy(true)
    setActionError('')
    setSaveMessage('')

    try {
      const updated = await retryNotification(record.id)
      setRecord(updated)
      setSaveMessage(
        `Retry queued in demo memory. Follow-up will use tracking request ${updated.requestId}.`,
      )
    } catch (error: unknown) {
      const described = describeAdapterError(error, 'The retry could not be queued. Nothing was stored.')
      setActionError(described.requestId ? `${described.message} Request ${described.requestId}.` : described.message)
    } finally {
      setBusy(false)
      setConfirmOpen(false)
    }
  }

  const backLink = adminSectionPath('notifications')
  const relatedSlug = record ? operationSlugForReference(record.relatedReference) : null

  return (
    <main className="ops-main ops-review ops-operations ops-request-detail">
      <nav className="ops-detail-breadcrumb" aria-label="Breadcrumb">
        <Link to={backLink}>
          <ArrowLeft size={15} aria-hidden="true" />
          Back to notification records
        </Link>
      </nav>

      <header className="ops-section-head ops-detail-head">
        <div>
          <span className="ops-kicker"><Bell size={14} aria-hidden="true" />Operations log</span>
          <h1>{record ? record.template : `Loading ${recordId}`}</h1>
          <p>{record ? `${record.reference} · ${record.channel.replaceAll('_', ' ')} · ${formatDateTime(record.createdAt)}` : 'Loading delivery record…'}</p>
        </div>
        <div className="ops-actions">
          <ScenarioControl value={scenario} onChange={changeScenario} />
          <button className="ops-button ops-button--secondary" type="button" onClick={refresh} disabled={loadState === 'loading'}>
            <RefreshCw size={15} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </header>

      {loadState === 'loading' ? <OpsSkeleton rows={4} /> : null}

      {loadState === 'permission-denied' ? (
        <OpsStatePanel variant="permission" title="Permission denied" message={errorMessage} requestId={errorRequestId ?? undefined} onRetry={refresh} onReset={clearDemoState} />
      ) : null}

      {loadState === 'error' ? (
        <OpsStatePanel variant="error" title="Delivery record could not be loaded" message={errorMessage} requestId={errorRequestId ?? undefined} onRetry={refresh} onReset={clearDemoState} />
      ) : null}

      {loadState === 'not-found' ? (
        <OpsStatePanel
          variant="empty"
          title="Delivery record not found"
          message="This notification does not exist, or the demo adapter is returning an empty log. Return to the delivery records to choose another one."
          onReset={() => navigate(backLink)}
          resetLabel="Back to delivery records"
        />
      ) : null}

      {loadState === 'ready' && record ? (
        <>
          {saveMessage ? <InlineNotice variant="success" message={saveMessage} onDismiss={() => setSaveMessage('')} /> : null}
          {actionError ? <InlineNotice variant="error" message={actionError} onDismiss={() => setActionError('')} /> : null}

          <div className="ops-detail-grid">
            <div className="ops-detail-primary">
              <section className="ops-panel ops-detail-card">
                <div className="ops-detail-card__head ops-detail-applicant">
                  <span className="ops-avatar ops-avatar--large ops-delivery-icon"><Bell size={20} aria-hidden="true" /></span>
                  <div>
                    <span className="ops-kicker">Delivery record</span>
                    <h2>{record.reference}</h2>
                    <p>{getNotificationMeta(record.state).summary}</p>
                  </div>
                  <DeliveryBadge state={record.state} />
                </div>
                <dl className="ops-detail-facts">
                  <div><dt>Channel</dt><dd>{record.channel.replaceAll('_', ' ')}</dd></div>
                  <div><dt>Template</dt><dd>{record.template}</dd></div>
                  <div><dt>Recipient</dt><dd><span className="ops-recipient"><LockKeyhole size={12} aria-hidden="true" />{record.recipientMasked}</span></dd></div>
                  <div><dt>Provider</dt><dd>{record.provider}</dd></div>
                  <div><dt>Attempts</dt><dd>{record.attempts}</dd></div>
                  <div><dt>Tracking request</dt><dd><code>{record.requestId}</code></dd></div>
                  <div><dt>Created</dt><dd>{formatDateTime(record.createdAt)}</dd></div>
                  <div><dt>Delivered</dt><dd>{record.deliveredAt ? formatDateTime(record.deliveredAt) : 'Not confirmed'}</dd></div>
                  <div className="ops-detail-facts__wide">
                    <dt>Related record</dt>
                    <dd>
                      {relatedSlug ? (
                        <Link to={adminSectionPath(relatedSlug, record.relatedReference)}>
                          {record.relatedReference} · {record.relatedKind}
                        </Link>
                      ) : (
                        <span><code>{record.relatedReference}</code> · {record.relatedKind}</span>
                      )}
                    </dd>
                  </div>
                </dl>
              </section>

              {record.failureReason ? (
                <section className="ops-panel ops-detail-card ops-failure-card">
                  <div className="ops-detail-card__head">
                    <span className="ops-kicker">Delivery problem</span>
                    <h2>Failure reason</h2>
                  </div>
                  <div className="ops-failure-detail">
                    <AlertCircle size={18} aria-hidden="true" />
                    <div>
                      <strong>{record.failureCode ?? 'Delivery failed'}</strong>
                      <p>{record.failureReason}</p>
                      <small>
                        No provider key, token, password or full contact address is stored in this record.
                      </small>
                    </div>
                  </div>
                </section>
              ) : null}

              <section className="ops-panel ops-detail-card ops-history">
                <div className="ops-detail-card__head">
                  <span className="ops-kicker">Provider events</span>
                  <h2>Delivery attempts</h2>
                </div>
                <ol className="ops-timeline">
                  {record.history.map((attempt) => (
                    <li key={attempt.id}>
                      <span className={`ops-timeline__dot ops-timeline__dot--${getNotificationMeta(attempt.state).tone}`} />
                      <div>
                        <strong>{getNotificationMeta(attempt.state).label}</strong>
                        <small>{formatDateTime(attempt.at)} · Request {attempt.requestId}</small>
                        <p>{attempt.detail}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            </div>

            <aside className="ops-detail-aside">
              <section className="ops-panel ops-detail-card ops-decision">
                <div className="ops-detail-card__head">
                  <span className="ops-kicker">Recovery</span>
                  <h2>Retry delivery</h2>
                </div>
                <div className="ops-decision__current">
                  <DeliveryBadge state={record.state} />
                  <p>
                    {canRetryNotification(record)
                      ? 'This message failed or bounced. A confirmed retry is available.'
                      : 'This delivery state is not retryable. Only failed or bounced messages can be queued again.'}
                  </p>
                </div>
                <div className="ops-decision__actions">
                  <button
                    className="ops-button ops-button--primary"
                    type="button"
                    onClick={() => { setActionError(''); setConfirmOpen(true) }}
                    disabled={!canRetryNotification(record) || busy}
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    {busy ? 'Retrying…' : 'Retry delivery'}
                  </button>
                </div>
                <div className="ops-decision__lock">
                  <LockKeyhole size={14} aria-hidden="true" />
                  <p>Retries are simulated in memory and must be confirmed before anything changes.</p>
                </div>
              </section>

              <section className="ops-panel ops-detail-card ops-detail-security">
                <div className="ops-detail-security__icon"><Info size={18} aria-hidden="true" /></div>
                <div>
                  <strong>Safe by design</strong>
                  <p>
                    Tracking request IDs are for support, not credentials. Production retries call a server-side
                    endpoint that re-checks administrator authorization.
                  </p>
                </div>
              </section>

              <section className="ops-panel ops-detail-card ops-detail-security">
                <div className="ops-detail-security__icon"><CheckCircle2 size={18} aria-hidden="true" /></div>
                <div>
                  <strong>Related workflow</strong>
                  <p>
                    {relatedSlug
                      ? 'Open the linked service request to review the original context before contacting the requester.'
                      : 'This delivery belongs to an earlier demo record outside the current service queues.'}
                  </p>
                </div>
              </section>

              <section className="ops-panel ops-detail-card ops-detail-security">
                <div className="ops-detail-security__icon"><Clock3 size={18} aria-hidden="true" /></div>
                <div>
                  <strong>Audit trail</strong>
                  <p>Confirmed retries append a safe audit entry with the administrator, action, entity and timestamp.</p>
                </div>
              </section>
            </aside>
          </div>
        </>
      ) : null}

      <ConfirmDialog
        open={confirmOpen}
        title={`Retry ${record?.reference ?? ''}?`}
        lead="Retries are simulated. In production this calls a server-side endpoint after an active-admin check."
        body={
          record
            ? `The ${record.channel} message to ${record.recipientMasked} will be queued again after “${record.failureCode ?? 'unknown'}”. The previous failure stays in the attempt history.`
            : 'Confirm the retry.'
        }
        confirmLabel="Confirm retry"
        busyLabel="Retrying…"
        tone="primary"
        busy={busy}
        titleId="operations-notification-retry-title"
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => { void runRetry() }}
      />

      <p className="ops-note">
        Typed demo adapter — delivery records are synthetic and every retry is visibly simulated in memory.
      </p>
    </main>
  )
}
