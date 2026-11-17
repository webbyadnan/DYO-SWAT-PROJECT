import type { PaginatedResult } from '../../shared/domain'
import type {
  PublicEvent,
  PublicMentor,
  PublicNewsPost,
  PublicOfficer,
  PublicOpportunity,
  PublicProgram,
  PublicService,
  PublicYouthProfile,
} from '../../shared/publicContent'
import type { EventRecord } from '../data/eventsData'
import type { Mentor, MentorTone } from '../data/mentorsData'
import type { NewsUpdate } from '../data/newsData'
import type { FormerOfficerEntry, Officer } from '../data/organizationContent'
import type {
  Opportunity,
  OpportunityCategory,
  OpportunityStatus,
  OpportunityTone,
} from '../data/opportunitiesData'
import type { Program } from '../data/programsData'
import {
  appointmentRequestTypes,
  type AppointmentRequestType,
  type Service,
} from '../data/servicesData'
import type { YouthProfile } from '../data/youthContent'

export type PublicPage<T> = PaginatedResult<T>

const dateFormatter = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
const monthFormatter = new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric' })

function formatDate(value: string | null): string {
  return value ? dateFormatter.format(new Date(value)) : 'To be confirmed'
}

function categoryFrom(value: string): OpportunityCategory {
  const category = value.toLowerCase()
  if (category.includes('scholar')) return 'scholarship'
  if (category.includes('entrepreneur') || category.includes('business')) return 'entrepreneurship'
  if (category.includes('job') || category.includes('intern')) return 'jobs'
  if (category.includes('competition')) return 'competition'
  if (category.includes('volunteer')) return 'volunteer'
  if (category.includes('grant') || category.includes('loan') || category.includes('finance')) return 'finance'
  if (category.includes('talent') || category.includes('creative')) return 'talent'
  return 'training'
}

function opportunityPresentation(item: PublicOpportunity): {
  status: OpportunityStatus
  label: string
  tone: OpportunityTone
} {
  if (item.status !== 'open') return { status: 'closed', label: item.status === 'completed' ? 'Completed' : 'Closed', tone: 'default' }
  const deadline = item.applicationDeadline ? Date.parse(item.applicationDeadline) : null
  const closingSoon = deadline !== null && deadline > Date.now() && deadline - Date.now() <= 7 * 24 * 60 * 60 * 1000
  return closingSoon
    ? { status: 'closing', label: `Deadline ${formatDate(item.applicationDeadline)}`, tone: 'blue' }
    : { status: 'open', label: 'Open', tone: 'lime' }
}

export function opportunityFromApi(item: PublicOpportunity): Opportunity {
  const presentation = opportunityPresentation(item)
  const age = item.minimumAge || item.maximumAge
    ? `${item.minimumAge ?? 'Any'} to ${item.maximumAge ?? 'Any'}`
    : 'See eligibility'
  const category = item.category.toLowerCase()
  const applyPath = category.includes('talent')
    ? '/register'
    : category.includes('volunteer')
      ? '/volunteer'
      : '/apply'

  return {
    id: item.slug,
    category: categoryFrom(item.category),
    categoryLabel: item.category,
    status: presentation.status,
    statusLabel: presentation.label,
    tone: presentation.tone,
    title: item.title,
    description: item.summary || item.description,
    facts: [
      { label: 'Eligibility', value: item.eligibility || 'See details' },
      { label: 'Age', value: age },
      { label: 'Gender', value: item.genderRequirement === 'any' ? 'All' : item.genderRequirement },
      { label: 'Location', value: item.location ?? 'District Swat' },
      { label: 'Seats', value: item.totalSeats?.toString() ?? 'To be confirmed' },
      { label: 'Organizer', value: item.organizer },
    ],
    actions: [
      { label: 'Details', to: `/opportunities/${item.slug}` },
      ...(item.status === 'open' ? [{ label: 'Apply', to: applyPath, variant: 'dark' as const }] : []),
    ],
    detail: {
      eyebrow: item.category,
      lead: item.summary,
      about: item.description || item.summary,
      eligibility: item.eligibility ? [item.eligibility] : undefined,
      sidebarFacts: [
        { label: 'Age range', value: age },
        { label: 'Gender', value: item.genderRequirement === 'any' ? 'All genders' : item.genderRequirement },
        { label: 'Location', value: item.location ?? 'District Swat' },
        { label: 'Seats', value: item.totalSeats?.toString() ?? 'To be confirmed' },
        { label: 'Organizer', value: item.organizer },
        { label: 'Deadline', value: formatDate(item.applicationDeadline) },
      ],
      applyAction: item.status === 'open' ? { label: 'Apply now', to: applyPath } : undefined,
    },
  }
}

