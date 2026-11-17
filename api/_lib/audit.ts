import type { AuditEventInput } from '../../shared/domain.js'
import { getSupabaseServerClient } from './supabaseServer.js'

export async function writeAuditEvent(actorId: string, event: AuditEventInput): Promise<void> {
  const supabase = getSupabaseServerClient()
  const { error } = await supabase.from('audit_logs').insert({
    actor_id: actorId,
    request_id: event.requestId ?? null,
    action: event.action,
    entity_type: event.entityType,
    entity_id: event.entityId ?? null,
    before_summary: event.beforeSummary ?? null,
    after_summary: event.afterSummary ?? null,
    ip_hash: null,
  })

  if (error) {
    throw new Error(`Audit log write failed: ${error.code}`)
  }
}
