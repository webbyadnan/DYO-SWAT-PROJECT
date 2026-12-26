import { createHmac, randomUUID } from 'node:crypto'
import type { AuthenticatedAdmin } from './auth.js'
import type { Database, Json } from './database.types.js'
import { HttpError } from './errors.js'
import { readImageKitServerEnvironment } from './serverEnv.js'
import { getSupabaseServerClient } from './supabaseServer.js'
import { writeAuditEvent } from './audit.js'
import { buildTextPreview } from './textPreview.js'
import type {
  AdminContentDeleteKind,
  AdminContentKind,
  AdminContentPublication,
  AdminContentRecord,
  AdminContentSave,
  ImageKitUploadAuth,
} from '../../shared/adminContentApi.js'

type Tables = Database['public']['Tables']
type Context = { admin: AuthenticatedAdmin; requestId: string }
type ErrorLike = { code?: string } | null

function dbRow<T>(result: { data: T | null; error: ErrorLike }): NonNullable<T> {
  if (result.error?.code === '23505') {
    throw new HttpError(409, 'conflict', 'A record with the same slug or unique value already exists.')
  }
  if (result.error || !result.data) throw new Error('The protected content operation failed.')
  return result.data as NonNullable<T>
}

function dbRows<T>(result: { data: T[] | null; error: ErrorLike }): T[] {
  if (result.error || !result.data) throw new Error('The protected content operation failed.')
  return result.data
}

function slugify(value: string): string {
  const slug = value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return slug || `record-${randomUUID().slice(0, 8)}`
}

function text(values: Record<string, string>, key: string): string {
  return values[key]?.trim() ?? ''
}

function optional(values: Record<string, string>, key: string): string | null {
  return text(values, key) || null
}

function integer(values: Record<string, string>, key: string): number | null {
  const value = text(values, key)
  if (!value) return null
  const parsed = Number(value)
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    throw new HttpError(400, 'validation_failed', `${key} must be a non-negative whole number.`)
  }
  return parsed
}

function mediaIdsFromValues(values: Record<string, string>): string[] {
  let requested: string[] = []
  try {
    const parsed = JSON.parse(text(values, 'mediaIds')) as unknown
    if (Array.isArray(parsed)) {
      requested = parsed.filter((value): value is string => typeof value === 'string' && Boolean(value.trim()))
    }
  } catch {
    // Older forms submit only coverMediaId.
  }
  return [...new Set(requested.length ? requested : [text(values, 'coverMediaId')].filter(Boolean))].slice(0, 5)
}

async function requirePublishedMediaIds(values: Record<string, string>, required = false): Promise<string[]> {
  const mediaIds = mediaIdsFromValues(values)
  if (required && mediaIds.length === 0) {
    throw new HttpError(400, 'validation_failed', 'At least one published image is required.')
  }
  if (mediaIds.length === 0) return []
  const result = await getSupabaseServerClient().from('media_assets').select('id').in('id', mediaIds).eq('status', 'published')
  if (result.error || (result.data?.length ?? 0) !== mediaIds.length) {
    throw new HttpError(400, 'validation_failed', 'Every selected image must be published in the Media Library.')
  }
  return mediaIds
}

function publicationToDatabase(value: AdminContentPublication): 'draft' | 'scheduled' | 'published' | 'archived' {
  return value === 'ready' ? 'scheduled' : value
}

function publicationFromDatabase(value: string): AdminContentPublication {
  return value === 'scheduled' ? 'ready' : value as AdminContentPublication
}

function publishedAt(publication: AdminContentPublication): string | null {
  return publication === 'published' ? new Date().toISOString() : null
}

function baseRecord(
  kind: AdminContentKind,
  id: string,
  title: string,
  publication: AdminContentPublication,
  updatedAt: string,
  values: Record<string, string>,
  order = 0,
): AdminContentRecord {
  return { id, kind, title, publication, order, updatedAt, values }
}

interface OpportunityApplicationCounts {
  received: number
  active: number
  approved: number
}

function opportunityRecord(row: Tables['opportunities']['Row'], counts: OpportunityApplicationCounts = { received: 0, active: 0, approved: 0 }): AdminContentRecord {
  const mediaIds = row.media_ids?.length ? row.media_ids : row.cover_media_id ? [row.cover_media_id] : []
  const publication: AdminContentPublication = row.status === 'draft'
    ? 'draft'
    : row.status === 'archived' ? 'archived' : 'published'
  return baseRecord('opportunities', row.id, row.title, publication, row.updated_at, {
    description: row.description,
    category: row.category,
    organizer: row.organizer,
    eligibility: row.eligibility,
    minAge: row.minimum_age?.toString() ?? '',
    maxAge: row.maximum_age?.toString() ?? '',
    gender: row.gender_requirement === 'female' ? 'Women' : row.gender_requirement === 'male' ? 'Men' : 'All genders',
    location: row.location ?? '',
    seats: row.total_seats?.toString() ?? '',
    deadline: row.application_deadline ?? '',
    applicationState: row.status === 'open' ? 'Open' : row.status === 'closed' || row.status === 'completed' ? 'Closed' : 'Planned',
    requirements: Array.isArray(row.application_fields) ? row.application_fields.map(String).join('\n') : '',
    coverMediaId: mediaIds[0] ?? '',
    mediaIds: JSON.stringify(mediaIds),
    coverPosition: row.cover_object_position ?? '50% 50%',
    applicationsReceived: String(counts.received),
    activeApplications: String(counts.active),
    approvedApplications: String(counts.approved),
    remainingSeats: row.total_seats === null ? '' : String(Math.max(0, row.total_seats - counts.active)),
  })
}

function programRecord(row: Tables['programs']['Row']): AdminContentRecord {
  const mediaIds = row.media_ids?.length ? row.media_ids : row.cover_media_id ? [row.cover_media_id] : []
  return baseRecord('programs', row.id, row.title, publicationFromDatabase(row.publication_status), row.updated_at, {
    description: row.description,
    category: row.category,
    organizer: 'DYO Swat',
    completionReport: '',
    coverMediaId: mediaIds[0] ?? '',
    mediaIds: JSON.stringify(mediaIds),
    coverPosition: row.cover_object_position ?? '50% 50%',
  })
}

