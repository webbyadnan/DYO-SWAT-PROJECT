import { useCallback, useId, useRef, useState, type ReactNode } from 'react'
import AdminConfirmDialog, { type AdminConfirmTone } from './AdminConfirmDialog'

export interface AdminConfirmOptions {
  title: string
  lead: string
  body: string
  confirmLabel: string
  tone?: AdminConfirmTone
}

interface AdminConfirmRequest extends AdminConfirmOptions {
  lockScroll: boolean
}

interface AdminConfirmController {
  confirm: (options: AdminConfirmOptions) => Promise<boolean>
  confirmDialog: ReactNode
}

export function useAdminConfirm(): AdminConfirmController {
  const [request, setRequest] = useState<AdminConfirmRequest | null>(null)
  const resolver = useRef<((confirmed: boolean) => void) | null>(null)
  const titleId = `admin-confirm-title-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  const confirm = useCallback((options: AdminConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      resolver.current?.(false)
      resolver.current = resolve
      setRequest({
        ...options,
        lockScroll: !document.body.classList.contains('modal-open'),
      })
    })
  }, [])

  const settle = useCallback((confirmed: boolean) => {
    const resolve = resolver.current
    resolver.current = null
    setRequest(null)
    resolve?.(confirmed)
  }, [])

  const confirmDialog = (
    <AdminConfirmDialog
      open={request !== null}
      title={request?.title ?? ''}
      lead={request?.lead ?? ''}
      body={request?.body ?? ''}
      confirmLabel={request?.confirmLabel ?? 'Confirm'}
      tone={request?.tone ?? 'danger'}
      titleId={titleId}
      lockScroll={request?.lockScroll ?? true}
      onClose={() => settle(false)}
      onConfirm={() => settle(true)}
    />
  )

  return { confirm, confirmDialog }
}
