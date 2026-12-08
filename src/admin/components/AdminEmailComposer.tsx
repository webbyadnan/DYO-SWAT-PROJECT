import { useEffect, useState, type FormEvent } from 'react'
import { Mail, Send } from 'lucide-react'
import { adminReplyResultSchema, type AdminReplyBody } from '../../../shared/adminApi'
import { requestAdminApi } from '../../lib/adminApiClient'
import { showToast } from '../../components/ui/toast'
import ModalDialog from '../../components/ui/ModalDialog'
import './AdminEmailComposer.css'

interface ReplyTemplate {
  id: string
  label: string
  subject: string
  message: (name: string, reference: string) => string
}

const templates: ReplyTemplate[] = [
  {
    id: 'follow-up',
    label: 'General follow-up',
    subject: 'Follow-up from DYO Swat',
    message: (name, reference) => `Dear ${name},\n\nWe are contacting you regarding reference ${reference}. Please reply to this email if you need any assistance.\n\nRegards,\nDistrict Youth Office, Swat`,
  },
  {
    id: 'information',
    label: 'More information required',
    subject: 'Additional information required',
    message: (name, reference) => `Dear ${name},\n\nWe are reviewing reference ${reference} and require some additional information. Please reply with the requested details so we can continue the review.\n\nRegards,\nDistrict Youth Office, Swat`,
  },
  {
    id: 'approved',
    label: 'Approved or selected',
    subject: 'Your submission has been approved',
    message: (name, reference) => `Dear ${name},\n\nWe are pleased to inform you that reference ${reference} has been approved. Our team will contact you with the next steps.\n\nRegards,\nDistrict Youth Office, Swat`,
  },
  {
    id: 'not-selected',
    label: 'Not selected',
    subject: 'Update regarding your submission',
    message: (name, reference) => `Dear ${name},\n\nThank you for your interest. After review, reference ${reference} was not selected for the current intake. We encourage you to consider future DYO Swat opportunities.\n\nRegards,\nDistrict Youth Office, Swat`,
  },
  {
    id: 'appointment',
    label: 'Arrange a call or appointment',
    subject: 'Arrange a follow-up with DYO Swat',
    message: (name, reference) => `Dear ${name},\n\nWe would like to arrange a follow-up regarding reference ${reference}. Please reply with a suitable day and time.\n\nRegards,\nDistrict Youth Office, Swat`,
  },
]

interface AdminEmailComposerProps {
  open: boolean
  recipientEmail: string
  recipientName: string
  referenceNumber: string
  relatedKind: AdminReplyBody['relatedKind']
  relatedId: string
  onClose: () => void
  onSent?: () => void
}

export default function AdminEmailComposer({
  open,
  recipientEmail,
  recipientName,
  referenceNumber,
  relatedKind,
  relatedId,
  onClose,
  onSent,
}: AdminEmailComposerProps) {
  const [templateId, setTemplateId] = useState(templates[0].id)
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    const template = templates[0]
    setTemplateId(template.id)
    setSubject(template.subject)
    setMessage(template.message(recipientName, referenceNumber))
    setError('')
  }, [open, recipientName, referenceNumber])

  function chooseTemplate(id: string) {
    setTemplateId(id)
    const template = templates.find(item => item.id === id)
    if (!template) return
    setSubject(template.subject)
    setMessage(template.message(recipientName, referenceNumber))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending || !subject.trim() || !message.trim()) return
    setSending(true)
    setError('')
    try {
      await requestAdminApi('/replies', adminReplyResultSchema, {
        method: 'POST',
        feedback: false,
        body: { recipientEmail, recipientName, referenceNumber, subject, message, relatedKind, relatedId },
      })
      showToast({ title: 'Email sent', message: `The reply was delivered to ${recipientEmail}.`, variant: 'success' })
      onSent?.()
      onClose()
    } catch (cause) {
      const text = cause instanceof Error ? cause.message : 'The email could not be delivered.'
      setError(text)
      showToast({ title: 'Email not sent', message: text, variant: 'error' })
    } finally {
      setSending(false)
    }
  }

  if (!open) return null

  return <ModalDialog
    open
    onClose={onClose}
    eyebrow="Direct communication"
    title={`Email ${recipientName}`}
    lead={`Reference ${referenceNumber} · ${recipientEmail}`}
    titleId="admin-email-composer-title"
    size="wide"
  >
    <form className="admin-email-composer" onSubmit={submit}>
      <label><span>Reply template</span><select value={templateId} onChange={event => chooseTemplate(event.target.value)}>{templates.map(template => <option key={template.id} value={template.id}>{template.label}</option>)}</select></label>
      <label><span>Email subject</span><input value={subject} onChange={event => setSubject(event.target.value)} maxLength={160} required /></label>
      <label className="admin-email-composer__message"><span>Message</span><textarea value={message} onChange={event => setMessage(event.target.value)} rows={10} maxLength={5000} required /></label>
      {error ? <p className="admin-email-composer__error" role="alert">{error}</p> : null}
      <div className="admin-email-composer__actions"><button className="ops-button ops-button--secondary" type="button" onClick={onClose} disabled={sending}>Cancel</button><button className="ops-button ops-button--primary" type="submit" disabled={sending || !subject.trim() || !message.trim()}>{sending ? <Mail size={16} /> : <Send size={16} />}{sending ? 'Sending…' : 'Send email'}</button></div>
    </form>
  </ModalDialog>
}
