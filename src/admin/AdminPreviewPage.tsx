import { startTransition, useEffect, useState, type ReactNode } from 'react'
import * as Avatar from '@radix-ui/react-avatar'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import * as Tooltip from '@radix-ui/react-tooltip'
import { Bell, BookOpen, CalendarDays, ChevronRight, CircleHelp, FileCheck2, GalleryHorizontalEnd, HeartHandshake, History, House, LifeBuoy, LogOut, Menu, Newspaper, PanelLeftClose, PanelLeftOpen, ScrollText, Settings, ShieldCheck, Users, X, type LucideIcon } from 'lucide-react'
import { ErrorBoundary, type FallbackProps } from 'react-error-boundary'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import AdminSectionPage, { adminSectionBySlug, type AdminSectionSlug } from './AdminSectionPage'
import LogsPage from './operations/LogsPage'
import NotificationDetailPage from './operations/NotificationDetailPage'
import NotificationsPage from './operations/NotificationsPage'
import OperationDetailPage from './operations/OperationDetailPage'
import OperationQueuePage from './operations/OperationQueuePage'
import { operationKindBySlug, operationKindConfig, type LogView, type OperationKind, type OperationSectionSlug } from './operations/operationsTypes'
import ReviewDetailPage from './reviews/ReviewDetailPage'
import ReviewQueuePage from './reviews/ReviewQueuePage'
import type { ReviewKind } from './reviews/reviewTypes'
import './AdminPreviewPage.css'
import type { AdminAccessRole, AdminPermission, AdminSession } from '../../shared/adminApi'
import { useAdminAuth } from './auth/AdminAuthProvider'
import AdminForcePasswordChange from './auth/AdminForcePasswordChange'
import DeliveryPage from './delivery/DeliveryPage'
import EditorialPage from './editorial/EditorialPage'
import OverviewDashboard from './OverviewDashboard'
import AdminNotificationCenter from './components/AdminNotificationCenter'
import AdminRecordModal from './components/AdminRecordModal'
import ApplicationsWorkspace from './yndsedp/ApplicationsWorkspace'
import { prefetchAdminSection, prefetchAdminWorkspace } from './prefetchAdminWorkspace'
import './AdminServiceDesk.css'
import { getAdminBasePath } from './adminPaths'
import { adminPageTitle } from './adminTitles'
import { useDocumentTitle } from '../lib/useDocumentTitle'

interface NavItem { label: string; icon: LucideIcon; path: AdminSectionSlug; permission: AdminPermission }

const nav: NavItem[] = [
  { label: 'Dashboard', icon: House, path: 'overview', permission: 'dashboard' },
  { label: 'Applications', icon: FileCheck2, path: 'applications', permission: 'reviews' },
  { label: 'Youth profiles', icon: Users, path: 'youth', permission: 'reviews' },
  { label: 'Volunteers', icon: HeartHandshake, path: 'volunteers', permission: 'reviews' },
  { label: 'Opportunities & programs', icon: CalendarDays, path: 'programs-events', permission: 'delivery' },
  { label: 'News & content', icon: Newspaper, path: 'content', permission: 'content' },
  { label: 'Media library', icon: GalleryHorizontalEnd, path: 'media', permission: 'media' },
]

const reviewKindBySlug: Partial<Record<AdminSectionSlug, ReviewKind>> = {
  applications: 'application',
  youth: 'youth-profile',
  volunteers: 'volunteer',
}

const serviceNav: NavItem[] = (Object.keys(operationKindConfig) as OperationKind[]).map((kind) => {
  const config = operationKindConfig[kind]
  return { label: config.navLabel, icon: config.icon, path: config.slug, permission: 'requests' }
})

const logNav: NavItem[] = [
  { label: 'Notifications', icon: Bell, path: 'notifications', permission: 'notifications' },
  { label: 'Status history', icon: History, path: 'status-history', permission: 'logs' },
  { label: 'Audit log', icon: ScrollText, path: 'audit-log', permission: 'logs' },
]

const roleLabels: Record<AdminAccessRole, string> = {
  administrator: 'Administrator',
  manager: 'Manager',
  content_editor: 'Content editor',
  support: 'Support officer',
}

function hasPermission(admin: AdminSession | null, permission: AdminPermission): boolean {
  if (!admin) return false
  if (admin.accessRole === 'administrator') return true
  return admin.permissions.includes(permission)
}

function sectionPermission(section: AdminSectionSlug, admin: AdminSession | null): boolean {
  if (section === 'settings') return hasPermission(admin, 'settings') || hasPermission(admin, 'staff')
  const item = [...nav, ...serviceNav, ...logNav].find(entry => entry.path === section)
  return item ? hasPermission(admin, item.permission) : true
}

