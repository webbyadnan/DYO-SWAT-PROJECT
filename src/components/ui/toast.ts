export type ToastVariant = 'success' | 'error' | 'warning' | 'info'

export interface ToastMessage {
  title: string
  message?: string
  variant?: ToastVariant
  duration?: number
}

export const toastEventName = 'dyo:toast'

export function showToast(message: ToastMessage): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent<ToastMessage>(toastEventName, { detail: message }))
}
