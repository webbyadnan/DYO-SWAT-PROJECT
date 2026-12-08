import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface AdminRecordModalProps {
  title: string
  children: ReactNode
  onClose: () => void
}

export default function AdminRecordModal({ title, children, onClose }: AdminRecordModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="ops-record-modal"
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClose={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <button className="ops-record-modal__close" type="button" aria-label="Close record" onClick={onClose}>
        <X size={20} aria-hidden="true" />
      </button>
      <div className="ops-record-modal__content">{children}</div>
    </dialog>
  )
}
