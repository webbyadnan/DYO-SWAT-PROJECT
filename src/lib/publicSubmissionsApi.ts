import { z } from 'zod'

const apiErrorSchema = z.object({
  error: z.object({
    code: z.string().optional(),
    message: z.string().optional(),
  }).optional(),
  meta: z.object({ requestId: z.string().optional() }).optional(),
}).passthrough()

const submissionReceiptSchema = z.object({
  referenceNumber: z.string().min(1),
  submittedAt: z.string().min(1),
})

const applicationStatusSchema = z.object({
  referenceNumber: z.string().min(1),
  status: z.string().min(1),
  submittedAt: z.string().min(1),
  updatedAt: z.string().min(1),
  publicMessage: z.string().nullable(),
})

const uploadAuthorizationSchema = z.object({
  documents: z.array(z.object({
    category: z.enum(['identity', 'photo', 'certificate']),
    originalFilename: z.string().min(1),
    mimeType: z.enum(['application/pdf', 'image/jpeg', 'image/png']),
    sizeBytes: z.number().int().positive(),
    storagePath: z.string().min(1),
    token: z.string().min(1),
  })),
})

const browserEnvironmentSchema = z.object({
  VITE_SUPABASE_URL: z.url(),
  VITE_SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
})

export type SubmissionReceipt = z.infer<typeof submissionReceiptSchema>
export type ApplicationStatusResult = z.infer<typeof applicationStatusSchema>
export type ApplicationUploadDocument = z.infer<typeof uploadAuthorizationSchema>['documents'][number]

export class PublicSubmissionError extends Error {
  readonly requestId: string | null

  constructor(message: string, requestId: string | null = null) {
    super(message)
    this.name = 'PublicSubmissionError'
    this.requestId = requestId
  }
}

async function post<T extends z.ZodType>(path: string, body: unknown, schema: T): Promise<z.infer<T>> {
  let response: Response
  try {
    response = await fetch(`/api/public/${path}`, {
      method: 'POST',
      headers: { accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new PublicSubmissionError('The service could not be reached. Check your connection and try again.')
  }

  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const parsed = apiErrorSchema.safeParse(payload)
    const requestId = parsed.success ? parsed.data.meta?.requestId ?? null : null
    const serverMessage = parsed.success ? parsed.data.error?.message : null
    const message = response.status === 404 && !serverMessage
      ? 'Online submissions are temporarily unavailable.'
      : serverMessage ?? 'The request could not be completed. Please check the form and try again.'
    throw new PublicSubmissionError(message, requestId)
  }

  const parsedEnvelope = z.object({ data: z.unknown() }).safeParse(payload)
  if (!parsedEnvelope.success) throw new PublicSubmissionError('The server returned an unexpected response.')
  const parsedData = schema.safeParse(parsedEnvelope.data.data)
  if (!parsedData.success) throw new PublicSubmissionError('The server returned an unexpected response.')
  return parsedData.data
}

export function createYouthRegistration(body: unknown): Promise<SubmissionReceipt> {
  return post('youth-registrations', body, submissionReceiptSchema)
}

export async function uploadApplicationDocuments(files: Array<{ category: 'identity' | 'photo' | 'certificate'; file: File }>): Promise<ApplicationUploadDocument[]> {
  const environment = browserEnvironmentSchema.safeParse(import.meta.env)
  if (!environment.success) throw new PublicSubmissionError('Secure upload configuration is unavailable.')
  const { createClient } = await import('@supabase/supabase-js')
  const authorization = await post('application-uploads', {
    documents: files.map(({ category, file }) => ({
      category,
      originalFilename: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    })),
    website: '',
  }, uploadAuthorizationSchema)
  const client = createClient(environment.data.VITE_SUPABASE_URL, environment.data.VITE_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { 'X-Client-Info': 'dyo-swat-public-upload' } },
  })

  for (const authorized of authorization.documents) {
    const source = files.find(({ category }) => category === authorized.category)
    if (!source) throw new PublicSubmissionError('A selected document could not be matched to its upload authorization.')
    const { error } = await client.storage.from('application-documents').uploadToSignedUrl(
      authorized.storagePath,
      authorized.token,
      source.file,
      { contentType: source.file.type },
    )
    if (error) throw new PublicSubmissionError('A document could not be uploaded securely. Please try again.')
  }
  return authorization.documents
}

export function createApplication(body: unknown): Promise<SubmissionReceipt> {
  return post('applications', body, submissionReceiptSchema)
}

export function createVolunteerRegistration(body: unknown): Promise<SubmissionReceipt> {
  return post('volunteers', body, submissionReceiptSchema)
}

export function createContactMessage(body: unknown): Promise<SubmissionReceipt> {
  return post('contact', body, submissionReceiptSchema)
}

export function createAppointment(body: unknown): Promise<SubmissionReceipt> {
  return post('appointments', body, submissionReceiptSchema)
}

export function findApplicationStatus(body: unknown): Promise<ApplicationStatusResult> {
  return post('application-status', body, applicationStatusSchema)
}
