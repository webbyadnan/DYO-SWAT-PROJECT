import { z } from 'zod'
import { opportunityStatusSchema, paginationQuerySchema, slugSchema, type JsonValue } from './domain.js'

const filterText = z.string().trim().min(1).max(80).optional()
const optionalBooleanQuery = z.enum(['true', 'false']).transform((value) => value === 'true').optional()

export const contentSlugParamsSchema = z.object({ slug: slugSchema }).strict()
export const publicListQuerySchema = paginationQuerySchema
export const youthProfileListQuerySchema = paginationQuerySchema.extend({
  category: filterText,
  sort: z.enum(['newest', 'name']).default('newest'),
})
export const opportunityListQuerySchema = paginationQuerySchema.extend({
  category: filterText,
  status: opportunityStatusSchema.exclude(['draft', 'archived']).optional(),
})
export const programListQuerySchema = paginationQuerySchema.extend({
  category: filterText,
  featured: optionalBooleanQuery,
})
export const eventListQuerySchema = paginationQuerySchema.extend({
  timing: z.enum(['all', 'upcoming', 'completed']).default('all'),
})
export const newsListQuerySchema = paginationQuerySchema.extend({ category: filterText })

export type PublicListQuery = z.infer<typeof publicListQuerySchema>
export type YouthProfileListQuery = z.infer<typeof youthProfileListQuerySchema>
export type OpportunityListQuery = z.infer<typeof opportunityListQuerySchema>
export type ProgramListQuery = z.infer<typeof programListQuerySchema>
export type EventListQuery = z.infer<typeof eventListQuerySchema>
export type NewsListQuery = z.infer<typeof newsListQuerySchema>

export interface PublicMedia {
  id: string
  url: string
  altText: string
  caption: string | null
  credit: string | null
  width: number | null
  height: number | null
  objectPosition?: string
}

export interface PublicFormOptions {
  tehsils: string[]
  localitiesByTehsil: Record<string, string[]>
}

export interface PublicHomepageSettings {
  heroEyebrow: string
  heroTitleLineOne: string
  heroTitleLineTwo: string
  intro: string
  primaryActionLabel: string
  primaryActionUrl: string
  secondaryActionLabel: string
  secondaryActionUrl: string
  tertiaryActionLabel: string
  tertiaryActionUrl: string
  tickerItems: string[]
  featuredEyebrow: string
  featuredTitle: string
  featuredSummary: string
  featuredActionLabel: string
  featuredActionUrl: string
  featuredImage: PublicMedia | null
  storyEyebrow: string
  storyTitle: string
  storySummary: string
  storyImage: PublicMedia | null
  storyPrimaryActionLabel: string
  storyPrimaryActionUrl: string
  storySecondaryActionLabel: string
  storySecondaryActionUrl: string
  registrationOpportunityIds: string[]
  leaders: PublicHomepageLeader[]
}

export interface PublicHomepageLeader {
  id: string
  name: string
  title: string
  message: string
  portrait: PublicMedia | null
}

export interface PublicWebsiteSettings {
  siteName: string
  metaTitle: string
  metaDescription: string
  keywords: string
  socialImage: string
  googleSiteVerification: string
  facebookUrl: string
  instagramUrl: string
  banner: string
  bannerState: 'Hidden' | 'Visible'
  bannerActionLabel: string
  bannerActionUrl: string
  popupState: 'Hidden' | 'Visible'
  popupTitle: string
  popupDescription: string
  popupActionLabel: string
  popupActionUrl: string
  popupImage: PublicMedia | null
}

export interface PublicOpportunity {
  id: string
  slug: string
  title: string
  summary: string
  description: string
  category: string
  organizer: string
  eligibility: string
  genderRequirement: 'any' | 'female' | 'male'
  minimumAge: number | null
  maximumAge: number | null
  location: string | null
  totalSeats: number | null
  applicationOpensAt: string | null
  applicationDeadline: string | null
  status: 'open' | 'closed' | 'completed'
  applicationFields: JsonValue[]
  officialSourceUrl: string | null
  cover: PublicMedia | null
  images?: PublicMedia[]
  publishedAt: string
}

export interface PublicProgramBatch {
  id: string
  title: string
  registrationOpensAt: string | null
  registrationDeadline: string | null
  startsAt: string | null
  endsAt: string | null
  trainerNames: string[]
  venue: string | null
  capacity: number | null
  status: 'open' | 'closed' | 'completed'
  completionReport: string | null
}

export interface PublicProgram {
  id: string
  slug: string
  title: string
  summary: string
  description: string
  category: string
  featured: boolean
  cover: PublicMedia | null
  images: PublicMedia[]
  publishedAt: string
  batches?: PublicProgramBatch[]
}

export interface PublicEvent {
  id: string
  slug: string
  title: string
  summary: string
  description: string
  startsAt: string | null
  endsAt: string | null
  venue: string | null
  mapUrl: string | null
  capacity: number | null
  registrationEnabled: boolean
  registrationDeadline: string | null
  attendanceCount: number | null
  audienceCount: number | null
  cover: PublicMedia | null
  images: PublicMedia[]
  publishedAt: string
}

export interface PublicNewsPost {
  id: string
  slug: string
  title: string
  excerpt: string
  body: string
  category: string
  cover: PublicMedia | null
  images: PublicMedia[]
  publishedAt: string
}

export interface PublicOfficer {
  id: string
  name: string
  title: string
  email: string | null
  biography: string
  termStartedOn: string | null
  termEndedOn: string | null
  isCurrent: boolean
  portrait: PublicMedia | null
}

export interface PublicService {
  id: string
  slug: string
  title: string
  summary: string
  description: string
  serviceType: string
  requestAction: string | null
  images: PublicMedia[]
}

export interface PublicProject {
  id: string
  slug: string
  title: string
  summary: string
  description: string
  startsOn: string | null
  endsOn: string | null
  cover: PublicMedia | null
  images: PublicMedia[]
  publishedAt: string
}

export interface PublicGalleryAlbum {
  id: string
  slug: string
  title: string
  description: string
  cover: PublicMedia | null
  publishedAt: string
  items: PublicMedia[]
}

export interface PublicOfficeSettings {
  officeName: string
  address: string
  phone: string
  email: string
  facebookUrl: string
  officeHours: string
  directions: string
  mapUrl: string
}

export interface PublicMentor {
  id: string
  slug: string
  name: string
  title: string
  biography: string
  expertise: string[]
  portrait: PublicMedia | null
  availability: PublicMentorAvailability[]
}

export interface PublicMentorAvailability {
  id: string
  startsAt: string
  endsAt: string
}

export interface PublicYouthTalent {
  category: string
  details: string | null
}

export interface PublicYouthProfile {
  id: string
  publicName: string
  biography: string
  achievements: string
  ageGroup: 'Youth' | 'Ex-Youth'
  portrait: PublicMedia | null
  publishedAt: string
  talents: PublicYouthTalent[]
}
