import { Bell, Building2, CalendarClock, CheckCircle2, CircleDashed, Database, FilePlus2, GraduationCap, Handshake, HeartHandshake, History, Image, Mail, MessageSquareText, ScrollText, SlidersHorizontal, Users, type LucideIcon } from 'lucide-react'

export type AdminSectionSlug = 'overview' | 'applications' | 'yndsedp' | 'youth' | 'volunteers' | 'mentor-appointments' | 'facility-requests' | 'contact-messages' | 'feedback' | 'partnerships' | 'notifications' | 'status-history' | 'audit-log' | 'programs-events' | 'content' | 'media' | 'settings'

interface SectionConfig { label: string; eyebrow: string; title: string; description: string; icon: LucideIcon }

export const adminSectionBySlug: Record<AdminSectionSlug, SectionConfig> = {
  overview: { label: 'Overview', eyebrow: 'Workspace', title: 'Overview', description: '', icon: Database },
  applications: { label: 'Applications', eyebrow: 'Submissions', title: 'Applications', description: 'Review, filter and safely update submitted applications.', icon: CheckCircle2 },
  yndsedp: { label: 'YNDSEDP Program', eyebrow: 'YNDSEDP Cohort', title: 'YNDSEDP Applicants & Batches', description: 'Manage YNDSEDP public registration, batches, merit exports and interview team.', icon: GraduationCap },
  youth: { label: 'Youth registry', eyebrow: 'Youth data', title: 'Youth registry', description: 'Review private profiles, consent and publication readiness.', icon: Users },
  volunteers: { label: 'Volunteers', eyebrow: 'Registrations', title: 'Volunteer registrations', description: 'Review, filter and safely update volunteer registrations.', icon: HeartHandshake },
  'mentor-appointments': { label: 'Mentor appointments', eyebrow: 'Service requests', title: 'Mentor appointments', description: 'Manage appointment requests with DYO mentors.', icon: CalendarClock },
  'facility-requests': { label: 'Facility requests', eyebrow: 'Service requests', title: 'Jawan Markaz & facility requests', description: 'Manage bookings, access requests and facility support.', icon: Building2 },
  'contact-messages': { label: 'Contact messages', eyebrow: 'Service requests', title: 'Contact messages', description: 'Triage and respond to public enquiries.', icon: Mail },
  feedback: { label: 'Complaints & suggestions', eyebrow: 'Service requests', title: 'Complaints & suggestions', description: 'Track feedback and close the loop with requesters.', icon: MessageSquareText },
  partnerships: { label: 'Partnership requests', eyebrow: 'Service requests', title: 'Partnership requests', description: 'Review organisation proposals and coordinate a response.', icon: Handshake },
  notifications: { label: 'Notifications', eyebrow: 'Operations log', title: 'Notification delivery records', description: 'Inspect delivery state, failure reasons and retries.', icon: Bell },
  'status-history': { label: 'Status history', eyebrow: 'Operations log', title: 'Status history', description: 'Trace workflow transitions across service requests.', icon: History },
  'audit-log': { label: 'Audit log', eyebrow: 'Operations log', title: 'Audit log', description: 'Review safe administrator actions and timestamps.', icon: ScrollText },
  'programs-events': { label: 'Opportunities & programs', eyebrow: 'Public delivery', title: 'Opportunities & programs', description: 'Create and edit the public opportunity, training and event cards shown across the website.', icon: CircleDashed },
  content: { label: 'News & content', eyebrow: 'Publishing', title: 'News & content', description: 'Maintain official notices, news, projects, officers and services.', icon: FilePlus2 },
  media: { label: 'Media library', eyebrow: 'Media', title: 'Media library', description: 'Prepare approved public media, details and gallery assignments.', icon: Image },
  settings: { label: 'Site settings', eyebrow: 'Configuration', title: 'Site settings', description: 'Manage contact information, urgent banner, homepage selections and SEO.', icon: SlidersHorizontal },
}

export default function AdminSectionPage({ section }: { section: Exclude<AdminSectionSlug, 'overview'> }) {
  const config = adminSectionBySlug[section]
  const Icon = config.icon
  return <main className="ops-main ops-section-page"><header className="ops-section-head"><div><span className="ops-kicker"><Icon size={14} />{config.eyebrow}</span><h1>{config.title}</h1><p>{config.description}</p></div></header><section className="ops-panel ops-records"><div className="ops-panel__head"><div><span className="ops-kicker">Records</span><h2>{config.label}</h2><p>No records are currently available in this section.</p></div></div></section></main>
}