function userInitials(name?: string): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'AD'
  return parts.slice(0, 2).map(part => part[0]?.toUpperCase() ?? '').join('')
}

function Navigation({ active, admin, collapsed, onCollapse, onNavigate }: { active: AdminSectionSlug; admin: AdminSession | null; collapsed: boolean; onCollapse: () => void; onNavigate: (path: AdminSectionSlug) => void }) {
  const workspaceItems = nav.filter(item => hasPermission(admin, item.permission))
  const serviceItems = serviceNav.filter(item => hasPermission(admin, item.permission))
  const logItems = logNav.filter(item => hasPermission(admin, item.permission))
  const showSettings = sectionPermission('settings', admin)
  return <>
    <div className="ops-brand"><span className="ops-brand__mark"><img src="/assets/images/dyo-swat-logo.png" alt="" /></span><span><strong>DYO Swat</strong></span></div>
    <div className="ops-service-title"><span>Service Desk</span><button type="button" aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'} onClick={onCollapse}>{collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}</button></div>
    <nav className="ops-nav" aria-label="Operations sections">
      {workspaceItems.length > 0 && <span className="ops-eyebrow">Workspace</span>}
      {workspaceItems.map((item) => { const Icon = item.icon; return <button className="ops-nav__item" title={collapsed ? item.label : undefined} data-active={active === item.path || undefined} key={item.label} type="button" onPointerEnter={() => void prefetchAdminSection(item.path)} onFocus={() => void prefetchAdminSection(item.path)} onClick={() => onNavigate(item.path)}><Icon size={19} /><span>{item.label}</span></button> })}
      {serviceItems.length > 0 && <span className="ops-eyebrow ops-eyebrow--second">Service requests</span>}
      {serviceItems.map((item) => { const Icon = item.icon; return <button className="ops-nav__item" title={collapsed ? item.label : undefined} data-active={active === item.path || undefined} key={item.label} type="button" onPointerEnter={() => void prefetchAdminSection(item.path)} onFocus={() => void prefetchAdminSection(item.path)} onClick={() => onNavigate(item.path)}><Icon size={19} /><span>{item.label}</span></button> })}
      {logItems.length > 0 && <span className="ops-eyebrow ops-eyebrow--second">Operations log</span>}
      {logItems.map((item) => { const Icon = item.icon; return <button className="ops-nav__item" title={collapsed ? item.label : undefined} data-active={active === item.path || undefined} key={item.label} type="button" onPointerEnter={() => void prefetchAdminSection(item.path)} onFocus={() => void prefetchAdminSection(item.path)} onClick={() => onNavigate(item.path)}><Icon size={19} /><span>{item.label}</span></button> })}
      {showSettings && <span className="ops-eyebrow ops-eyebrow--second">Administration</span>}
      {showSettings && <button className="ops-nav__item" title={collapsed ? 'Site settings' : undefined} data-active={active === 'settings' || undefined} type="button" onPointerEnter={() => void prefetchAdminSection('settings')} onFocus={() => void prefetchAdminSection('settings')} onClick={() => onNavigate('settings')}><Settings size={19} /><span>Site settings</span></button>}
    </nav>
  </>
}

