import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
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
  size?: 'default' | 'wide'
  lockScroll?: boolean
  closeLabel?: string
  /** Set false while a required step must not be dismissed (for example Escape). */
  dismissible?: boolean
}

export default function ModalDialog({
  open,
  onClose,
  eyebrow,
  title,
  lead,
  titleId,
  children,
  size = 'default',
  lockScroll = true,
  closeLabel = 'Close form',
  dismissible = true,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const triggerRef = useRef<HTMLElement | null>(null)
  const lockedRef = useRef(false)

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) {
      return
    }

    if (open && !dialog.open) {
      triggerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
      lockedRef.current = lockScroll

      if (lockScroll) {
        const scrollbarWidth = Math.max(
          0,
          window.innerWidth - document.documentElement.clientWidth,
        )
        document.documentElement.style.setProperty(
          '--modal-scrollbar-width',
          `${scrollbarWidth}px`,
        )
        document.documentElement.style.setProperty('--modal-scroll-y', `${window.scrollY}px`)
        document.documentElement.classList.add('modal-open')
        document.body.classList.add('modal-open')
      }

      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open, lockScroll])

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) {
      return
    }

    const handleClose = () => {
      if (lockedRef.current) {
        lockedRef.current = false
        const scrollY =
          Number.parseFloat(
            document.documentElement.style.getPropertyValue('--modal-scroll-y'),
          ) || 0

        document.documentElement.classList.remove('modal-open')
        document.body.classList.remove('modal-open')
        document.documentElement.style.removeProperty('--modal-scrollbar-width')
        document.documentElement.style.removeProperty('--modal-scroll-y')
        window.scrollTo({ top: scrollY, behavior: 'instant' })
      }

      onClose()
      const trigger = triggerRef.current

      if (trigger?.isConnected) {
        trigger.focus({ preventScroll: true })
      }
    }

    dialog.addEventListener('close', handleClose)

    return () => dialog.removeEventListener('close', handleClose)
  }, [onClose])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const handleCancel = (event: Event) => {
      if (!dismissible) event.preventDefault()
    }

    dialog.addEventListener('cancel', handleCancel)
    return () => dialog.removeEventListener('cancel', handleCancel)
  }, [dismissible])

  useEffect(
    () => () => {
      if (!lockedRef.current) {
        return
      }

      lockedRef.current = false
      document.documentElement.classList.remove('modal-open')
      document.body.classList.remove('modal-open')
      document.documentElement.style.removeProperty('--modal-scrollbar-width')
      document.documentElement.style.removeProperty('--modal-scroll-y')
    },
    [],
  )

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    const dialog = dialogRef.current
    if (!dismissible || !dialog || event.target !== dialog) return
    const bounds = dialog.getBoundingClientRect()
    const clickedInside =
      event.clientX >= bounds.left &&
      event.clientX <= bounds.right &&
      event.clientY >= bounds.top &&
      event.clientY <= bounds.bottom
    if (!clickedInside) onClose()
  }

  return createPortal(
    <dialog
      ref={dialogRef}
      className={`action-modal${size === 'wide' ? ' action-modal--wide' : ''}`}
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
        {dismissible ? (
          <button
            className="action-modal__close"
            type="button"
            aria-label={closeLabel}
            onClick={onClose}
          >
            <X className="ui-icon" aria-hidden="true" />
          </button>
        ) : null}
      </div>
      <div className="action-modal__body">{children}</div>
    </dialog>,
    document.body,
  )
}
