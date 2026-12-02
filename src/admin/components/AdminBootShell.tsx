import './AdminBootShell.css'

/** Keeps the administrator chrome visually stable while lazy code or auth restores. */
export default function AdminBootShell() {
  return (
    <main className="admin-shell-boot" aria-label="Opening administrator workspace">
      <aside className="admin-shell-boot__sidebar">
        <div className="admin-shell-boot__brand">
          <span><img src="/assets/images/District Youth Affairs Swat Logo.png" alt="" /></span>
          <strong>DYO Swat</strong>
        </div>
        <div className="admin-shell-boot__service">Service Desk</div>
      </aside>
      <header className="admin-shell-boot__topbar" />
      <section className="admin-shell-boot__canvas" />
    </main>
  )
}
