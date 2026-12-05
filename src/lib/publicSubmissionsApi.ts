import { z } from 'zod'

const apiErrorDetailSchema = z.object({
  path: z.string().optional(),
  message: z.string().optional(),
})

const apiErrorSchema = z.object({
  error: z.object({
    code: z.string().optional(),
    message: z.string().optional(),
    details: z.array(apiErrorDetailSchema).optional(),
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

export type SubmissionFieldError = { path: string; message: string }

export class PublicSubmissionError extends Error {
  readonly requestId: string | null
  readonly fieldErrors: SubmissionFieldError[]

  constructor(message: string, requestId: string | null = null, fieldErrors: SubmissionFieldError[] = []) {
    super(message)
    this.name = 'PublicSubmissionError'
    this.requestId = requestId
    this.fieldErrors = fieldErrors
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
    const fieldErrors = parsed.success
    ? (parsed.data.error?.details ?? [])
        .filter((detail) => Boolean(detail?.path && detail?.message))
        .map((detail) => ({ path: String(detail.path), message: String(detail.message) }))
    : []
  throw new PublicSubmissionError(message, requestId, fieldErrors)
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

function encodeStoragePath(path: string): string {
  return path.split('/').map((segment) => encodeURIComponent(segment)).join('/')
}

function uploadSignedFile(
  supabaseUrl: string,
  storagePath: string,
  token: string,
  file: File,
  onProgress: (percentage: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest()
    const signedUrl = `${supabaseUrl.replace(/\/$/, '')}/storage/v1/object/upload/sign/application-documents/${encodeStoragePath(storagePath)}?token=${encodeURIComponent(token)}`
    request.open('PUT', signedUrl)
    request.setRequestHeader('Content-Type', file.type)
    request.setRequestHeader('cache-control', 'max-age=3600')
    request.setRequestHeader('x-upsert', 'false')
    request.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100))
    })
    request.addEventListener('load', () => {
      if (request.status >= 200 && request.status < 300) {
        onProgress(100)
        resolve()
        return
      }
      reject(new Error(`Secure upload failed with status ${request.status}.`))
    })
    request.addEventListener('error', () => reject(new Error('The secure upload service could not be reached.')))
    request.addEventListener('abort', () => reject(new Error('The secure upload was cancelled.')))
    request.send(file)
  })
}

export async function uploadYouthCv(
  file: File,
  onProgress: (percentage: number) => void = () => undefined,
): Promise<{ originalFilename: string; mimeType: string; sizeBytes: number; storagePath: string; token: string }> {
  const environment = browserEnvironmentSchema.safeParse(import.meta.env)
  if (!environment.success) throw new PublicSubmissionError('Secure upload configuration is unavailable.')
  const authorization = await post('youth-cv-uploads', {
    document: {
      originalFilename: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    },
    website: '',
  }, z.object({
    document: z.object({
      originalFilename: z.string().min(1),
      mimeType: z.string().min(1),
      sizeBytes: z.number().int().positive(),
      storagePath: z.string().min(1),
      token: z.string().min(1),
    }),
  }))
  const document = authorization.document
  try {
    await uploadSignedFile(
      environment.data.VITE_SUPABASE_URL,
      document.storagePath,
      document.token,
      file,
      onProgress,
    )
  } catch {
    await discardYouthCvUpload(document.storagePath).catch(() => undefined)
    throw new PublicSubmissionError('A CV could not be uploaded securely. Please try again.')
  }
  return document
}

export async function discardYouthCvUpload(storagePath: string): Promise<void> {
  let response: Response
  try {
    response = await fetch('/api/public/youth-cv-uploads/discard', {
      method: 'POST',
      headers: { accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify({ storagePath }),
    })
  } catch {
    throw new PublicSubmissionError('The unused CV upload could not be cleaned up automatically.')
  }
  if (!response.ok && response.status !== 404) {
    throw new PublicSubmissionError('The unused CV upload could not be cleaned up automatically.')
  }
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
