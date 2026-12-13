import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, ArrowRight, Bell, CheckCheck, Inbox, Mail, RefreshCw, Trash2, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { clearNotifications, describeAdapterError, listNotifications, listOperations, type NotificationSummary } from '../operations/operationsAdapter'
import { getNotificationMeta, getStatusMeta, type NotificationRecord, type OperationRecord } from '../operations/operationsTypes'

type NotificationFeedItem =
  | { kind: 'delivery'; createdAt: string; record: NotificationRecord }
  | { kind: 'contact'; createdAt: string; record: OperationRecord }

type NotificationLoad =
  | { status: 'idle' | 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; items: NotificationFeedItem[]; summary: NotificationSummary; awaitingContacts: number }

interface NotificationPanelMemory {
  read: string[]
  clearedAt: string | null
}

const emptySummary: NotificationSummary = { total: 0, delivered: 0, needsAttention: 0, queued: 0 }
const emptyMemory: NotificationPanelMemory = { read: [], clearedAt: null }
const memoryPrefix = 'dyo-admin-notification-panel'

function memoryKey(account: string): string {
  const normalized = account.trim().toLowerCase()
  return `${memoryPrefix}:${normalized || 'admin'}`
}

function readMemory(key: string): NotificationPanelMemory {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return emptyMemory
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return emptyMemory
    const value = parsed as Record<string, unknown>
    const read = Array.isArray(value.read)
      ? value.read.filter((entry): entry is string => typeof entry === 'string')
      : []
    const clearedAt = typeof value.clearedAt === 'string' && !Number.isNaN(new Date(value.clearedAt).getTime())
      ? value.clearedAt
      : null
    return { read, clearedAt }
  } catch {
    return emptyMemory
  }
}

function storeMemory(key: string, memory: NotificationPanelMemory): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(memory))
  } catch {
    // Keep the current-session state if browser storage is unavailable.
  }
}

function itemKey(item: NotificationFeedItem): string {
  return `${item.kind}:${item.record.id}`
}

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'
  return date.toLocaleString('en-PK', { day: '2-digit', month: 'short', hour: 'numeric', minute: '2-digit' })
}

