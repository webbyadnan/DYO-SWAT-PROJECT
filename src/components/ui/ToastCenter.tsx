import { useEffect, useState } from 'react'
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { toastEventName, type ToastMessage, type ToastVariant } from './toast'
import './ToastCenter.css'

interface VisibleToast extends Required<Pick<ToastMessage, 'title' | 'variant'>> {
  id: number
  message?: string
  duration: number
}

const icons: Record<ToastVariant, typeof CheckCircle2> = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
}

let nextToastId = 0

export default function ToastCenter() {
  const [toasts, setToasts] = useState<VisibleToast[]>([])

  useEffect(() => {
    const handleToast = (event: Event) => {
      const detail = (event as CustomEvent<ToastMessage>).detail
      if (!detail?.title) return
      const toast: VisibleToast = {
        id: ++nextToastId,
        title: detail.title,
        message: detail.message,
        variant: detail.variant ?? 'info',
        duration: detail.duration ?? (detail.variant === 'error' ? 7000 : 4500),
      }
      setToasts((current) => [...current.slice(-3), toast])
      window.setTimeout(() => setToasts((current) => current.filter((item) => item.id !== toast.id)), toast.duration)
    }
    window.addEventListener(toastEventName, handleToast)
    return () => window.removeEventListener(toastEventName, handleToast)
  }, [])

  const dismiss = (id: number) => setToasts((current) => current.filter((toast) => toast.id !== id))

  return (
    <div className="toast-center" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => {
        const Icon = icons[toast.variant]
        return (
          <article className="toast-alert" data-variant={toast.variant} key={toast.id} role={toast.variant === 'error' ? 'alert' : 'status'}>
            <span className="toast-alert__icon"><Icon aria-hidden="true" /></span>
            <div><strong>{toast.title}</strong>{toast.message ? <p>{toast.message}</p> : null}</div>
            <button type="button" onClick={() => dismiss(toast.id)} aria-label="Dismiss notification"><X aria-hidden="true" /></button>
          </article>
        )
      })}
    </div>
  )
}
