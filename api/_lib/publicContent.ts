import type { PaginatedResult } from '../../shared/domain.js'
import type {
  EventListQuery,
  NewsListQuery,
  OpportunityListQuery,
  ProgramListQuery,
  PublicEvent,
  PublicFormOptions,
  PublicHomepageSettings,
  PublicListQuery,
  PublicMedia,
  PublicMentor,
  PublicNewsPost,
  PublicOfficer,
  PublicOfficeSettings,
  PublicOpportunity,
  PublicProject,
  PublicGalleryAlbum,
  PublicProgram,
  PublicProgramBatch,
  PublicService,
  PublicYouthProfile,
  PublicWebsiteSettings,
  YouthProfileListQuery,
} from '../../shared/publicContent.js'
import { getSupabasePublicClient } from './supabasePublic.js'
import { getSupabaseServerClient } from './supabaseServer.js'

export interface PublicContentGateway {
  getFormOptions(): Promise<PublicFormOptions>
  getHomepage(): Promise<PublicHomepageSettings>
  getWebsite(): Promise<PublicWebsiteSettings>
  listOpportunities(query: OpportunityListQuery): Promise<PaginatedResult<PublicOpportunity>>
  findOpportunity(slug: string): Promise<PublicOpportunity | null>
  listPrograms(query: ProgramListQuery): Promise<PaginatedResult<PublicProgram>>
  findProgram(slug: string): Promise<PublicProgram | null>
  listEvents(query: EventListQuery): Promise<PaginatedResult<PublicEvent>>
  findEvent(slug: string): Promise<PublicEvent | null>
  listNews(query: NewsListQuery): Promise<PaginatedResult<PublicNewsPost>>
  findNewsPost(slug: string): Promise<PublicNewsPost | null>
  listOfficers(query: PublicListQuery): Promise<PaginatedResult<PublicOfficer>>
  listServices(query: PublicListQuery): Promise<PaginatedResult<PublicService>>
  listProjects(query: PublicListQuery): Promise<PaginatedResult<PublicProject>>
  listGalleries(query: PublicListQuery): Promise<PaginatedResult<PublicGalleryAlbum>>
  getOffice(): Promise<PublicOfficeSettings>
  listMentors(query: PublicListQuery): Promise<PaginatedResult<PublicMentor>>
  listYouthProfiles(query: YouthProfileListQuery): Promise<PaginatedResult<PublicYouthProfile>>
}

async function publicSetting(key: 'homepage' | 'website'): Promise<Record<string, unknown>> {
  const client = getSupabasePublicClient()
  const { data, error } = await client.from('site_settings').select('value')
    .eq('key', key).eq('is_public', true).maybeSingle()
  if (error) throw new Error(`Public ${key} settings lookup failed: ${error.code ?? 'unknown'}`)
  return data?.value && typeof data.value === 'object' && !Array.isArray(data.value)
    ? data.value as Record<string, unknown>
    : {}
}

function settingText(value: Record<string, unknown>, key: string): string {
  return typeof value[key] === 'string' ? value[key].trim() : ''
}

function withObjectPosition(media: PublicMedia | null, position: string): PublicMedia | null {
  return media ? { ...media, objectPosition: /^\d{1,3}% \d{1,3}%$/.test(position) ? position : '50% 50%' } : null
}

type MediaRow = {
  id: string
  url: string
  alt_text: string
  caption: string | null
  credit: string | null
  width: number | null
  height: number | null
}

function range(query: PublicListQuery): [number, number] {
  const start = (query.page - 1) * query.pageSize
  return [start, start + query.pageSize - 1]
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&')
}

function result<T>(items: T[], total: number | null, query: PublicListQuery): PaginatedResult<T> {
  return { items, page: query.page, pageSize: query.pageSize, total: total ?? 0 }
}

function publicMedia(row: MediaRow): PublicMedia {
  return {
    id: row.id,
    url: row.url,
    altText: row.alt_text,
    caption: row.caption,
    credit: row.credit,
    width: row.width,
    height: row.height,
  }
}

