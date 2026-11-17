import { z } from 'zod'

const supabaseServerEnvironmentSchema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_SECRET_KEY: z.string().min(20),
})

const supabasePublicEnvironmentSchema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
})

const imageKitServerEnvironmentSchema = z.object({
  IMAGEKIT_PRIVATE_KEY: z.string().min(20),
})

const migrationEnvironmentSchema = z.object({
  SUPABASE_PROJECT_REF: z.string().regex(/^[a-z0-9]{20}$/),
  SUPABASE_DB_URL: z.url().refine((url) => url.startsWith('postgresql:'), 'Expected a PostgreSQL connection URL'),
})

const serverFeatureEnvironmentSchema = z.object({
  PUBLIC_SUBMISSIONS_ENABLED: z.enum(['true', 'false']).default('false'),
  PUBLIC_CONTENT_ENABLED: z.enum(['true', 'false']).default('false'),
})

export type SupabaseServerEnvironment = z.infer<typeof supabaseServerEnvironmentSchema>
export type SupabasePublicEnvironment = z.infer<typeof supabasePublicEnvironmentSchema>
export type ImageKitServerEnvironment = z.infer<typeof imageKitServerEnvironmentSchema>
export type MigrationEnvironment = z.infer<typeof migrationEnvironmentSchema>

export function readSupabaseServerEnvironment(): SupabaseServerEnvironment {
  return supabaseServerEnvironmentSchema.parse(process.env)
}

export function readSupabasePublicEnvironment(): SupabasePublicEnvironment {
  return supabasePublicEnvironmentSchema.parse(process.env)
}

export function readImageKitServerEnvironment(): ImageKitServerEnvironment {
  return imageKitServerEnvironmentSchema.parse(process.env)
}

export function readMigrationEnvironment(): MigrationEnvironment {
  return migrationEnvironmentSchema.parse(process.env)
}

export function arePublicSubmissionsEnabled(): boolean {
  return serverFeatureEnvironmentSchema.parse(process.env).PUBLIC_SUBMISSIONS_ENABLED === 'true'
}

export function isPublicContentEnabled(): boolean {
  return serverFeatureEnvironmentSchema.parse(process.env).PUBLIC_CONTENT_ENABLED === 'true'
}
