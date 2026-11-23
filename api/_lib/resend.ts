import { z } from 'zod'

const resendResponseSchema = z.object({ id: z.string().min(1).max(256) })

export interface EmailTransportInput {
  from: string
  to: string
  replyTo?: string
  subject: string
  html: string
  text: string
  idempotencyKey: string
  tags?: Array<{ name: string; value: string }>
}

export interface EmailTransport {
  send(input: EmailTransportInput): Promise<{ providerMessageId: string }>
}

export class EmailProviderError extends Error {
  constructor(public readonly code: string) {
    super('The email provider did not accept the message.')
    this.name = 'EmailProviderError'
  }
}

function providerFailureCode(status: number): string {
  if (status === 401 || status === 403) return 'provider_authentication_failed'
  if (status === 429) return 'provider_rate_limited'
  if (status >= 500) return 'provider_unavailable'
  return 'provider_rejected_request'
}

export function createResendTransport(
  apiKey: string,
  fetchImplementation: typeof fetch = fetch,
): EmailTransport {
  return {
    async send(input) {
      let response: Response
      try {
        response = await fetchImplementation('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            authorization: `Bearer ${apiKey}`,
            'content-type': 'application/json',
            'idempotency-key': input.idempotencyKey,
          },
          signal: AbortSignal.timeout(10_000),
          body: JSON.stringify({
            from: input.from,
            to: [input.to],
            reply_to: input.replyTo,
            subject: input.subject,
            html: input.html,
            text: input.text,
            tags: input.tags,
          }),
        })
      } catch {
        throw new EmailProviderError('provider_unreachable')
      }

      if (!response.ok) throw new EmailProviderError(providerFailureCode(response.status))

      const parsed = resendResponseSchema.safeParse(await response.json().catch(() => null))
      if (!parsed.success) throw new EmailProviderError('provider_invalid_response')
      return { providerMessageId: parsed.data.id }
    },
  }
}