export function programFromApi(item: PublicProgram, index: number): Program {
  return {
    id: item.slug,
    number: String(index + 1).padStart(2, '0'),
    title: item.title,
    summary: item.summary,
    detail: {
      title: item.title,
      eyebrow: item.category,
      lead: item.summary,
      objectives: item.description || item.summary,
      components: item.description ? [item.description] : [item.summary],
      batches: (item.batches ?? []).map((batch) => ({
        batch: batch.title,
        period: batch.startsAt ? `${formatDate(batch.startsAt)}${batch.endsAt ? ` – ${formatDate(batch.endsAt)}` : ''}` : 'To be scheduled',
        trainer: batch.trainerNames.join(', ') || 'Assigned by DYO',
        venue: batch.venue ?? 'To be confirmed',
        reportLabel: batch.completionReport ? 'Report available' : batch.status,
      })),
      partnersText: 'Verified trainers and partner acknowledgements are maintained by DYO administration.',
      sidebarFacts: [
        { label: 'Category', value: item.category },
        { label: 'Published', value: formatDate(item.publishedAt) },
        { label: 'Active records', value: String(item.batches?.length ?? 0) },
      ],
      action: { label: 'View active opportunities', to: '/opportunities' },
    },
  }
}

export function eventFromApi(item: PublicEvent): EventRecord {
  const startsAt = new Date(item.startsAt)
  const upcoming = startsAt.getTime() >= Date.now()
  return {
    id: item.slug,
    title: item.title,
    category: 'DYO event',
    status: upcoming ? 'upcoming' : 'completed',
    statusLabel: upcoming && item.registrationDeadline ? `Register by ${formatDate(item.registrationDeadline)}` : upcoming ? 'Upcoming' : 'Completed',
    summary: item.summary,
    date: { day: String(startsAt.getDate()).padStart(2, '0'), monthYear: monthFormatter.format(startsAt) },
    image: item.cover?.url,
    alt: item.cover?.altText,
    detail: {
      lead: item.description || item.summary,
      facts: [
        { label: 'Date', value: formatDate(item.startsAt) },
        { label: 'Venue', value: item.venue ?? 'To be confirmed' },
        { label: 'Capacity', value: item.capacity?.toString() ?? 'To be confirmed' },
      ],
      registration: item.registrationEnabled ? { status: 'Registration available', note: `Deadline: ${formatDate(item.registrationDeadline)}` } : undefined,
      register: item.registrationEnabled ? { to: '/contact', label: 'Ask about registration' } : undefined,
      sections: [{ heading: 'About this event', paragraphs: [item.description || item.summary] }],
    },
  }
}

export function newsFromApi(item: PublicNewsPost): NewsUpdate {
  return {
    type: item.category,
    category: item.category,
    year: new Date(item.publishedAt).getFullYear().toString(),
    title: item.title,
    text: item.excerpt || item.body,
    pendingLabel: 'Published',
  }
}

export function officersFromApi(items: PublicOfficer[]): { current: Officer | null; former: FormerOfficerEntry[] } {
  const currentRecord = items.find((item) => item.isCurrent) ?? null
  return {
    current: currentRecord ? {
      name: currentRecord.name,
      summary: currentRecord.biography,
      office: currentRecord.title,
      focus: 'Youth empowerment, skills and participation',
      sourceLabel: 'Contact District Youth Office Swat →',
      sourceUrl: '/contact',
      portraitUrl: currentRecord.portrait?.url,
      portraitAlt: currentRecord.portrait?.altText,
    } : null,
    former: items.filter((item) => !item.isCurrent).map((item, index) => ({
      number: String(index + 1).padStart(2, '0'),
      eyebrow: item.termStartedOn
        ? `${formatDate(item.termStartedOn)}${item.termEndedOn ? ` – ${formatDate(item.termEndedOn)}` : ''}`
        : 'Former office holder',
      name: item.name,
      text: item.biography,
    })),
  }
}

function appointmentType(value: string | null): AppointmentRequestType | null {
  return appointmentRequestTypes.find((item) => item === value) ?? null
}

export function serviceFromApi(item: PublicService, index: number): Service {
  const requestType = appointmentType(item.requestAction)
  const action = requestType
    ? { kind: 'appointment' as const, label: 'Request this service', requestType }
    : { kind: 'link' as const, label: 'Ask for guidance', to: item.requestAction?.startsWith('/') ? item.requestAction : '/contact' }
  return {
    id: item.slug,
    number: String(index + 1).padStart(2, '0'),
    title: item.title,
    description: item.description || item.summary,
    action,
  }
}

const mentorTones: MentorTone[] = ['default', 'blue', 'orange']

export function mentorFromApi(item: PublicMentor, index: number): Mentor {
  const nextSlot = item.availability[0]
  return {
    id: item.id,
    initials: item.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase(),
    name: item.name,
    role: item.title,
    summary: item.biography,
    format: 'Jawan Markaz / Online',
    availability: nextSlot ? formatDate(nextSlot.startsAt) : 'Schedule on request',
    session: 'By appointment',
    tone: mentorTones[index % mentorTones.length] ?? 'default',
    isDemo: false,
  }
}

export function youthProfileFromApi(item: PublicYouthProfile, index: number): YouthProfile {
  return {
    id: item.id,
    number: String(index + 1).padStart(2, '0'),
    category: item.talents.map((talent) => talent.category).join(' · ') || 'Youth profile',
    title: item.publicName,
    text: item.biography || item.achievements,
  }
}