function batchRecord(row: Tables['program_batches']['Row']): AdminContentRecord {
  const publication: AdminContentPublication = row.status === 'draft'
    ? 'draft'
    : row.status === 'archived' ? 'archived' : 'published'
  return baseRecord('batches', row.id, row.title, publication, row.updated_at, {
    description: row.completion_report ?? '',
    programId: row.program_id,
    trainer: row.trainer_names.join(', '),
    venue: row.venue ?? '',
    start: row.starts_at ?? '',
    end: row.ends_at ?? '',
    opens: row.registration_opens_at ?? '',
    closes: row.registration_deadline ?? '',
    capacity: row.capacity?.toString() ?? '',
    completionReport: row.completion_report ?? '',
  })
}

function eventRecord(row: Tables['events']['Row'], reportText = ''): AdminContentRecord {
  const mediaIds = row.media_ids?.length ? row.media_ids : row.cover_media_id ? [row.cover_media_id] : []
  return baseRecord('events', row.id, row.title, publicationFromDatabase(row.publication_status), row.updated_at, {
    description: row.description,
    venue: row.venue ?? '',
    map: row.map_url ?? '',
    start: row.starts_at ?? '',
    end: row.ends_at ?? '',
    capacity: row.capacity?.toString() ?? '',
    registration: row.registration_enabled ? 'Open' : 'Closed',
    partners: '',
    attendance: row.attendance_count?.toString() ?? '',
    report: reportText,
    gallery: '',
    coverMediaId: mediaIds[0] ?? '',
    mediaIds: JSON.stringify(mediaIds),
    coverPosition: row.cover_object_position ?? '50% 50%',
  })
}

function newsRecord(row: Tables['news_posts']['Row']): AdminContentRecord {
  const mediaIds = row.media_ids?.length ? row.media_ids : row.cover_media_id ? [row.cover_media_id] : []
  return baseRecord('news', row.id, row.title, publicationFromDatabase(row.publication_status), row.updated_at, {
    type: 'News', summary: row.excerpt, body: row.body, coverMediaId: mediaIds[0] ?? '', mediaIds: JSON.stringify(mediaIds),
  })
}

function noticeRecord(row: Tables['notices']['Row']): AdminContentRecord {
  return baseRecord('news', row.id, row.title, publicationFromDatabase(row.publication_status), row.updated_at, {
    type: 'Notice', summary: buildTextPreview(row.body, 280), body: row.body,
  })
}

function projectRecord(row: Tables['projects']['Row']): AdminContentRecord {
  const mediaIds = row.media_ids?.length ? row.media_ids : row.cover_media_id ? [row.cover_media_id] : []
  return baseRecord('projects', row.id, row.title, publicationFromDatabase(row.publication_status), row.updated_at, {
    summary: row.summary,
    description: row.description,
    stage: row.publication_status === 'published' ? 'Active' : row.publication_status === 'archived' ? 'Completed' : 'Planned',
    location: '',
    coverMediaId: mediaIds[0] ?? '',
    mediaIds: JSON.stringify(mediaIds),
  })
}

function officerRecord(row: Tables['officers']['Row']): AdminContentRecord {
  return baseRecord('officers', row.id, row.name, publicationFromDatabase(row.publication_status), row.updated_at, {
    position: row.title,
    email: row.email ?? '',
    term: row.is_current ? 'Current' : 'Former',
    termStartedOn: row.term_started_on ?? '',
    termEndedOn: row.term_ended_on ?? '',
    bio: row.biography,
    portraitMediaId: row.portrait_media_id ?? '',
  }, row.display_order)
}

function serviceRecord(row: Tables['services']['Row']): AdminContentRecord {
  const mediaIds = row.media_ids ?? []
  return baseRecord('services', row.id, row.title, publicationFromDatabase(row.publication_status), row.updated_at, {
    serviceType: row.service_type === 'jawan_markaz' ? 'Jawan Markaz' : 'Youth service',
    description: row.description,
    audience: row.summary,
    url: row.request_action ?? '', coverMediaId: mediaIds[0] ?? '', mediaIds: JSON.stringify(mediaIds),
  }, row.display_order)
}

function mentorRecord(row: Tables['mentors']['Row']): AdminContentRecord {
  return baseRecord('mentors', row.id, row.name, publicationFromDatabase(row.publication_status), row.updated_at, {
    role: row.title,
    expertise: row.expertise.join(', '),
    bio: row.biography,
    booking: '',
    portraitMediaId: row.portrait_media_id ?? '',
  }, row.display_order)
}

function assetRecord(row: Tables['media_assets']['Row'], album = ''): AdminContentRecord {
  return baseRecord('assets', row.id, row.file_name, row.status, row.updated_at, {
    url: row.url,
    album,
    caption: row.caption ?? '',
    credit: row.credit ?? '',
    alt: row.alt_text,
    usage: row.imagekit_path,
    fileId: row.imagekit_file_id,
    filePath: row.imagekit_path,
    mimeType: row.mime_type,
    size: row.size_bytes?.toString() ?? '',
    width: row.width?.toString() ?? '',
    height: row.height?.toString() ?? '',
    contentHash: row.content_sha256 ?? '',
  })
}

function galleryRecord(row: Tables['gallery_albums']['Row']): AdminContentRecord {
  return baseRecord('galleries', row.id, row.title, publicationFromDatabase(row.publication_status), row.updated_at, {
    description: row.description,
    location: '',
    coverMediaId: row.cover_media_id ?? '',
  })
}

