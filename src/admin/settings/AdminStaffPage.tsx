import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { KeyRound, Plus, RefreshCw, UserRoundCheck, UserRoundX } from 'lucide-react'
import type { AdminAccessRole, AdminPermission, AdminStaffRecord } from '../../../shared/adminApi'
import ModalDialog from '../../components/ui/ModalDialog'
import { showToast } from '../../components/ui/toast'
import { useAdminAuth } from '../auth/AdminAuthProvider'
import AdminPageSkeleton from '../components/AdminPageSkeleton'
import { createAdminStaff, listAdminStaff, sendAdminStaffRecovery, updateAdminStaff } from '../staffApi'
import './AdminStaffPage.css'

const permissionLabels: Record<AdminPermission, string> = {
  dashboard: 'Dashboard', reviews: 'Applications and youth reviews', delivery: 'Opportunities, programs and events',
  content: 'News and website content', media: 'Media library', requests: 'Service requests',
  notifications: 'Notifications', logs: 'Status and audit logs', settings: 'Site settings', staff: 'Staff accounts',
}
const allPermissions = Object.keys(permissionLabels) as AdminPermission[]
const roleLabels: Record<AdminAccessRole, string> = {
  administrator: 'Administrator', manager: 'Manager', content_editor: 'Content editor', support: 'Support officer',
}
const rolePermissions: Record<AdminAccessRole, AdminPermission[]> = {
  administrator: allPermissions,
  manager: ['dashboard', 'reviews', 'delivery', 'content', 'media', 'requests', 'notifications', 'logs', 'settings'],
  content_editor: ['dashboard', 'delivery', 'content', 'media'],
  support: ['dashboard', 'reviews', 'requests', 'notifications'],
}

type LoadState = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; items: AdminStaffRecord[] }

export default function AdminStaffPage() {
  const { admin } = useAdminAuth()
  const [load, setLoad] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [editing, setEditing] = useState<AdminStaffRecord | 'new' | null>(null)
  const [busyId, setBusyId] = useState('')

  useEffect(() => {
    let active = true
    setLoad({ status: 'loading' })
    void listAdminStaff().then(items => { if (active) setLoad({ status: 'ready', items }) }).catch(error => {
      if (active) setLoad({ status: 'error', message: error instanceof Error ? error.message : 'Staff accounts could not be loaded.' })
    })
    return () => { active = false }
  }, [attempt])

  const counts = useMemo(() => load.status === 'ready' ? {
    total: load.items.length,
    active: load.items.filter(item => item.isActive).length,
    restricted: load.items.filter(item => item.accessRole !== 'administrator').length,
  } : { total: 0, active: 0, restricted: 0 }, [load])

  const replace = (record: AdminStaffRecord) => setLoad(current => current.status === 'ready'
    ? { status: 'ready', items: [...current.items.filter(item => item.userId !== record.userId), record].sort((a, b) => a.displayName.localeCompare(b.displayName)) }
    : current)

  async function toggle(record: AdminStaffRecord) {
    setBusyId(record.userId)
    try {
      replace(await updateAdminStaff(record.userId, { displayName: record.displayName, accessRole: record.accessRole, permissions: record.permissions, isActive: !record.isActive }))
      showToast({ title: record.isActive ? 'Staff access paused' : 'Staff access restored', message: record.displayName, variant: 'success' })
    } catch (error) {
      showToast({ title: 'Access was not changed', message: error instanceof Error ? error.message : 'Try again.', variant: 'error' })
    } finally { setBusyId('') }
  }

  async function recovery(record: AdminStaffRecord) {
    setBusyId(record.userId)
    try {
      await sendAdminStaffRecovery(record.userId)
      showToast({ title: 'Password reset sent', message: `A one-time recovery link was sent to ${record.email}.`, variant: 'success' })
    } catch (error) {
      showToast({ title: 'Reset email was not sent', message: error instanceof Error ? error.message : 'Try again.', variant: 'error' })
    } finally { setBusyId('') }
  }

  return <main className="staff-access">
    <header className="staff-access__head"><div><span>Administration</span><h1>Staff access</h1><p>Create staff accounts, choose their workspace access and pause access without deleting audit history.</p></div><button className="ops-button ops-button--primary" type="button" onClick={() => setEditing('new')}><Plus size={16} />Add staff account</button></header>
    <section className="ops-section-stats" aria-label="Staff summary">
      <article><span>Total accounts</span><strong>{counts.total}</strong><small>Created staff identities</small></article>
      <article><span>Active</span><strong>{counts.active}</strong><small>Can sign in now</small></article>
      <article><span>Restricted access</span><strong>{counts.restricted}</strong><small>Manager, editor or support</small></article>
    </section>
    {load.status === 'loading' ? <AdminPageSkeleton variant="list" /> : null}
    {load.status === 'error' ? <section className="ops-panel staff-access__error"><p>{load.message}</p><button className="ops-button ops-button--secondary" type="button" onClick={() => setAttempt(value => value + 1)}><RefreshCw size={15} />Retry</button></section> : null}
    {load.status === 'ready' ? <section className="ops-panel staff-access__list">
      <div className="ops-panel__head"><div><span className="ops-kicker">Team directory</span><h2>Authorized staff</h2><p>Every action remains linked to the signed-in staff identity in the audit log.</p></div></div>
      <div className="staff-access__table-wrap"><table className="ops-table"><thead><tr><th>Staff member</th><th>Access role</th><th>Sections</th><th>Status</th><th>Actions</th></tr></thead><tbody>{load.items.map(record => <tr key={record.userId}>
        <td><strong>{record.displayName}</strong><small>{record.email}</small></td>
        <td>{roleLabels[record.accessRole]}</td><td>{record.accessRole === 'administrator' ? 'All sections' : `${record.permissions.length} sections`}</td>
        <td><span className="staff-access__status" data-active={record.isActive || undefined}>{record.isActive ? 'Active' : 'Paused'}</span></td>
        <td><div className="staff-access__actions"><button type="button" onClick={() => setEditing(record)}>Edit access</button><button type="button" disabled={busyId === record.userId} onClick={() => void recovery(record)}><KeyRound size={14} />Reset password</button><button type="button" disabled={busyId === record.userId || record.userId === admin?.userId} onClick={() => void toggle(record)}>{record.isActive ? <UserRoundX size={14} /> : <UserRoundCheck size={14} />}{record.isActive ? 'Pause' : 'Activate'}</button></div></td>
      </tr>)}</tbody></table></div>
    </section> : null}
    {editing ? <StaffEditor record={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} onSaved={record => { replace(record); setEditing(null) }} /> : null}
  </main>
}

