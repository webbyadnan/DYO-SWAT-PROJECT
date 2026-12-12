import ModalDialog from '../../components/ui/ModalDialog'
import './AdminConfirmDialog.css'

export type AdminConfirmTone = 'primary' | 'danger'

interface AdminConfirmDialogProps {
  open: boolean
  title: string
  lead: string
  body: string
  confirmLabel: string
  tone: AdminConfirmTone
  titleId: string
  lockScroll?: boolean
  onClose: () => void
  onConfirm: () => void
}

export default function AdminConfirmDialog({
  open,
  title,
  lead,
  body,
  confirmLabel,
  tone,
  titleId,
  lockScroll = true,
  onClose,
  onConfirm,
}: AdminConfirmDialogProps) {
  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      eyebrow="Confirm action"
      title={title}
      lead={lead}
      titleId={titleId}
      lockScroll={lockScroll}
      closeLabel="Close confirmation"
    >
      <div className="admin-confirm">
        <p>{body}</p>
        <div className="admin-confirm__actions">
          <button
            className="ops-button ops-button--secondary"
            type="button"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className={`ops-button ${tone === 'danger' ? 'admin-confirm__danger' : 'ops-button--primary'}`}
            type="button"
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </ModalDialog>
  )
}