function settingRecord(kind: 'homepage' | 'office' | 'website' | 'security', row: Tables['site_settings']['Row']): AdminContentRecord {
  const object = row.value && typeof row.value === 'object' && !Array.isArray(row.value)
    ? row.value as Record<string, Json | undefined>
    : {}
  const values = Object.fromEntries(Object.entries(object).map(([key, value]) => [key, typeof value === 'string' ? value : String(value ?? '')]))
  return baseRecord(kind, kind, kind, 'draft', row.updated_at, values)
}

function validateDates(values: Record<string, string>, startKey: string, endKey: string): void {
  const start = text(values, startKey)
  const end = text(values, endKey)
  if (start && !Number.isFinite(new Date(start).getTime())) {
    throw new HttpError(400, 'validation_failed', `${startKey} must be a valid date and time.`)
  }
  if (end && !Number.isFinite(new Date(end).getTime())) {
    throw new HttpError(400, 'validation_failed', `${endKey} must be a valid date and time.`)
  }
  if (start && end && new Date(start).getTime() > new Date(end).getTime()) {
    throw new HttpError(400, 'validation_failed', `${endKey} must be after ${startKey}.`)
  }
}

function requireFields(input: AdminContentSave, fields: string[]): void {
  const missing = fields.find(field => !text(input.values, field))
  if (missing) throw new HttpError(400, 'validation_failed', `${missing} is required.`)
}

export function validateAdminContentSave(input: AdminContentSave): void {
  const required: Partial<Record<AdminContentKind, string[]>> = {
    opportunities: ['description', 'category', 'organizer', 'eligibility', 'location', 'applicationState'],
    programs: ['description', 'category', 'organizer'],
    batches: ['programId', 'trainer', 'venue', 'start', 'end', 'opens', 'closes', 'capacity'],
    events: ['description', 'registration', 'report', 'coverMediaId'],
    news: ['type', 'summary', 'body'],
    projects: ['summary', 'description'],
    officers: ['position', 'term'],
    services: ['serviceType', 'description'],
    mentors: ['role', 'bio'],
    office: ['address', 'hours'],
    homepage: ['heroEyebrow', 'heroTitleLineOne', 'heroTitleLineTwo', 'intro', 'primaryActionLabel', 'primaryActionUrl', 'secondaryActionLabel', 'secondaryActionUrl', 'tertiaryActionLabel', 'tertiaryActionUrl', 'tickerItems', 'featuredEyebrow', 'featuredTitle', 'featuredSummary', 'featuredActionLabel', 'featuredActionUrl', 'storyEyebrow', 'storyTitle', 'storySummary', 'storyPrimaryActionLabel', 'storyPrimaryActionUrl', 'storySecondaryActionLabel', 'storySecondaryActionUrl'],
    website: ['siteName', 'metaTitle', 'metaDescription', 'keywords'],
    security: ['recoveryEmail', 'maxIncorrectAttempts', 'lockHours'],
  }
  requireFields(input, required[input.kind] ?? [])
  if (input.kind === 'security') {
    const recoveryEmail = text(input.values, 'recoveryEmail')
    const attempts = Number(text(input.values, 'maxIncorrectAttempts'))
    const lockHours = Number(text(input.values, 'lockHours'))
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recoveryEmail)) {
      throw new HttpError(400, 'validation_failed', 'Enter a valid administrator recovery email address.')
    }
    if (!Number.isSafeInteger(attempts) || attempts < 2 || attempts > 10) {
      throw new HttpError(400, 'validation_failed', 'Incorrect attempts must be a whole number from 2 to 10.')
    }
    if (!Number.isSafeInteger(lockHours) || lockHours < 1 || lockHours > 168) {
      throw new HttpError(400, 'validation_failed', 'Lock duration must be a whole number from 1 to 168 hours.')
    }
  }
  if (input.kind === 'batches') {
    validateDates(input.values, 'start', 'end')
    validateDates(input.values, 'opens', 'closes')
  }
  if (input.kind === 'events') validateDates(input.values, 'start', 'end')
  if (input.kind === 'opportunities') {
    const minimum = integer(input.values, 'minAge')
    const maximum = integer(input.values, 'maxAge')
    if (minimum !== null && maximum !== null && minimum > maximum) {
      throw new HttpError(400, 'validation_failed', 'Maximum age must be at least the minimum age.')
    }
  }
  if (input.kind === 'assets' && !input.id) requireFields(input, ['fileId', 'filePath', 'url', 'mimeType'])
}

export function validatePublicationTransition(
  previous: AdminContentPublication,
  next: AdminContentPublication,
): void {
  if (previous === 'archived' && next !== 'archived') {
    throw new HttpError(409, 'conflict', 'Archived records cannot be republished. Create a new record instead.')
  }
}

async function audit(input: AdminContentSave, saved: AdminContentRecord, context: Context): Promise<void> {
  await writeAuditEvent(context.admin.userId, {
    action: input.id ? 'admin_content.updated' : 'admin_content.created',
    entityType: input.kind,
    entityId: saved.id,
    requestId: context.requestId,
    afterSummary: { title: saved.title, publication: saved.publication },
  })
}

export interface AdminContentGateway {
  remove(id: string, context: Context): Promise<void>
  removeContent(
    kind: AdminContentDeleteKind,
    id: string,
    context: Context,
  ): Promise<void>
  list(kind: AdminContentKind): Promise<AdminContentRecord[]>
  save(input: AdminContentSave, context: Context): Promise<AdminContentRecord>
  createUploadAuth(): ImageKitUploadAuth
}

