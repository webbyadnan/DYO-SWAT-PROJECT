import { useEffect, useState, type CSSProperties } from 'react'
import {
  CalendarClock,
  CalendarDays,
  ChevronRight,
  FileCheck2,
  GalleryHorizontalEnd,
  HeartHandshake,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { AdminContentRecord } from '../../shared/adminContentApi'
import { listAdminContent } from './contentApi'
import AdminPageSkeleton from './components/AdminPageSkeleton'
import { listReviews } from './reviews/reviewAdapter'
import type { ReviewRecord } from './reviews/reviewTypes'
import type { AdminSectionSlug } from './AdminSectionPage'

interface DashboardData {
  applications: number
  youthProfiles: number
  volunteers: number
  publishedActivities: number
  activity: Array<{ label: string; value: number }>
  deadlines: Array<{ title: string; label: string; date: Date; path: AdminSectionSlug }>
}

type DashboardState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: DashboardData }

const workspaceLinks: Array<{ label: string; detail: string; path: AdminSectionSlug; icon: LucideIcon }> = [
  { label: 'Applications', detail: 'Review submitted opportunity applications.', path: 'applications', icon: FileCheck2 },
  { label: 'Youth registry', detail: 'Review private youth profiles and consent.', path: 'youth', icon: Users },
  { label: 'Programs and events', detail: 'Create and publish verified opportunities and activities.', path: 'programs-events', icon: CalendarDays },
  { label: 'Media library', detail: 'Review imported DYO media before publication.', path: 'media', icon: GalleryHorizontalEnd },
]

function dateKey(value: Date): string {
  return value.toISOString().slice(0, 10)
}

function readDate(record: AdminContentRecord, fields: string[]): Date | null {
  for (const field of fields) {
    const value = record.values[field]
    if (!value) continue
    const parsed = new Date(value)
    if (!Number.isNaN(parsed.getTime())) return parsed
  }
  return null
}

function buildActivity(records: ReviewRecord[]): DashboardData['activity'] {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setHours(0, 0, 0, 0)
    date.setDate(date.getDate() - (6 - index))
    return date
  })
  const counts = new Map(days.map(day => [dateKey(day), 0]))
  for (const record of records) {
    const submitted = new Date(record.submittedAt)
    const key = Number.isNaN(submitted.getTime()) ? '' : dateKey(submitted)
    if (counts.has(key)) counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return days.map(day => ({
    label: day.toLocaleDateString('en-PK', { weekday: 'short' }),
    value: counts.get(dateKey(day)) ?? 0,
  }))
}

async function loadDashboard(): Promise<DashboardData> {
  const [applications, youthProfiles, volunteers, programs, events, opportunities] = await Promise.all([
    listReviews({ kind: 'application', page: 1, pageSize: 100 }),
    listReviews({ kind: 'youth-profile', page: 1, pageSize: 100 }),
    listReviews({ kind: 'volunteer', page: 1, pageSize: 100 }),
    listAdminContent('programs'),
    listAdminContent('events'),
    listAdminContent('opportunities'),
  ])
  const now = new Date()
  const deadlineCandidates = [
    ...opportunities.map(record => ({ record, date: readDate(record, ['deadline', 'closes']), label: 'Opportunity deadline' })),
    ...events.map(record => ({ record, date: readDate(record, ['start', 'startsAt']), label: 'Event date' })),
  ]
  const deadlines = deadlineCandidates
    .filter((item): item is typeof item & { date: Date } => Boolean(item.date && item.date >= now))
    .sort((first, second) => first.date.getTime() - second.date.getTime())
    .slice(0, 4)
    .map(item => ({ title: item.record.title, label: item.label, date: item.date, path: 'programs-events' as const }))
  const reviewRecords = [...applications.items, ...youthProfiles.items, ...volunteers.items]

  return {
    applications: applications.summary.total,
    youthProfiles: youthProfiles.summary.total,
    volunteers: volunteers.summary.total,
    publishedActivities: [...programs, ...events].filter(record => record.publication === 'published').length,
    activity: buildActivity(reviewRecords),
    deadlines,
  }
}

function Metric({ label, value, detail, icon: Icon, accent }: {
  label: string
  value: number
  detail: string
  icon: LucideIcon
  accent: string
}) {
  return <article className="ops-metric" style={{ '--accent': accent } as CSSProperties}>
    <div className="ops-metric__top"><span className="ops-metric__icon"><Icon size={18} /></span><span className="ops-metric__change">Live</span></div>
    <div className="ops-metric__middle"><div><span>{label}</span><strong>{value}</strong></div></div>
    <div className="ops-metric__bottom"><span>{detail}</span><ChevronRight size={14} /></div>
  </article>
}

