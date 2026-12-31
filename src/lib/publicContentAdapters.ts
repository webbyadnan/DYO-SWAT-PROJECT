import type { PaginatedResult } from '../../shared/domain'
import type {
  PublicEvent,
  PublicMentor,
  PublicMentorAvailability,
  PublicNewsPost,
  PublicOfficer,
  PublicOpportunity,
  PublicProgram,
  PublicProgramBatch,
  PublicService,
  PublicYouthProfile,
  PublicYouthTalent,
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

function asText(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? value as T[] : []
}

function parsedDate(value: unknown): Date | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function formatDate(value: unknown): string {
  const date = parsedDate(value)
  return date ? dateFormatter.format(date) : 'To be confirmed'
}

function formatMonth(value: unknown): string {
  const date = parsedDate(value)
  return date ? monthFormatter.format(date) : 'Date to be confirmed'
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
  const deadlineValue = asText(item.applicationDeadline)
  const deadline = deadlineValue ? Date.parse(deadlineValue) : null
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
  const category = asText(item.category).toLowerCase()
  const title = asText(item.title, 'Opportunity')
  const applyPath = category.includes('talent')
    ? '/register'
    : category.includes('volunteer')
      ? '/volunteer'
      : '/apply'

  const categoryLabel = asText(item.category, 'Opportunity')
  const gender = item.genderRequirement === 'female' || item.genderRequirement === 'male'
    ? item.genderRequirement
    : 'any'

  return {
    id: asText(item.slug),
    category: categoryFrom(categoryLabel),
    categoryLabel,
    status: presentation.status,
    statusLabel: presentation.label,
    tone: presentation.tone,
    title,
    description: asText(item.summary) || asText(item.description),
    image: item.cover
      ? { src: item.cover.url, alt: item.cover.altText || title }
      : item.slug === 'youth-talent-registry' || title.toLowerCase().includes('talent registry')
        ? {
          src: '/assets/images/programs/youth-talent-registry.jpg',
          alt: 'Young men from Swat presenting talents in art, music, sport, writing and content creation',
        }
        : undefined,
    facts: [
      { label: 'Eligibility', value: asText(item.eligibility, 'See details') },
      { label: 'Age', value: age },
      { label: 'Gender', value: gender === 'any' ? 'All' : gender },
      { label: 'Location', value: asText(item.location, 'District Swat') },
      { label: 'Seats', value: typeof item.totalSeats === 'number' ? String(item.totalSeats) : 'To be confirmed' },
      { label: 'Organizer', value: asText(item.organizer, 'DYO Swat') },
    ],
    actions: [
      { label: 'Details', to: `/opportunities/${asText(item.slug)}` },
      ...(item.status === 'open' ? [{ label: 'Apply', to: applyPath, variant: 'dark' as const }] : []),
    ],
    detail: {
      eyebrow: categoryLabel,
      lead: asText(item.summary),
      about: asText(item.description) || asText(item.summary),
      eligibility: [
        ...(asText(item.eligibility) ? [asText(item.eligibility)] : []),
        ...asArray<unknown>(item.applicationFields)
          .map(field => asText(field))
          .filter(Boolean),
      ],
      sidebarFacts: [
        { label: 'Age range', value: age },
        { label: 'Gender', value: gender === 'any' ? 'All genders' : gender },
        { label: 'Location', value: asText(item.location, 'District Swat') },
        { label: 'Seats', value: typeof item.totalSeats === 'number' ? String(item.totalSeats) : 'To be confirmed' },
        { label: 'Organizer', value: asText(item.organizer, 'DYO Swat') },
        { label: 'Deadline', value: formatDate(item.applicationDeadline) },
      ],
      applyAction: item.status === 'open' ? { label: 'Apply now', to: applyPath } : undefined,
    },
  }
}

export function programFromApi(item: PublicProgram, index: number): Program {
  const batches = asArray<PublicProgramBatch>(item.batches)
  const summary = asText(item.summary)
  const description = asText(item.description)
  const category = asText(item.category, 'Program')

  return {
    id: asText(item.slug),
    number: String(index + 1).padStart(2, '0'),
    title: asText(item.title, 'Program'),
    summary,
    detail: {
      title: asText(item.title, 'Program'),
      eyebrow: category,
      lead: summary,
      objectives: description || summary,
      components: description ? [description] : [summary],
      batches: batches.map((batch) => ({
        batch: asText(batch.title, 'Batch'),
        period: batch.startsAt ? `${formatDate(batch.startsAt)}${batch.endsAt ? ` – ${formatDate(batch.endsAt)}` : ''}` : 'To be scheduled',
        trainer: asArray<string>(batch.trainerNames).join(', ') || 'Assigned by DYO',
        venue: asText(batch.venue, 'To be confirmed'),
        reportLabel: batch.completionReport ? 'Report available' : asText(batch.status, 'Scheduled'),
      })),
      partnersText: 'Verified trainers and partner acknowledgements are maintained by DYO administration.',
      sidebarFacts: [
        { label: 'Category', value: category },
        { label: 'Published', value: formatDate(item.publishedAt) },
        { label: 'Active records', value: String(batches.length) },
      ],
      action: { label: 'View active opportunities', to: '/opportunities' },
    },
  }
}

export function eventFromApi(item: PublicEvent): EventRecord {
  const startsAt = parsedDate(item.startsAt)
  const upcoming = startsAt !== null && startsAt.getTime() >= Date.now()
  const description = asText(item.description)
  const summary = asText(item.summary) || description
  // The hero shows the shared preview; the full description follows in the
  // body when the stored summary is genuinely shorter.
  const fullBody = description && description !== summary

  return {
    id: asText(item.slug),
    title: asText(item.title, 'Event'),
    category: 'DYO event',
    status: upcoming ? 'upcoming' : 'completed',
    statusLabel: upcoming && item.registrationDeadline ? `Register by ${formatDate(item.registrationDeadline)}` : upcoming ? 'Upcoming' : 'Completed',
    summary,
    date: {
      day: startsAt ? String(startsAt.getDate()).padStart(2, '0') : '--',
      monthYear: formatMonth(item.startsAt),
    },
    image: item.cover?.url || '/assets/images/gallery/dyo-activity-04.jpg',
    images: (item.images?.length ? item.images : item.cover ? [item.cover] : []).map(image => ({
      url: image.url,
      alt: image.altText || 'Young people taking part in an official DYO Swat activity',
    })),
    alt: item.cover?.altText || 'Young people taking part in an official DYO Swat activity',
    detail: {
      lead: summary,
      facts: [
        { label: 'Date', value: formatDate(item.startsAt) },
        { label: 'Venue', value: asText(item.venue, 'To be confirmed') },
        { label: 'Capacity', value: typeof item.capacity === 'number' ? String(item.capacity) : 'To be confirmed' },
      ],
      registration: item.registrationEnabled ? { status: 'Registration available', note: `Deadline: ${formatDate(item.registrationDeadline)}` } : undefined,
      register: item.registrationEnabled ? { to: '/contact', label: 'Ask about registration' } : undefined,
      sections: fullBody ? [{ heading: 'About this event', paragraphs: [description] }] : [],
    },
  }
}

export function newsFromApi(item: PublicNewsPost): NewsUpdate {
  const category = asText(item.category, 'Notice')
  const published = parsedDate(item.publishedAt)

  return {
    type: category,
    category,
    year: published ? String(published.getFullYear()) : 'Recent',
    title: asText(item.title, 'News update'),
    text: asText(item.excerpt) || asText(item.body) || 'Read the published notice for details.',
    pendingLabel: 'Published',
  }
}

export function officersFromApi(items: PublicOfficer[]): { current: Officer | null; former: FormerOfficerEntry[] } {
  const currentRecord = items.find((item) => item.isCurrent) ?? null
  return {
    current: currentRecord ? {
      name: asText(currentRecord.name, 'District Youth Officer'),
      summary: asText(currentRecord.biography),
      office: asText(currentRecord.title, 'District Youth Officer'),
      email: asText(currentRecord.email),
      focus: 'Youth empowerment, skills and participation',
      sourceLabel: 'Contact District Youth Office Swat',
      sourceUrl: '/contact',
      portraitUrl: currentRecord.portrait?.url,
      portraitAlt: currentRecord.portrait?.altText,
    } : null,
    former: items.filter((item) => !item.isCurrent).map((item, index) => ({
      number: String(index + 1).padStart(2, '0'),
      eyebrow: item.termStartedOn
        ? `${formatDate(item.termStartedOn)}${item.termEndedOn ? ` – ${formatDate(item.termEndedOn)}` : ''}`
        : 'Former office holder',
      name: asText(item.name, 'Former office holder'),
      text: asText(item.biography),
    })),
  }
}

function appointmentType(value: string | null): AppointmentRequestType | null {
  return appointmentRequestTypes.find((item) => item === value) ?? null
}

export function serviceFromApi(item: PublicService, index: number): Service {
  const requestAction = asText(item.requestAction)
  const requestType = appointmentType(requestAction || null)
  const action = requestType
    ? { kind: 'appointment' as const, label: 'Request this service', requestType }
    : { kind: 'link' as const, label: 'Ask for guidance', to: requestAction.startsWith('/') ? requestAction : '/contact' }
  return {
    id: asText(item.slug),
    number: String(index + 1).padStart(2, '0'),
    title: asText(item.title, 'Youth service'),
    description: asText(item.description) || asText(item.summary),
    action,
  }
}

const mentorTones: MentorTone[] = ['default', 'blue', 'orange']

export function mentorFromApi(item: PublicMentor, index: number): Mentor {
  const availability = asArray<PublicMentorAvailability>(item.availability)
  const nextSlot = availability[0]
  const name = asText(item.name, 'DYO Mentor')

  return {
    id: asText(item.id),
    initials: name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase(),
    name,
    role: asText(item.title, 'Mentor'),
    summary: asText(item.biography),
    format: 'Jawan Markaz / Online',
    availability: nextSlot ? formatDate(nextSlot.startsAt) : 'Schedule on request',
    session: 'By appointment',
    tone: mentorTones[index % mentorTones.length] ?? 'default',
  }
}

export function youthProfileFromApi(item: PublicYouthProfile, index: number): YouthProfile {
  const talents = asArray<PublicYouthTalent>(item.talents)

  return {
    id: asText(item.id),
    number: String(index + 1).padStart(2, '0'),
    category: [item.ageGroup, ...talents.map((talent) => asText(talent.category)).filter(Boolean)].join(' · '),
    title: asText(item.publicName, 'Youth profile'),
    text: asText(item.biography) || asText(item.achievements),
    portrait: item.portrait ? { url: item.portrait.url, altText: item.portrait.altText } : null,
    publicDetails: { biography: item.biography, achievements: item.achievements, talents },
  }
}
