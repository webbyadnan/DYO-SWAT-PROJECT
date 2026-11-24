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
  YouthRegistrationSubmission,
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

export const publicSubmissionGateway: PublicSubmissionGateway = {
  async createApplicationUploads(input) {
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
  async createApplication(input) {
    const client = getSupabaseServerClient()
    const { data: opportunity, error: opportunityError } = await client
      .from('opportunities')
      .select('id,status,application_opens_at,application_deadline,published_at')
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
    const { data, error } = await client.from('youth_profiles').insert({
      full_name: input.fullName,
      guardian_name: input.guardianName,
      date_of_birth: input.dateOfBirth,
      gender: input.gender,
      phone: input.phone,
      email: input.email,
      address: input.address,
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
    })

    if (talentsError || consentError) {
      await client.from('youth_profiles').delete().eq('id', data.id)
      throwDatabaseFailure(talentsError ?? consentError ?? {})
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