function AdminShell() {
  const [open, setOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null)
  const [collapsed, setCollapsed] = useState(() => window.localStorage.getItem('dyo-admin-sidebar') === 'collapsed')
  const location = useLocation()
  const navigate = useNavigate()
  const { admin, signOut } = useAdminAuth()
  const configuredBase = getAdminBasePath()
  const segments = location.pathname.slice(configuredBase.length).replace(/^\//, '').split('/').filter(Boolean)
  const sectionSegment = segments[0] ?? 'overview'
  const recordId = segments[1]
  const active = (sectionSegment in adminSectionBySlug ? sectionSegment : 'overview') as AdminSectionSlug
  const titleLabel = admin?.mustChangePassword
    ? 'Change password'
    : active === 'overview'
      ? 'Dashboard'
      : adminSectionBySlug[active].label
  useDocumentTitle(adminPageTitle(titleLabel))
  useEffect(() => { if (!open && !helpOpen) return; const close = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); setHelpOpen(false) } }; document.addEventListener('keydown', close); return () => document.removeEventListener('keydown', close) }, [open, helpOpen])
  useEffect(() => { prefetchAdminWorkspace() }, [])
  useEffect(() => { setSelectedRecordId(null) }, [active])
  if (admin?.mustChangePassword) return <AdminForcePasswordChange />
  const allowedPaths: AdminSectionSlug[] = [
    ...nav.filter(item => hasPermission(admin, item.permission)).map(item => item.path),
    ...serviceNav.filter(item => hasPermission(admin, item.permission)).map(item => item.path),
    ...logNav.filter(item => hasPermission(admin, item.permission)).map(item => item.path),
    ...(sectionPermission('settings', admin) ? ['settings' as const] : []),
  ]
  const fallbackSection = allowedPaths[0]
  if (!sectionPermission(active, admin) && fallbackSection) {
    const target = fallbackSection === 'overview'
      ? configuredBase
      : fallbackSection === 'settings' && !hasPermission(admin, 'settings')
        ? `${configuredBase}/settings/staff`
        : `${configuredBase}/${fallbackSection}`
    return <Navigate to={target} replace />
  }
  const activeLabel = adminSectionBySlug[active].label
  const reviewKind = reviewKindBySlug[active]
  const activeOperationKind: OperationKind | undefined = active in operationKindBySlug
    ? operationKindBySlug[active as OperationSectionSlug]
    : undefined
  const activeLogView: LogView | undefined = active === 'status-history' || active === 'audit-log' ? active : undefined
  const sectionTarget = (path: AdminSectionSlug): string => {
    if (path === 'overview') return configuredBase
    if (path === 'programs-events') return `${configuredBase}/programs-events/opportunities`
    if (path === 'content') return `${configuredBase}/content/news`
    if (path === 'media') return `${configuredBase}/media/assets`
    if (path === 'settings') return hasPermission(admin, 'settings') ? `${configuredBase}/settings/homepage` : `${configuredBase}/settings/staff`
    return `${configuredBase}/${path}`
  }
  const goTo = (path: AdminSectionSlug) => {
    setOpen(false)
    if (path === active && !recordId) return
    void prefetchAdminSection(path).finally(() => {
      startTransition(() => void navigate(sectionTarget(path)))
    })
  }
  const toggleCollapsed = () => setCollapsed(value => {
    const next = !value
    window.localStorage.setItem('dyo-admin-sidebar', next ? 'collapsed' : 'expanded')
    return next
  })
  const visibleRecordId = selectedRecordId ?? recordId
  const closeRecord = () => {
    setSelectedRecordId(null)
    if (recordId) void navigate(sectionTarget(active))
  }
  return <Tooltip.Provider delayDuration={250}><div className="ops-shell" data-sidebar-collapsed={collapsed || undefined}><aside className="ops-sidebar" data-open={open || undefined}><button className="ops-close" type="button" aria-label="Close navigation" onClick={() => setOpen(false)}><X size={20} /></button><Navigation active={active} admin={admin} collapsed={collapsed} onCollapse={toggleCollapsed} onNavigate={goTo} /></aside>{open ? <button className="ops-backdrop" type="button" aria-label="Close navigation" onClick={() => setOpen(false)} /> : null}<header className="ops-topbar"><button className="ops-icon ops-toggle" type="button" aria-label="Open navigation" onClick={() => setOpen(true)}><Menu size={20} /></button><div className="ops-breadcrumb"><span>Workspace</span><ChevronRight size={14} /><strong>{activeLabel}</strong></div><div className="ops-topbar__right"><Tooltip.Root><Tooltip.Trigger asChild><button className="ops-icon" type="button" aria-label="Open help center" onClick={() => setHelpOpen(true)}><CircleHelp size={18} /></button></Tooltip.Trigger><Tooltip.Portal><Tooltip.Content className="ops-tooltip" sideOffset={7}>Help center</Tooltip.Content></Tooltip.Portal></Tooltip.Root><AdminNotificationCenter base={configuredBase} account={admin?.email ?? 'admin'} /><DropdownMenu.Root modal={false}><DropdownMenu.Trigger asChild><button className="ops-user" type="button" title="Account menu" aria-label="Account menu"><Avatar.Root className="ops-avatar ops-avatar--admin"><Avatar.Fallback>{userInitials(admin?.displayName)}</Avatar.Fallback></Avatar.Root></button></DropdownMenu.Trigger><DropdownMenu.Portal><DropdownMenu.Content className="ops-menu ops-account-menu" sideOffset={9} align="end"><div className="ops-account-menu__head"><Avatar.Root className="ops-avatar ops-avatar--admin ops-account-menu__avatar"><Avatar.Fallback>{userInitials(admin?.displayName)}</Avatar.Fallback></Avatar.Root><div className="ops-account-menu__identity"><span>Signed in as</span><strong>{admin?.email ?? 'Administrator'}</strong><small><ShieldCheck size={12} /> {admin ? roleLabels[admin.accessRole] : 'Service Desk admin'}</small></div></div><DropdownMenu.Separator className="ops-menu__separator" /><DropdownMenu.Item className="ops-menu__item ops-account-menu__item" onSelect={() => void signOut()}><span className="ops-account-menu__icon"><LogOut size={16} /></span><span className="ops-account-menu__copy"><strong>Sign out</strong><small>End this admin session</small></span><ChevronRight size={15} /></DropdownMenu.Item></DropdownMenu.Content></DropdownMenu.Portal></DropdownMenu.Root></div></header>{helpOpen ? <div className="ops-help-overlay"><button className="ops-help-backdrop" type="button" aria-label="Close help center" onClick={() => setHelpOpen(false)} /><aside className="ops-help-panel" role="dialog" aria-modal="true" aria-labelledby="ops-help-title"><div className="ops-help-panel__head"><span><LifeBuoy size={22} /></span><div><strong id="ops-help-title">Help center</strong><small>Quick guidance for this workspace</small></div><button className="ops-icon ops-icon--quiet" type="button" aria-label="Close help center" onClick={() => setHelpOpen(false)}><X size={18} /></button></div><div className="ops-help-panel__body"><section><BookOpen size={18} /><div><strong>Managing records</strong><p>Open a section, review live data, then use its create or edit action. Draft content is not public.</p></div></section><section><ShieldCheck size={18} /><div><strong>Privacy and publishing</strong><p>Youth profiles and submissions remain private until the required review and consent steps are complete.</p></div></section>{hasPermission(admin, 'logs') && <button type="button" onClick={() => { setHelpOpen(false); goTo('audit-log') }}>Open audit log <ChevronRight size={15} /></button>}{sectionPermission('settings', admin) && <button type="button" onClick={() => { setHelpOpen(false); goTo('settings') }}>Open site settings <ChevronRight size={15} /></button>}</div></aside></div> : null}{active === 'overview' ? <OverviewDashboard base={configuredBase} displayName={admin?.displayName ?? 'Administrator'} />
    : active === 'applications' && reviewKind ? (
      <ApplicationsWorkspace
        submissionsView={(
          <>
            <ReviewQueuePage kind={reviewKind} onOpenRecord={setSelectedRecordId} />
            {visibleRecordId ? (
              <AdminRecordModal title={`${activeLabel} record`} onClose={closeRecord}>
                <ReviewDetailPage kind={reviewKind} recordId={decodeURIComponent(visibleRecordId)} />
              </AdminRecordModal>
            ) : null}
          </>
        )}
      />
    )
    : reviewKind ? <><ReviewQueuePage kind={reviewKind} onOpenRecord={setSelectedRecordId} />{visibleRecordId ? <AdminRecordModal title={`${activeLabel} record`} onClose={closeRecord}><ReviewDetailPage kind={reviewKind} recordId={decodeURIComponent(visibleRecordId)} /></AdminRecordModal> : null}</>
    : activeOperationKind ? <><OperationQueuePage kind={activeOperationKind} onOpenRecord={setSelectedRecordId} />{visibleRecordId ? <AdminRecordModal title={`${activeLabel} record`} onClose={closeRecord}><OperationDetailPage kind={activeOperationKind} recordId={decodeURIComponent(visibleRecordId)} /></AdminRecordModal> : null}</>
    : active === 'notifications' ? <><NotificationsPage onOpenRecord={setSelectedRecordId} />{visibleRecordId ? <AdminRecordModal title="Notification record" onClose={closeRecord}><NotificationDetailPage recordId={decodeURIComponent(visibleRecordId)} /></AdminRecordModal> : null}</>
    : activeLogView ? <LogsPage view={activeLogView} />
    : active === 'programs-events' ? (
      <Routes>
        <Route
          path="programs-events"
          element={<Navigate to={`${configuredBase}/programs-events/opportunities`} replace />}
        />
        <Route
          path="programs-events/*"
          element={<DeliveryPage base={`${configuredBase}/programs-events`} />}
        />
      </Routes>
    )
    : active === 'content' || active === 'media' || active === 'settings' ? (
      <Routes>
        <Route
          path="content/*"
          element={<EditorialPage section="content" base={`${configuredBase}/content`} />}
        />
        <Route
          path="media/*"
          element={<EditorialPage section="media" base={`${configuredBase}/media`} />}
        />
        <Route
          path="settings/*"
          element={<EditorialPage section="settings" base={`${configuredBase}/settings`} />}
        />
      </Routes>
    )
    : <AdminSectionPage section={active} />}</div></Tooltip.Provider>
}

function PreviewError({ error, resetErrorBoundary }: FallbackProps) { const message = error instanceof Error ? error.message : 'Unknown workspace error'; return <div className="ops-error"><div><ShieldCheck /><h1>Dashboard unavailable</h1><p>{message}</p><button className="ops-button ops-button--primary" type="button" onClick={resetErrorBoundary}>Try again</button></div></div> }
export default function AdminPreviewPage(): ReactNode { return <ErrorBoundary FallbackComponent={PreviewError}><AdminShell /></ErrorBoundary> }
