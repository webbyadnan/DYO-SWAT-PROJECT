import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import * as Avatar from '@radix-ui/react-avatar'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import * as Progress from '@radix-ui/react-progress'
import * as Tabs from '@radix-ui/react-tabs'
import * as Tooltip from '@radix-ui/react-tooltip'
import { ArrowUpRight, Bell, CalendarClock, CalendarDays, Check, ChevronDown, ChevronRight, CircleHelp, Clock3, FileCheck2, GalleryHorizontalEnd, HeartHandshake, History, House, LogOut, Menu, MoreHorizontal, Newspaper, Plus, ScrollText, Search, Settings, ShieldCheck, Sparkles, TrendingUp, UserRoundCheck, Users, X, type LucideIcon } from 'lucide-react'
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

interface NavItem { label: string; icon: LucideIcon; path: AdminSectionSlug; badge?: number }
interface Metric { label: string; value: string; change: string; helper: string; icon: LucideIcon; accent: string; bars: number[] }
interface Review { reference: string; applicant: string; initials: string; type: string; submitted: string; status: 'New' | 'Reviewing' | 'Needs information' }

const nav: NavItem[] = [
  { label: 'Overview', icon: House, path: 'overview' }, { label: 'Applications', icon: FileCheck2, path: 'applications', badge: 12 },
  { label: 'Youth registry', icon: Users, path: 'youth', badge: 5 }, { label: 'Volunteers', icon: HeartHandshake, path: 'volunteers' },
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

const metrics: Metric[] = [
  { label: 'Awaiting review', value: '17', change: '+8.2%', helper: '12 applications · 5 profiles', icon: FileCheck2, accent: '#0f8c91', bars: [36, 52, 41, 68, 58, 78, 92] },
  { label: 'Open registrations', value: '04', change: '2 closing', helper: 'Digital skills leads demand', icon: CalendarClock, accent: '#e78a24', bars: [48, 44, 62, 54, 72, 67, 82] },
  { label: 'Upcoming events', value: '03', change: '6 days', helper: 'Next: Youth dialogue', icon: CalendarDays, accent: '#b24379', bars: [24, 38, 35, 56, 48, 64, 70] },
  { label: 'Published profiles', value: '28', change: '+4 this month', helper: 'Consent verified for all', icon: UserRoundCheck, accent: '#497d43', bars: [45, 50, 58, 63, 70, 82, 88] },
]
const reviews: Review[] = [
  { reference: 'APP-26-1048', applicant: 'Demo applicant', initials: 'DA', type: 'Digital skills', submitted: '8 min ago', status: 'New' },
  { reference: 'YTH-26-0312', applicant: 'Demo youth profile', initials: 'DY', type: 'Youth registry', submitted: '1 hr ago', status: 'Reviewing' },
  { reference: 'VOL-26-0087', applicant: 'Demo volunteer', initials: 'DV', type: 'Volunteer', submitted: 'Yesterday', status: 'Needs information' },
  { reference: 'EVT-26-0231', applicant: 'Demo participant', initials: 'DP', type: 'Youth dialogue', submitted: 'Yesterday', status: 'Reviewing' },
]

function MoreMenu({ label = 'More options' }: { label?: string }) {
  return <DropdownMenu.Root><DropdownMenu.Trigger asChild><button className="ops-icon ops-icon--quiet" type="button" aria-label={label}><MoreHorizontal size={18} /></button></DropdownMenu.Trigger><DropdownMenu.Portal><DropdownMenu.Content className="ops-menu" sideOffset={6} align="end"><DropdownMenu.Item className="ops-menu__item">Open details</DropdownMenu.Item><DropdownMenu.Item className="ops-menu__item">Assign for review</DropdownMenu.Item><DropdownMenu.Separator className="ops-menu__separator" /><DropdownMenu.Item className="ops-menu__item">View activity log</DropdownMenu.Item></DropdownMenu.Content></DropdownMenu.Portal></DropdownMenu.Root>
}

function Navigation({ active, onNavigate }: { active: AdminSectionSlug; onNavigate: (path: AdminSectionSlug) => void }) {
  return <>
    <div className="ops-brand"><span className="ops-brand__mark"><img src="/assets/images/dyo-swat-logo.png" alt="" /></span><span><strong>DYO Swat</strong><small>Operations workspace</small></span></div>
    <nav className="ops-nav" aria-label="Operations sections">
      <span className="ops-eyebrow">Workspace</span>
      {nav.map((item) => { const Icon = item.icon; return <button className="ops-nav__item" data-active={active === item.path || undefined} key={item.label} type="button" onClick={() => onNavigate(item.path)}><Icon size={18} /><span>{item.label}</span>{item.badge ? <b>{item.badge}</b> : null}</button> })}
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

function MetricCard({ item }: { item: Metric }) {
  const Icon = item.icon
  return <article className="ops-metric" style={{ '--accent': item.accent } as CSSProperties}><div className="ops-metric__top"><span className="ops-metric__icon"><Icon size={19} /></span><span className="ops-metric__change"><TrendingUp size={13} />{item.change}</span></div><div className="ops-metric__middle"><div><span>{item.label}</span><strong>{item.value}</strong></div><div className="ops-spark" aria-hidden="true">{item.bars.map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}</div></div><div className="ops-metric__bottom"><span>{item.helper}</span><ArrowUpRight size={15} /></div></article>
}

const chartPaths = { week: 'M0 118 C45 110 64 82 108 91 S168 132 215 91 S292 57 340 73 S410 102 458 62 S530 37 600 44', month: 'M0 112 C52 94 82 116 125 88 S190 48 244 76 S318 118 365 74 S435 42 478 60 S548 88 600 38', quarter: 'M0 125 C45 116 78 122 118 104 S188 66 230 84 S305 96 348 68 S420 48 465 54 S538 52 600 28' }
function Chart({ period }: { period: keyof typeof chartPaths }) {
  return <div className="ops-chart"><span className="ops-chart__scale">120<br />80<br />40<br />0</span><svg viewBox="0 0 600 150" preserveAspectRatio="none"><defs><linearGradient id={`fill-${period}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#0f8c91" stopOpacity=".25" /><stop offset="1" stopColor="#0f8c91" stopOpacity="0" /></linearGradient></defs><path d={`${chartPaths[period]} L600 150 L0 150 Z`} fill={`url(#fill-${period})`} /><path className="ops-chart__line" d={chartPaths[period]} /></svg><div><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div></div>
}

function ActivityPanel() {
  return <section className="ops-panel ops-activity"><Tabs.Root defaultValue="week"><div className="ops-panel__head"><div><span className="ops-kicker">Operations pulse</span><h2>Submission activity</h2><p>Applications, profiles and requests received.</p></div><Tabs.List className="ops-tabs"><Tabs.Trigger value="week">7 days</Tabs.Trigger><Tabs.Trigger value="month">30 days</Tabs.Trigger><Tabs.Trigger value="quarter">90 days</Tabs.Trigger></Tabs.List></div><div className="ops-activity__total"><strong>126</strong><span>Total received</span><b><TrendingUp size={14} />14.4% from last period</b></div>{(['week', 'month', 'quarter'] as const).map(period => <Tabs.Content value={period} key={period}><Chart period={period} /></Tabs.Content>)}</Tabs.Root></section>
}

function DeadlinesPanel() {
  const deadlines = [{ title: 'Digital & AI skills lab', date: '21 Nov', left: '5 days left', progress: 76, tone: 'orange' }, { title: 'Youth talent registry', date: '28 Nov', left: '12 days left', progress: 58, tone: 'aqua' }, { title: 'Volunteer cohort', date: '04 Dec', left: '18 days left', progress: 36, tone: 'pink' }]
  return <section className="ops-panel"><div className="ops-panel__head"><div><span className="ops-kicker">Time sensitive</span><h2>Closing soon</h2><p>Registration windows needing attention.</p></div><MoreMenu /></div><div className="ops-deadlines">{deadlines.map(item => <div className="ops-deadline" key={item.title}><div><span className={`ops-date ops-${item.tone}`}><strong>{item.date.split(' ')[0]}</strong><small>{item.date.split(' ')[1]}</small></span><span><strong>{item.title}</strong><small>{item.left}</small></span><ChevronRight size={16} /></div><Progress.Root className="ops-progress" value={item.progress}><Progress.Indicator className={`ops-progress__bar ops-bg-${item.tone}`} style={{ transform: `translateX(-${100 - item.progress}%)` }} /></Progress.Root></div>)}</div><button className="ops-link" type="button">Open registration calendar <ArrowUpRight size={15} /></button></section>
}

function ReviewQueue() {
  return <section className="ops-panel ops-queue"><div className="ops-panel__head"><div><span className="ops-kicker">Priority queue</span><h2>Needs your review</h2><p>Newest submissions across all services.</p></div><div className="ops-actions"><button className="ops-button ops-button--secondary" type="button"><Search size={16} />Filter</button><button className="ops-link" type="button">View all <ChevronRight size={15} /></button></div></div><div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>Applicant</th><th>Reference</th><th>Submission</th><th>Received</th><th>Status</th><th /></tr></thead><tbody>{reviews.map(row => <tr key={row.reference}><td data-label="Applicant"><span className="ops-applicant"><Avatar.Root className="ops-avatar"><Avatar.Fallback>{row.initials}</Avatar.Fallback></Avatar.Root><span><strong>{row.applicant}</strong><small>Demo record</small></span></span></td><td data-label="Reference"><code>{row.reference}</code></td><td data-label="Submission">{row.type}</td><td data-label="Received"><span className="ops-muted"><Clock3 size={14} />{row.submitted}</span></td><td data-label="Status"><span className={`ops-status ops-status--${row.status.toLowerCase().replaceAll(' ', '-')}`}>{row.status}</span></td><td><MoreMenu label={`Actions for ${row.reference}`} /></td></tr>)}</tbody></table></div></section>
}

function ReadinessPanel() {
  const items = [['Dashboard system', 'Ready', true], ['Supabase connection', 'Configured', true], ['Admin authentication', 'Next phase', false], ['Email delivery', 'Needs domain', false]] as const
  return <section className="ops-panel ops-readiness"><div className="ops-readiness__top"><span><ShieldCheck size={25} /></span><div><strong>Foundation health</strong><small>2 of 4 systems ready</small></div><b>50%</b></div><Progress.Root className="ops-progress ops-progress--wide" value={50}><Progress.Indicator className="ops-progress__bar ops-progress__bar--ready" style={{ transform: 'translateX(-50%)' }} /></Progress.Root><div className="ops-readiness__list">{items.map(([label, state, done]) => <div key={label}><span data-done={done || undefined}><Check size={13} /></span><strong>{label}</strong><small>{state}</small></div>)}</div></section>
}

function Dashboard() {
  return <main className="ops-main"><section className="ops-welcome"><div><span className="ops-kicker"><Sparkles size={14} />Monday, 16 November</span><h1>Good morning, Admin</h1><p>Here is the operational picture across DYO Swat today.</p></div><div className="ops-actions"><button className="ops-button ops-button--secondary" type="button"><Search size={16} />Search records</button><DropdownMenu.Root><DropdownMenu.Trigger asChild><button className="ops-button ops-button--primary" type="button"><Plus size={17} />Create new <ChevronDown size={15} /></button></DropdownMenu.Trigger><DropdownMenu.Portal><DropdownMenu.Content className="ops-menu" sideOffset={7} align="end"><DropdownMenu.Label className="ops-menu__label">Create content</DropdownMenu.Label><DropdownMenu.Item className="ops-menu__item">Opportunity</DropdownMenu.Item><DropdownMenu.Item className="ops-menu__item">Event</DropdownMenu.Item><DropdownMenu.Item className="ops-menu__item">Notice or update</DropdownMenu.Item></DropdownMenu.Content></DropdownMenu.Portal></DropdownMenu.Root></div></section><section className="ops-attention"><span><CalendarClock size={18} /></span><div><strong>Two registrations close this week</strong><small>Review remaining seats and publish a final reminder.</small></div><button type="button">Review deadlines <ArrowUpRight size={15} /></button></section><section className="ops-metrics">{metrics.map(item => <MetricCard item={item} key={item.label} />)}</section><div className="ops-grid"><ActivityPanel /><DeadlinesPanel /></div><div className="ops-grid"><ReviewQueue /><ReadinessPanel /></div><p className="ops-note">Design preview only — all people, references and counts are demonstration data.</p></main>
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

function PreviewError({ error, resetErrorBoundary }: FallbackProps) { const message = error instanceof Error ? error.message : 'Unknown preview error'; return <div className="ops-error"><div><ShieldCheck /><h1>Dashboard preview unavailable</h1><p>{message}</p><button className="ops-button ops-button--primary" type="button" onClick={resetErrorBoundary}>Try again</button></div></div> }
export default function AdminPreviewPage(): ReactNode { return <ErrorBoundary FallbackComponent={PreviewError}><AdminShell /></ErrorBoundary> }
