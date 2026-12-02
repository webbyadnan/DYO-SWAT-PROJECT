import { useEffect, useState } from 'react'
import { AlertTriangle, ArrowRight, Bell, Inbox, RefreshCw, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { describeAdapterError, listNotifications, type NotificationSummary } from '../operations/operationsAdapter'
import { getNotificationMeta, type NotificationRecord } from '../operations/operationsTypes'

type NotificationLoad =
  | { status: 'idle' | 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; items: NotificationRecord[]; summary: NotificationSummary }

const emptySummary: NotificationSummary = { total: 0, delivered: 0, needsAttention: 0, queued: 0 }

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'
  return date.toLocaleString('en-PK', { day: '2-digit', month: 'short', hour: 'numeric', minute: '2-digit' })
}

export default function AdminNotificationCenter({ base }: { base: string }) {
  const navigate = useNavigate()
  const [hovered, setHovered] = useState(false)
  const [pinned, setPinned] = useState(false)
  const [load, setLoad] = useState<NotificationLoad>({ status: 'idle' })
  const [attempt, setAttempt] = useState(0)
  const open = hovered || pinned

  useEffect(() => {
    if (!open || load.status === 'ready' || load.status === 'loading' || (load.status === 'error' && attempt === 0)) return
    let active = true
    setLoad({ status: 'loading' })
    void listNotifications({ page: 1, pageSize: 5 })
      .then(result => {
        if (active) setLoad({ status: 'ready', items: result.items, summary: result.summary })
      })
      .catch((error: unknown) => {
        if (!active) return
        setLoad({ status: 'error', message: describeAdapterError(error, 'Notifications are temporarily unavailable.').message })
      })
    return () => { active = false }
  }, [open, attempt])

  useEffect(() => {
    if (!pinned) return
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPinned(false)
    }
    document.addEventListener('keydown', close)
    return () => document.removeEventListener('keydown', close)
  }, [pinned])

  const close = () => {
    setHovered(false)
    setPinned(false)
  }
  const openAll = () => {
    close()
    void navigate(`${base}/notifications`)
  }
  const openRecord = (record: NotificationRecord) => {
    close()
    void navigate(`${base}/notifications/${encodeURIComponent(record.id)}`)
  }
  const summary = load.status === 'ready' ? load.summary : emptySummary

  return <div
    className="ops-notification-center"
    onMouseEnter={() => setHovered(true)}
    onMouseLeave={() => setHovered(false)}
    onFocus={() => setHovered(true)}
    onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setHovered(false)
    }}
  >
    <button
      className="ops-icon ops-bell"
      type="button"
      aria-label="Open notification center"
      aria-expanded={open}
      aria-controls="ops-notification-panel"
      onClick={() => setPinned(value => !value)}
    >
      <Bell size={18} />
      {summary.needsAttention > 0 ? <span aria-hidden="true" /> : null}
    </button>

    {pinned ? <button className="ops-notification-backdrop" type="button" aria-label="Close notification center" onClick={close} /> : null}
    {open ? <aside className="ops-notification-panel" id="ops-notification-panel" role="dialog" aria-label="Notification center">
      <header className="ops-notification-panel__head">
        <span><Bell size={20} /></span>
        <div><strong>Notification center</strong><small>Latest delivery activity</small></div>
        <button type="button" aria-label="Close notification center" onClick={close}><X size={18} /></button>
      </header>

      {load.status === 'ready' ? <div className="ops-notification-summary" aria-label="Notification delivery summary">
        <span><strong>{summary.total}</strong><small>Total</small></span>
        <span><strong>{summary.queued}</strong><small>In progress</small></span>
        <span data-alert={summary.needsAttention > 0 || undefined}><strong>{summary.needsAttention}</strong><small>Attention</small></span>
      </div> : null}

      {load.status === 'loading' || load.status === 'idle' ? <div className="ops-notification-progress" role="status"><span />Preparing recent notifications…</div> : null}
      {load.status === 'error' ? <div className="ops-notification-error" role="alert"><AlertTriangle size={20} /><strong>Couldn’t load notifications</strong><p>{load.message}</p><button type="button" onClick={() => setAttempt(value => value + 1)}><RefreshCw size={15} />Try again</button></div> : null}
      {load.status === 'ready' && !load.items.length ? <div className="ops-notification-empty"><Inbox size={24} /><strong>You’re all caught up</strong><p>No notification delivery records are available.</p></div> : null}
      {load.status === 'ready' && load.items.length ? <div className="ops-notification-list">{load.items.map(record => {
        const meta = getNotificationMeta(record.state)
        return <button type="button" key={record.id} onClick={() => openRecord(record)}>
          <span className="ops-notification-list__icon" data-tone={meta.tone}><Bell size={17} /></span>
          <span className="ops-notification-list__copy"><strong>{record.template}</strong><small>{record.recipientMasked} · {formatDate(record.createdAt)}</small><em>{record.reference}</em></span>
          <span className="ops-notification-list__status" data-tone={meta.tone}>{meta.label}</span>
        </button>
      })}</div> : null}

      <footer><button type="button" onClick={openAll}>View all notification records <ArrowRight size={16} /></button></footer>
    </aside> : null}
  </div>
}
