import { AlertTriangle, Check, Clock3, Inbox, LockKeyhole, RefreshCw, ShieldX } from 'lucide-react'
import ModalDialog from '../../components/ui/ModalDialog'
import { getStatusMeta, type ReviewActionDefinition, type ReviewKind, type ReviewStatus } from './reviewTypes'

export function StatusBadge({ kind, status }: { kind: ReviewKind; status: ReviewStatus }) {
  const meta = getStatusMeta(kind, status)

  return (
    <span className={`ops-status ops-status--${meta.tone}`} title={meta.summary}>
      {meta.label}
    </span>
  )
}

export function ConsentIndicator({ given }: { given: boolean }) {
  return (
    <span
      className={`ops-consent ${given ? 'ops-consent--given' : 'ops-consent--pending'}`}
      title={given ? 'Consent recorded' : 'Consent not recorded'}
    >
      {given ? <Check size={12} aria-hidden="true" /> : <Clock3 size={12} aria-hidden="true" />}
      {given ? 'Recorded' : 'Pending'}
    </span>
  )
}

export function DocumentIndicator({ count }: { count: number }) {
  return (
    <span className="ops-doc-indicator" title="Protected documents stored in private storage">
      <LockKeyhole size={12} aria-hidden="true" />
      {count} protected
    </span>
  )
}

interface ReviewStatePanelProps {
  variant: 'empty' | 'error' | 'permission'
  title: string
  message: string
  requestId?: string
  onRetry?: () => void
  onReset?: () => void
  resetLabel?: string
}

export function ReviewStatePanel({
  variant,
  title,
  message,
  requestId,
  onRetry,
  onReset,
  resetLabel = 'Clear filters',
}: ReviewStatePanelProps) {
  const Icon = variant === 'permission' ? ShieldX : variant === 'error' ? AlertTriangle : Inbox

  return (
    <section
      className={`ops-state ops-state--${variant}`}
      role={variant === 'empty' ? 'status' : 'alert'}
    >
      <span className="ops-state__icon">
        <Icon size={26} aria-hidden="true" />
      </span>
      <h2>{title}</h2>
      <p>{message}</p>
      {requestId ? <code>Request {requestId}</code> : null}
      {onRetry || onReset ? (
        <div className="ops-state__actions">
          {onRetry ? (
            <button className="ops-button ops-button--primary" type="button" onClick={onRetry}>
              <RefreshCw size={15} aria-hidden="true" />
              Try again
            </button>
          ) : null}
          {onReset ? (
            <button className="ops-button ops-button--secondary" type="button" onClick={onReset}>
              {resetLabel}
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}

export function QueueSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="ops-skeleton" role="status" aria-live="polite">
      <span className="ops-visually-hidden">Loading review records…</span>
      {Array.from({ length: rows }, (_, index) => (
        <div className="ops-skeleton__row" key={index} aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
      ))}
    </div>
  )
}

export function ListPagination({
  page,
  pageSize,
  total,
  onPageChange,
  noun = 'records',
}: {
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
  noun?: string
}) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize))

  return (
    <nav className="ops-list-pagination" aria-label="Pagination">
      <span>
        Page {page} of {pageCount} · {total} {noun}
      </span>
      <div className="ops-list-pagination__actions">
        <button
          className="ops-button ops-button--secondary"
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
        >
          Previous
        </button>
        <button
          className="ops-button ops-button--secondary"
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pageCount}
        >
          Next
        </button>
      </div>
    </nav>
  )
}

interface ConfirmActionDialogProps {
  open: boolean
  action: ReviewActionDefinition | null
  reference: string
  busy: boolean
  onClose: () => void
  onConfirm: () => void
}

function confirmationCopy(action: ReviewActionDefinition | null): string {
  if (!action) {
    return 'Confirm this action.'
  }

  switch (action.id) {
    case 'archive':
      return 'The record leaves the active queue but stays available for audit and reference.'
    case 'reject':
      return 'The decision is added to the status history. It can only be changed by applying another status action.'
    case 'publish':
      return 'The approved public projection becomes visible on the public youth registry.'
    case 'unpublish':
      return 'The public listing is removed while the private profile is kept.'
    default:
      return 'The change is applied to the record and logged in its status history.'
  }
}

export function ConfirmActionDialog({
  open,
  action,
  reference,
  busy,
  onClose,
  onConfirm,
}: ConfirmActionDialogProps) {
  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      eyebrow="Confirm action"
      title={action ? `${action.label} ${reference}?` : 'Confirm action'}
      lead="This change is saved to the protected service and added to the audit trail."
      titleId="review-confirm-title"
    >
      <div className="ops-confirm">
        <p>{confirmationCopy(action)}</p>
        <div className="ops-confirm__actions">
          <button className="ops-button ops-button--secondary" type="button" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button
            className={`ops-button ${action?.tone === 'danger' ? 'ops-button--danger' : 'ops-button--primary'}`}
            type="button"
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? 'Applying…' : action?.label ?? 'Confirm'}
          </button>
        </div>
      </div>
    </ModalDialog>
  )
}
