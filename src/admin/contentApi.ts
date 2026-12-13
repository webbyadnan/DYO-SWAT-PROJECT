import {
  adminContentListSchema,
  adminContentDeleteResultSchema,
  adminContentRecordSchema,
  imageKitUploadAuthSchema,
  imageKitUploadResultSchema,
  type AdminContentKind,
  type AdminContentRecord,
  type AdminContentSave,
  type ImageKitUploadAuth,
  type ImageKitUploadResult,
} from '../../shared/adminContentApi'
import { requestAdminApi } from '../lib/adminApiClient'
import { clearPublicContentCache } from '../lib/publicApi'

export async function listAdminContent(kind: AdminContentKind): Promise<AdminContentRecord[]> {
  const result = await requestAdminApi(`/content/${kind}`, adminContentListSchema)
  return result.items
}

export async function saveAdminContent(input: AdminContentSave): Promise<AdminContentRecord> {
  const saved = await requestAdminApi(`/content/${input.kind}`, adminContentRecordSchema, {
    method: 'POST',
    body: input,
    feedback: false,
  })
  clearPublicContentCache(true)
  return saved
}


export async function deleteAdminContent(
  kind: AdminContentKind,
  id: string,
): Promise<{ id: string }> {
  const deleted = await requestAdminApi(
    `/content/${kind}/${encodeURIComponent(id)}`,
    adminContentDeleteResultSchema,
    { method: 'DELETE', feedback: false },
  )

  clearPublicContentCache(true)
  return deleted
}

export function deleteAdminMedia(id: string): Promise<{ id: string }> {
  return requestAdminApi(`/content/media/${encodeURIComponent(id)}`, adminContentDeleteResultSchema, { method: 'DELETE', feedback: false })
}

export function getImageKitUploadAuth(): Promise<ImageKitUploadAuth> {
  return requestAdminApi('/content/media/upload-auth', imageKitUploadAuthSchema)
}

export async function uploadImageKitFile(
  file: File,
  onProgress: (percentage: number) => void,
): Promise<ImageKitUploadResult> {
  const hashBytes = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  const contentHash = Array.from(new Uint8Array(hashBytes), byte => byte.toString(16).padStart(2, '0')).join('')
  const authentication = await getImageKitUploadAuth()
  const body = new FormData()
  body.set('file', file)
  body.set('fileName', file.name)
  body.set('token', authentication.token)
  body.set('signature', authentication.signature)
  body.set('expire', String(authentication.expire))
  body.set('publicKey', authentication.publicKey)
  body.set('folder', authentication.folder)
  body.set('useUniqueFileName', 'true')

  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.open('POST', 'https://upload.imagekit.io/api/v1/files/upload')
    request.responseType = 'json'
    request.upload.addEventListener('progress', event => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100))
    })
    request.addEventListener('load', () => {
      if (request.status < 200 || request.status >= 300) {
        reject(new Error('The media upload was not accepted.'))
        return
      }
      const parsed = imageKitUploadResultSchema.safeParse(request.response)
      if (!parsed.success) {
        reject(new Error('The media service returned an unexpected response.'))
        return
      }
      onProgress(100)
      resolve({ ...parsed.data, contentHash })
    })
    request.addEventListener('error', () => reject(new Error('The media upload could not be reached.')))
    request.addEventListener('abort', () => reject(new Error('The media upload was cancelled.')))
    request.send(body)
  })
}
