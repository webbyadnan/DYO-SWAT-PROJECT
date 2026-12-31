import type {
  ApplicationStatusLookup,
  ApplicationSubmission,
  ApplicationUploadAuthorization,
  ApplicationUploadRequest,
  AppointmentSubmission,
  ContactSubmission,
  PublicApplicationStatus,
  SubmissionReceipt,
  VolunteerSubmission,
  YouthCvUploadAuthorization,
  YouthCvDiscardRequest,
  YouthCvUploadRequest,
  YouthRegistrationSubmission,
  YouthPhotoUploadRequest,
} from '../../shared/submissions.js'
import { randomUUID } from 'node:crypto'
import { getSupabaseServerClient } from './supabaseServer.js'

export type SubmissionFailureCode = 'duplicate_submission' | 'opportunity_unavailable' | 'invalid_relation'

export class SubmissionGatewayError extends Error {
  constructor(public readonly code: SubmissionFailureCode) {
    super(code)
    this.name = 'SubmissionGatewayError'
  }
}

export interface PublicSubmissionGateway {
  createApplicationUploads(input: ApplicationUploadRequest): Promise<ApplicationUploadAuthorization>
  createYouthCvUploads(input: YouthCvUploadRequest): Promise<YouthCvUploadAuthorization>
  discardYouthCvUpload(input: YouthCvDiscardRequest): Promise<void>
  createApplication(input: ApplicationSubmission): Promise<SubmissionReceipt>
  createYouthRegistration(input: YouthRegistrationSubmission): Promise<SubmissionReceipt>
  createVolunteer(input: VolunteerSubmission): Promise<SubmissionReceipt>
  createAppointment(input: AppointmentSubmission): Promise<SubmissionReceipt>
  createContactMessage(input: ContactSubmission): Promise<SubmissionReceipt>
  findApplicationStatus(input: ApplicationStatusLookup): Promise<PublicApplicationStatus | null>
}

interface DatabaseFailure {
  code?: string
  message?: string
}

function throwDatabaseFailure(error: DatabaseFailure): never {
  if (error.code === '23505') throw new SubmissionGatewayError('duplicate_submission')
  if (error.code === '23503') throw new SubmissionGatewayError('invalid_relation')
  throw new Error(`Public submission database operation failed: ${error.code ?? 'unknown'}`)
}

function receipt(row: { reference_number: string; submitted_at: string }): SubmissionReceipt {
  return { referenceNumber: row.reference_number, submittedAt: row.submitted_at }
}

let lastPendingCleanupAt = 0

async function cleanupExpiredPendingUploads(): Promise<void> {
  const now = Date.now()
  if (now - lastPendingCleanupAt < 60 * 60 * 1000) return
  lastPendingCleanupAt = now
  const client = getSupabaseServerClient()
  const cutoff = now - 24 * 60 * 60 * 1000
  const folders = await client.storage.from('application-documents').list('pending', { limit: 100 })
  if (folders.error || !folders.data) return

  await Promise.all(folders.data.slice(0, 25).map(async (folder) => {
    if (!folder.name) return
    const files = await client.storage.from('application-documents').list(`pending/${folder.name}`, { limit: 100 })
    if (files.error || !files.data) return
    const expired = files.data.filter((file) => {
      const createdAt = file.created_at ? Date.parse(file.created_at) : Number.NaN
      return Number.isFinite(createdAt) && createdAt < cutoff
    })
    if (expired.length > 0) {
      await client.storage.from('application-documents').remove(
        expired.map((file) => `pending/${folder.name}/${file.name}`),
      )
    }
  }))
}

export async function authorizeYouthPhoto(input: YouthPhotoUploadRequest) {
  await cleanupExpiredPendingUploads()
  const client = getSupabaseServerClient()
  const extension = input.document.mimeType === 'image/jpeg' ? 'jpg' : input.document.mimeType === 'image/png' ? 'png' : 'webp'
  const storagePath = `pending/${randomUUID()}/${randomUUID()}.${extension}`
  const { data, error } = await client.storage.from('application-documents').createSignedUploadUrl(storagePath, { upsert: false })
  if (error || !data?.token) throw new Error('Private photo authorization failed.')
  return { document: { ...input.document, storagePath, token: data.token } }
}

