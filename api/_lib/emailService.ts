import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types.js'
import {
  renderTransactionalEmail,
  type EmailTemplateRequest,
} from './emailTemplates.js'
import { EmailProviderError, createResendTransport, type EmailTransport } from './resend.js'
import { getSupabaseServerClient } from './supabaseServer.js'
import { isEmailEnabled, readEmailEnvironment } from './serverEnv.js'

export type EmailDeliveryResult =
  | { status: 'skipped'; reason: 'disabled' | 'missing_recipient' }
  | { status: 'sent'; providerMessageId: string }
  | { status: 'failed'; code: string }

export interface TransactionalEmailInput {
  to?: string
  idempotencyKey: string
  template: EmailTemplateRequest
}

export interface EmailDeliveryStore {
  queue(templateKey: string, recipientMasked: string, recipientAddress: string, idempotencyKey: string): Promise<string>
  markSent(deliveryId: string, providerMessageId: string): Promise<void>
  markFailed(deliveryId: string, code: string): Promise<void>
}

export interface TransactionalEmailService {
  send(input: TransactionalEmailInput): Promise<EmailDeliveryResult>
}

export async function sendEmailWithoutFailingRequest(
  service: TransactionalEmailService,
  input: TransactionalEmailInput,
): Promise<EmailDeliveryResult> {
  try {
    return await service.send(input)
  } catch {
    return { status: 'failed', code: 'email_service_unavailable' }
  }
}

function maskEmail(value: string): string {
  const [local = '', domain = ''] = value.trim().toLowerCase().split('@')
  if (!local || !domain) return 'invalid-email'
  const visible = local.slice(0, Math.min(2, local.length))
  return `${visible}${'*'.repeat(Math.max(3, local.length - visible.length))}@${domain}`
}

function safeFailureCode(error: unknown): string {
  return error instanceof EmailProviderError ? error.code : 'delivery_failed'
}

export function createSupabaseEmailDeliveryStore(
  client: SupabaseClient<Database> = getSupabaseServerClient(),
): EmailDeliveryStore {
  return {
    async queue(templateKey, recipientMasked, recipientAddress, idempotencyKey) {
      const { data: template } = await client
        .from('notification_templates')
        .select('id')
        .eq('key', templateKey)
        .eq('channel', 'email')
        .eq('is_active', true)
        .maybeSingle()
      const { data, error } = await client.from('notification_deliveries').insert({
        template_id: template?.id ?? null,
        channel: 'email',
        recipient_masked: recipientMasked,
        recipient_address: recipientAddress,
        provider_message_id: null,
        status: 'sending',
        failure_code: null,
        failure_message: null,
        idempotency_key: idempotencyKey,
        attempts: 1,
        sent_at: null,
      }).select('id').single()
      if (error) throw new Error('Unable to queue email delivery.')
      return data.id
    },
    async markSent(deliveryId, providerMessageId) {
      const { error } = await client.from('notification_deliveries').update({
        status: 'sent',
        provider_message_id: providerMessageId,
        failure_code: null,
        failure_message: null,
        sent_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }).eq('id', deliveryId)
      if (error) throw new Error('Unable to update email delivery.')
    },
    async markFailed(deliveryId, code) {
      const { error } = await client.from('notification_deliveries').update({
        status: 'failed',
        failure_code: code,
        failure_message: 'The email provider did not accept this delivery.',
        updated_at: new Date().toISOString(),
      }).eq('id', deliveryId)
      if (error) throw new Error('Unable to update email delivery.')
    },
  }
}

interface EmailServiceOptions {
  enabled: boolean
  from: string
  replyTo?: string
  appUrl: string
  logoUrl?: string
  transport: EmailTransport
  store: EmailDeliveryStore
}

export function createTransactionalEmailService(options: EmailServiceOptions): TransactionalEmailService {
  return {
    async send(input) {
      if (!options.enabled) return { status: 'skipped', reason: 'disabled' }
      const recipient = input.to?.trim()
      if (!recipient) return { status: 'skipped', reason: 'missing_recipient' }

      let deliveryId: string
      try {
        deliveryId = await options.store.queue(
          input.template.kind,
          maskEmail(recipient),
          recipient,
          input.idempotencyKey,
        )
      } catch {
        return { status: 'failed', code: 'delivery_log_unavailable' }
      }

      const rendered = renderTransactionalEmail(input.template, {
        appUrl: options.appUrl,
        replyTo: options.replyTo,
        logoUrl: options.logoUrl,
      })
      let providerMessageId: string
      try {
        const delivered = await options.transport.send({
          from: options.from,
          to: recipient,
          replyTo: options.replyTo,
          subject: rendered.subject,
          html: rendered.html,
          text: rendered.text,
          idempotencyKey: input.idempotencyKey,
          tags: [
            { name: 'template', value: rendered.templateKey },
            { name: 'reference', value: input.template.referenceNumber.replace(/[^A-Za-z0-9_-]/g, '') },
          ],
        })
        providerMessageId = delivered.providerMessageId
      } catch (error) {
        const code = safeFailureCode(error)
        await options.store.markFailed(deliveryId, code).catch(() => undefined)
        return { status: 'failed', code }
      }

      try {
        await options.store.markSent(deliveryId, providerMessageId)
      } catch {
        return { status: 'failed', code: 'delivery_log_update_failed' }
      }
      return { status: 'sent', providerMessageId }
    },
  }
}

let emailService: TransactionalEmailService | undefined

export function getTransactionalEmailService(): TransactionalEmailService {
  if (emailService) return emailService
  if (!isEmailEnabled()) {
    emailService = createTransactionalEmailService({
      enabled: false,
      from: 'disabled@example.invalid',
      appUrl: 'http://localhost',
      transport: { async send() { throw new Error('Email is disabled.') } },
      store: {
        async queue() { throw new Error('Email is disabled.') },
        async markSent() { throw new Error('Email is disabled.') },
        async markFailed() { throw new Error('Email is disabled.') },
      },
    })
    return emailService
  }

  const environment = readEmailEnvironment()
  emailService = createTransactionalEmailService({
    enabled: true,
    from: environment.EMAIL_FROM,
    replyTo: environment.EMAIL_REPLY_TO,
    appUrl: environment.APP_URL,
    logoUrl: environment.EMAIL_LOGO_URL,
    transport: createResendTransport(environment.RESEND_API_KEY),
    store: createSupabaseEmailDeliveryStore(),
  })
  return emailService
}
