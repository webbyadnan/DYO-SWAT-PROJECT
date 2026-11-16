import { z } from 'zod'

const serverEnvironmentSchema = z.object({
  SUPABASE_SECRET_KEY: z.string().min(20),
  IMAGEKIT_PRIVATE_KEY: z.string().min(20),
  SUPABASE_PROJECT_REF: z.string().regex(/^[a-z0-9]{20}$/),
  SUPABASE_REGION: z.string().min(3),
})

export type ServerEnvironment = z.infer<typeof serverEnvironmentSchema>

export function readServerEnvironment(): ServerEnvironment {
  return serverEnvironmentSchema.parse(process.env)
}
