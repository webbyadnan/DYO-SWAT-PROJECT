import { startTransition, useEffect, useState, type ReactNode } from 'react'
import * as Avatar from '@radix-ui/react-avatar'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import * as Tooltip from '@radix-ui/react-tooltip'
import { Bell, BookOpen, CalendarDays, ChevronRight, CircleHelp, FileCheck2, GalleryHorizontalEnd, HeartHandshake, History, House, LifeBuoy, LogOut, Menu, MoreHorizontal, Newspaper, PanelLeftClose, PanelLeftOpen, ScrollText, Settings, ShieldCheck, Users, X, type LucideIcon } from 'lucide-react'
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
import { useAdminAuth } from './auth/AdminAuthProvider'
import DeliveryPage from './delivery/DeliveryPage'
import EditorialPage from './editorial/EditorialPage'
import OverviewDashboard from './OverviewDashboard'
import AdminNotificationCenter from './components/AdminNotificationCenter'
import AdminRecordModal from './components/AdminRecordModal'
import { prefetchAdminSection, prefetchAdminWorkspace } from './prefetchAdminWorkspace'
import './AdminServiceDesk.css'

interface NavItem { label: string; icon: LucideIcon; path: AdminSectionSlug }

const nav: NavItem[] = [
  { label: 'Dashboard', icon: House, path: 'overview' }, { label: 'Applications', icon: FileCheck2, path: 'applications' },
  { label: 'Youth profiles', icon: Users, path: 'youth' }, { label: 'Volunteers', icon: HeartHandshake, path: 'volunteers' },
  { label: 'Programs & events', icon: CalendarDays, path: 'programs-events' },
  { label: 'News & content', icon: Newspaper, path: 'content' }, { label: 'Media library', icon: GalleryHorizontalEnd, path: 'media' },
]

const reviewKindBySlug: Partial<Record<AdminSectionSlug, ReviewKind>> = {
  applications: 'application',
  youth: 'youth-profile',
  volunteers: 'volunteer',
}

const serviceNav: NavItem[] = (Object.keys(operationKindConfig) as OperationKind[]).map((kind) => {
  const config = operationKindConfig[kind]
  return { label: config.navLabel, icon: config.icon, path: config.slug }
})

const logNav: NavItem[] = [
  { label: 'Notifications', icon: Bell, path: 'notifications' },
  { label: 'Status history', icon: History, path: 'status-history' },
  { label: 'Audit log', icon: ScrollText, path: 'audit-log' },
]

function MoreMenu({ label = 'More options' }: { label?: string }) {
  return <DropdownMenu.Root><DropdownMenu.Trigger asChild><button className="ops-icon ops-icon--quiet" type="button" aria-label={label}><MoreHorizontal size={18} /></button></DropdownMenu.Trigger><DropdownMenu.Portal><DropdownMenu.Content className="ops-menu" sideOffset={6} align="end"><DropdownMenu.Item className="ops-menu__item">Open details</DropdownMenu.Item><DropdownMenu.Item className="ops-menu__item">Assign for review</DropdownMenu.Item><DropdownMenu.Separator className="ops-menu__separator" /><DropdownMenu.Item className="ops-menu__item">View activity log</DropdownMenu.Item></DropdownMenu.Content></DropdownMenu.Portal></DropdownMenu.Root>
}