async function ensureMediaIsUnused(mediaId: string): Promise<void> {
  const client = getSupabaseServerClient()
  const references = await Promise.all([
    client.from('gallery_items').select('id').eq('media_id', mediaId).limit(1),
    client.from('opportunities').select('id').eq('cover_media_id', mediaId).limit(1),
    client.from('opportunities').select('id').contains('media_ids', [mediaId]).limit(1),
    client.from('programs').select('id').eq('cover_media_id', mediaId).limit(1),
    client.from('programs').select('id').contains('media_ids', [mediaId]).limit(1),
    client.from('events').select('id').eq('cover_media_id', mediaId).limit(1),
    client.from('events').select('id').contains('media_ids', [mediaId]).limit(1),
    client.from('news_posts').select('id').eq('cover_media_id', mediaId).limit(1),
    client.from('news_posts').select('id').contains('media_ids', [mediaId]).limit(1),
    client.from('projects').select('id').eq('cover_media_id', mediaId).limit(1),
    client.from('projects').select('id').contains('media_ids', [mediaId]).limit(1),
    client.from('services').select('id').contains('media_ids', [mediaId]).limit(1),
    client.from('officers').select('id').eq('portrait_media_id', mediaId).limit(1),
    client.from('mentors').select('id').eq('portrait_media_id', mediaId).limit(1),
    client.from('gallery_albums').select('id').eq('cover_media_id', mediaId).limit(1),
    client.from('public_youth_profiles').select('youth_profile_id').eq('portrait_media_id', mediaId).limit(1),
  ])
  if (references.some((result) => result.error)) throw new Error('Unable to verify whether this media is in use.')
  if (references.some((result) => (result.data?.length ?? 0) > 0)) {
    throw new HttpError(409, 'conflict', 'This image is used by website content or a gallery. Remove that assignment before deleting it.')
  }
}

async function deleteImageKitFile(fileId: string): Promise<void> {
  if (!fileId.trim()) throw new HttpError(400, 'validation_failed', 'The media record does not contain a valid ImageKit file ID.')
  const environment = readImageKitServerEnvironment()
  const authorization = Buffer.from(`${environment.IMAGEKIT_PRIVATE_KEY}:`).toString('base64')
  const response = await fetch(`https://api.imagekit.io/v1/files/${encodeURIComponent(fileId)}`, {
    method: 'DELETE', headers: { Authorization: `Basic ${authorization}` },
  })
  if (response.status === 404) return
  if (!response.ok) throw new HttpError(502, 'upstream_error', 'ImageKit could not delete this file. The media record was kept.')
}

