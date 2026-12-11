import { useEffect, useRef, type ReactNode } from 'react'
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
      dialog.showModal()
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
      const scrollY =
        Number.parseFloat(
          document.documentElement.style.getPropertyValue('--modal-scroll-y'),
        ) || 0

      document.documentElement.classList.remove('modal-open')
      document.body.classList.remove('modal-open')
      document.documentElement.style.removeProperty('--modal-scrollbar-width')
      document.documentElement.style.removeProperty('--modal-scroll-y')
      window.scrollTo({ top: scrollY, behavior: 'instant' })
      onClose()
      const trigger = triggerRef.current

      if (trigger?.isConnected) {
        trigger.focus({ preventScroll: true })
      }
    }

    dialog.addEventListener('close', handleClose)

    return () => dialog.removeEventListener('close', handleClose)
  }, [onClose])

  useEffect(
    () => () => {
      document.documentElement.classList.remove('modal-open')
      document.body.classList.remove('modal-open')
      document.documentElement.style.removeProperty('--modal-scrollbar-width')
      document.documentElement.style.removeProperty('--modal-scroll-y')
    },
    [],
  )

  return createPortal(
    <dialog
      ref={dialogRef}
      className={`action-modal${size === 'wide' ? ' action-modal--wide' : ''}`}
      aria-labelledby={titleId}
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
    </dialog>,
    document.body,
  )
}