async function loadMedia(ids: Array<string | null>): Promise<Map<string, PublicMedia>> {
  const uniqueIds = [...new Set(ids.filter((id): id is string => typeof id === 'string' && id.length > 0))]
  if (uniqueIds.length === 0) return new Map()

  const client = getSupabasePublicClient()
  const { data, error } = await client.from('media_assets')
    .select('id,url,alt_text,caption,credit,width,height')
    .eq('status', 'published')
    .in('id', uniqueIds)

  if (error) throw new Error(`Public media lookup failed: ${error.code ?? 'unknown'}`)
  return new Map((data ?? []).map((row) => [row.id, publicMedia(row)]))
}

const opportunityColumns = 'id,slug,title,summary,description,category,organizer,eligibility,gender_requirement,minimum_age,maximum_age,location,total_seats,application_opens_at,application_deadline,status,application_fields,official_source_url,cover_media_id,media_ids,cover_object_position,published_at'
const programColumns = 'id,slug,title,summary,description,category,featured,cover_media_id,media_ids,cover_object_position,published_at'
const eventColumns = 'id,slug,title,summary,description,starts_at,ends_at,venue,map_url,capacity,registration_enabled,registration_deadline,attendance_count,audience_count,cover_media_id,media_ids,cover_object_position,published_at'
const newsColumns = 'id,slug,title,excerpt,body,category,cover_media_id,media_ids,published_at'

function orderedMedia(ids: string[] | null | undefined, coverId: string | null, media: Map<string, PublicMedia>, position = '50% 50%'): PublicMedia[] {
  const ordered = ids?.length ? ids : coverId ? [coverId] : []
  return ordered.map((id, index) => {
    const asset = media.get(id)
    return asset ? index === 0 ? withObjectPosition(asset, position) : asset : null
  }).filter((asset): asset is PublicMedia => Boolean(asset))
}

type OpportunityRow = Awaited<ReturnType<typeof getOpportunityRow>>
async function getOpportunityRow(slug: string) {
  const client = getSupabasePublicClient()
  const { data, error } = await client.from('opportunities').select(opportunityColumns)
    .eq('slug', slug)
    .in('status', ['open', 'closed', 'completed'])
    .not('published_at', 'is', null)
    .maybeSingle()
  if (error) throw new Error(`Public opportunity lookup failed: ${error.code ?? 'unknown'}`)
  return data
}

function mapOpportunity(row: NonNullable<OpportunityRow>, media: Map<string, PublicMedia>): PublicOpportunity {
  const images = orderedMedia(row.media_ids, row.cover_media_id, media, row.cover_object_position)
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    description: row.description,
    category: row.category,
    organizer: row.organizer,
    eligibility: row.eligibility,
    genderRequirement: row.gender_requirement,
    minimumAge: row.minimum_age,
    maximumAge: row.maximum_age,
    location: row.location,
    totalSeats: row.total_seats,
    applicationOpensAt: row.application_opens_at,
    applicationDeadline: row.application_deadline,
    status: row.status as PublicOpportunity['status'],
    applicationFields: Array.isArray(row.application_fields) ? row.application_fields : [],
    officialSourceUrl: row.official_source_url,
    cover: images[0] ?? null,
    images,
    publishedAt: row.published_at as string,
  }
}

function mapProgram(row: {
  id: string; slug: string; title: string; summary: string; description: string; category: string
  featured: boolean; cover_media_id: string | null; media_ids: string[]; cover_object_position: string; published_at: string | null
}, media: Map<string, PublicMedia>): PublicProgram {
  const images = orderedMedia(row.media_ids, row.cover_media_id, media, row.cover_object_position)
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    description: row.description,
    category: row.category,
    featured: row.featured,
    cover: images[0] ?? null,
    images,
    publishedAt: row.published_at as string,
  }
}

function mapBatch(row: {
  id: string; title: string; registration_opens_at: string | null; registration_deadline: string | null
  starts_at: string | null; ends_at: string | null; trainer_names: string[]; venue: string | null
  capacity: number | null; status: string; completion_report: string | null
}): PublicProgramBatch {
  return {
    id: row.id,
    title: row.title,
    registrationOpensAt: row.registration_opens_at,
    registrationDeadline: row.registration_deadline,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    trainerNames: row.trainer_names,
    venue: row.venue,
    capacity: row.capacity,
    status: row.status as PublicProgramBatch['status'],
    completionReport: row.completion_report,
  }
}

