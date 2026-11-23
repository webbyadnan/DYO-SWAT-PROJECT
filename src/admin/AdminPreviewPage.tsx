import { useEffect, useState, type ReactNode } from 'react'
import * as Avatar from '@radix-ui/react-avatar'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import * as Tooltip from '@radix-ui/react-tooltip'
import { Bell, CalendarDays, ChevronDown, ChevronRight, CircleHelp, FileCheck2, GalleryHorizontalEnd, HeartHandshake, History, House, LogOut, Menu, MoreHorizontal, Newspaper, ScrollText, Settings, ShieldCheck, Sparkles, Users, X, type LucideIcon } from 'lucide-react'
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

interface NavItem { label: string; icon: LucideIcon; path: AdminSectionSlug }

const nav: NavItem[] = [
  { label: 'Overview', icon: House, path: 'overview' }, { label: 'Applications', icon: FileCheck2, path: 'applications' },
  { label: 'Youth registry', icon: Users, path: 'youth' }, { label: 'Volunteers', icon: HeartHandshake, path: 'volunteers' },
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

function Navigation({ active, onNavigate }: { active: AdminSectionSlug; onNavigate: (path: AdminSectionSlug) => void }) {
  return <>
    <div className="ops-brand"><span className="ops-brand__mark"><img src="/assets/images/dyo-swat-logo.png" alt="" /></span><span><strong>DYO Swat</strong><small>Operations workspace</small></span></div>
    <nav className="ops-nav" aria-label="Operations sections">
      <span className="ops-eyebrow">Workspace</span>
      {nav.map((item) => { const Icon = item.icon; return <button className="ops-nav__item" data-active={active === item.path || undefined} key={item.label} type="button" onClick={() => onNavigate(item.path)}><Icon size={18} /><span>{item.label}</span></button> })}
      <span className="ops-eyebrow ops-eyebrow--second">Service requests</span>
      {serviceNav.map((item) => { const Icon = item.icon; return <button className="ops-nav__item" data-active={active === item.path || undefined} key={item.label} type="button" onClick={() => onNavigate(item.path)}><Icon size={18} /><span>{item.label}</span></button> })}
      <span className="ops-eyebrow ops-eyebrow--second">Operations log</span>
      {logNav.map((item) => { const Icon = item.icon; return <button className="ops-nav__item" data-active={active === item.path || undefined} key={item.label} type="button" onClick={() => onNavigate(item.path)}><Icon size={18} /><span>{item.label}</span></button> })}
      <span className="ops-eyebrow ops-eyebrow--second">Administration</span>
      <button className="ops-nav__item" data-active={active === 'settings' || undefined} type="button" onClick={() => onNavigate('settings')}><Settings size={18} /><span>Site settings</span></button>
    </nav>
    <div className="ops-security"><span><ShieldCheck size={18} /></span><div><strong>Protected workspace</strong><small>Admin actions are logged</small></div><ChevronRight size={16} /></div>
    <div className="ops-side-profile"><Avatar.Root className="ops-avatar ops-avatar--admin"><Avatar.Fallback>AD</Avatar.Fallback></Avatar.Root><span><strong>DYO Administrator</strong><small>Full access</small></span><MoreMenu label="Account options" /></div>
  </>
}

function Dashboard() {
  const navigate = useNavigate()
  const configuredBase = import.meta.env.VITE_ADMIN_BASE_PATH?.trim() ?? ''
  const workspaceLinks: Array<{ label: string; detail: string; path: AdminSectionSlug; icon: LucideIcon }> = [
    { label: 'Applications', detail: 'Review submitted opportunity applications.', path: 'applications', icon: FileCheck2 },
    { label: 'Youth registry', detail: 'Review private youth profiles and consent.', path: 'youth', icon: Users },
    { label: 'Programs and events', detail: 'Create and publish verified opportunities and activities.', path: 'programs-events', icon: CalendarDays },
    { label: 'Media library', detail: 'Review imported DYO media before publication.', path: 'media', icon: GalleryHorizontalEnd },
  ]
  return (
    <main className="ops-main">
      <section className="ops-welcome">
        <div>
          <span className="ops-kicker"><Sparkles size={14} />Live operations workspace</span>
          <h1>Welcome, Administrator</h1>
          <p>Choose a section to manage verified DYO Swat content and submissions.</p>
        </div>
      </section>

      <section className="ops-panel ops-overview-panel">
        <div className="ops-panel__head">
          <div>
            <span className="ops-kicker">Workspace</span>
            <h2>Management areas</h2>
            <p>Counts and activity appear only after real records are received.</p>
          </div>
        </div>
        <div className="ops-management-grid">
          {workspaceLinks.map(item => {
            const Icon = item.icon
            return (
              <button
                className="ops-management-card"
                type="button"
                key={item.path}
                onClick={() => void navigate(`${configuredBase}/${item.path}`)}
              >
                <span className="ops-management-card__icon"><Icon size={20} /></span>
                <span className="ops-management-card__copy">
                  <strong>{item.label}</strong>
                  <small>{item.detail}</small>
                </span>
                <ChevronRight size={17} aria-hidden="true" />
              </button>
            )
          })}
        </div>
      </section>

      <section className="ops-panel ops-readiness ops-overview-security">
        <div className="ops-readiness__top">
          <span><ShieldCheck size={25} /></span>
          <div>
            <strong>Protected live workspace</strong>
            <small>Supabase authentication, database privacy and audit controls are enabled.</small>
          </div>
        </div>
      </section>
    </main>
  )
}

function AdminShell() {
  const [open, setOpen] = useState(false)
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
  const goTo = (path: AdminSectionSlug) => { setOpen(false); void navigate(path === 'overview' ? configuredBase : `${configuredBase}/${path}`) }
  useEffect(() => { if (!open) return; const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }; document.addEventListener('keydown', close); return () => document.removeEventListener('keydown', close) }, [open])
  return <Tooltip.Provider delayDuration={250}><div className="ops-shell"><aside className="ops-sidebar" data-open={open || undefined}><button className="ops-close" type="button" aria-label="Close navigation" onClick={() => setOpen(false)}><X size={20} /></button><Navigation active={active} onNavigate={goTo} /></aside>{open ? <button className="ops-backdrop" type="button" aria-label="Close navigation" onClick={() => setOpen(false)} /> : null}<header className="ops-topbar"><button className="ops-icon ops-toggle" type="button" aria-label="Open navigation" onClick={() => setOpen(true)}><Menu size={20} /></button><div className="ops-breadcrumb"><span>Workspace</span><ChevronRight size={14} /><strong>{activeLabel}</strong></div><div className="ops-topbar__right"><Tooltip.Root><Tooltip.Trigger asChild><button className="ops-icon" type="button" aria-label="Help center"><CircleHelp size={18} /></button></Tooltip.Trigger><Tooltip.Portal><Tooltip.Content className="ops-tooltip" sideOffset={7}>Help center</Tooltip.Content></Tooltip.Portal></Tooltip.Root><button className="ops-icon ops-bell" type="button" aria-label="Notifications" onClick={() => goTo('notifications')}><Bell size={18} /><span /></button><DropdownMenu.Root><DropdownMenu.Trigger asChild><button className="ops-user" type="button" aria-label="Administrator account options"><Avatar.Root className="ops-avatar ops-avatar--admin"><Avatar.Fallback>AD</Avatar.Fallback></Avatar.Root><span><strong>{admin?.displayName ?? 'Administrator'}</strong><small>Full access</small></span><ChevronDown size={14} /></button></DropdownMenu.Trigger><DropdownMenu.Portal><DropdownMenu.Content className="ops-menu" sideOffset={7} align="end"><DropdownMenu.Label className="ops-menu__label">{admin?.email ?? 'Signed in administrator'}</DropdownMenu.Label><DropdownMenu.Item className="ops-menu__item" onSelect={() => void signOut()}><LogOut size={16} /> Sign out</DropdownMenu.Item></DropdownMenu.Content></DropdownMenu.Portal></DropdownMenu.Root></div></header>{active === 'overview' ? <Dashboard />
    : reviewKind ? (recordId ? <ReviewDetailPage kind={reviewKind} recordId={decodeURIComponent(recordId)} /> : <ReviewQueuePage kind={reviewKind} />)
    : activeOperationKind ? (recordId ? <OperationDetailPage kind={activeOperationKind} recordId={decodeURIComponent(recordId)} /> : <OperationQueuePage kind={activeOperationKind} />)
    : active === 'notifications' ? (recordId ? <NotificationDetailPage recordId={decodeURIComponent(recordId)} /> : <NotificationsPage />)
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
