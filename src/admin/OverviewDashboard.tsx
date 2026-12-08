import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CalendarDays,
  FileCheck2,
  HeartHandshake,
  RefreshCw,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { AdminContentRecord } from '../../shared/adminContentApi'
import { listAdminContent } from './contentApi'
import AdminPageSkeleton from './components/AdminPageSkeleton'
import { listOperations } from './operations/operationsAdapter'
import { getStatusMeta as getOperationStatusMeta, type OperationRecord } from './operations/operationsTypes'
import { listReviews } from './reviews/reviewAdapter'
import {
  getStatusMeta,
  type ReviewKind,
  type ReviewRecord,
  type ReviewStatusTone,
} from './reviews/reviewTypes'
import type { AdminSectionSlug } from './AdminSectionPage'

interface DashboardQueueItem {
  id: string
  path: AdminSectionSlug
  reference: string
  applicantName: string
  subject: string
  submittedAt: Date
  statusLabel: string
  statusTone: ReviewStatusTone
}

interface DashboardData {
  applications: number
  youthProfiles: number
  activePrograms: number
  upcomingEvents: number
  pendingApplications: number
  pendingYouthProfiles: number
  pendingVolunteers: number
  pendingContactMessages: number
  queue: DashboardQueueItem[]
  deadlines: Array<{ title: string; label: string; date: Date; path: AdminSectionSlug }>
}

type DashboardState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: DashboardData }

function readDate(record: AdminContentRecord, fields: string[]): Date | null {
  for (const field of fields) {
    const value = record.values[field]
    if (!value) continue
    const parsed = new Date(value)
    if (!Number.isNaN(parsed.getTime())) return parsed
  }
  return null
}

function reviewPath(kind: ReviewKind): AdminSectionSlug {
  if (kind === 'application') return 'applications'
  if (kind === 'youth-profile') return 'youth'
  return 'volunteers'
}

function reviewSubject(record: ReviewRecord): string {
  if (record.kind === 'application') return record.opportunityTitle
  if (record.kind === 'youth-profile') return record.talentCategory
  return record.interestArea
}

function toQueueItem(record: ReviewRecord): DashboardQueueItem {
  const status = getStatusMeta(record.kind, record.status)
  return {
    id: record.id,
    path: reviewPath(record.kind),
    reference: record.reference,
    applicantName: record.applicantName,
    subject: reviewSubject(record),
    submittedAt: new Date(record.submittedAt),
    statusLabel: status.label,
    statusTone: status.tone,
  }
}

function operationToQueueItem(record: OperationRecord): DashboardQueueItem {
  const status = getOperationStatusMeta(record.status)
  return {
    id: record.id,
    path: 'contact-messages',
    reference: record.reference,
    applicantName: record.requesterName,
    subject: record.subject,
    submittedAt: new Date(record.submittedAt),
    statusLabel: status.label,
    statusTone: status.tone,
  }
}