function mapEvent(row: {
  id: string; slug: string; title: string; summary: string; description: string; starts_at: string | null
  ends_at: string | null; venue: string | null; map_url: string | null; capacity: number | null
  registration_enabled: boolean; registration_deadline: string | null; attendance_count: number | null
  audience_count: number | null; cover_media_id: string | null; media_ids: string[]; cover_object_position: string; published_at: string | null
}, media: Map<string, PublicMedia>): PublicEvent {
  const imageIds = row.media_ids?.length ? row.media_ids : row.cover_media_id ? [row.cover_media_id] : []
  const images = imageIds
    .map((id, index) => withObjectPosition(media.get(id) ?? null, index === 0 ? row.cover_object_position : '50% 50%'))
    .filter((item): item is PublicMedia => item !== null)
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    description: row.description,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    venue: row.venue,
    mapUrl: row.map_url,
    capacity: row.capacity,
    registrationEnabled: row.registration_enabled,
    registrationDeadline: row.registration_deadline,
    attendanceCount: row.attendance_count,
    audienceCount: row.audience_count,
    cover: images[0] ?? null,
    images,
    publishedAt: row.published_at as string,
  }
}

function mapNews(row: {
  id: string; slug: string; title: string; excerpt: string; body: string; category: string
  cover_media_id: string | null; media_ids: string[]; published_at: string | null
}, media: Map<string, PublicMedia>): PublicNewsPost {
  const images = orderedMedia(row.media_ids, row.cover_media_id, media)
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    body: row.body,
    category: row.category,
    cover: images[0] ?? null,
    images,
    publishedAt: row.published_at as string,
  }
}

