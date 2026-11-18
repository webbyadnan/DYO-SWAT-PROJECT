import { AlertTriangle, CheckCircle2, Inbox, RefreshCw, ShieldX, X } from 'lucide-react'
import ModalDialog from '../../components/ui/ModalDialog'
import type { DemoScenario } from './operationsAdapter'
import {
  getNotificationMeta,
  getResponseMeta,
  getStatusMeta,
  type NotificationState,
  type OperationStatus,
  type ResponseStatus,
} from './operationsTypes'

export function OpsStatusBadge({ status }: { status: OperationStatus }) {
  const meta = getStatusMeta(status)

  return (
    <span className={`ops-status ops-status--${meta.tone}`} title={meta.summary}>
      {meta.label}
    </span>
  )
}

export function ResponseBadge({ value }: { value: ResponseStatus }) {
  const meta = getResponseMeta(value)

  return (
    <span className={`ops-status ops-status--${meta.tone}`} title={meta.summary}>
      {meta.label}
    </span>
  )
}

export function DeliveryBadge({ state }: { state: NotificationState }) {
  const meta = getNotificationMeta(state)

  return (
    <span className={`ops-status ops-status--${meta.tone}`} title={meta.summary}>
      {meta.label}
    </span>
  )
}

export function ScenarioControl({
  value,
  onChange,
}: {
  value: DemoScenario
  onChange: (next: DemoScenario) => void
}) {
  return (
    <label className="ops-review-scenario">
      <span>Preview state</span>
      <select value={value} onChange={(event) => onChange(event.target.value as DemoScenario)}>
        <option value="normal">Normal</option>
        <option value="empty">Empty</option>
        <option value="permission-denied">Permission denied</option>
        <option value="error">Error</option>
      </select>
    </label>
  )
}

interface OpsStatePanelProps {
  variant: 'empty' | 'error' | 'permission'
  title: string
  message: string
  requestId?: string
  onRetry?: () => void
  onReset?: () => void
  resetLabel?: string
}

export function OpsStatePanel({
  variant,
  title,
  message,
  requestId,
  onRetry,
  onReset,
  resetLabel = 'Clear demo state',
}: OpsStatePanelProps) {
  const Icon = variant === 'permission' ? ShieldX : variant === 'error' ? AlertTriangle : Inbox

  return (
    <section className={`ops-state ops-state--${variant}`} role={variant === 'empty' ? 'status' : 'alert'}>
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

export function OpsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="ops-skeleton" role="status" aria-live="polite">
      <span className="ops-visually-hidden">Loading operations records…</span>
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

export function InlineNotice({
  variant,
  message,
  onDismiss,
}: {
  variant: 'success' | 'error'
  message: string
  onDismiss: () => void
}) {
  const Icon = variant === 'success' ? CheckCircle2 : AlertTriangle

  return (
    <div className={variant === 'success' ? 'ops-save-notice' : 'ops-action-error'} role={variant === 'success' ? 'status' : 'alert'}>
      <Icon size={16} aria-hidden="true" />
      <span>{message}</span>
      <button type="button" onClick={onDismiss} aria-label="Dismiss message">
        <X size={14} aria-hidden="true" />
      </button>
    </div>
  )
}

interface ConfirmDialogProps {
  open: boolean
  title: string
  lead: string
  body: string
  confirmLabel: string
  tone: 'primary' | 'danger'
  busy: boolean
  busyLabel?: string
  titleId: string
  onClose: () => void
  onConfirm: () => void
}

export function ConfirmDialog({
  open,
  title,
  lead,
  body,
  confirmLabel,
  tone,
  busy,
  busyLabel = 'Working…',
  titleId,
  onClose,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      eyebrow="Confirm action"
      title={title}
      lead={lead}
      titleId={titleId}
    >
      <div className="ops-confirm">
        <p>{body}</p>
        <div className="ops-confirm__actions">
          <button className="ops-button ops-button--secondary" type="button" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button
            className={`ops-button ${tone === 'danger' ? 'ops-button--danger' : 'ops-button--primary'}`}
            type="button"
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </ModalDialog>
  )
}