export const publicSubmissionGateway: PublicSubmissionGateway = {
  async createApplicationUploads(input) {
    await cleanupExpiredPendingUploads()
    const client = getSupabaseServerClient()
    const sessionId = randomUUID()
    const documents: ApplicationUploadAuthorization['documents'] = []

    for (const document of input.documents) {
      const extension = document.mimeType === 'application/pdf' ? 'pdf' : document.mimeType === 'image/png' ? 'png' : 'jpg'
      const storagePath = `pending/${sessionId}/${randomUUID()}.${extension}`
      const { data, error } = await client.storage.from('application-documents').createSignedUploadUrl(storagePath, { upsert: false })
      if (error) {
        if (documents.length > 0) await client.storage.from('application-documents').remove(documents.map((item) => item.storagePath))
        throw new Error('Private upload authorization failed.')
      }
      documents.push({ ...document, storagePath, token: data.token })
    }

    return { documents }
  },
  async createYouthCvUploads(input) {
    await cleanupExpiredPendingUploads()
    const client = getSupabaseServerClient()
    const sessionId = randomUUID()
    const extension = input.document.mimeType === 'application/pdf' ? 'pdf'
      : input.document.mimeType === 'application/msword' ? 'doc'
      : 'docx'
    const storagePath = `pending/${sessionId}/${randomUUID()}.${extension}`
    const { data, error } = await client.storage.from('application-documents').createSignedUploadUrl(storagePath, { upsert: false })
    if (error || !data?.token) {
      if (storagePath) await client.storage.from('application-documents').remove([storagePath])
      throw new Error('Private upload authorization failed.')
    }
    return {
      document: {
        originalFilename: input.document.originalFilename,
        mimeType: input.document.mimeType,
        sizeBytes: input.document.sizeBytes,
        storagePath,
        token: data.token,
      },
    }
  },
  async discardYouthCvUpload(input) {
    const client = getSupabaseServerClient()
    const { error } = await client.storage.from('application-documents').remove([input.storagePath])
    if (error) throw new Error('Private upload cleanup failed.')
  },
  async createApplication(input) {
    const client = getSupabaseServerClient()
    const { data: opportunity, error: opportunityError } = await client
      .from('opportunities')
      .select('id,status,application_opens_at,application_deadline,published_at,total_seats')
      .eq('slug', input.opportunitySlug)
      .maybeSingle()

    if (opportunityError) throwDatabaseFailure(opportunityError)

    const now = Date.now()
    const outsideWindow = !opportunity
      || opportunity.status !== 'open'
      || !opportunity.published_at
      || (opportunity.application_opens_at !== null && Date.parse(opportunity.application_opens_at) > now)
      || (opportunity.application_deadline !== null && Date.parse(opportunity.application_deadline) < now)

    if (outsideWindow) throw new SubmissionGatewayError('opportunity_unavailable')

    if (opportunity.total_seats !== null) {
      const { count, error: countError } = await client.from('applications')
        .select('id', { count: 'exact', head: true })
        .eq('opportunity_id', opportunity.id)
        .not('status', 'in', '(rejected,archived)')
      if (countError) throwDatabaseFailure(countError)
      if ((count ?? 0) >= opportunity.total_seats) throw new SubmissionGatewayError('opportunity_unavailable')
    }

    for (const document of input.documents) {
      const [folder, sessionId, fileName] = document.storagePath.split('/')
      if (folder !== 'pending' || !sessionId || !fileName) throw new SubmissionGatewayError('invalid_relation')
      const { data: files, error: listError } = await client.storage.from('application-documents').list(`${folder}/${sessionId}`, { search: fileName, limit: 2 })
      const stored = files?.find((file) => file.name === fileName)
      const storedSize = Number(stored?.metadata?.size ?? 0)
      const storedMime = String(stored?.metadata?.mimetype ?? '')
      if (listError || !stored || storedSize !== document.sizeBytes || storedMime !== document.mimeType) {
        throw new SubmissionGatewayError('invalid_relation')
      }
    }

    const { data, error } = await client.from('applications').insert({
      opportunity_id: opportunity.id,
      full_name: input.fullName,
      guardian_name: input.guardianName,
      date_of_birth: input.dateOfBirth,
      gender: input.gender,
      phone: input.phone,
      email: input.email,
      address: [input.address, input.locality, input.tehsil].join(', '),
      district: input.district,
      answers: input.answers,
    }).select('id,reference_number,submitted_at').single()

    if (error) throwDatabaseFailure(error)

    const movedDocuments: Array<{ from: string; to: string }> = []
    for (const document of input.documents) {
      const fileName = document.storagePath.split('/').at(-1) as string
      const finalPath = `applications/${data.id}/${fileName}`
      const { error: moveError } = await client.storage.from('application-documents').move(document.storagePath, finalPath)
      if (moveError) {
        await client.from('applications').delete().eq('id', data.id)
        throw new Error('Private document finalization failed.')
      }
      movedDocuments.push({ from: document.storagePath, to: finalPath })
      const { error: documentError } = await client.from('application_documents').insert({
        application_id: data.id,
        storage_path: finalPath,
        document_type: document.category,
        original_filename: document.originalFilename,
        mime_type: document.mimeType,
        size_bytes: document.sizeBytes,
      })
      if (documentError) {
        await client.storage.from('application-documents').remove(movedDocuments.map((item) => item.to))
        await client.from('applications').delete().eq('id', data.id)
        throwDatabaseFailure(documentError)
      }
    }

    const { error: historyError } = await client.from('application_status_history').insert({
      application_id: data.id,
      to_status: 'new',
      public_message: 'Your application has been received.',
    })

    if (historyError) {
      await client.storage.from('application-documents').remove(movedDocuments.map((item) => item.to))
      await client.from('applications').delete().eq('id', data.id)
      throwDatabaseFailure(historyError)
    }

    return receipt(data)
  },

  async createYouthRegistration(input) {
    const client = getSupabaseServerClient()
    if (input.photo) {
      const [folder, sessionId, fileName] = input.photo.storagePath.split('/')
      const bucket = client.storage.from('application-documents')
      const listed = await bucket.list(`${folder}/${sessionId}`, { search: fileName, limit: 2 })
      const stored = listed.data?.find((file) => file.name === fileName)
      if (listed.error || !stored || Number(stored.metadata?.size) !== input.photo.sizeBytes || stored.metadata?.mimetype !== input.photo.mimeType) {
        throw new SubmissionGatewayError('invalid_relation')
      }
      const downloaded = await bucket.download(input.photo.storagePath)
      const signature = downloaded.data ? new Uint8Array(await downloaded.data.slice(0, 12).arrayBuffer()) : null
      const valid = signature && (
        (input.photo.mimeType === 'image/jpeg' && signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff)
        || (input.photo.mimeType === 'image/png' && [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => signature[index] === byte))
        || (input.photo.mimeType === 'image/webp' && String.fromCharCode(...signature.slice(0, 4)) === 'RIFF' && String.fromCharCode(...signature.slice(8, 12)) === 'WEBP')
      )
      if (downloaded.error || !valid) {
        throw new SubmissionGatewayError('invalid_relation')
      }
    }
    const { data, error } = await client.from('youth_profiles').insert({
      full_name: input.fullName,
      guardian_name: input.guardianName,
      date_of_birth: input.dateOfBirth,
      gender: input.gender,
      phone: input.phone,
      email: input.email,
      address: [input.address, input.locality, input.tehsil].filter(Boolean).join(', '),
      district: input.district,
      biography: input.biography,
      achievements: input.achievements,
    }).select('id,reference_number,submitted_at').single()

    if (error) throwDatabaseFailure(error)

    const { error: talentsError } = await client.from('youth_talents').insert(
      input.talents.map((talent) => ({
        youth_profile_id: data.id,
        category: talent.category,
        details: talent.details,
      })),
    )

    const consentGrantedAt = input.consentToPublish ? new Date().toISOString() : null
    const { error: consentError } = talentsError ? { error: null } : await client.from('youth_consents').insert({
      youth_profile_id: data.id,
      status: input.consentToPublish ? 'granted' : 'pending',
      consented_at: consentGrantedAt,
      evidence_path: input.cv?.storagePath ?? null,
    })

    let cvMoved = false
    let cvFinalPath: string | null = null
    if (input.cv && !talentsError && !consentError) {
      const [folder, sessionId, fileName] = input.cv.storagePath.split('/')
      const stored = await client.storage.from('application-documents').list(`${folder}/${sessionId}`, { search: fileName, limit: 2 })
      const file = stored.data?.find((item) => item.name === fileName)
      const storedSize = Number(file?.metadata?.size ?? 0)
      const storedMime = String(file?.metadata?.mimetype ?? '')
      if (stored.error || !file || storedSize !== input.cv.sizeBytes || storedMime !== input.cv.mimeType) {
        await client.from('youth_profiles').delete().eq('id', data.id)
        throw new SubmissionGatewayError('invalid_relation')
      }
      const finalFileName = input.cv.storagePath.split('/').at(-1) as string
      cvFinalPath = `youth/${data.id}/${finalFileName}`
      const { error: moveError } = await client.storage.from('application-documents').move(input.cv.storagePath, cvFinalPath)
      if (moveError) {
        await client.from('youth_profiles').delete().eq('id', data.id)
        throw new Error('Private document finalization failed.')
      }
      cvMoved = true
      const { error: cvError } = await client.from('youth_documents').insert({
        youth_profile_id: data.id,
        storage_path: cvFinalPath,
        document_type: 'cv',
        original_filename: input.cv.originalFilename,
        mime_type: input.cv.mimeType,
        size_bytes: input.cv.sizeBytes,
      })
      if (cvError) {
        await client.storage.from('application-documents').remove([cvFinalPath])
        await client.from('youth_profiles').delete().eq('id', data.id)
        throwDatabaseFailure(cvError)
      }
    }

    if (talentsError || consentError) {
      if (cvMoved && cvFinalPath) await client.storage.from('application-documents').remove([cvFinalPath])
      await client.from('youth_profiles').delete().eq('id', data.id)
      throwDatabaseFailure(talentsError ?? consentError ?? {})
    }

    if (input.photo) {
      const finalPath = `youth/${data.id}/${input.photo.storagePath.split('/').at(-1)}`
      const bucket = client.storage.from('application-documents')
      const moved = await bucket.move(input.photo.storagePath, finalPath)
      if (moved.error) {
        if (cvFinalPath) await bucket.remove([cvFinalPath])
        await client.from('youth_profiles').delete().eq('id', data.id)
        throw new Error('Private photo finalization failed.')
      }
      const saved = await client.from('youth_documents').insert({
        youth_profile_id: data.id,
        storage_path: finalPath,
        document_type: 'photo',
        original_filename: input.photo.originalFilename,
        mime_type: input.photo.mimeType,
        size_bytes: input.photo.sizeBytes,
      })
      if (saved.error) {
        await bucket.remove([finalPath, ...(cvFinalPath ? [cvFinalPath] : [])])
        await client.from('youth_profiles').delete().eq('id', data.id)
        throwDatabaseFailure(saved.error)
      }
    }

    return receipt(data)
  },

  async createVolunteer(input) {
    const client = getSupabaseServerClient()
    const { data, error } = await client.from('volunteer_registrations').insert({
      full_name: input.fullName,
      phone: input.phone,
      email: input.email,
      date_of_birth: input.dateOfBirth,
      interests: input.interests,
      availability: input.availability,
      skills: input.skills,
    }).select('reference_number,submitted_at').single()

    if (error) throwDatabaseFailure(error)
    return receipt(data)
  },

  async createAppointment(input) {
    const client = getSupabaseServerClient()
    const { data, error } = await client.from('appointments').insert({
      mentor_id: input.mentorId,
      request_type: input.requestType,
      full_name: input.fullName,
      phone: input.phone,
      email: input.email,
      preferred_at: input.preferredAt,
      message: input.message,
    }).select('reference_number,submitted_at').single()

    if (error) throwDatabaseFailure(error)
    return receipt(data)
  },

  async createContactMessage(input) {
    const client = getSupabaseServerClient()
    const { data, error } = await client.from('contact_messages').insert({
      message_type: input.messageType,
      full_name: input.fullName,
      phone: input.phone,
      email: input.email,
      subject: input.subject,
      message: input.message,
    }).select('reference_number,submitted_at').single()

    if (error) throwDatabaseFailure(error)
    return receipt(data)
  },

  async findApplicationStatus(input) {
    const client = getSupabaseServerClient()
    const referencePrefix = input.referenceNumber.slice(0, 3)

    if (referencePrefix === 'YTH') {
      const { data, error } = await client.from('youth_profiles')
        .select('reference_number,review_status,submitted_at,updated_at')
        .eq('reference_number', input.referenceNumber)
        .eq('phone', input.phone)
        .maybeSingle()

      if (error) throwDatabaseFailure(error)
      if (!data) return null

      return {
        referenceNumber: data.reference_number,
        status: data.review_status,
        submittedAt: data.submitted_at,
        updatedAt: data.updated_at,
        publicMessage: null,
      }
    }

    if (referencePrefix === 'VOL') {
      const { data, error } = await client.from('volunteer_registrations')
        .select('reference_number,status,submitted_at,updated_at')
        .eq('reference_number', input.referenceNumber)
        .eq('phone', input.phone)
        .maybeSingle()

      if (error) throwDatabaseFailure(error)
      if (!data) return null

      return {
        referenceNumber: data.reference_number,
        status: data.status,
        submittedAt: data.submitted_at,
        updatedAt: data.updated_at,
        publicMessage: null,
      }
    }

    const { data, error } = await client.from('applications')
      .select('id,reference_number,status,submitted_at,updated_at')
      .eq('reference_number', input.referenceNumber)
      .eq('phone', input.phone)
      .maybeSingle()

    if (error) throwDatabaseFailure(error)
    if (!data) return null

    const { data: history, error: historyError } = await client.from('application_status_history')
      .select('public_message')
      .eq('application_id', data.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (historyError) throwDatabaseFailure(historyError)

    return {
      referenceNumber: data.reference_number,
      status: data.status,
      submittedAt: data.submitted_at,
      updatedAt: data.updated_at,
      publicMessage: history?.public_message ?? null,
    }
  },
}