export const publicContentGateway: PublicContentGateway = {
  async getHomepage() {
    const value = await publicSetting('homepage')
    const featuredMediaId = settingText(value, 'featuredMediaId')
    const storyMediaId = settingText(value, 'storyMediaId')
    const leaderIndexes = [1, 2, 3, 4, 5, 6]
    const leaderMediaIds = leaderIndexes.map((index) => settingText(value, `leader${index}MediaId`))
    const media = await loadMedia([featuredMediaId || null, storyMediaId || null, ...leaderMediaIds])
    return {
      heroEyebrow: settingText(value, 'heroEyebrow'),
      heroTitleLineOne: settingText(value, 'heroTitleLineOne'),
      heroTitleLineTwo: settingText(value, 'heroTitleLineTwo'),
      intro: settingText(value, 'intro'),
      primaryActionLabel: settingText(value, 'primaryActionLabel'),
      primaryActionUrl: settingText(value, 'primaryActionUrl'),
      secondaryActionLabel: settingText(value, 'secondaryActionLabel'),
      secondaryActionUrl: settingText(value, 'secondaryActionUrl'),
      tertiaryActionLabel: settingText(value, 'tertiaryActionLabel'),
      tertiaryActionUrl: settingText(value, 'tertiaryActionUrl'),
      tickerItems: settingText(value, 'tickerItems').split(/\r?\n/).map((item) => item.trim()).filter(Boolean),
      featuredEyebrow: settingText(value, 'featuredEyebrow'),
      featuredTitle: settingText(value, 'featuredTitle'),
      featuredSummary: settingText(value, 'featuredSummary'),
      featuredActionLabel: settingText(value, 'featuredActionLabel'),
      featuredActionUrl: settingText(value, 'featuredActionUrl'),
      featuredImage: withObjectPosition(featuredMediaId ? media.get(featuredMediaId) ?? null : null, settingText(value, 'featuredMediaPosition')),
      storyEyebrow: settingText(value, 'storyEyebrow'),
      storyTitle: settingText(value, 'storyTitle'),
      storySummary: settingText(value, 'storySummary'),
      storyImage: withObjectPosition(storyMediaId ? media.get(storyMediaId) ?? null : null, settingText(value, 'storyMediaPosition')),
      storyPrimaryActionLabel: settingText(value, 'storyPrimaryActionLabel'),
      storyPrimaryActionUrl: settingText(value, 'storyPrimaryActionUrl'),
      storySecondaryActionLabel: settingText(value, 'storySecondaryActionLabel'),
      storySecondaryActionUrl: settingText(value, 'storySecondaryActionUrl'),
      registrationOpportunityIds: [1, 2, 3]
        .map((index) => settingText(value, `registrationOpportunity${index}`))
        .filter(Boolean),
      leaders: leaderIndexes.map((index) => ({
        id: `leader-${index}`,
        name: settingText(value, `leader${index}Name`),
        title: settingText(value, `leader${index}Title`),
        message: settingText(value, `leader${index}Message`),
        portrait: withObjectPosition(
          leaderMediaIds[index - 1] ? media.get(leaderMediaIds[index - 1]) ?? null : null,
          settingText(value, `leader${index}MediaPosition`),
        ),
      })).filter((leader) => leader.name || leader.title || leader.message || leader.portrait),
    }
  },

  async getWebsite() {
    const value = await publicSetting('website')
    const popupMediaId = settingText(value, 'popupImageMediaId')
    const media = await loadMedia([popupMediaId || null])
    return {
      siteName: settingText(value, 'siteName'),
      metaTitle: settingText(value, 'metaTitle'),
      metaDescription: settingText(value, 'metaDescription'),
      keywords: settingText(value, 'keywords'),
      socialImage: settingText(value, 'socialImage'),
      googleSiteVerification: settingText(value, 'googleSiteVerification'),
      facebookUrl: settingText(value, 'facebook'),
      instagramUrl: settingText(value, 'instagram'),
      banner: settingText(value, 'banner'),
      bannerState: settingText(value, 'bannerState') === 'Visible' ? 'Visible' : 'Hidden',
      bannerActionLabel: settingText(value, 'bannerActionLabel'),
      bannerActionUrl: settingText(value, 'bannerActionUrl'),
      popupState: settingText(value, 'popupState') === 'Visible' ? 'Visible' : 'Hidden',
      popupTitle: settingText(value, 'popupTitle'),
      popupDescription: settingText(value, 'popupDescription'),
      popupActionLabel: settingText(value, 'popupActionLabel'),
      popupActionUrl: settingText(value, 'popupActionUrl'),
      popupImage: withObjectPosition(popupMediaId ? media.get(popupMediaId) ?? null : null, settingText(value, 'popupImageMediaPosition')),
    }
  },

  async getFormOptions() {
    const client = getSupabasePublicClient()
    const { data, error } = await client.from('site_settings').select('value')
      .eq('key', 'website').eq('is_public', true).maybeSingle()
    if (error) throw new Error(`Public form options lookup failed: ${error.code ?? 'unknown'}`)
    const value = data?.value && typeof data.value === 'object' && !Array.isArray(data.value)
      ? data.value as Record<string, unknown>
      : {}
    const tehsils = typeof value.tehsils === 'string'
      ? value.tehsils.split(/\r?\n/).map((entry) => entry.trim()).filter(Boolean)
      : []
    const localitiesByTehsil: Record<string, string[]> = {}
    if (typeof value.localities === 'string') {
      for (const line of value.localities.split(/\r?\n/)) {
        const [tehsil, locality] = line.split('|').map((entry) => entry?.trim())
        if (!tehsil || !locality || !tehsils.includes(tehsil)) continue
        localitiesByTehsil[tehsil] = [...(localitiesByTehsil[tehsil] ?? []), locality]
      }
    }
    return { tehsils, localitiesByTehsil }
  },

  async listOpportunities(query) {
    const client = getSupabasePublicClient()
    const [from, to] = range(query)
    let request = client.from('opportunities').select(opportunityColumns, { count: 'exact' })
      .in('status', ['open', 'closed', 'completed'])
      .neq('slug', 'yndsedp-2026')
      .neq('slug', 'youth-next-gen-digital-skill-hub')
      .not('published_at', 'is', null)
      .order('application_deadline', { ascending: true, nullsFirst: false })
      .range(from, to)
    if (query.search) request = request.ilike('title', `%${escapeLike(query.search)}%`)
    if (query.category) request = request.eq('category', query.category)
    if (query.status) request = request.eq('status', query.status)
    const { data, error, count } = await request
    if (error) throw new Error(`Public opportunity list failed: ${error.code ?? 'unknown'}`)
    const rows = data ?? []
    const media = await loadMedia(rows.flatMap((row) => row.media_ids?.length ? row.media_ids : [row.cover_media_id]))
    return result(rows.map((row) => mapOpportunity(row, media)), count, query)
  },

  async findOpportunity(slug) {
    if (slug === 'yndsedp-2026' || slug === 'youth-next-gen-digital-skill-hub') return null
    const row = await getOpportunityRow(slug)
    return row ? mapOpportunity(row, await loadMedia(row.media_ids?.length ? row.media_ids : [row.cover_media_id])) : null
  },

  async listPrograms(query) {
    const client = getSupabasePublicClient()
    const [from, to] = range(query)
    let request = client.from('programs').select(programColumns, { count: 'exact' })
      .eq('publication_status', 'published')
      .neq('slug', 'yndsedp-2026')
      .neq('slug', 'youth-next-gen-digital-skill-hub')
      .not('published_at', 'is', null)
      .order('featured', { ascending: false })
      .order('published_at', { ascending: false })
      .range(from, to)
    if (query.search) request = request.ilike('title', `%${escapeLike(query.search)}%`)
    if (query.category) request = request.eq('category', query.category)
    if (query.featured !== undefined) request = request.eq('featured', query.featured)
    const { data, error, count } = await request
    if (error) throw new Error(`Public program list failed: ${error.code ?? 'unknown'}`)
    const rows = data ?? []
    const media = await loadMedia(rows.flatMap((row) => row.media_ids?.length ? row.media_ids : [row.cover_media_id]))
    return result(rows.map((row) => mapProgram(row, media)), count, query)
  },

  async findProgram(slug) {
    if (slug === 'yndsedp-2026' || slug === 'youth-next-gen-digital-skill-hub') return null
    const client = getSupabasePublicClient()
    const { data, error } = await client.from('programs').select(programColumns)
      .eq('slug', slug).eq('publication_status', 'published').not('published_at', 'is', null).maybeSingle()
    if (error) throw new Error(`Public program lookup failed: ${error.code ?? 'unknown'}`)
    if (!data) return null
    const media = await loadMedia(data.media_ids?.length ? data.media_ids : [data.cover_media_id])
    const { data: batches, error: batchError } = await client.from('program_batches')
      .select('id,title,registration_opens_at,registration_deadline,starts_at,ends_at,trainer_names,venue,capacity,status,completion_report')
      .eq('program_id', data.id)
      .in('status', ['open', 'closed', 'completed'])
      .order('starts_at', { ascending: false, nullsFirst: false })
    if (batchError) throw new Error(`Public program batch lookup failed: ${batchError.code ?? 'unknown'}`)
    return { ...mapProgram(data, media), batches: (batches ?? []).map(mapBatch) }
  },

  async listEvents(query) {
    const client = getSupabasePublicClient()
    const [from, to] = range(query)
    const now = new Date().toISOString()
    let request = client.from('events').select(eventColumns, { count: 'exact' })
      .eq('publication_status', 'published')
      .not('published_at', 'is', null)
      .order('starts_at', { ascending: query.timing !== 'completed' })
      .range(from, to)
    if (query.search) request = request.ilike('title', `%${escapeLike(query.search)}%`)
    if (query.timing === 'upcoming') request = request.gte('starts_at', now)
    if (query.timing === 'completed') request = request.lt('starts_at', now)
    const { data, error, count } = await request
    if (error) throw new Error(`Public event list failed: ${error.code ?? 'unknown'}`)
    const rows = data ?? []
    const media = await loadMedia(rows.flatMap((row) => row.media_ids?.length ? row.media_ids : [row.cover_media_id]))
    return result(rows.map((row) => mapEvent(row, media)), count, query)
  },

  async findEvent(slug) {
    const client = getSupabasePublicClient()
    const { data, error } = await client.from('events').select(eventColumns)
      .eq('slug', slug).eq('publication_status', 'published').not('published_at', 'is', null).maybeSingle()
    if (error) throw new Error(`Public event lookup failed: ${error.code ?? 'unknown'}`)
    if (!data) return null
    return mapEvent(data, await loadMedia(data.media_ids?.length ? data.media_ids : [data.cover_media_id]))
  },

  async listNews(query) {
    const client = getSupabasePublicClient()
    const [from, to] = range(query)
    let request = client.from('news_posts').select(newsColumns, { count: 'exact' })
      .eq('publication_status', 'published')
      .not('published_at', 'is', null)
      .order('published_at', { ascending: false })
      .range(from, to)
    if (query.search) request = request.ilike('title', `%${escapeLike(query.search)}%`)
    if (query.category) request = request.eq('category', query.category)
    const { data, error, count } = await request
    if (error) throw new Error(`Public news list failed: ${error.code ?? 'unknown'}`)
    const rows = data ?? []
    const media = await loadMedia(rows.flatMap((row) => row.media_ids?.length ? row.media_ids : [row.cover_media_id]))
    return result(rows.map((row) => mapNews(row, media)), count, query)
  },

  async findNewsPost(slug) {
    const client = getSupabasePublicClient()
    const { data, error } = await client.from('news_posts').select(newsColumns)
      .eq('slug', slug).eq('publication_status', 'published').not('published_at', 'is', null).maybeSingle()
    if (error) throw new Error(`Public news lookup failed: ${error.code ?? 'unknown'}`)
    if (!data) return null
    return mapNews(data, await loadMedia(data.media_ids?.length ? data.media_ids : [data.cover_media_id]))
  },

  async listOfficers(query) {
    const client = getSupabasePublicClient()
    const [from, to] = range(query)
    let request = client.from('officers')
      .select('id,name,title,email,biography,term_started_on,term_ended_on,portrait_media_id,is_current', { count: 'exact' })
      .eq('publication_status', 'published')
      .order('is_current', { ascending: false })
      .order('display_order', { ascending: true })
      .range(from, to)
    if (query.search) request = request.ilike('name', `%${escapeLike(query.search)}%`)
    const { data, error, count } = await request
    if (error) throw new Error(`Public officer list failed: ${error.code ?? 'unknown'}`)
    const rows = data ?? []
    const media = await loadMedia(rows.map((row) => row.portrait_media_id))
    return result(rows.map((row) => ({
      id: row.id, name: row.name, title: row.title, email: row.email, biography: row.biography,
      termStartedOn: row.term_started_on, termEndedOn: row.term_ended_on, isCurrent: row.is_current,
      portrait: row.portrait_media_id ? media.get(row.portrait_media_id) ?? null : null,
    })), count, query)
  },

  async listServices(query) {
    const client = getSupabasePublicClient()
    const [from, to] = range(query)
    let request = client.from('services')
      .select('id,slug,title,summary,description,service_type,request_action,media_ids', { count: 'exact' })
      .eq('publication_status', 'published').order('display_order').range(from, to)
    if (query.search) request = request.ilike('title', `%${escapeLike(query.search)}%`)
    const { data, error, count } = await request
    if (error) throw new Error(`Public service list failed: ${error.code ?? 'unknown'}`)
    const rows = data ?? []
    const media = await loadMedia(rows.flatMap((row) => row.media_ids ?? []))
    return result(rows.map((row) => ({
      id: row.id, slug: row.slug, title: row.title, summary: row.summary, description: row.description,
      serviceType: row.service_type, requestAction: row.request_action,
      images: orderedMedia(row.media_ids, null, media),
    })), count, query)
  },

  async listProjects(query) {
    const client = getSupabasePublicClient()
    const [from, to] = range(query)
    let request = client.from('projects')
      .select('id,slug,title,summary,description,starts_on,ends_on,cover_media_id,media_ids,published_at', { count: 'exact' })
      .eq('publication_status', 'published').not('published_at', 'is', null)
      .order('starts_on', { ascending: false, nullsFirst: false }).range(from, to)
    if (query.search) request = request.ilike('title', `%${escapeLike(query.search)}%`)
    const { data, error, count } = await request
    if (error) throw new Error(`Public project list failed: ${error.code ?? 'unknown'}`)
    const rows = data ?? []
    const media = await loadMedia(rows.flatMap((row) => row.media_ids?.length ? row.media_ids : [row.cover_media_id]))
    return result(rows.map((row) => ({
      id: row.id, slug: row.slug, title: row.title, summary: row.summary, description: row.description,
      startsOn: row.starts_on, endsOn: row.ends_on,
      cover: orderedMedia(row.media_ids, row.cover_media_id, media)[0] ?? null,
      images: orderedMedia(row.media_ids, row.cover_media_id, media),
      publishedAt: row.published_at as string,
    })), count, query)
  },

  async listGalleries(query) {
    const client = getSupabasePublicClient()
    const [from, to] = range(query)
    let request = client.from('gallery_albums')
      .select('id,slug,title,description,cover_media_id,published_at', { count: 'exact' })
      .eq('publication_status', 'published').not('published_at', 'is', null)
      .order('published_at', { ascending: false }).range(from, to)
    if (query.search) request = request.ilike('title', `%${escapeLike(query.search)}%`)
    const { data, error, count } = await request
    if (error) throw new Error(`Public gallery list failed: ${error.code ?? 'unknown'}`)
    const rows = data ?? []
    const albumIds = rows.map((row) => row.id)
    const itemsByAlbum = new Map<string, PublicMedia[]>()
    const itemMediaIds: string[] = []
    let galleryItems: Array<{ album_id: string; media_id: string }> = []
    if (albumIds.length > 0) {
      const itemResult = await client.from('gallery_items')
        .select('album_id,media_id').in('album_id', albumIds).order('display_order')
      if (itemResult.error) throw new Error(`Public gallery item lookup failed: ${itemResult.error.code ?? 'unknown'}`)
      galleryItems = itemResult.data ?? []
      itemMediaIds.push(...galleryItems.map((item) => item.media_id))
    }
    const media = await loadMedia([...rows.map((row) => row.cover_media_id), ...itemMediaIds])
    for (const item of galleryItems) {
      const asset = media.get(item.media_id)
      if (!asset) continue
      itemsByAlbum.set(item.album_id, [...(itemsByAlbum.get(item.album_id) ?? []), asset])
    }
    return result(rows.map((row) => ({
      id: row.id, slug: row.slug, title: row.title, description: row.description,
      cover: row.cover_media_id ? media.get(row.cover_media_id) ?? null : null,
      publishedAt: row.published_at as string,
      items: itemsByAlbum.get(row.id) ?? [],
    })), count, query)
  },

  async getOffice() {
    const client = getSupabasePublicClient()
    const { data, error } = await client.from('site_settings').select('key,value')
      .in('key', ['office', 'website']).eq('is_public', true)
    if (error) throw new Error(`Public office settings lookup failed: ${error.code ?? 'unknown'}`)
    const officeRow = (data ?? []).find((row) => row.key === 'office')
    const websiteRow = (data ?? []).find((row) => row.key === 'website')
    const value = officeRow?.value && typeof officeRow.value === 'object' && !Array.isArray(officeRow.value)
      ? officeRow.value as Record<string, unknown>
      : {}
    const website = websiteRow?.value && typeof websiteRow.value === 'object' && !Array.isArray(websiteRow.value)
      ? websiteRow.value as Record<string, unknown>
      : {}
    const text = (key: string): string => typeof value[key] === 'string' ? value[key] : ''
    const websiteText = (key: string): string => typeof website[key] === 'string' ? website[key] : ''
    return {
      officeName: text('officeName') || 'District Youth Office Swat',
      address: text('address'), phone: text('phone'), email: text('email'),
      facebookUrl: websiteText('facebook') || 'https://www.facebook.com/dyoswat',
      officeHours: text('hours'), directions: text('directions'), mapUrl: text('map'),
    }
  },

  async listMentors(query) {
    const client = getSupabasePublicClient()
    const [from, to] = range(query)
    let request = client.from('mentors')
      .select('id,slug,name,title,biography,expertise,portrait_media_id', { count: 'exact' })
      .eq('publication_status', 'published').order('display_order').range(from, to)
    if (query.search) request = request.ilike('name', `%${escapeLike(query.search)}%`)
    const { data, error, count } = await request
    if (error) throw new Error(`Public mentor list failed: ${error.code ?? 'unknown'}`)
    const rows = data ?? []
    const media = await loadMedia(rows.map((row) => row.portrait_media_id))
    const mentorIds = rows.map((row) => row.id)
    const availabilityByMentor = new Map<string, Array<{ id: string; startsAt: string; endsAt: string }>>()
    if (mentorIds.length > 0) {
      const { data: slots, error: slotError } = await client.from('mentor_availability')
        .select('id,mentor_id,starts_at,ends_at')
        .in('mentor_id', mentorIds)
        .eq('is_available', true)
        .gt('starts_at', new Date().toISOString())
        .order('starts_at')
      if (slotError) throw new Error(`Public mentor availability failed: ${slotError.code ?? 'unknown'}`)
      for (const slot of slots ?? []) {
        const entries = availabilityByMentor.get(slot.mentor_id) ?? []
        entries.push({ id: slot.id, startsAt: slot.starts_at, endsAt: slot.ends_at })
        availabilityByMentor.set(slot.mentor_id, entries)
      }
    }
    return result(rows.map((row) => ({
      id: row.id, slug: row.slug, name: row.name, title: row.title, biography: row.biography,
      expertise: row.expertise,
      portrait: row.portrait_media_id ? media.get(row.portrait_media_id) ?? null : null,
      availability: availabilityByMentor.get(row.id) ?? [],
    })), count, query)
  },

  async listYouthProfiles(query) {
    const client = getSupabasePublicClient()
    const [from, to] = range(query)
    let categoryProfileIds: string[] | null = null
    if (query.category) {
      const { data: categoryRows, error: categoryError } = await client.from('youth_talents')
        .select('youth_profile_id').eq('category', query.category)
      if (categoryError) throw new Error(`Public youth category lookup failed: ${categoryError.code ?? 'unknown'}`)
      categoryProfileIds = [...new Set((categoryRows ?? []).map((row) => row.youth_profile_id))]
      if (categoryProfileIds.length === 0) return result([], 0, query)
    }
    let request = client.from('public_youth_profiles')
      .select('youth_profile_id,public_name,public_biography,public_achievements,age_group,portrait_media_id,published_at', { count: 'exact' })
      .eq('is_published', true).not('published_at', 'is', null)
    request = query.sort === 'name'
      ? request.order('public_name', { ascending: true })
      : request.order('published_at', { ascending: false })
    request = request.range(from, to)
    if (query.search) request = request.ilike('public_name', `%${escapeLike(query.search)}%`)
    if (categoryProfileIds) request = request.in('youth_profile_id', categoryProfileIds)
    const { data, error, count } = await request
    if (error) throw new Error(`Public youth profile list failed: ${error.code ?? 'unknown'}`)
    const rows = data ?? []
    const media = await loadMedia(rows.map((row) => row.portrait_media_id))
    const profileIds = rows.map((row) => row.youth_profile_id)
    const photoIds = new Set<string>()
    if (profileIds.length) {
      const { data: photos, error: photoError } = await getSupabaseServerClient().from('youth_documents')
        .select('youth_profile_id').eq('document_type', 'photo').in('youth_profile_id', profileIds)
      if (photoError) throw new Error('Public youth portrait lookup failed.')
      for (const photo of photos ?? []) photoIds.add(photo.youth_profile_id)
    }
    const talentsByProfile = new Map<string, Array<{ category: string; details: string | null }>>()
    if (profileIds.length > 0) {
      const { data: talents, error: talentError } = await client.from('youth_talents')
        .select('youth_profile_id,category,details')
        .in('youth_profile_id', profileIds)
        .order('category')
      if (talentError) throw new Error(`Public youth talent lookup failed: ${talentError.code ?? 'unknown'}`)
      for (const talent of talents ?? []) {
        const entries = talentsByProfile.get(talent.youth_profile_id) ?? []
        entries.push({ category: talent.category, details: talent.details })
        talentsByProfile.set(talent.youth_profile_id, entries)
      }
    }
    return result(rows.map((row) => ({
      id: row.youth_profile_id,
      publicName: row.public_name,
      biography: row.public_biography,
      achievements: row.public_achievements,
      ageGroup: row.age_group,
      portrait: row.portrait_media_id ? media.get(row.portrait_media_id) ?? null : photoIds.has(row.youth_profile_id) ? {
        id: row.youth_profile_id,
        url: `/api/public/youth-profiles/${row.youth_profile_id}/portrait`,
        altText: `${row.public_name} portrait`,
        caption: null, credit: null, width: null, height: null,
      } : null,
      publishedAt: row.published_at as string,
      talents: talentsByProfile.get(row.youth_profile_id) ?? [],
    })), count, query)
  },
}
