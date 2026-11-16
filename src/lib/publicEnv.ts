import { z } from 'zod'

const publicEnvironmentSchema = z.object({
  VITE_SUPABASE_URL: z.url(),
  VITE_SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
  VITE_IMAGEKIT_PUBLIC_KEY: z.string().min(10),
  VITE_IMAGEKIT_URL_ENDPOINT: z.url(),
})

export type PublicEnvironment = z.infer<typeof publicEnvironmentSchema>

export function readPublicEnvironment(): PublicEnvironment {
  return publicEnvironmentSchema.parse(import.meta.env)
}
