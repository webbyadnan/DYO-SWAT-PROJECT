import './AdminPageSkeleton.css'

export default function AdminPageSkeleton({ variant = 'list', rows = 5 }: {
  variant?: 'list' | 'media' | 'dashboard'
  rows?: number
}) {
  if (variant === 'media') {
    return (
      <div className="admin-skeleton admin-skeleton--media" role="status" aria-live="polite">
        <span className="admin-skeleton__sr">Loading media records…</span>
        {Array.from({ length: rows }, (_, index) => (
          <div className="admin-skeleton__media-card" key={index} aria-hidden="true">
            <span className="admin-skeleton__image" />
            <span /><span /><span />
          </div>
        ))}
      </div>
    )
  }

  if (variant === 'dashboard') {
    return (
      <div className="admin-skeleton admin-skeleton--dashboard" role="status" aria-live="polite">
        <span className="admin-skeleton__sr">Loading live workspace overview…</span>
        {Array.from({ length: 4 }, (_, index) => <span key={index} aria-hidden="true" />)}
      </div>
    )
  }

  return (
    <div className="admin-skeleton admin-skeleton--list" role="status" aria-live="polite">
      <span className="admin-skeleton__sr">Loading records…</span>
      {Array.from({ length: rows }, (_, index) => (
        <div className="admin-skeleton__row" key={index} aria-hidden="true">
          <span /><span /><span /><span />
        </div>
      ))}
    </div>
  )
}
