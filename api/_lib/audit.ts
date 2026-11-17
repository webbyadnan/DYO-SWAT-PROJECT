import type { AuditEventInput } from '../../shared/domain.js'
import type { Database } from './database.types.js'
import { getSupabaseServerClient } from './supabaseServer.js'

type AuditInsert = Database['public']['Tables']['audit_logs']['Insert']
type AuditInsertResult = Promise<{ error: { code: string } | null }>

export function createAuditWriter(insertAudit: (row: AuditInsert) => AuditInsertResult) {
  return async (actorId: string, event: AuditEventInput): Promise<void> => {
    const { error } = await insertAudit({
      actor_id: actorId,
      request_id: event.requestId ?? null,
      action: event.action,
      entity_type: event.entityType,
      entity_id: event.entityId ?? null,
      before_summary: event.beforeSummary ?? null,
      after_summary: event.afterSummary ?? null,
      ip_hash: null,
    })

    if (error) throw new Error(`Audit log write failed: ${error.code}`)
  }
}

export const writeAuditEvent = createAuditWriter(async (row) => {
  const supabase = getSupabaseServerClient()
  const { error } = await supabase.from('audit_logs').insert(row)
  return { error: error ? { code: error.code } : null }
})