export default function OverviewDashboard({ base }: { base: string }) {
  const navigate = useNavigate()
  const [state, setState] = useState<DashboardState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    setState({ status: 'loading' })
    void loadDashboard()
      .then(data => { if (active) setState({ status: 'ready', data }) })
      .catch(() => { if (active) setState({ status: 'error' }) })
    return () => { active = false }
  }, [attempt])

  const goTo = (path: AdminSectionSlug) => void navigate(`${base}/${path}`)
  const activityMax = state.status === 'ready' ? Math.max(1, ...state.data.activity.map(item => item.value)) : 1

  return <main className="ops-main">
    <section className="ops-welcome">
      <div><span className="ops-kicker"><Sparkles size={14} />Live operations workspace</span><h1>Welcome, Administrator</h1><p>Live summaries from protected DYO Swat records.</p></div>
      <button className="ops-button ops-button--secondary" type="button" onClick={() => setAttempt(value => value + 1)} disabled={state.status === 'loading'}><RefreshCw size={15} />Refresh data</button>
    </section>

    {state.status === 'loading' ? <section className="ops-dashboard-loading"><AdminPageSkeleton variant="dashboard" /></section> : null}
    {state.status === 'error' ? <section className="ops-panel ops-dashboard-error" role="alert"><h2>Overview data is unavailable</h2><p>The workspace remains protected. Retry without leaving this page.</p><button className="ops-button ops-button--primary" type="button" onClick={() => setAttempt(value => value + 1)}>Try again</button></section> : null}
    {state.status === 'ready' ? <>
      <section className="ops-metrics" aria-label="Live workspace totals">
        <Metric label="Applications" value={state.data.applications} detail="Submitted applications" icon={FileCheck2} accent="#0f858a" />
        <Metric label="Youth profiles" value={state.data.youthProfiles} detail="Private and reviewed profiles" icon={Users} accent="#bd4a80" />
        <Metric label="Volunteers" value={state.data.volunteers} detail="Volunteer registrations" icon={HeartHandshake} accent="#e78a24" />
        <Metric label="Published activities" value={state.data.publishedActivities} detail="Programs and events" icon={CalendarDays} accent="#5b7bb7" />
      </section>

      <section className="ops-grid">
        <article className="ops-panel ops-dashboard-activity">
          <div className="ops-panel__head"><div><span className="ops-kicker">Last seven days</span><h2>Submission activity</h2><p>Applications, youth profiles and volunteer registrations.</p></div></div>
          <div className="ops-activity-bars" aria-label="Submission activity chart">
            {state.data.activity.map(item => <div key={item.label}><span><i style={{ height: `${Math.max(7, (item.value / activityMax) * 100)}%` }} /><b>{item.value}</b></span><small>{item.label}</small></div>)}
          </div>
        </article>
        <article className="ops-panel ops-dashboard-deadlines">
          <div className="ops-panel__head"><div><span className="ops-kicker">Schedule</span><h2>Upcoming dates</h2><p>Only dates stored in live records appear here.</p></div></div>
          {state.data.deadlines.length ? <div className="ops-deadlines">{state.data.deadlines.map(item => <button key={`${item.title}-${item.date.toISOString()}`} type="button" className="ops-dashboard-deadline" onClick={() => goTo(item.path)}><span className="ops-date ops-aqua"><strong>{item.date.getDate()}</strong><small>{item.date.toLocaleDateString('en-PK', { month: 'short' })}</small></span><span><strong>{item.title}</strong><small>{item.label}</small></span><ChevronRight size={15} /></button>)}</div> : <div className="ops-dashboard-empty"><CalendarClock size={22} /><p>No upcoming dated records yet.</p></div>}
        </article>
      </section>
    </> : null}

    <section className="ops-panel ops-overview-panel">
      <div className="ops-panel__head"><div><span className="ops-kicker">Workspace</span><h2>Management areas</h2><p>Open a protected area without re-verifying the session on navigation.</p></div></div>
      <div className="ops-management-grid">{workspaceLinks.map(item => { const Icon = item.icon; return <button className="ops-management-card" type="button" key={item.path} onClick={() => goTo(item.path)}><span className="ops-management-card__icon"><Icon size={20} /></span><span className="ops-management-card__copy"><strong>{item.label}</strong><small>{item.detail}</small></span><ChevronRight size={17} /></button> })}</div>
    </section>
    <section className="ops-panel ops-readiness ops-overview-security"><div className="ops-readiness__top"><span><ShieldCheck size={25} /></span><div><strong>Protected live workspace</strong><small>Supabase authentication, database privacy and audit controls are enabled.</small></div></div></section>
  </main>
}
