import { z } from 'zod'

export const adminContentKindSchema = z.enum([
  'opportunities',
  'programs',
  'batches',
  'events',
  'news',
  'projects',
  'officers',
  'services',
  'mentors',
  'assets',
  'galleries',
  'homepage',
  'office',
  'website',
  'security',
])

export type AdminContentKind = z.infer<typeof adminContentKindSchema>

export const adminContentDeleteKindSchema = z.enum([
  'opportunities',
  'programs',
  'events',
  'news',
  'projects',
  'officers',
  'services',
  'mentors',
])

export type AdminContentDeleteKind = z.infer<typeof adminContentDeleteKindSchema>

export const adminContentPublicationSchema = z.enum(['draft', 'ready', 'published', 'archived'])
export type AdminContentPublication = z.infer<typeof adminContentPublicationSchema>

export const adminContentDeleteResultSchema = z.object({ id: z.string().min(1) })

export const adminContentRecordSchema = z.object({
  id: z.string().min(1).max(200),
  kind: adminContentKindSchema,
  title: z.string().trim().min(1).max(180),
  publication: adminContentPublicationSchema,
  order: z.number().int().min(0).max(100_000),
  updatedAt: z.string(),
  values: z.record(z.string(), z.string().max(20_000)),
})

export type AdminContentRecord = z.infer<typeof adminContentRecordSchema>

export const adminContentListSchema = z.object({
  items: z.array(adminContentRecordSchema),
})

export const adminContentSaveSchema = adminContentRecordSchema.omit({ updatedAt: true }).extend({
  id: z.string().max(200).optional(),
})

export type AdminContentSave = z.infer<typeof adminContentSaveSchema>

export const imageKitUploadAuthSchema = z.object({
  token: z.string().min(1),
  expire: z.number().int().positive(),
  signature: z.string().min(1),
  publicKey: z.string().min(1),
  urlEndpoint: z.url(),
  folder: z.string().min(1),
})

export type ImageKitUploadAuth = z.infer<typeof imageKitUploadAuthSchema>

export const imageKitUploadResultSchema = z.object({
  fileId: z.string().min(1),
  filePath: z.string().min(1),
  url: z.url(),
  name: z.string().min(1),
  fileType: z.string().optional(),
  size: z.number().int().min(0).optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  contentHash: z.string().regex(/^[a-f0-9]{64}$/).optional(),
})
export type ImageKitUploadResult = z.infer<typeof imageKitUploadResultSchema>

export const adminMediaFinalizeSchema = z.object({
  upload: imageKitUploadResultSchema,
  title: z.string().trim().min(1).max(180),
  altText: z.string().trim().max(500),
  caption: z.string().trim().max(2_000).optional().default(''),
  credit: z.string().trim().max(500),
})
