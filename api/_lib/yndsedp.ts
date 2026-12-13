import XLSX from 'xlsx-js-style'
import { getSupabaseServerClient } from './supabaseServer.js'
import {
  DEFAULT_YNDSEDP_CONTENT,
  YNDSEDP_PROGRAM_SLUG,
  normalizeYndsedpContent,
  type ProgramApplication,
  type ProgramBatchSummary,
  type ProgramStatsSummary,
  type YndsedpFormStatus,
  type YndsedpProgramContent,
} from '../../shared/yndsedp.js'
import type { Database, Json } from './database.types.js'

type ProgramApplicationRow = Database['public']['Tables']['program_applications']['Row']

export function mapApplicationRow(row: ProgramApplicationRow): ProgramApplication {
  const rubricRaw =
    row.interview_rubric && typeof row.interview_rubric === 'object' && !Array.isArray(row.interview_rubric)
      ? (row.interview_rubric as Record<string, unknown>)
      : {}

  const interview_rubric: ProgramApplication['interview_rubric'] = {}
  if (typeof rubricRaw.communication === 'number') interview_rubric.communication = rubricRaw.communication
  if (typeof rubricRaw.technical === 'number') interview_rubric.technical = rubricRaw.technical
  if (typeof rubricRaw.commitment === 'number') interview_rubric.commitment = rubricRaw.commitment

  return {
    id: row.id,
    registration_id: row.registration_id,
    program_slug: row.program_slug,
    program_title: row.program_title,
    course_applied: row.course_applied,
    full_name: row.full_name,
    father_name: row.father_name,
    email: row.email,
    cnic: row.cnic,
    gender: row.gender,
    qualification: row.qualification,
    whatsapp: row.whatsapp,
    domicile_url: row.domicile_url,
    domicile_filename: row.domicile_filename,
    status: row.status,
    batch_number: row.batch_number,
    interview_date: row.interview_date,
    interview_status: row.interview_status,
    interview_score: row.interview_score,
    interview_rubric,
    interview_notes: row.interview_notes,
    interviewer_name: row.interviewer_name,
    interviewer_id: row.interviewer_id,
    interviewer_email: row.interviewer_email,
    interview_claimed_by: row.interview_claimed_by,
    interview_claimed_by_name: row.interview_claimed_by_name,
    interview_claimed_at: row.interview_claimed_at,
    confirmation: row.confirmation,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

export function addDaysIso(dateStr: string, days: number): string {
  const d = new Date(`${dateStr.slice(0, 10)}T00:00:00Z`)
  if (Number.isNaN(d.getTime())) return dateStr
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export async function getLatestBatchMeta(programSlug = YNDSEDP_PROGRAM_SLUG): Promise<{
  batch_number: number
  deadline: string | null
  interview_date: string | null
}> {
  const supabase = getSupabaseServerClient()
  const [{ data: batchRow, error: batchErr }, { data: appRow, error: appErr }] = await Promise.all([
    supabase
      .from('yndsedp_batches')
      .select('batch_number, deadline, interview_date')
      .eq('program_slug', programSlug)
      .order('batch_number', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('program_applications')
      .select('batch_number')
      .eq('program_slug', programSlug)
      .order('batch_number', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ])

  if (batchErr) throw new Error(`Failed to fetch latest batch: ${batchErr.code}`)
  if (appErr) throw new Error(`Failed to fetch latest application batch: ${appErr.code}`)

  const batch_number = Math.max(batchRow?.batch_number ?? 0, appRow?.batch_number ?? 0, 1)
  const deadline = batchRow?.deadline ?? null
  const interview_date = batchRow?.interview_date ?? (deadline ? addDaysIso(deadline, 1) : null)
  return { batch_number, deadline, interview_date }
}

export async function getLatestBatchNumber(programSlug = YNDSEDP_PROGRAM_SLUG): Promise<number> {
  const meta = await getLatestBatchMeta(programSlug)
  return meta.batch_number
}

export async function getNextRegistrationId(programSlug = YNDSEDP_PROGRAM_SLUG): Promise<string> {
  const supabase = getSupabaseServerClient()
  const prefix =
    programSlug === YNDSEDP_PROGRAM_SLUG
      ? 'YNDS-2026'
      : `${programSlug.replace(/[^a-z0-9]/gi, '').slice(0, 4).toUpperCase() || 'PROG'}-2026`

  const [{ data: byRegDesc, error: err1 }, { data: byIdDesc, error: err2 }] = await Promise.all([
    supabase
      .from('program_applications')
      .select('registration_id')
      .eq('program_slug', programSlug)
      .ilike('registration_id', `${prefix}-%`)
      .order('registration_id', { ascending: false })
      .limit(50),
    supabase
      .from('program_applications')
      .select('registration_id')
      .eq('program_slug', programSlug)
      .order('id', { ascending: false })
      .limit(100),
  ])

  if (err1) throw new Error(`Failed to generate registration ID: ${err1.code}`)
  if (err2) throw new Error(`Failed to generate registration ID: ${err2.code}`)

  let maxNum = 0
  for (const row of [...(byRegDesc ?? []), ...(byIdDesc ?? [])]) {
    const match = /(\d+)$/.exec(row.registration_id)
    if (match) {
      const n = Number.parseInt(match[1], 10)
      if (Number.isFinite(n) && n > maxNum) maxNum = n
    }
  }

  return `${prefix}-${String(maxNum + 1).padStart(4, '0')}`
}

function formStatusSettingKey(programSlug = YNDSEDP_PROGRAM_SLUG): string {
  if (programSlug === YNDSEDP_PROGRAM_SLUG) return 'yndsedp_form_status'
  const safeSlug = programSlug.toLowerCase().replace(/[^a-z0-9_-]/g, '-')
  return `program_form_status.${safeSlug}`
}

export async function getFormStatus(programSlug = YNDSEDP_PROGRAM_SLUG): Promise<YndsedpFormStatus> {
  const supabase = getSupabaseServerClient()
  const { data, error } = await supabase
    .from('site_settings')
    .select('value')
    .eq('key', formStatusSettingKey(programSlug))
    .maybeSingle()

  if (error) throw new Error(`Failed to read form status: ${error.code}`)
  return data?.value === 'open' ? 'open' : 'closed'
}

export async function setFormStatus(
  status: YndsedpFormStatus,
  updatedBy?: string | null,
  programSlug = YNDSEDP_PROGRAM_SLUG,
): Promise<YndsedpFormStatus> {
  const supabase = getSupabaseServerClient()
  const { error } = await supabase.from('site_settings').upsert(
    {
      key: formStatusSettingKey(programSlug),
      value: status,
      description: `Registration form status for ${programSlug} (open or closed)`,
      is_public: true,
      updated_by: updatedBy ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key' },
  )

  if (error) throw new Error(`Failed to update form status: ${error.code}`)
  await syncProgramPublicListings(programSlug)
  return status
}

/**
 * Keeps the dedicated training workspace as the canonical source while the
 * generic Opportunities and Training Programs directories stay in sync.
 */
export async function syncProgramPublicListings(
  programSlug = YNDSEDP_PROGRAM_SLUG,
): Promise<void> {
  const supabase = getSupabaseServerClient()
  const [content, formStatus, batch] = await Promise.all([
    getProgramContent(programSlug),
    getFormStatus(programSlug),
    getLatestBatchMeta(programSlug),
  ])
  const summary = content.subtitle || content.description || content.title
  const description = content.description || content.subtitle || content.title
  const eligibility = Array.from(new Set(content.courses.map(course => course.eligibility.trim()).filter(Boolean))).join(' ')
  const deadline = batch.deadline ? `${batch.deadline}T23:59:59+05:00` : null
  const now = new Date().toISOString()

  const [programResult, opportunityResult] = await Promise.all([
    supabase
      .from('programs')
      .update({
        title: content.title,
        summary,
        description,
        publication_status: 'published',
        published_at: now,
        updated_at: now,
      })
      .eq('slug', programSlug),
    supabase
      .from('opportunities')
      .update({
        title: content.title,
        summary,
        description,
        organizer: content.organizer || 'District Youth Office Swat',
        eligibility: eligibility || 'Youth of District Swat',
        location: content.location || 'District Swat',
        application_deadline: deadline,
        status: formStatus === 'open' ? 'open' : 'closed',
        published_at: now,
        updated_at: now,
      })
      .eq('slug', programSlug),
  ])

  if (programResult.error) throw new Error(`Failed to sync the training-program listing: ${programResult.error.code}`)
  if (opportunityResult.error) throw new Error(`Failed to sync the opportunity listing: ${opportunityResult.error.code}`)
}

export async function ensureProgramWorkspace(
  programSlug: string,
  title: string,
  summary = '',
): Promise<void> {
  const supabase = getSupabaseServerClient()
  await supabase
    .from('yndsedp_batches')
    .upsert(
      { program_slug: programSlug, batch_number: 1 },
      { onConflict: 'program_slug,batch_number', ignoreDuplicates: true },
    )

  const { data: existingContent } = await supabase
    .from('program_content')
    .select('program_slug')
    .eq('program_slug', programSlug)
    .maybeSingle()

  if (!existingContent) {
    const defaultContent: YndsedpProgramContent = {
      ...DEFAULT_YNDSEDP_CONTENT,
      badge: 'District Youth Office Swat • Training Program',
      title,
      subtitle: summary || DEFAULT_YNDSEDP_CONTENT.subtitle,
      courses: [
        {
          title,
          code: 'Track 1',
          timing: 'Schedule TBA',
          focus: summary || 'Practical youth training and skill development.',
          topics: ['Core Skills', 'Practical Workshops', 'Assessment'],
          eligibility: 'Youth of District Swat (Male & Female)',
        },
      ],
    }
    await supabase.from('program_content').upsert(
      {
        program_slug: programSlug,
        content: defaultContent as unknown as Json,
        updated_at: new Date().toISOString(),
        updated_by: 'system',
      },
      { onConflict: 'program_slug', ignoreDuplicates: true },
    )
  }

  await supabase.from('site_settings').upsert(
    {
      key: formStatusSettingKey(programSlug),
      value: 'closed',
      description: `Registration form status for ${programSlug} (open or closed)`,
      is_public: true,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key', ignoreDuplicates: true },
  )
}

export async function getProgramContent(programSlug = YNDSEDP_PROGRAM_SLUG): Promise<YndsedpProgramContent> {
  const supabase = getSupabaseServerClient()
  const { data, error } = await supabase
    .from('program_content')
    .select('content')
    .eq('program_slug', programSlug)
    .maybeSingle()

  if (error) throw new Error(`Failed to load program content: ${error.code}`)
  if (!data?.content || typeof data.content !== 'object' || Array.isArray(data.content)) {
    return DEFAULT_YNDSEDP_CONTENT
  }

  return normalizeYndsedpContent(data.content)
}

export async function saveProgramContent(
  content: YndsedpProgramContent,
  updatedBy: string | null,
  programSlug = YNDSEDP_PROGRAM_SLUG,
): Promise<YndsedpProgramContent> {
  const supabase = getSupabaseServerClient()
  const { error } = await supabase.from('program_content').upsert(
    {
      program_slug: programSlug,
      content: content as unknown as Json,
      updated_at: new Date().toISOString(),
      updated_by: updatedBy,
    },
    { onConflict: 'program_slug' },
  )
  if (error) throw new Error(`Failed to save program content: ${error.code}`)
  await syncProgramPublicListings(programSlug)
  return content
}

export interface ApplicationFilters {
  programSlug?: string
  batch?: number | null
  search?: string
  course?: string
  status?: string
  interviewStatus?: string
  gender?: string
  qualification?: string
}

interface ApplicationFilterQuery {
  eq(column: string, value: unknown): unknown
  or(filters: string): unknown
}

export function applyApplicationFilters(queryValue: unknown, filters: ApplicationFilters): void {
  const query = queryValue as ApplicationFilterQuery
  query.eq('program_slug', filters.programSlug || YNDSEDP_PROGRAM_SLUG)

  if (typeof filters.batch === 'number' && Number.isInteger(filters.batch) && filters.batch > 0) {
    query.eq('batch_number', filters.batch)
  }
  if (filters.course && filters.course !== 'All') {
    query.eq('course_applied', filters.course)
  }
  if (filters.status && filters.status !== 'All') {
    query.eq('status', filters.status)
  }
  if (filters.interviewStatus && filters.interviewStatus !== 'All') {
    query.eq('interview_status', filters.interviewStatus)
  }
  if (filters.gender && filters.gender !== 'All') {
    query.eq('gender', filters.gender)
  }
  if (filters.qualification && filters.qualification !== 'All') {
    query.eq('qualification', filters.qualification)
  }
  if (filters.search && filters.search.trim()) {
    const term = filters.search.trim().replace(/[,%()]/g, '')
    if (term) {
      query.or(
        [
          `registration_id.ilike.%${term}%`,
          `full_name.ilike.%${term}%`,
          `father_name.ilike.%${term}%`,
          `cnic.ilike.%${term}%`,
          `whatsapp.ilike.%${term}%`,
          `email.ilike.%${term}%`,
          `course_applied.ilike.%${term}%`,
        ].join(','),
      )
    }
  }
}

export async function fetchAllFilteredApplications(filters: ApplicationFilters): Promise<ProgramApplication[]> {
  const supabase = getSupabaseServerClient()
  const rows: ProgramApplication[] = []
  const pageSize = 1000
  let from = 0

  while (true) {
    let query = supabase
      .from('program_applications')
      .select('*')
      .order('id', { ascending: false })
      .range(from, from + pageSize - 1)

    applyApplicationFilters(query, filters)
    const { data, error } = await query
    if (error) throw new Error(`Failed to fetch applications: ${error.code}`)
    if (!data || data.length === 0) break

    for (const item of data) {
      rows.push(mapApplicationRow(item))
    }
    if (data.length < pageSize) break
    from += pageSize
  }

  return rows
}

export function computeStatsFromRows(
  rows: ProgramApplication[],
  batch: number | null,
  filtered: boolean,
): ProgramStatsSummary {
  const courseMap = new Map<string, number>()
  let male_count = 0
  let female_count = 0
  let shortlisted = 0
  let selected = 0
  let waitlist = 0
  let rejected = 0
  let interviewed = 0
  let pending_interview = 0

  for (const row of rows) {
    if (row.gender === 'Male') male_count += 1
    else if (row.gender === 'Female') female_count += 1

    const course = row.course_applied || 'Unspecified'
    courseMap.set(course, (courseMap.get(course) ?? 0) + 1)

    if (row.status === 'Shortlisted') shortlisted += 1
    else if (row.status === 'Selected') selected += 1
    else if (row.status === 'Waitlist') waitlist += 1
    else if (row.status === 'Rejected') rejected += 1

    if (row.interview_status === 'Appeared') interviewed += 1
    else if (row.interview_status === 'Pending') pending_interview += 1
  }

  const by_course = Array.from(courseMap.entries())
    .map(([course, count]) => ({ course, count }))
    .sort((a, b) => (b.count !== a.count ? b.count - a.count : a.course.localeCompare(b.course)))

  return {
    total: rows.length,
    male_count,
    female_count,
    by_course,
    shortlisted,
    selected,
    waitlist,
    rejected,
    interviewed,
    pending_interview,
    batch,
    filtered,
  }
}

export async function getBatchesWithCounts(programSlug = YNDSEDP_PROGRAM_SLUG): Promise<{
  batches: ProgramBatchSummary[]
  latest_batch: number
}> {
  const supabase = getSupabaseServerClient()
  const [{ data: batchRows, error: batchError }, allApps] = await Promise.all([
    supabase
      .from('yndsedp_batches')
      .select('batch_number, deadline, interview_date, created_at')
      .eq('program_slug', programSlug)
      .order('batch_number', { ascending: true }),
    fetchAllFilteredApplications({ programSlug }),
  ])

  if (batchError) throw new Error(`Failed to fetch batches: ${batchError.code}`)

  const counts = new Map<number, number>()
  for (const app of allApps) {
    counts.set(app.batch_number, (counts.get(app.batch_number) ?? 0) + 1)
  }

  const seen = new Set<number>()
  const batches: ProgramBatchSummary[] = []
  for (const b of batchRows ?? []) {
    seen.add(b.batch_number)
    batches.push({
      batch_number: b.batch_number,
      count: counts.get(b.batch_number) ?? 0,
      deadline: b.deadline ?? null,
      interview_date: b.interview_date ?? (b.deadline ? addDaysIso(b.deadline, 1) : null),
      created_at: b.created_at,
    })
  }

  for (const [batchNum, count] of counts.entries()) {
    if (!seen.has(batchNum)) {
      batches.push({
        batch_number: batchNum,
        count,
        created_at: new Date().toISOString(),
      })
    }
  }

  batches.sort((a, b) => a.batch_number - b.batch_number)
  const latest_batch = batches.length > 0 ? batches[batches.length - 1].batch_number : 1
  return { batches, latest_batch }
}

export function buildMeritListWorkbookBuffer(
  rows: ProgramApplication[],
  batch: number | null,
): Buffer {
  const wb = XLSX.utils.book_new()
  const sorted = [...rows].sort((a, b) => {
    const courseCmp = a.course_applied.localeCompare(b.course_applied)
    if (courseCmp !== 0) return courseCmp
    const scoreA = a.interview_score ?? -1
    const scoreB = b.interview_score ?? -1
    if (scoreB !== scoreA) return scoreB - scoreA
    return a.registration_id.localeCompare(b.registration_id)
  })

  const titleLabel = `District Youth Office Swat — YNDSEDP Merit & Applicant List (${
    batch ? `Batch ${batch}` : 'All Batches'
  })`

  const headers = [
    'S.No',
    'Registration ID',
    'Batch',
    'Full Name',
    'Father Name',
    'Course Applied',
    'Gender',
    'Qualification',
    'CNIC',
    'WhatsApp',
    'Email',
    'Status',
    'Interview Status',
    'Score (0-30)',
    'Interviewer',
    'Remarks',
  ]

  const sheetData: Array<Array<string | number>> = [
    [titleLabel],
    [`Exported on: ${new Date().toISOString().slice(0, 10)} | Total Records: ${sorted.length}`],
    headers,
    ...sorted.map((row, idx) => [
      idx + 1,
      row.registration_id,
      row.batch_number,
      row.full_name,
      row.father_name,
      row.course_applied,
      row.gender || '-',
      row.qualification || '-',
      row.cnic || '-',
      row.whatsapp || '-',
      row.email || '-',
      row.status,
      row.interview_status,
      row.interview_score !== null ? row.interview_score : '-',
      row.interviewer_name || '-',
      row.interview_notes || '-',
    ]),
  ]

  const ws = XLSX.utils.aoa_to_sheet(sheetData)
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: headers.length - 1 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: headers.length - 1 } },
  ]

  ws['!cols'] = [
    { wch: 6 },
    { wch: 18 },
    { wch: 8 },
    { wch: 24 },
    { wch: 24 },
    { wch: 32 },
    { wch: 10 },
    { wch: 16 },
    { wch: 18 },
    { wch: 18 },
    { wch: 26 },
    { wch: 14 },
    { wch: 16 },
    { wch: 14 },
    { wch: 20 },
    { wch: 30 },
  ]

  const titleCell = ws['A1']
  if (titleCell) {
    titleCell.s = {
      font: { bold: true, sz: 14, color: { rgb: 'FFFFFF' } },
      fill: { fgColor: { rgb: '0F5132' } },
      alignment: { horizontal: 'center', vertical: 'center' },
    }
  }

  for (let c = 0; c < headers.length; c += 1) {
    const addr = XLSX.utils.encode_cell({ r: 2, c })
    if (ws[addr]) {
      ws[addr].s = {
        font: { bold: true, color: { rgb: 'FFFFFF' } },
        fill: { fgColor: { rgb: '198754' } },
        alignment: { horizontal: 'center', vertical: 'center' },
      }
    }
  }

  XLSX.utils.book_append_sheet(wb, ws, batch ? `Batch ${batch}` : 'All Batches')
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer
}