async function loadDashboard(): Promise<DashboardData> {
  const [applications, youthProfiles, volunteers, contactMessages, programs, events, opportunities] = await Promise.all([
    listReviews({ kind: 'application', page: 1, pageSize: 100 }),
    listReviews({ kind: 'youth-profile', page: 1, pageSize: 100 }),
    listReviews({ kind: 'volunteer', page: 1, pageSize: 100 }),
    listOperations({ kind: 'contact-message', page: 1, pageSize: 100 }),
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
  const queue = [
    ...reviewRecords.map(toQueueItem),
    ...contactMessages.items.map(operationToQueueItem),
  ]
    .filter(item => !Number.isNaN(item.submittedAt.getTime()))
    .sort((first, second) => second.submittedAt.getTime() - first.submittedAt.getTime())
    .slice(0, 5)

  return {
    applications: applications.summary.total,
    youthProfiles: youthProfiles.summary.total,
    activePrograms: programs.filter(record => record.publication === 'published').length,
    upcomingEvents: events.filter(record => {
      const start = readDate(record, ['start', 'startsAt'])
      return record.publication === 'published' && Boolean(start && start >= now)
    }).length,
    pendingApplications: applications.items.filter(record => record.status === 'received' || record.status === 'under_review').length,
    pendingYouthProfiles: youthProfiles.items.filter(record => record.status === 'private_submitted' || record.status === 'under_review' || record.status === 'consent_pending').length,
    pendingVolunteers: volunteers.items.filter(record => record.status === 'received' || record.status === 'under_review').length,
    pendingContactMessages: contactMessages.items.filter(record => record.status === 'received' || record.status === 'under_review').length,
    queue,
    deadlines,
  }
}

function Metric({ label, value, detail, icon: Icon, tone, onOpen }: {
  label: string
  value: number
  detail: string
  icon: LucideIcon
  tone: 'teal' | 'orange' | 'purple' | 'pink'
  onOpen: () => void
}) {
  return <button className="service-metric" data-tone={tone} type="button" onClick={onOpen}>
    <span className="service-metric__icon"><Icon size={24} /></span>
    <span className="service-metric__copy"><strong>{value.toLocaleString('en-PK')}</strong><b>{label}</b><small>{detail}</small></span>
    <ArrowRight size={17} />
  </button>
}

function greeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function OverviewDashboard({ base, displayName }: { base: string; displayName: string }) {
  const navigate = useNavigate()
  const [state, setState] = useState<DashboardState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const salutation = useMemo(greeting, [])

  useEffect(() => {
    let active = true
    setState({ status: 'loading' })
    void loadDashboard()
      .then(data => { if (active) setState({ status: 'ready', data }) })
      .catch(() => { if (active) setState({ status: 'error' }) })
    return () => { active = false }
  }, [attempt])

  const goTo = (path: AdminSectionSlug) => void navigate(`${base}/${path}`)
  const openRecord = (item: DashboardQueueItem) => void navigate(`${base}/${item.path}/${encodeURIComponent(item.id)}`)

  return <main className="ops-main service-dashboard">
    <header className="service-dashboard__masthead">
      <div className="service-dashboard__welcome">
        <span className="ops-kicker">DYO Swat Service Desk</span>
        <h1>{salutation}, <span>{displayName}</span></h1>
        <span className="service-dashboard__rule" />
        <p>Oversee applications, youth services, programs and events across District Swat.</p>
      </div>
      <button className="ops-button ops-button--secondary" type="button" onClick={() => setAttempt(value => value + 1)} disabled={state.status === 'loading'}><RefreshCw size={17} />Refresh workspace</button>
    </header>

    {state.status === 'loading' ? <section className="ops-dashboard-loading"><AdminPageSkeleton variant="dashboard" /></section> : null}
    {state.status === 'error' ? <section className="ops-panel ops-dashboard-error" role="alert"><h2>Overview data is unavailable</h2><p>Retry without leaving this page.</p><button className="ops-button ops-button--primary" type="button" onClick={() => setAttempt(value => value + 1)}>Try again</button></section> : null}

    {state.status === 'ready' ? <>
      <section className="service-dashboard__top-grid">
        <div className="service-dashboard__metrics" aria-label="Live workspace totals">
          <Metric label="Applications" value={state.data.applications} detail="Submitted records" icon={FileCheck2} tone="teal" onOpen={() => goTo('applications')} />
          <Metric label="Youth profiles" value={state.data.youthProfiles} detail="Private and reviewed" icon={Users} tone="orange" onOpen={() => goTo('youth')} />
          <Metric label="Active programs" value={state.data.activePrograms} detail="Published programs" icon={HeartHandshake} tone="purple" onOpen={() => goTo('programs-events')} />
          <Metric label="Upcoming events" value={state.data.upcomingEvents} detail="Published schedule" icon={CalendarDays} tone="pink" onOpen={() => goTo('programs-events')} />
        </div>

        <aside className="service-attention" aria-labelledby="service-attention-title">
          <div className="service-attention__head"><AlertTriangle size={24} /><h2 id="service-attention-title">Needs attention</h2></div>
          <button type="button" onClick={() => goTo('applications')}><FileCheck2 size={20} /><span><strong>{state.data.pendingApplications}</strong> applications pending review</span><ArrowRight size={17} /></button>
          <button type="button" onClick={() => goTo('youth')}><Users size={20} /><span><strong>{state.data.pendingYouthProfiles}</strong> youth profiles need verification</span><ArrowRight size={17} /></button>
          <button type="button" onClick={() => goTo('volunteers')}><HeartHandshake size={20} /><span><strong>{state.data.pendingVolunteers}</strong> volunteer records pending</span><ArrowRight size={17} /></button>
          <button type="button" onClick={() => goTo('contact-messages')}><FileCheck2 size={20} /><span><strong>{state.data.pendingContactMessages}</strong> contact messages awaiting review</span><ArrowRight size={17} /></button>
        </aside>
      </section>

      <section className="service-dashboard__work-grid">
        <article className="service-queue">
          <div className="service-section-head"><div><span className="ops-kicker">Latest submissions</span><h2>Review queue</h2></div><button className="ops-link" type="button" onClick={() => goTo('contact-messages')}>View contact messages <ArrowRight size={16} /></button></div>
          {state.data.queue.length ? <div className="service-queue__table-wrap"><table className="service-queue__table"><thead><tr><th>Reference</th><th>Applicant</th><th>Program / service</th><th>Submitted</th><th>Status</th><th><span className="ops-visually-hidden">Action</span></th></tr></thead><tbody>{state.data.queue.map(item => <tr key={`${item.path}-${item.id}`}><td><code>{item.reference}</code></td><td><strong>{item.applicantName}</strong></td><td>{item.subject}</td><td>{item.submittedAt.toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' })}</td><td><span className="service-status" data-tone={item.statusTone}>{item.statusLabel}</span></td><td><button type="button" aria-label={`Open ${item.reference}`} onClick={() => openRecord(item)}><ArrowRight size={17} /></button></td></tr>)}</tbody></table></div> : <div className="service-empty"><FileCheck2 size={24} /><p>No submissions are currently waiting in the review queue.</p></div>}
        </article>

        <article className="service-schedule">
          <div className="service-section-head"><div><span className="ops-kicker">Calendar</span><h2>Upcoming dates</h2></div><CalendarClock size={22} /></div>
          {state.data.deadlines.length ? <div className="service-schedule__list">{state.data.deadlines.map(item => <button key={`${item.title}-${item.date.toISOString()}`} type="button" onClick={() => goTo(item.path)}><span className="service-schedule__date"><small>{item.date.toLocaleDateString('en-PK', { month: 'short' })}</small><strong>{item.date.getDate()}</strong></span><span><strong>{item.title}</strong><small>{item.label}</small></span><ArrowRight size={16} /></button>)}</div> : <div className="service-empty"><CalendarClock size={24} /><p>No upcoming dated records yet.</p></div>}
        </article>
      </section>
    </> : null}
  </main>
}
