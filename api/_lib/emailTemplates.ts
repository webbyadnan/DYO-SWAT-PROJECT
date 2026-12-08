export type EmailTemplateKey =
  | 'application_received'
  | 'youth_registration_received'
  | 'volunteer_registration_received'
  | 'appointment_received'
  | 'contact_message_received'
  | 'application_status_updated'
  | 'admin_reply'
  | 'staff_password_reset'

export interface EmailTemplateRequest {
  kind: EmailTemplateKey
  recipientName: string
  referenceNumber: string
  submittedAt?: string
  statusLabel?: string
  message?: string
  subject?: string
  actionPath?: string
}

export interface EmailBrandOptions {
  appUrl: string
  replyTo?: string
  logoUrl?: string
}

export interface RenderedEmail {
  templateKey: EmailTemplateKey
  subject: string
  html: string
  text: string
}

interface TemplateCopy {
  subject: string
  title: string
  intro: string
  nextStep: string
  actionLabel: string
  actionPath: string
}

const copies: Record<EmailTemplateKey, TemplateCopy> = {
  application_received: {
    subject: 'We received your application',
    title: 'Application received',
    intro: 'Thank you for applying through the District Youth Office, Swat.',
    nextStep: 'Our team will review your application. Keep your reference number safe for status checks.',
    actionLabel: 'Check application status',
    actionPath: '/application-status',
  },
  youth_registration_received: {
    subject: 'Youth profile registration received',
    title: 'Registration received',
    intro: 'Thank you for joining the Youth Talent Registry for Swat.',
    nextStep: 'Your profile is private by default. DYO staff will review it before any approved public profile is considered.',
    actionLabel: 'Explore Youth of Swat',
    actionPath: '/youth-profiles',
  },
  volunteer_registration_received: {
    subject: 'Volunteer registration received',
    title: 'Thank you for volunteering',
    intro: 'The District Youth Office, Swat has received your volunteer registration.',
    nextStep: 'Our team will contact you when a suitable activity or community opportunity becomes available.',
    actionLabel: 'Explore opportunities',
    actionPath: '/opportunities',
  },
  appointment_received: {
    subject: 'Appointment request received',
    title: 'Request received',
    intro: 'The District Youth Office, Swat has received your appointment or guidance request.',
    nextStep: 'A team member will review your preferred time and contact details before confirming the appointment.',
    actionLabel: 'View youth services',
    actionPath: '/services',
  },
  contact_message_received: {
    subject: 'Your message has been received',
    title: 'Message received',
    intro: 'Thank you for contacting the District Youth Office, Swat.',
    nextStep: 'Our team will review your message and respond through the contact details you provided when a response is required.',
    actionLabel: 'Visit DYO Swat',
    actionPath: '/',
  },
  application_status_updated: {
    subject: 'Your application status was updated',
    title: 'Application update',
    intro: 'There is a new update for your District Youth Office, Swat application.',
    nextStep: 'Use your reference number and phone number to view the latest public status.',
    actionLabel: 'Check application status',
    actionPath: '/application-status',
  },
  admin_reply: {
    subject: 'A message from DYO Swat',
    title: 'Message from DYO Swat',
    intro: 'The District Youth Office, Swat has sent you a message regarding your submission or service request.',
    nextStep: 'Please review the message below. You may reply to this email if further information is required.',
    actionLabel: 'Visit DYO Swat',
    actionPath: '/',
  },
  staff_password_reset: {
    subject: 'Reset your DYO Service Desk password',
    title: 'Password reset link',
    intro: 'An administrator sent you a one-time link to reset your DYO Service Desk password.',
    nextStep: 'This link expires in 30 minutes and can only be used once. If you did not expect it, contact your administrator.',
    actionLabel: 'Reset password',
    actionPath: '/admin-password-reset',
  },
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
  })[character] ?? character)
}

function normalizeBaseUrl(value: string): string {
  const url = new URL(value)
  url.pathname = url.pathname.replace(/\/$/, '')
  url.search = ''
  url.hash = ''
  return url.toString().replace(/\/$/, '')
}

function formatDate(value?: string): string | undefined {
  if (!value) return undefined
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return undefined
  return new Intl.DateTimeFormat('en-PK', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Karachi',
  }).format(date)
}