export default function AdminNotificationCenter({ base, account = 'admin' }: { base: string; account?: string }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [load, setLoad] = useState<NotificationLoad>({ status: 'idle' })
  const [attempt, setAttempt] = useState(0)
  const [clearing, setClearing] = useState(false)
  const [memory, setMemory] = useState<NotificationPanelMemory>(() => readMemory(memoryKey(account)))
  const hasLoaded = useRef(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    storeMemory(memoryKey(account), memory)
  }, [account, memory])

  useEffect(() => {
    if (!open && hasLoaded.current) return
    let active = true
    setLoad(current => (current.status === 'ready' ? current : { status: 'loading' }))
    void Promise.all([
      listNotifications({ page: 1, pageSize: 5 }),
      listOperations({ kind: 'contact-message', page: 1, pageSize: 5 }),
    ])
      .then(([deliveries, contacts]) => {
        const items: NotificationFeedItem[] = [
          ...deliveries.items.map(record => ({ kind: 'delivery' as const, createdAt: record.createdAt, record })),
          ...contacts.items.map(record => ({ kind: 'contact' as const, createdAt: record.submittedAt, record })),
        ]
          .sort((first, second) => new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime())
          .slice(0, 5)
        const awaitingContacts = contacts.summary.awaiting
        if (active) {
          hasLoaded.current = true
          setLoad({ status: 'ready', items, summary: deliveries.summary, awaitingContacts })
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setLoad({ status: 'error', message: describeAdapterError(error, 'Notifications are temporarily unavailable.').message })
      })
    return () => { active = false }
  }, [open, attempt])

  useEffect(() => {
    if (!open) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const node = rootRef.current
      if (node && event.target instanceof Node && node.contains(event.target)) return
      setOpen(false)
    }
    document.addEventListener('keydown', closeOnEscape)
    document.addEventListener('pointerdown', closeOnOutsidePointer, true)
    return () => {
      document.removeEventListener('keydown', closeOnEscape)
      document.removeEventListener('pointerdown', closeOnOutsidePointer, true)
    }
  }, [open])

  const close = () => {
    setOpen(false)
  }
  const openAll = () => {
    close()
    void navigate(`${base}/notifications`)
  }
  const openRecord = (item: NotificationFeedItem) => {
    close()
    void navigate(item.kind === 'contact'
      ? `${base}/contact-messages/${encodeURIComponent(item.record.id)}`
      : `${base}/notifications/${encodeURIComponent(item.record.id)}`)
  }
  const summary = load.status === 'ready' ? load.summary : emptySummary
  const awaitingContacts = load.status === 'ready' ? load.awaitingContacts : 0
  const feedItems = load.status === 'ready' ? load.items : []
  const clearedTime = memory.clearedAt ? new Date(memory.clearedAt).getTime() : 0
  const visibleItems = feedItems.filter(item => {
    if (!clearedTime) return true
    const createdAt = new Date(item.createdAt).getTime()
    return Number.isFinite(createdAt) && createdAt > clearedTime
  })
  const readKeys = new Set(memory.read)
  const unreadCount = visibleItems.reduce(
    (count, item) => count + (readKeys.has(itemKey(item)) ? 0 : 1),
    0,
  )

  const markAllRead = () => {
    if (!visibleItems.length) return
    setMemory(current => ({
      ...current,
      read: Array.from(new Set([...current.read, ...visibleItems.map(itemKey)])).slice(-250),
    }))
  }

  const clearAll = async () => {
    if (clearing) return
    const clearedAt = new Date().toISOString()
    setMemory({ read: [], clearedAt })
    setClearing(true)
    try {
      await clearNotifications()
      setAttempt(value => value + 1)
    } catch {
      // The local cut-off still prevents old request activity from returning
      // in this administrator's notification panel.
    } finally {
      setClearing(false)
    }
  }

  return <div className="ops-notification-center" ref={rootRef}>
    <button
      className="ops-icon ops-bell"
      type="button"
      aria-label={unreadCount > 0 ? `Open notification center, ${unreadCount} unread` : 'Open notification center'}
      aria-expanded={open}
      aria-controls="ops-notification-panel"
      onClick={() => setOpen(value => !value)}
    >
      <Bell size={18} />
      {unreadCount > 0 ? <span className="ops-bell__count" aria-hidden="true">{unreadCount > 99 ? '99+' : unreadCount}</span> : null}
    </button>

    {open ? <button className="ops-notification-backdrop" type="button" aria-label="Close notification center" onClick={close} /> : null}
    {open ? <aside className="ops-notification-panel" id="ops-notification-panel" role="dialog" aria-label="Notification center">
      <header className="ops-notification-panel__head">
        <span><Bell size={20} /></span>
        <div><strong>Notification center</strong><small>Latest requests and delivery activity</small></div>
        <button type="button" aria-label="Close notification center" onClick={close}><X size={18} /></button>
      </header>

      <div className="ops-notification-actions">
        <button type="button" onClick={markAllRead} disabled={!unreadCount}><CheckCheck size={15} />Mark all as read</button>
        <button type="button" onClick={() => void clearAll()} disabled={!visibleItems.length || clearing}><Trash2 size={15} />{clearing ? 'Clearing…' : 'Clear all'}</button>
      </div>

      {load.status === 'ready' ? <div className="ops-notification-summary" aria-label="Notification delivery summary">
        <span><strong>{visibleItems.length}</strong><small>Recent</small></span>
        <span data-alert={awaitingContacts > 0 || undefined}><strong>{awaitingContacts}</strong><small>New requests</small></span>
        <span data-alert={summary.needsAttention > 0 || undefined}><strong>{summary.needsAttention}</strong><small>Delivery issues</small></span>
      </div> : null}

      {load.status === 'loading' || load.status === 'idle' ? <div className="ops-notification-progress" role="status"><span />Preparing recent notifications…</div> : null}
      {load.status === 'error' ? <div className="ops-notification-error" role="alert"><AlertTriangle size={20} /><strong>Couldn’t load notifications</strong><p>{load.message}</p><button type="button" onClick={() => setAttempt(value => value + 1)}><RefreshCw size={15} />Try again</button></div> : null}
      {load.status === 'ready' && !visibleItems.length ? <div className="ops-notification-empty"><Inbox size={24} /><strong>{memory.clearedAt ? 'Notifications cleared' : 'You’re all caught up'}</strong><p>{memory.clearedAt ? 'Cleared notifications stay hidden. New activity will appear here.' : 'No recent requests or delivery records are available.'}</p></div> : null}
      {load.status === 'ready' && visibleItems.length ? <div className="ops-notification-list">{visibleItems.map(item => {
        const unread = !readKeys.has(itemKey(item))
        if (item.kind === 'contact') {
          const meta = getStatusMeta(item.record.status)
          return <button type="button" data-unread={unread || undefined} key={`contact-${item.record.id}`} onClick={() => openRecord(item)}>
            <span className="ops-notification-list__icon" data-tone={meta.tone}><Mail size={17} /></span>
            <span className="ops-notification-list__copy"><strong>New contact message</strong><small>{item.record.requesterName} · {formatDate(item.record.submittedAt)}</small><em>{item.record.reference}</em></span>
            <span className="ops-notification-list__status" data-tone={meta.tone}>{meta.label}</span>
          </button>
        }
        const meta = getNotificationMeta(item.record.state)
        return <button type="button" data-unread={unread || undefined} key={`delivery-${item.record.id}`} onClick={() => openRecord(item)}>
          <span className="ops-notification-list__icon" data-tone={meta.tone}><Bell size={17} /></span>
          <span className="ops-notification-list__copy"><strong>{item.record.template}</strong><small>{item.record.recipientMasked} · {formatDate(item.record.createdAt)}</small><em>{item.record.reference}</em></span>
          <span className="ops-notification-list__status" data-tone={meta.tone}>{meta.label}</span>
        </button>
      })}</div> : null}

      <footer><button type="button" onClick={() => { close(); void navigate(`${base}/contact-messages`) }}>View contact messages <ArrowRight size={16} /></button><button type="button" onClick={openAll}>Delivery records <ArrowRight size={16} /></button></footer>
    </aside> : null}
  </div>
}
