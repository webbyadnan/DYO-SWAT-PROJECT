export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

type AdminProfileRow = {
  user_id: string
  role: 'admin'
  display_name: string
  is_active: boolean
  invited_by: string | null
  created_at: string
  updated_at: string
}

type AuditLogRow = {
  id: number
  actor_id: string | null
  request_id: string | null
  action: string
  entity_type: string
  entity_id: string | null
  before_summary: Json | null
  after_summary: Json | null
  ip_hash: string | null
  created_at: string
}

export type Database = {
  public: {
    Tables: {
      admin_profiles: {
        Row: AdminProfileRow
        Insert: Omit<AdminProfileRow, 'created_at' | 'updated_at'> & { created_at?: string; updated_at?: string }
        Update: Partial<Omit<AdminProfileRow, 'user_id' | 'created_at'>>
        Relationships: []
      }
      audit_logs: {
        Row: AuditLogRow
        Insert: Omit<AuditLogRow, 'id' | 'created_at'> & { id?: number; created_at?: string }
        Update: Partial<Omit<AuditLogRow, 'id' | 'created_at'>>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      is_active_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
    }
    Enums: { admin_role: 'admin' }
    CompositeTypes: Record<string, never>
  }
}