export const adminContentGateway: AdminContentGateway = {
  async list(kind) {
    const client = getSupabaseServerClient()
    switch (kind) {
      case 'opportunities': {
        const [opportunities, applications] = await Promise.all([
          client.from('opportunities').select('*').order('updated_at', { ascending: false }),
          client.from('applications').select('opportunity_id,status'),
        ])
        const counts = new Map<string, OpportunityApplicationCounts>()
        for (const application of dbRows(applications)) {
          const current = counts.get(application.opportunity_id) ?? { received: 0, active: 0, approved: 0 }
          current.received += 1
          if (application.status !== 'rejected' && application.status !== 'archived') current.active += 1
          if (application.status === 'approved') current.approved += 1
          counts.set(application.opportunity_id, current)
        }
        return dbRows(opportunities).map(row => opportunityRecord(row, counts.get(row.id)))
      }
      case 'programs': return dbRows(await client.from('programs').select('*').order('updated_at', { ascending: false })).map(programRecord)
      case 'batches': return dbRows(await client.from('program_batches').select('*').order('updated_at', { ascending: false })).map(batchRecord)
      case 'events': {
        const [events, reports] = await Promise.all([
          client.from('events').select('*').order('updated_at', { ascending: false }),
          client.from('event_reports').select('*'),
        ])
        const reportByEvent = new Map(dbRows(reports).map(report => [report.event_id, report.report_text]))
        return dbRows(events).map(row => eventRecord(row, reportByEvent.get(row.id) ?? ''))
      }
      case 'news': {
        const [news, notices] = await Promise.all([
          client.from('news_posts').select('*').order('updated_at', { ascending: false }),
          client.from('notices').select('*').order('updated_at', { ascending: false }),
        ])
        return [...dbRows(news).map(newsRecord), ...dbRows(notices).map(noticeRecord)]
          .sort((first, second) => second.updatedAt.localeCompare(first.updatedAt))
      }
      case 'projects': return dbRows(await client.from('projects').select('*').order('updated_at', { ascending: false })).map(projectRecord)
      case 'officers': return dbRows(await client.from('officers').select('*').order('display_order')).map(officerRecord)
      case 'services': return dbRows(await client.from('services').select('*').order('display_order')).map(serviceRecord)
      case 'mentors': return dbRows(await client.from('mentors').select('*').order('display_order')).map(mentorRecord)
      case 'assets': {
        const [assets, items] = await Promise.all([
          client.from('media_assets').select('*').order('updated_at', { ascending: false }),
          client.from('gallery_items').select('*').order('display_order'),
        ])
        const albumByMedia = new Map(dbRows(items).map(item => [item.media_id, item.album_id]))
        return dbRows(assets).map(row => assetRecord(row, albumByMedia.get(row.id) ?? ''))
      }
      case 'galleries': return dbRows(await client.from('gallery_albums').select('*').order('updated_at', { ascending: false })).map(galleryRecord)
      case 'homepage':
      case 'office':
      case 'website': {
        const result = await client.from('site_settings').select('*').eq('key', kind).maybeSingle()
        if (result.error) throw new Error('The protected content operation failed.')
        return result.data ? [settingRecord(kind, result.data)] : []
      }
      case 'security': {
        const result = await client.from('site_settings').select('*').eq('key', kind).maybeSingle()
        if (result.error) throw new Error('The protected content operation failed.')
        return result.data ? [settingRecord(kind, result.data)] : []
      }
    }
  },

  async save(input, context) {
    validateAdminContentSave(input)
    if (input.id) {
      const current = (await adminContentGateway.list(input.kind)).find(record => record.id === input.id)
      if (!current) throw new HttpError(404, 'not_found', 'The record no longer exists.')
      validatePublicationTransition(current.publication, input.publication)
      if (input.kind === 'news' && current.values.type !== input.values.type) {
        throw new HttpError(409, 'conflict', 'The content type cannot be changed after creation.')
      }
    }
    const client = getSupabaseServerClient()
    const values = input.values
    let saved: AdminContentRecord

    switch (input.kind) {
      case 'opportunities': {
        const mediaIds = await requirePublishedMediaIds(values)
        const state = text(values, 'applicationState')
        const status: Tables['opportunities']['Row']['status'] = input.publication === 'archived'
          ? 'archived' : input.publication === 'draft' || state === 'Planned' ? 'draft' : state === 'Closed' ? 'closed' : 'open'
        const payload: Tables['opportunities']['Insert'] = {
          slug: slugify(input.title), title: input.title, summary: buildTextPreview(text(values, 'description')),
          description: text(values, 'description'), category: text(values, 'category'), organizer: text(values, 'organizer'),
          eligibility: text(values, 'eligibility'), gender_requirement: text(values, 'gender') === 'Women' ? 'female' : text(values, 'gender') === 'Men' ? 'male' : 'any',
          minimum_age: integer(values, 'minAge'), maximum_age: integer(values, 'maxAge'), location: optional(values, 'location'),
          total_seats: integer(values, 'seats'), application_deadline: optional(values, 'deadline'), status,
          cover_media_id: mediaIds[0] ?? null, media_ids: mediaIds,
          cover_object_position: text(values, 'coverPosition') || '50% 50%',
          application_fields: text(values, 'requirements') ? text(values, 'requirements').split(/\r?\n/).filter(Boolean) : [],
          published_at: status === 'open' || status === 'closed' ? new Date().toISOString() : null,
          created_by: context.admin.userId, updated_by: context.admin.userId,
        }
        const row = input.id
          ? dbRow(await client.from('opportunities').update(payload).eq('id', input.id).select('*').maybeSingle())
          : dbRow(await client.from('opportunities').insert(payload).select('*').single())
        saved = opportunityRecord(row)
        break
      }
      case 'programs': {
        const mediaIds = await requirePublishedMediaIds(values)
        const payload: Tables['programs']['Insert'] = {
          slug: slugify(input.title), title: input.title, summary: buildTextPreview(text(values, 'description')),
          description: text(values, 'description'), category: text(values, 'category'),
          cover_media_id: mediaIds[0] ?? null, media_ids: mediaIds,
          cover_object_position: text(values, 'coverPosition') || '50% 50%',
          publication_status: publicationToDatabase(input.publication), published_at: publishedAt(input.publication),
          created_by: context.admin.userId, updated_by: context.admin.userId,
        }
        const row = input.id
          ? dbRow(await client.from('programs').update(payload).eq('id', input.id).select('*').maybeSingle())
          : dbRow(await client.from('programs').insert(payload).select('*').single())
        saved = programRecord(row)
        break
      }
      case 'batches': {
        const state: Tables['program_batches']['Row']['status'] = input.publication === 'archived'
          ? 'archived' : input.publication === 'draft' ? 'draft' : 'open'
        const payload: Tables['program_batches']['Insert'] = {
          program_id: text(values, 'programId'), title: input.title,
          registration_opens_at: optional(values, 'opens'), registration_deadline: optional(values, 'closes'),
          starts_at: optional(values, 'start'), ends_at: optional(values, 'end'),
          trainer_names: text(values, 'trainer').split(',').map(value => value.trim()).filter(Boolean),
          venue: optional(values, 'venue'), capacity: integer(values, 'capacity'), status: state,
          completion_report: optional(values, 'completionReport'),
        }
        const row = input.id
          ? dbRow(await client.from('program_batches').update(payload).eq('id', input.id).select('*').maybeSingle())
          : dbRow(await client.from('program_batches').insert(payload).select('*').single())
        saved = batchRecord(row)
        break
      }
      case 'events': {
        const mediaIds = await requirePublishedMediaIds(values, true)
        const payload: Tables['events']['Insert'] = {
          slug: slugify(input.title), title: input.title, summary: buildTextPreview(text(values, 'description')),
          description: text(values, 'description'), starts_at: optional(values, 'start'), ends_at: optional(values, 'end'),
          venue: optional(values, 'venue'), map_url: optional(values, 'map'), capacity: integer(values, 'capacity'),
          registration_enabled: text(values, 'registration') === 'Open', attendance_count: integer(values, 'attendance'),
          cover_media_id: mediaIds[0],
          media_ids: mediaIds,
          cover_object_position: text(values, 'coverPosition') || '50% 50%',
          publication_status: publicationToDatabase(input.publication), published_at: publishedAt(input.publication),
          created_by: context.admin.userId, updated_by: context.admin.userId,
        }
        const row: Tables['events']['Row'] = input.id
          ? dbRow(await client.from('events').update(payload).eq('id', input.id).select('*').maybeSingle())
          : dbRow(await client.from('events').insert(payload).select('*').single())
        const report = text(values, 'report')
        const reportResult = await client.from('event_reports').upsert({
          event_id: row.id,
          report_text: report,
          attendance_count: integer(values, 'attendance'),
          publication_status: publicationToDatabase(input.publication),
          updated_by: context.admin.userId,
        }, { onConflict: 'event_id' })
        if (reportResult.error) throw new Error('The event report could not be saved.')

        const galleryResult = await client.from('gallery_albums').upsert({
          slug: row.slug,
          title: row.title,
          description: row.summary,
          cover_media_id: mediaIds[0],
          publication_status: row.publication_status,
          published_at: row.published_at,
        }, { onConflict: 'slug' }).select('*').single()
        const gallery = dbRow(galleryResult)
        const clearedGallery = await client.from('gallery_items').delete().eq('album_id', gallery.id)
        if (clearedGallery.error) throw new Error('The event gallery could not be updated.')
        const galleryItems = mediaIds.map((mediaId, displayOrder) => ({
          album_id: gallery.id,
          media_id: mediaId,
          display_order: displayOrder,
        }))
        const galleryItemsResult = await client.from('gallery_items').insert(galleryItems)
        if (galleryItemsResult.error) throw new Error('The event gallery images could not be updated.')
        saved = eventRecord(row, report)
        break
      }
      case 'news': {
        if (text(values, 'type') === 'Notice') {
          const payload: Tables['notices']['Insert'] = {
            slug: slugify(input.title), title: input.title, body: text(values, 'body'),
            publication_status: publicationToDatabase(input.publication), published_at: publishedAt(input.publication),
            created_by: context.admin.userId, updated_by: context.admin.userId,
          }
          const row = input.id
            ? dbRow(await client.from('notices').update(payload).eq('id', input.id).select('*').maybeSingle())
            : dbRow(await client.from('notices').insert(payload).select('*').single())
          saved = noticeRecord(row)
        } else {
          const mediaIds = await requirePublishedMediaIds(values)
          const payload: Tables['news_posts']['Insert'] = {
            slug: slugify(input.title), title: input.title, excerpt: text(values, 'summary'), body: text(values, 'body'),
            cover_media_id: mediaIds[0] ?? null, media_ids: mediaIds,
            publication_status: publicationToDatabase(input.publication), published_at: publishedAt(input.publication),
            created_by: context.admin.userId, updated_by: context.admin.userId,
          }
          const row = input.id
            ? dbRow(await client.from('news_posts').update(payload).eq('id', input.id).select('*').maybeSingle())
            : dbRow(await client.from('news_posts').insert(payload).select('*').single())
          saved = newsRecord(row)
        }
        break
      }
      case 'projects': {
        const mediaIds = await requirePublishedMediaIds(values)
        const payload: Tables['projects']['Insert'] = {
          slug: slugify(input.title), title: input.title, summary: text(values, 'summary'),
          description: text(values, 'description'), publication_status: publicationToDatabase(input.publication),
          cover_media_id: mediaIds[0] ?? null, media_ids: mediaIds,
          published_at: publishedAt(input.publication),
        }
        const row = input.id
          ? dbRow(await client.from('projects').update(payload).eq('id', input.id).select('*').maybeSingle())
          : dbRow(await client.from('projects').insert(payload).select('*').single())
        saved = projectRecord(row)
        break
      }
      case 'officers': {
        const isCurrent = text(values, 'term') === 'Current'
        const payload: Tables['officers']['Insert'] = {
          name: input.title, title: text(values, 'position'), biography: text(values, 'bio'),
          email: optional(values, 'email'),
          term_started_on: optional(values, 'termStartedOn'),
          term_ended_on: isCurrent ? null : optional(values, 'termEndedOn'),
          is_current: isCurrent, publication_status: publicationToDatabase(input.publication),
          portrait_media_id: optional(values, 'portraitMediaId'),
          display_order: input.order,
        }
        const row = input.id
          ? dbRow(await client.from('officers').update(payload).eq('id', input.id).select('*').maybeSingle())
          : dbRow(await client.from('officers').insert(payload).select('*').single())
        saved = officerRecord(row)
        break
      }
      case 'services': {
        const mediaIds = await requirePublishedMediaIds(values)
        const serviceType = text(values, 'serviceType')
        const payload: Tables['services']['Insert'] = {
          slug: slugify(input.title), title: input.title, summary: text(values, 'audience'), description: text(values, 'description'),
          service_type: serviceType === 'Jawan Markaz' ? 'jawan_markaz' : 'youth_service', request_action: optional(values, 'url'),
          publication_status: publicationToDatabase(input.publication), display_order: input.order, media_ids: mediaIds,
        }
        const row = input.id
          ? dbRow(await client.from('services').update(payload).eq('id', input.id).select('*').maybeSingle())
          : dbRow(await client.from('services').insert(payload).select('*').single())
        saved = serviceRecord(row)
        break
      }
      case 'mentors': {
        const expertise = text(values, 'expertise').split(',').map(value => value.trim()).filter(Boolean)
        const role = text(values, 'role') || expertise[0] || 'Leader'
        const fields = {
          name: input.title,
          title: role,
          biography: text(values, 'bio'),
          expertise,
          portrait_media_id: optional(values, 'portraitMediaId'),
          publication_status: publicationToDatabase(input.publication),
          display_order: input.order,
        }
        const row = input.id
          ? dbRow(await client.from('mentors').update(fields).eq('id', input.id).select('*').maybeSingle())
          : dbRow(await client.from('mentors').insert({ ...fields, slug: slugify(input.title) }).select('*').single())
        saved = mentorRecord(row)
        break
      }
      case 'assets': {
        const payload: Tables['media_assets']['Insert'] = {
          imagekit_file_id: text(values, 'fileId'), imagekit_path: text(values, 'filePath') || text(values, 'usage'),
          url: text(values, 'url'), file_name: input.title, mime_type: text(values, 'mimeType') || 'application/octet-stream',
          size_bytes: integer(values, 'size'), width: integer(values, 'width'), height: integer(values, 'height'),
          content_sha256: optional(values, 'contentHash'),
          alt_text: text(values, 'alt'), caption: optional(values, 'caption'), credit: optional(values, 'credit'),
          status: input.publication, uploaded_by: context.admin.userId,
        }
        const row: Tables['media_assets']['Row'] = input.id
          ? dbRow<Tables['media_assets']['Row']>(await client.from('media_assets').update(payload).eq('id', input.id).select('*').maybeSingle())
          : dbRow<Tables['media_assets']['Row']>(await client.from('media_assets').insert(payload).select('*').single())
        const album = text(values, 'album')
        const removed = await client.from('gallery_items').delete().eq('media_id', row.id)
        if (removed.error) throw new Error('The protected content operation failed.')
        if (album) {
          const linked = await client.from('gallery_items').insert({
            album_id: album,
            media_id: row.id,
            display_order: input.order,
          })
          if (linked.error?.code === '23505') {
            throw new HttpError(409, 'conflict', 'This media item is already assigned to the selected album.')
          }
          if (linked.error) throw new Error('The protected content operation failed.')
        }
        saved = assetRecord(row, album)
        break
      }
      case 'galleries': {
        const payload: Tables['gallery_albums']['Insert'] = {
          slug: slugify(input.title), title: input.title, description: text(values, 'description'),
          cover_media_id: optional(values, 'coverMediaId'),
          publication_status: publicationToDatabase(input.publication), published_at: publishedAt(input.publication),
        }
        const row = input.id
          ? dbRow(await client.from('gallery_albums').update(payload).eq('id', input.id).select('*').maybeSingle())
          : dbRow(await client.from('gallery_albums').insert(payload).select('*').single())
        saved = galleryRecord(row)
        break
      }
      case 'homepage':
      case 'office':
      case 'website': {
        const row = dbRow(await client.from('site_settings').upsert({
          key: input.kind, value: values, description: `${input.title} settings`, is_public: true,
          updated_by: context.admin.userId, updated_at: new Date().toISOString(),
        }).select('*').single())
        saved = settingRecord(input.kind, row)
        break
      }
      case 'security': {
        const row = dbRow(await client.from('site_settings').upsert({
          key: input.kind, value: values, description: 'Administrator recovery policy', is_public: false,
          updated_by: context.admin.userId, updated_at: new Date().toISOString(),
        }).select('*').single())
        saved = settingRecord(input.kind, row)
        break
      }
    }

    await audit(input, saved, context)
    return saved
  },

    async removeContent(kind, id, context) {
    const client = getSupabaseServerClient()

    if (!id.trim()) {
      throw new HttpError(400, 'validation_failed', 'A valid content record ID is required.')
    }

    let title = ''

    switch (kind) {
      case 'opportunities': {
        const existing = await client
          .from('opportunities')
          .select('id, title')
          .eq('id', id)
          .maybeSingle()

        if (existing.error) {
          throw new Error('Unable to retrieve the opportunity.')
        }

        if (!existing.data) {
          throw new HttpError(404, 'not_found', 'This opportunity no longer exists.')
        }

        title = existing.data.title

        // Do not delete an opportunity that has received applications.
        const applications = await client
          .from('applications')
          .select('id')
          .eq('opportunity_id', id)
          .limit(1)

        if (applications.error) {
          throw new Error('Unable to verify whether this opportunity has applications.')
        }

        if (dbRows(applications).length > 0) {
          throw new HttpError(
            409,
            'conflict',
            'This opportunity has applications and cannot be deleted. Close or archive it instead.',
          )
        }

        const deletion = await client
          .from('opportunities')
          .delete()
          .eq('id', id)
          .select('id')
          .maybeSingle()

        if (deletion.error?.code === '23503') {
          throw new HttpError(
            409,
            'conflict',
            'This opportunity is linked to other records and cannot be deleted.',
          )
        }

        if (deletion.error) {
          throw new Error('The opportunity could not be deleted.')
        }

        if (!deletion.data) {
          throw new HttpError(404, 'not_found', 'This opportunity no longer exists.')
        }

        break
      }

      case 'programs': {
        const existing = await client
          .from('programs')
          .select('id, title')
          .eq('id', id)
          .maybeSingle()

        if (existing.error) {
          throw new Error('Unable to retrieve the program.')
        }

        if (!existing.data) {
          throw new HttpError(404, 'not_found', 'This program no longer exists.')
        }

        title = existing.data.title

        // A program cannot be deleted while it has associated batches.
        const batches = await client
          .from('program_batches')
          .select('id')
          .eq('program_id', id)
          .limit(1)

        if (batches.error) {
          throw new Error('Unable to verify whether this program has batches.')
        }

        if (dbRows(batches).length > 0) {
          throw new HttpError(
            409,
            'conflict',
            'This program has associated batches. Remove or resolve those batches before deleting the program.',
          )
        }

        const deletion = await client
          .from('programs')
          .delete()
          .eq('id', id)
          .select('id')
          .maybeSingle()

        if (deletion.error?.code === '23503') {
          throw new HttpError(
            409,
            'conflict',
            'This program is linked to other records and cannot be deleted.',
          )
        }

        if (deletion.error) {
          throw new Error('The program could not be deleted.')
        }

        if (!deletion.data) {
          throw new HttpError(404, 'not_found', 'This program no longer exists.')
        }

        break
      }

      case 'events': {
        const existing = await client
          .from('events')
          .select('id, title')
          .eq('id', id)
          .maybeSingle()

        if (existing.error) {
          throw new Error('Unable to retrieve the event.')
        }

        if (!existing.data) {
          throw new HttpError(404, 'not_found', 'This event no longer exists.')
        }

        title = existing.data.title

        const deletion = await client
          .from('events')
          .delete()
          .eq('id', id)
          .select('id')
          .maybeSingle()

        if (deletion.error?.code === '23503') {
          throw new HttpError(
            409,
            'conflict',
            'This event is linked to other records and cannot be deleted.',
          )
        }

        if (deletion.error) {
          throw new Error('The event could not be deleted.')
        }

        if (!deletion.data) {
          throw new HttpError(404, 'not_found', 'This event no longer exists.')
        }

        break
      }

      case 'news': {
        const newsPost = await client
          .from('news_posts')
          .select('id, title')
          .eq('id', id)
          .maybeSingle()

        if (newsPost.error) {
          throw new Error('Unable to retrieve the news record.')
        }

        if (newsPost.data) {
          title = newsPost.data.title

          const deletion = await client
            .from('news_posts')
            .delete()
            .eq('id', id)
            .select('id')
            .maybeSingle()

          if (deletion.error?.code === '23503') {
            throw new HttpError(
              409,
              'conflict',
              'This news record is linked to other records and cannot be deleted.',
            )
          }

          if (deletion.error) {
            throw new Error('The news record could not be deleted.')
          }

          if (!deletion.data) {
            throw new HttpError(404, 'not_found', 'This news record no longer exists.')
          }

          break
        }

        const notice = await client
          .from('notices')
          .select('id, title')
          .eq('id', id)
          .maybeSingle()

        if (notice.error) {
          throw new Error('Unable to retrieve the notice.')
        }

        if (!notice.data) {
          throw new HttpError(404, 'not_found', 'This news record no longer exists.')
        }

        title = notice.data.title

        const deletion = await client
          .from('notices')
          .delete()
          .eq('id', id)
          .select('id')
          .maybeSingle()

        if (deletion.error?.code === '23503') {
          throw new HttpError(
            409,
            'conflict',
            'This notice is linked to other records and cannot be deleted.',
          )
        }

        if (deletion.error) {
          throw new Error('The notice could not be deleted.')
        }

        if (!deletion.data) {
          throw new HttpError(404, 'not_found', 'This news record no longer exists.')
        }

        break
      }

      case 'projects': {
        const existing = await client
          .from('projects')
          .select('id, title')
          .eq('id', id)
          .maybeSingle()

        if (existing.error) {
          throw new Error('Unable to retrieve the project.')
        }

        if (!existing.data) {
          throw new HttpError(404, 'not_found', 'This project no longer exists.')
        }

        title = existing.data.title

        const deletion = await client
          .from('projects')
          .delete()
          .eq('id', id)
          .select('id')
          .maybeSingle()

        if (deletion.error?.code === '23503') {
          throw new HttpError(
            409,
            'conflict',
            'This project is linked to other records and cannot be deleted.',
          )
        }

        if (deletion.error) {
          throw new Error('The project could not be deleted.')
        }

        if (!deletion.data) {
          throw new HttpError(404, 'not_found', 'This project no longer exists.')
        }

        break
      }

      case 'officers': {
        const existing = await client
          .from('officers')
          .select('id, name')
          .eq('id', id)
          .maybeSingle()

        if (existing.error) {
          throw new Error('Unable to retrieve the officer.')
        }

        if (!existing.data) {
          throw new HttpError(404, 'not_found', 'This officer no longer exists.')
        }

        title = existing.data.name

        const deletion = await client
          .from('officers')
          .delete()
          .eq('id', id)
          .select('id')
          .maybeSingle()

        if (deletion.error?.code === '23503') {
          throw new HttpError(
            409,
            'conflict',
            'This officer is linked to other records and cannot be deleted.',
          )
        }

        if (deletion.error) {
          throw new Error('The officer could not be deleted.')
        }

        if (!deletion.data) {
          throw new HttpError(404, 'not_found', 'This officer no longer exists.')
        }

        break
      }

      case 'services': {
        const existing = await client
          .from('services')
          .select('id, title')
          .eq('id', id)
          .maybeSingle()

        if (existing.error) {
          throw new Error('Unable to retrieve the service.')
        }

        if (!existing.data) {
          throw new HttpError(404, 'not_found', 'This service no longer exists.')
        }

        title = existing.data.title

        const deletion = await client
          .from('services')
          .delete()
          .eq('id', id)
          .select('id')
          .maybeSingle()

        if (deletion.error?.code === '23503') {
          throw new HttpError(
            409,
            'conflict',
            'This service is linked to other records and cannot be deleted.',
          )
        }

        if (deletion.error) {
          throw new Error('The service could not be deleted.')
        }

        if (!deletion.data) {
          throw new HttpError(404, 'not_found', 'This service no longer exists.')
        }

        break
      }

      case 'mentors': {
        const existing = await client
          .from('mentors')
          .select('id, name')
          .eq('id', id)
          .maybeSingle()

        if (existing.error) {
          throw new Error('Unable to retrieve the leader.')
        }

        if (!existing.data) {
          throw new HttpError(404, 'not_found', 'This leader no longer exists.')
        }

        title = existing.data.name

        const deletion = await client
          .from('mentors')
          .delete()
          .eq('id', id)
          .select('id')
          .maybeSingle()

        if (deletion.error?.code === '23503') {
          throw new HttpError(
            409,
            'conflict',
            'This leader is linked to other records and cannot be deleted.',
          )
        }

        if (deletion.error) {
          throw new Error('The leader could not be deleted.')
        }

        if (!deletion.data) {
          throw new HttpError(404, 'not_found', 'This leader no longer exists.')
        }

        break
      }
    }

    await writeAuditEvent(context.admin.userId, {
      action: 'admin_content.deleted',
      entityType: kind,
      entityId: id,
      requestId: context.requestId,
      beforeSummary: { title },
    })
  },

  async remove(id, context) {
    const client = getSupabaseServerClient()
    const result = await client.from('media_assets').select('*').eq('id', id).maybeSingle()
    if (result.error) throw new Error('Unable to retrieve the media record.')
    if (!result.data) throw new HttpError(404, 'not_found', 'This media item no longer exists.')
    const media = result.data
    await ensureMediaIsUnused(media.id)
    await deleteImageKitFile(media.imagekit_file_id)
    const deletion = await client.from('media_assets').delete().eq('id', media.id)
    if (deletion.error) throw new Error('The media file was removed, but its database record could not be deleted.')
    await writeAuditEvent(context.admin.userId, {
      action: 'admin_media.deleted', entityType: 'assets', entityId: media.id, requestId: context.requestId,
      beforeSummary: { title: media.file_name },
    })
  },

  createUploadAuth() {
    return createImageKitUploadAuthentication(readImageKitServerEnvironment())
  },
}

export function createImageKitUploadAuthentication(
  environment: { IMAGEKIT_PRIVATE_KEY: string; IMAGEKIT_PUBLIC_KEY: string; IMAGEKIT_URL_ENDPOINT: string },
  now = Date.now(),
  token: string = randomUUID(),
): ImageKitUploadAuth {
  const expire = Math.floor(now / 1000) + 10 * 60
  const signature = createHmac('sha1', environment.IMAGEKIT_PRIVATE_KEY)
    .update(`${token}${expire}`)
    .digest('hex')
  return {
    token,
    expire,
    signature,
    publicKey: environment.IMAGEKIT_PUBLIC_KEY,
    urlEndpoint: environment.IMAGEKIT_URL_ENDPOINT,
    folder: '/dyo-swat/admin',
  }
}
