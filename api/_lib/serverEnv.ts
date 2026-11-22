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
  IMAGEKIT_PUBLIC_KEY: z.string().min(10),
  IMAGEKIT_URL_ENDPOINT: z.url(),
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
  return supabaseServerEnvironmentSchema.parse({
    SUPABASE_URL: process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL,
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
  })
}

export function readSupabasePublicEnvironment(): SupabasePublicEnvironment {
  return supabasePublicEnvironmentSchema.parse({
    SUPABASE_URL: process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  })
}

export function readImageKitServerEnvironment(): ImageKitServerEnvironment {
  return imageKitServerEnvironmentSchema.parse({
    IMAGEKIT_PRIVATE_KEY: process.env.IMAGEKIT_PRIVATE_KEY,
    IMAGEKIT_PUBLIC_KEY: process.env.IMAGEKIT_PUBLIC_KEY ?? process.env.VITE_IMAGEKIT_PUBLIC_KEY,
    IMAGEKIT_URL_ENDPOINT: process.env.IMAGEKIT_URL_ENDPOINT ?? process.env.VITE_IMAGEKIT_URL_ENDPOINT,
  })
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
