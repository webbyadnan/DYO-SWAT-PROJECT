/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
  readonly VITE_IMAGEKIT_PUBLIC_KEY?: string
  readonly VITE_IMAGEKIT_URL_ENDPOINT?: string
  readonly VITE_ENABLE_ADMIN_DESIGN_PREVIEW?: string
  readonly VITE_ADMIN_BASE_PATH?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
