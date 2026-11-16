import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react'
import { X } from 'lucide-react'
import './ModalDialog.css'

interface ModalDialogProps {
  open: boolean
  onClose: () => void
  eyebrow: string
  title: string
  lead?: string
  titleId: string
  children: ReactNode
}

export default function ModalDialog({
  open,
  onClose,
  eyebrow,
  title,
  lead,
  titleId,
  children,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const triggerRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) {
      return
    }

    if (open && !dialog.open) {
      triggerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
      dialog.showModal()
      document.body.classList.add('modal-open')
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) {
      return
    }

    const handleClose = () => {
      onClose()
      document.body.classList.remove('modal-open')
      const trigger = triggerRef.current

      if (trigger?.isConnected) {
        trigger.focus({ preventScroll: true })
      }
    }

    dialog.addEventListener('close', handleClose)

    return () => {
      dialog.removeEventListener('close', handleClose)
      document.body.classList.remove('modal-open')
    }
  }, [onClose])

  const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current

    if (!dialog || event.target !== dialog) {
      return
    }

    const bounds = dialog.getBoundingClientRect()
    const inside =
      event.clientX >= bounds.left &&
      event.clientX <= bounds.right &&
      event.clientY >= bounds.top &&
      event.clientY <= bounds.bottom

    if (!inside) {
      onClose()
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="action-modal"
      aria-labelledby={titleId}
      onClick={handleBackdropClick}
    >
      <div className="action-modal__header">
        <div>
          <p className="action-modal__eyebrow">{eyebrow}</p>
          <h2 className="action-modal__title" id={titleId}>
            {title}
          </h2>
          {lead ? <p className="action-modal__lead">{lead}</p> : null}
        </div>
        <button
          className="action-modal__close"
          type="button"
          aria-label="Close form"
          onClick={onClose}
        >
          <X className="ui-icon" aria-hidden="true" />
        </button>
      </div>
      <div className="action-modal__body">{children}</div>
    </dialog>
  )
}