export function renderTransactionalEmail(
  request: EmailTemplateRequest,
  brand: EmailBrandOptions,
): RenderedEmail {
  const copy = copies[request.kind]
  const referenceNumber = request.referenceNumber.trim()
  const recipientName = request.recipientName.trim() || 'there'
  const statusDetail = request.kind === 'application_status_updated' && request.statusLabel
    ? `New status: ${request.statusLabel}`
    : undefined
  const submittedAt = formatDate(request.submittedAt)
  const resolvedPath = request.actionPath?.startsWith('/') ? request.actionPath : copy.actionPath
  const actionUrl = `${normalizeBaseUrl(brand.appUrl)}${resolvedPath}`
  const logoUrl = brand.logoUrl?.trim() || `${normalizeBaseUrl(brand.appUrl)}/assets/images/dyo-swat-logo.png`
  const details = [
    ['Reference number', referenceNumber],
    ...(statusDetail ? [['Status', request.statusLabel ?? '']] : []),
    ...(submittedAt ? [['Received', submittedAt]] : []),
  ]
  const detailRows = details.map(([label, value]) => `
    <tr>
      <td style="padding:7px 12px;color:#6b4c77;font-size:13px;vertical-align:top;">${escapeHtml(label)}</td>
      <td style="padding:7px 12px;color:#25152d;font-size:14px;font-weight:700;text-align:right;vertical-align:top;">${escapeHtml(value)}</td>
    </tr>`).join('')
  const safeMessage = request.message?.trim()
  const supportLine = brand.replyTo
    ? `Questions? Reply to this email or contact ${brand.replyTo}.`
    : 'Questions? Reply to this email and the DYO Swat team will assist you.'
  const requestedSubject = request.kind === 'admin_reply' ? request.subject?.trim() : undefined
  const subject = `${requestedSubject || copy.subject} · ${referenceNumber}`

  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;background:#f8f3f5;color:#25152d;font-family:Arial,'Helvetica Neue',sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(copy.intro)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8f3f5;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#ffffff;border:1px solid #eadde8;border-radius:18px;overflow:hidden;box-shadow:0 12px 36px rgba(66,26,73,.08);">
        <tr><td style="height:7px;background:linear-gradient(90deg,#f59e0b 0 32%,#8b2f78 32% 68%,#0f9ea8 68% 100%);"></td></tr>
        <tr><td style="padding:26px 32px 18px;">
          <img src="${escapeHtml(logoUrl)}" width="62" height="62" alt="DYO Swat" style="display:block;width:62px;height:62px;object-fit:contain;margin:0 0 14px;border:0;outline:none;text-decoration:none;" />
          <p style="margin:0 0 6px;color:#8b2f78;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;">District Youth Office · Swat</p>
          <h1 style="margin:0;color:#35163f;font-size:28px;line-height:1.2;">${escapeHtml(copy.title)}</h1>
        </td></tr>
        <tr><td style="padding:0 32px 30px;">
          <p style="margin:0 0 16px;font-size:16px;line-height:1.65;">Hello ${escapeHtml(recipientName)},</p>
          <p style="margin:0 0 14px;font-size:16px;line-height:1.65;">${escapeHtml(copy.intro)}</p>
          <p style="margin:0 0 20px;font-size:16px;line-height:1.65;">${escapeHtml(copy.nextStep)}</p>
          ${safeMessage ? `<div style="margin:0 0 20px;padding:14px 16px;background:#fbf7ed;border-left:4px solid #f59e0b;border-radius:8px;color:#49304f;font-size:15px;line-height:1.55;">${escapeHtml(safeMessage)}</div>` : ''}
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 22px;background:#fbf7fc;border:1px solid #eadde8;border-radius:12px;">${detailRows}</table>
          <a href="${escapeHtml(actionUrl)}" style="display:inline-block;background:#7b276c;color:#ffffff;text-decoration:none;font-size:15px;font-weight:700;padding:13px 20px;border-radius:10px;">${escapeHtml(copy.actionLabel)}</a>
        </td></tr>
        <tr><td style="padding:20px 32px;background:#35163f;color:#f9edf5;font-size:13px;line-height:1.55;">
          <p style="margin:0 0 6px;font-weight:700;">${escapeHtml(supportLine)}</p>
          <p style="margin:0;color:#dcc7d8;">This is a transactional message about a request submitted to DYO Swat.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`

  const text = [
    'DISTRICT YOUTH OFFICE · SWAT',
    copy.title,
    '',
    `Hello ${recipientName},`,
    copy.intro,
    copy.nextStep,
    ...(safeMessage ? ['', safeMessage] : []),
    '',
    `Reference number: ${referenceNumber}`,
    ...(statusDetail ? [statusDetail] : []),
    ...(submittedAt ? [`Received: ${submittedAt}`] : []),
    '',
    `${copy.actionLabel}: ${actionUrl}`,
    '',
    supportLine,
  ].join('\n')

  return { templateKey: request.kind, subject, html, text }
}
