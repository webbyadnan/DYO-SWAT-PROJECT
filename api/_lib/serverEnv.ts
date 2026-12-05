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
  EMAIL_ENABLED: z.enum(['true', 'false']).default('false'),
})

const emailAddressSchema = z.string().trim().email().max(254)
const emailSenderSchema = z.string().trim().min(3).max(320).refine((value) => {
  const friendlyAddress = value.match(/<([^<>]+)>$/)?.[1]
  return emailAddressSchema.safeParse(friendlyAddress ?? value).success
}, 'Expected an email address or friendly sender in the form Name <email@example.com>')

const emailEnvironmentSchema = z.object({
  RESEND_API_KEY: z.string().min(20),
  EMAIL_FROM: emailSenderSchema,
  EMAIL_REPLY_TO: emailAddressSchema.optional(),
  EMAIL_LOGO_URL: z.url().optional(),
  APP_URL: z.url(),
})

const rateLimitEnvironmentSchema = z.object({
  PUBLIC_RATE_LIMIT_SECRET: z.string().min(32),
})

const adminRecoveryEnvironmentSchema = z.object({
  ADMIN_RECOVERY_EMAIL: emailAddressSchema.optional(),
  PUBLIC_RATE_LIMIT_SECRET: z.string().min(32),
})

export type SupabaseServerEnvironment = z.infer<typeof supabaseServerEnvironmentSchema>
export type SupabasePublicEnvironment = z.infer<typeof supabasePublicEnvironmentSchema>
export type ImageKitServerEnvironment = z.infer<typeof imageKitServerEnvironmentSchema>
export type MigrationEnvironment = z.infer<typeof migrationEnvironmentSchema>
export type EmailEnvironment = z.infer<typeof emailEnvironmentSchema>
export type RateLimitEnvironment = z.infer<typeof rateLimitEnvironmentSchema>
export type AdminRecoveryEnvironment = z.infer<typeof adminRecoveryEnvironmentSchema>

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

export function isEmailEnabled(): boolean {
  return serverFeatureEnvironmentSchema.parse(process.env).EMAIL_ENABLED === 'true'
}

export function readEmailEnvironment(): EmailEnvironment {
  return emailEnvironmentSchema.parse({
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
    EMAIL_REPLY_TO: process.env.EMAIL_REPLY_TO || undefined,
    EMAIL_LOGO_URL: process.env.EMAIL_LOGO_URL || undefined,
    APP_URL: process.env.APP_URL,
  })
}

export function readRateLimitEnvironment(): RateLimitEnvironment {
  return rateLimitEnvironmentSchema.parse(process.env)
}

export function readAdminRecoveryEnvironment(): AdminRecoveryEnvironment {
  return adminRecoveryEnvironmentSchema.parse({
    ADMIN_RECOVERY_EMAIL: process.env.ADMIN_RECOVERY_EMAIL,
    PUBLIC_RATE_LIMIT_SECRET: process.env.PUBLIC_RATE_LIMIT_SECRET,
  })
}
