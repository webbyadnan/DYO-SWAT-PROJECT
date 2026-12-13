import { adminPageTitle } from '../adminTitles'
import { useDocumentTitle } from '../../lib/useDocumentTitle'
import './AdminBootShell.css'

/** Keeps the administrator chrome visually stable while lazy code or auth restores. */
export default function AdminBootShell() {
  useDocumentTitle(adminPageTitle('Opening administrator workspace'))

  return (
    <main className="admin-shell-boot" aria-label="Opening administrator workspace">
      <aside className="admin-shell-boot__sidebar">
        <div className="admin-shell-boot__brand">
          <span><img src="/assets/images/dyo-swat-logo.png" alt="" /></span>
          <strong>DYO Swat</strong>
        </div>
        <div className="admin-shell-boot__service">Service Desk</div>
      </aside>
      <header className="admin-shell-boot__topbar" />
      <section className="admin-shell-boot__canvas" aria-busy="true">
        <div className="admin-shell-boot__loader" role="status" aria-live="polite">
          <span className="admin-shell-boot__spinner" aria-hidden="true" />
          <p>Opening administrator workspace…</p>
        </div>
      </section>
    </main>
  )
}