function Navigation({ active, collapsed, onCollapse, onNavigate }: { active: AdminSectionSlug; collapsed: boolean; onCollapse: () => void; onNavigate: (path: AdminSectionSlug) => void }) {
  return <>
    <div className="ops-brand"><span className="ops-brand__mark"><img src="/assets/images/dyo-swat-logo.png" alt="" /></span><span><strong>DYO Swat</strong></span></div>
    <div className="ops-service-title"><span>Service Desk</span><button type="button" aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'} onClick={onCollapse}>{collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}</button></div>
    <nav className="ops-nav" aria-label="Operations sections">
      <span className="ops-eyebrow">Workspace</span>
      {nav.map((item) => { const Icon = item.icon; return <button className="ops-nav__item" title={collapsed ? item.label : undefined} data-active={active === item.path || undefined} key={item.label} type="button" onPointerEnter={() => void prefetchAdminSection(item.path)} onFocus={() => void prefetchAdminSection(item.path)} onClick={() => onNavigate(item.path)}><Icon size={19} /><span>{item.label}</span></button> })}
      <span className="ops-eyebrow ops-eyebrow--second">Service requests</span>
      {serviceNav.map((item) => { const Icon = item.icon; return <button className="ops-nav__item" title={collapsed ? item.label : undefined} data-active={active === item.path || undefined} key={item.label} type="button" onPointerEnter={() => void prefetchAdminSection(item.path)} onFocus={() => void prefetchAdminSection(item.path)} onClick={() => onNavigate(item.path)}><Icon size={19} /><span>{item.label}</span></button> })}
      <span className="ops-eyebrow ops-eyebrow--second">Operations log</span>
      {logNav.map((item) => { const Icon = item.icon; return <button className="ops-nav__item" title={collapsed ? item.label : undefined} data-active={active === item.path || undefined} key={item.label} type="button" onPointerEnter={() => void prefetchAdminSection(item.path)} onFocus={() => void prefetchAdminSection(item.path)} onClick={() => onNavigate(item.path)}><Icon size={19} /><span>{item.label}</span></button> })}
      <span className="ops-eyebrow ops-eyebrow--second">Administration</span>
      <button className="ops-nav__item" title={collapsed ? 'Site settings' : undefined} data-active={active === 'settings' || undefined} type="button" onPointerEnter={() => void prefetchAdminSection('settings')} onFocus={() => void prefetchAdminSection('settings')} onClick={() => onNavigate('settings')}><Settings size={19} /><span>Site settings</span></button>
    </nav>
    <div className="ops-side-profile"><Avatar.Root className="ops-avatar ops-avatar--admin"><Avatar.Fallback>AD</Avatar.Fallback></Avatar.Root><span><strong>DYO Administrator</strong><small>Full access</small></span><MoreMenu label="Account options" /></div>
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
  const configuredBase = import.meta.env.VITE_ADMIN_BASE_PATH?.trim() ?? ''
  const segments = location.pathname.slice(configuredBase.length).replace(/^\//, '').split('/').filter(Boolean)
  const sectionSegment = segments[0] ?? 'overview'
  const recordId = segments[1]
  const active = (sectionSegment in adminSectionBySlug ? sectionSegment : 'overview') as AdminSectionSlug
  const activeLabel = adminSectionBySlug[active].label
  const reviewKind = reviewKindBySlug[active]
  const activeOperationKind: OperationKind | undefined = active in operationKindBySlug
    ? operationKindBySlug[active as OperationSectionSlug]
    : undefined
  const activeLogView: LogView | undefined = active === 'status-history' || active === 'audit-log' ? active : undefined
  const sectionTarget = (path: AdminSectionSlug): string => {
    if (path === 'overview') return configuredBase
    if (path === 'programs-events') return `${configuredBase}/programs-events/programs`
    if (path === 'content') return `${configuredBase}/content/news`
    if (path === 'media') return `${configuredBase}/media/assets`
    if (path === 'settings') return `${configuredBase}/settings/homepage`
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
  useEffect(() => { if (!open && !helpOpen) return; const close = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); setHelpOpen(false) } }; document.addEventListener('keydown', close); return () => document.removeEventListener('keydown', close) }, [open, helpOpen])
  useEffect(() => { prefetchAdminWorkspace() }, [])
  useEffect(() => { setSelectedRecordId(null) }, [active])
  return <Tooltip.Provider delayDuration={250}><div className="ops-shell" data-sidebar-collapsed={collapsed || undefined}><aside className="ops-sidebar" data-open={open || undefined}><button className="ops-close" type="button" aria-label="Close navigation" onClick={() => setOpen(false)}><X size={20} /></button><Navigation active={active} collapsed={collapsed} onCollapse={toggleCollapsed} onNavigate={goTo} /></aside>{open ? <button className="ops-backdrop" type="button" aria-label="Close navigation" onClick={() => setOpen(false)} /> : null}<header className="ops-topbar"><button className="ops-icon ops-toggle" type="button" aria-label="Open navigation" onClick={() => setOpen(true)}><Menu size={20} /></button><div className="ops-breadcrumb"><span>Workspace</span><ChevronRight size={14} /><strong>{activeLabel}</strong></div><div className="ops-topbar__right"><Tooltip.Root><Tooltip.Trigger asChild><button className="ops-icon" type="button" aria-label="Open help center" onClick={() => setHelpOpen(true)}><CircleHelp size={18} /></button></Tooltip.Trigger><Tooltip.Portal><Tooltip.Content className="ops-tooltip" sideOffset={7}>Help center</Tooltip.Content></Tooltip.Portal></Tooltip.Root><AdminNotificationCenter base={configuredBase} /><DropdownMenu.Root><DropdownMenu.Trigger asChild><button className="ops-user" type="button" title="Account menu" aria-label="Account menu"><Avatar.Root className="ops-avatar ops-avatar--admin"><Avatar.Fallback>AD</Avatar.Fallback></Avatar.Root></button></DropdownMenu.Trigger><DropdownMenu.Portal><DropdownMenu.Content className="ops-menu" sideOffset={7} align="end"><DropdownMenu.Label className="ops-menu__label">{admin?.email ?? 'Signed in administrator'}</DropdownMenu.Label><DropdownMenu.Item className="ops-menu__item" onSelect={() => void signOut()}><LogOut size={16} /> Sign out</DropdownMenu.Item></DropdownMenu.Content></DropdownMenu.Portal></DropdownMenu.Root></div></header>{helpOpen ? <><button className="ops-help-backdrop" type="button" aria-label="Close help center" onClick={() => setHelpOpen(false)} /><aside className="ops-help-panel" role="dialog" aria-modal="true" aria-labelledby="ops-help-title"><div className="ops-help-panel__head"><span><LifeBuoy size={19} /></span><div><strong id="ops-help-title">Help center</strong><small>Quick guidance for this workspace</small></div><button className="ops-icon ops-icon--quiet" type="button" aria-label="Close help center" onClick={() => setHelpOpen(false)}><X size={18} /></button></div><div className="ops-help-panel__body"><section><BookOpen size={18} /><div><strong>Managing records</strong><p>Open a section, review live data, then use its create or edit action. Draft content is not public.</p></div></section><section><ShieldCheck size={18} /><div><strong>Privacy and publishing</strong><p>Youth profiles and submissions remain private until the required review and consent steps are complete.</p></div></section><button type="button" onClick={() => { setHelpOpen(false); goTo('audit-log') }}>Open audit log <ChevronRight size={15} /></button><button type="button" onClick={() => { setHelpOpen(false); goTo('settings') }}>Open site settings <ChevronRight size={15} /></button></div></aside></> : null}{active === 'overview' ? <OverviewDashboard base={configuredBase} />
    : reviewKind ? <><ReviewQueuePage kind={reviewKind} onOpenRecord={setSelectedRecordId} />{visibleRecordId ? <AdminRecordModal title={`${activeLabel} record`} onClose={closeRecord}><ReviewDetailPage kind={reviewKind} recordId={decodeURIComponent(visibleRecordId)} /></AdminRecordModal> : null}</>
    : activeOperationKind ? <><OperationQueuePage kind={activeOperationKind} onOpenRecord={setSelectedRecordId} />{visibleRecordId ? <AdminRecordModal title={`${activeLabel} record`} onClose={closeRecord}><OperationDetailPage kind={activeOperationKind} recordId={decodeURIComponent(visibleRecordId)} /></AdminRecordModal> : null}</>
    : active === 'notifications' ? <><NotificationsPage onOpenRecord={setSelectedRecordId} />{visibleRecordId ? <AdminRecordModal title="Notification record" onClose={closeRecord}><NotificationDetailPage recordId={decodeURIComponent(visibleRecordId)} /></AdminRecordModal> : null}</>
    : activeLogView ? <LogsPage view={activeLogView} />
    : active === 'programs-events' ? (
      <Routes>
        <Route
          path="programs-events"
          element={<Navigate to={`${configuredBase}/programs-events/programs`} replace />}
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
