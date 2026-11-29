# Transactional email and Resend setup

The application has one server-only email service and one reusable DYO Swat layout. Public submissions can send confirmation emails without putting the Resend API key in React or changing a successful form response when email delivery fails.

## What is implemented

- HTML and plain-text messages from the same typed template request.
- A shared DYO Swat logo/header, content area, reference panel, action button and support footer.
- Escaping for all applicant-controlled values before they enter HTML.
- A unique Resend idempotency key for each submission reference.
- Masked recipient addresses, safe failure codes and Resend message IDs in `notification_deliveries`.
- Default-off delivery through `EMAIL_ENABLED=false`.

Template keys:

| Key | Current use |
| --- | --- |
| `application_received` | Opportunity application receipt |
| `youth_registration_received` | Youth Talent Registry receipt |
| `volunteer_registration_received` | Volunteer registration receipt |
| `appointment_received` | Mentor/guidance appointment receipt |
| `contact_message_received` | Contact, complaint or suggestion receipt |
| `application_status_updated` | Ready for a later admin status-change trigger |

The source files are `api/_lib/emailTemplates.ts`, `api/_lib/resend.ts` and `api/_lib/emailService.ts`.

## Resend domain setup

Current status: `youthaffairsswat.com` and all required DKIM, sending and MX records were confirmed as verified through the Resend API on 23 November 2026. A controlled application-receipt delivery through the real submission flow passed on the same date, including its masked database delivery record.

1. Add the purchased domain in the Resend Domains dashboard. Prefer a purpose-specific subdomain such as `mail.your-domain.tld` for transactional email.
2. Add every DNS record exactly as Resend provides it. DNS values are provider-specific; do not copy example values from this repository.
3. Wait until Resend reports the domain as verified.
4. Create a sending-only API key for this application.
5. Choose a sender on the verified domain, for example `DYO Swat <notifications@mail.your-domain.tld>`.
6. Keep important transactional mail separate from future newsletter/marketing mail so their sending reputations can be managed independently.

Official references: [Resend verified domains](https://resend.com/docs/dashboard/domains/introduction), [send email API](https://resend.com/docs/api-reference/emails/send-email), and [idempotency keys](https://resend.com/docs/dashboard/emails/idempotency-keys).

## Vercel environment

Add these values to Preview first, then Production after the controlled test succeeds:

```text
APP_URL=https://youthaffairsswat.com
EMAIL_ENABLED=false
RESEND_API_KEY=re_...
EMAIL_FROM=DYO Swat <notifications@youthaffairsswat.com>
EMAIL_REPLY_TO=your-monitored-office-inbox@example.org
EMAIL_LOGO_URL=https://ik.imagekit.io/your-account/email/dyo-swat-logo.png
```

Rules:

- Never prefix the Resend API key with `VITE_`.
- `APP_URL` must be the canonical HTTPS website origin.
- `EMAIL_FROM` must use the domain or subdomain verified in Resend.
- `EMAIL_REPLY_TO` is optional, but recommended so a real DYO mailbox receives replies.
- `EMAIL_LOGO_URL` is optional and should point to a stable public HTTPS logo asset; otherwise the canonical website logo URL is used.
- Keep `EMAIL_ENABLED=false` until the database migrations exist because deliveries are recorded before sending.

## Controlled activation checklist

1. Apply and verify the Supabase migrations, including `notification_deliveries`.
2. Confirm the Resend domain is verified and the API key has sending access only.
3. Deploy Preview with the final values but `EMAIL_ENABLED=false`.
4. Set `EMAIL_ENABLED=true` in Preview and submit one form using an authorized test inbox.
5. Confirm the form still returns its reference, the email arrives, and the matching delivery row contains a provider message ID and masked recipient.
6. Test one provider failure with a non-production key or controlled invalid sender and confirm the saved submission remains successful while the delivery is marked failed.
7. Enable Production only after the Preview check passes.

## Supabase Auth email is separate

Password recovery and administrator invitations are sent by Supabase Auth, not by the public-submission email service. Configure Resend as custom SMTP in the Supabase dashboard separately, then test administrator recovery after the first active administrator exists. Do not place SMTP credentials or the Resend API key in browser variables.

## Later delivery observability

The service records Resend's initial message ID and accepted/failed state. A later task should add a signed webhook endpoint for delivered, delayed, bounced, complained and suppressed events, then map those events to the existing delivery record. Do not accept unsigned webhook payloads.