function StaffEditor({ record, onClose, onSaved }: { record?: AdminStaffRecord; onClose: () => void; onSaved: (record: AdminStaffRecord) => void }) {
  const [role, setRole] = useState<AdminAccessRole>(record?.accessRole ?? 'support')
  const [permissions, setPermissions] = useState<AdminPermission[]>(record?.permissions ?? rolePermissions.support)
  const [saving, setSaving] = useState(false)

  const changeRole = (value: AdminAccessRole) => { setRole(value); setPermissions(rolePermissions[value]) }
  const togglePermission = (permission: AdminPermission) => setPermissions(current => current.includes(permission) ? current.filter(item => item !== permission) : [...current, permission])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const data = new FormData(event.currentTarget)
    setSaving(true)
    try {
      const shared = { displayName: String(data.get('displayName') ?? ''), accessRole: role, permissions: role === 'administrator' ? allPermissions : permissions }
      const saved = record
        ? await updateAdminStaff(record.userId, { ...shared, isActive: record.isActive })
        : await createAdminStaff({ ...shared, email: String(data.get('email') ?? ''), temporaryPassword: String(data.get('temporaryPassword') ?? '') })
      showToast({ title: record ? 'Staff access updated' : 'Staff account created', message: `${saved.displayName} can use the assigned workspace sections.`, variant: 'success' })
      onSaved(saved)
    } catch (error) {
      showToast({ title: 'Staff account was not saved', message: error instanceof Error ? error.message : 'Review the fields and try again.', variant: 'error' })
    } finally { setSaving(false) }
  }

  return <ModalDialog open onClose={onClose} eyebrow="Staff access" title={record ? `Edit ${record.displayName}` : 'Add staff account'} titleId="staff-editor-title" size="wide">
    <form className="staff-editor" onSubmit={submit}>
      <div className="staff-editor__grid"><label>Full name<input name="displayName" required minLength={2} defaultValue={record?.displayName} /></label><label>Email address<input name="email" type="email" required disabled={Boolean(record)} defaultValue={record?.email} /></label>{!record ? <label>Temporary password<input name="temporaryPassword" type="password" required minLength={12} autoComplete="new-password" /><small>The staff member must replace this after signing in.</small></label> : null}<label>Access role<select value={role} onChange={event => changeRole(event.target.value as AdminAccessRole)}>{Object.entries(roleLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></div>
      <fieldset disabled={role === 'administrator'}><legend>Workspace sections</legend><p>{role === 'administrator' ? 'Administrators receive every permission.' : 'Choose only the sections required for this person’s work.'}</p><div className="staff-editor__permissions">{allPermissions.map(permission => <label key={permission}><input type="checkbox" checked={role === 'administrator' || permissions.includes(permission)} onChange={() => togglePermission(permission)} />{permissionLabels[permission]}</label>)}</div></fieldset>
      <div className="staff-editor__footer"><button className="ops-button ops-button--secondary" type="button" onClick={onClose}>Cancel</button><button className="ops-button ops-button--primary" type="submit" disabled={saving || permissions.length === 0}>{saving ? 'Saving…' : record ? 'Save access' : 'Create account'}</button></div>
    </form>
  </ModalDialog>
}

