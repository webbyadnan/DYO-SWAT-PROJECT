import type { ReactNode } from 'react'
import './AdminFormField.css'

export function AdminFieldLabel({
  label,
  required,
}: {
  label: string
  required?: boolean
}) {
  return (
    <span className="admin-form-field__label">
      {label}
      {required ? (
        <span className="admin-form-field__required" aria-hidden="true">
          *
        </span>
      ) : null}
    </span>
  )
}

export default function AdminFormField({
  label,
  required = false,
  wide = false,
  hint,
  error,
  className,
  children,
}: {
  label?: string
  required?: boolean
  wide?: boolean
  hint?: ReactNode
  error?: ReactNode
  className?: string
  children: ReactNode
}) {
  const classes = [
    'admin-form-field',
    wide ? 'admin-form-field--wide' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes}>
      {label ? (
        <label>
          <AdminFieldLabel label={label} required={required} />
          {children}
        </label>
      ) : (
        children
      )}
      {hint ? <small className="admin-form-field__hint">{hint}</small> : null}
      {error}
    </div>
  )
}
