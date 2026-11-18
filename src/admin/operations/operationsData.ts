import type {
  AuditLogEntry,
  ContactMessageRecord,
  FacilityRequestRecord,
  FeedbackRecord,
  InternalNote,
  MentorAppointmentRecord,
  NotificationRecord,
  OperationHistoryEntry,
  OperationRecordBase,
  OperationStatus,
  PartnershipRecord,
  StatusHistoryLogEntry,
} from './operationsTypes'
import { UNASSIGNED } from './operationsTypes'

let historySequence = 0
let noteSequence = 0
let attemptSequence = 0

function history(status: OperationStatus, label: string, at: string, note?: string): OperationHistoryEntry {
  historySequence += 1

  return {
    id: `ops-history-demo-${historySequence}`,
    status,
    label,
    actor: 'Demo administrator',
    at,
    ...(note ? { note } : {}),
  }
}

function note(body: string, createdAt: string): InternalNote {
  noteSequence += 1

  return {
    id: `ops-note-demo-${noteSequence}`,
    author: 'Demo administrator',
    body,
    createdAt,
  }
}

interface BaseInput {
  reference: string
  subject: string
  requesterName: string
  requesterInitials: string
  phoneMasked: string
  emailMasked: string
  location: string
  submittedAt: string
  assignedTo?: string
  status: OperationStatus
  responseStatus: OperationRecordBase['responseStatus']
  priority?: OperationRecordBase['priority']
  channel?: OperationRecordBase['channel']
  notes?: InternalNote[]
  history: OperationHistoryEntry[]
}

function base(input: BaseInput): OperationRecordBase {
  return {
    id: input.reference,
    reference: input.reference,
    kind: 'contact-message',
    subject: input.subject,
    requesterName: input.requesterName,
    requesterInitials: input.requesterInitials,
    phoneMasked: input.phoneMasked,
    emailMasked: input.emailMasked,
    location: input.location,
    submittedAt: input.submittedAt,
    assignedTo: input.assignedTo ?? UNASSIGNED,
    status: input.status,
    responseStatus: input.responseStatus,
    priority: input.priority ?? 'normal',
    channel: input.channel ?? 'web',
    notes: input.notes ?? [],
    history: input.history,
  }
}

const mentorAppointments: MentorAppointmentRecord[] = [
  {
    ...base({
      reference: 'MEN-26-0214',
      subject: 'Career guidance appointment',
      requesterName: 'Demo youth A',
      requesterInitials: 'DY',
      phoneMasked: '0300 ••• ••14',
      emailMasked: 'd***.y@example.test',
      location: 'Mingora',
      submittedAt: '2026-11-17T08:40:00+05:00',
      status: 'received',
      responseStatus: 'not_started',
      history: [history('received', 'Received', '2026-11-17T08:40:00+05:00')],
    }),
    kind: 'mentor-appointment',
    mentorName: 'Demo mentor 1',
    appointmentAt: '2026-11-21T11:00:00+05:00',
    durationLabel: '30 minutes',
    mode: 'online',
    purpose: 'Discuss study options and shortlist local internship opportunities.',
  },
  {
    ...base({
      reference: 'MEN-26-0209',
      subject: 'CV review session',
      requesterName: 'Demo youth B',
      requesterInitials: 'DB',
      phoneMasked: '0301 ••• ••09',
      emailMasked: 'd***.b@example.test',
      location: 'Swat',
      submittedAt: '2026-11-16T13:15:00+05:00',
      assignedTo: 'Demo reviewer 1',
      status: 'in_progress',
      responseStatus: 'drafting',
      priority: 'high',
      notes: [note('Requested an evening slot; mentor has been asked to confirm availability.', '2026-11-16T15:02:00+05:00')],
      history: [
        history('received', 'Received', '2026-11-16T13:15:00+05:00'),
        history('assigned', 'Assigned to Demo reviewer 1', '2026-11-16T14:20:00+05:00'),
        history('in_progress', 'In progress', '2026-11-16T15:00:00+05:00'),
      ],
    }),
    kind: 'mentor-appointment',
    mentorName: 'Demo mentor 2',
    appointmentAt: '2026-11-23T16:30:00+05:00',
    durationLabel: '45 minutes',
    mode: 'in_person',
    purpose: 'Review a draft CV for an internship application.',
  },
  {
    ...base({
      reference: 'MEN-26-0198',
      subject: 'Study planning session',
      requesterName: 'Demo youth C',
      requesterInitials: 'DC',
      phoneMasked: '0302 ••• ••98',
      emailMasked: 'd***.c@example.test',
      location: 'Kalam',
      submittedAt: '2026-11-12T09:05:00+05:00',
      assignedTo: 'Demo reviewer 2',
      status: 'resolved',
      responseStatus: 'sent',
      history: [
        history('received', 'Received', '2026-11-12T09:05:00+05:00'),
        history('responded', 'Responded', '2026-11-13T10:10:00+05:00'),
        history('resolved', 'Resolved', '2026-11-14T11:30:00+05:00'),
      ],
    }),
    kind: 'mentor-appointment',
    mentorName: 'Demo mentor 1',
    appointmentAt: '2026-11-15T10:00:00+05:00',
    durationLabel: '30 minutes',
    mode: 'online',
    purpose: 'Plan a weekly study schedule before the end-of-term exams.',
  },
]

const facilityRequests: FacilityRequestRecord[] = [
  {
    ...base({
      reference: 'FAC-26-0077',
      subject: 'Hall booking for youth dialogue',
      requesterName: 'Demo organisation A',
      requesterInitials: 'DO',
      phoneMasked: '0300 ••• ••77',
      emailMasked: 'demo.org.a@example.test',
      location: 'Mingora',
      submittedAt: '2026-11-17T07:25:00+05:00',
      status: 'under_review',
      responseStatus: 'not_started',
      priority: 'high',
      history: [
        history('received', 'Received', '2026-11-17T07:25:00+05:00'),
        history('under_review', 'Under review', '2026-11-17T08:10:00+05:00'),
      ],
    }),
    kind: 'facility-request',
    facilityName: 'Jawan Markaz Mingora',
    facilityType: 'Community centre',
    requestType: 'Hall booking',
    preferredAt: '2026-11-24T14:00:00+05:00',
    expectedAttendees: 85,
    purpose: 'District youth dialogue with mentorship stalls and a short opening session.',
  },
  {
    ...base({
      reference: 'FAC-26-0071',
      subject: 'Computer lab access',
      requesterName: 'Demo instructor A',
      requesterInitials: 'DI',
      phoneMasked: '0303 ••• ••71',
      emailMasked: 'demo.instructor@example.test',
      location: 'Swat',
      submittedAt: '2026-11-15T11:45:00+05:00',
      assignedTo: 'Demo facilities officer',
      status: 'assigned',
      responseStatus: 'drafting',
      notes: [note('Confirm equipment inventory before approving the session.', '2026-11-15T12:30:00+05:00')],
      history: [
        history('received', 'Received', '2026-11-15T11:45:00+05:00'),
        history('assigned', 'Assigned to Demo facilities officer', '2026-11-15T12:20:00+05:00'),
      ],
    }),
    kind: 'facility-request',
    facilityName: 'Jawan Markaz Swat',
    facilityType: 'Training centre',
    requestType: 'Equipment access',
    preferredAt: '2026-11-28T09:30:00+05:00',
    expectedAttendees: 24,
    purpose: 'Hands-on digital skills class for a registered youth cohort.',
  },
  {
    ...base({
      reference: 'FAC-26-0064',
      subject: 'Sports ground maintenance',
      requesterName: 'Demo volunteer group',
      requesterInitials: 'DV',
      phoneMasked: '0304 ••• ••64',
      emailMasked: 'demo.group@example.test',
      location: 'Kalam',
      submittedAt: '2026-11-08T10:20:00+05:00',
      assignedTo: 'Demo facilities officer',
      status: 'archived',
      responseStatus: 'sent',
      history: [
        history('received', 'Received', '2026-11-08T10:20:00+05:00'),
        history('resolved', 'Resolved', '2026-11-10T12:00:00+05:00'),
        history('archived', 'Archived', '2026-11-13T09:15:00+05:00'),
      ],
    }),
    kind: 'facility-request',
    facilityName: 'Jawan Markaz Kalam',
    facilityType: 'Sports facility',
    requestType: 'Maintenance',
    preferredAt: '2026-11-11T08:00:00+05:00',
    expectedAttendees: 40,
    purpose: 'Replace worn goal-post nets before the inter-centre tournament.',
  },
]

const contactMessages: ContactMessageRecord[] = [
  {
    ...base({
      reference: 'CON-26-0412',
      subject: 'Question about an application status',
      requesterName: 'Demo applicant D',
      requesterInitials: 'DA',
      phoneMasked: '0305 ••• ••12',
      emailMasked: 'd***.a@example.test',
      location: 'Mingora',
      submittedAt: '2026-11-17T06:55:00+05:00',
      status: 'received',
      responseStatus: 'not_started',
      channel: 'web',
      history: [history('received', 'Received', '2026-11-17T06:55:00+05:00')],
    }),
    kind: 'contact-message',
    topic: 'Applications',
    message: 'I submitted an application last week and would like to know whether any document is missing.',
  },
  {
    ...base({
      reference: 'CON-26-0405',
      subject: 'Office timings enquiry',
      requesterName: 'Demo parent A',
      requesterInitials: 'DP',
      phoneMasked: '0306 ••• ••05',
      emailMasked: 'demo.parent@example.test',
      location: 'Swat',
      submittedAt: '2026-11-14T12:10:00+05:00',
      assignedTo: 'Demo reception officer',
      status: 'responded',
      responseStatus: 'sent',
      channel: 'phone',
      history: [
        history('received', 'Received', '2026-11-14T12:10:00+05:00'),
        history('responded', 'Responded', '2026-11-14T14:35:00+05:00'),
      ],
    }),
    kind: 'contact-message',
    topic: 'Office information',
    message: 'Could you confirm the public counter opening hours during the winter season?',
  },
  {
    ...base({
      reference: 'CON-26-0399',
      subject: 'Website accessibility feedback',
      requesterName: 'Demo community member',
      requesterInitials: 'DC',
      phoneMasked: '0307 ••• ••99',
      emailMasked: 'demo.member@example.test',
      location: 'Kalam',
      submittedAt: '2026-11-11T16:20:00+05:00',
      status: 'information_requested',
      responseStatus: 'drafting',
      history: [
        history('received', 'Received', '2026-11-11T16:20:00+05:00'),
        history('information_requested', 'Information requested', '2026-11-12T09:40:00+05:00', 'Asked which page and device were affected.'),
      ],
    }),
    kind: 'contact-message',
    topic: 'Website',
    message: 'One of the program pages was difficult to read on a small phone screen.',
  },
]

const feedback: FeedbackRecord[] = [
  {
    ...base({
      reference: 'FDB-26-0138',
      subject: 'Delay in event registration confirmation',
      requesterName: 'Demo participant A',
      requesterInitials: 'DP',
      phoneMasked: '0308 ••• ••38',
      emailMasked: 'demo.participant@example.test',
      location: 'Mingora',
      submittedAt: '2026-11-16T17:05:00+05:00',
      assignedTo: 'Demo events officer',
      status: 'in_progress',
      responseStatus: 'drafting',
      priority: 'urgent',
      notes: [note('Checked registration queue; confirmation email was delayed by provider limits.', '2026-11-17T08:30:00+05:00')],
      history: [
        history('received', 'Received', '2026-11-16T17:05:00+05:00'),
        history('assigned', 'Assigned to Demo events officer', '2026-11-17T08:00:00+05:00'),
        history('in_progress', 'In progress', '2026-11-17T08:35:00+05:00'),
      ],
    }),
    kind: 'feedback',
    feedbackType: 'complaint',
    serviceArea: 'Events',
    message: 'I registered for the youth dialogue but did not receive a confirmation message for two days.',
  },
  {
    ...base({
      reference: 'FDB-26-0131',
      subject: 'Suggestion for more evening sessions',
      requesterName: 'Demo youth E',
      requesterInitials: 'DE',
      phoneMasked: '0309 ••• ••31',
      emailMasked: 'd***.e@example.test',
      location: 'Swat',
      submittedAt: '2026-11-13T14:40:00+05:00',
      status: 'received',
      responseStatus: 'not_started',
      history: [history('received', 'Received', '2026-11-13T14:40:00+05:00')],
    }),
    kind: 'feedback',
    feedbackType: 'suggestion',
    serviceArea: 'Programs',
    message: 'Please consider more evening mentoring sessions for students who attend college during the day.',
  },
  {
    ...base({
      reference: 'FDB-26-0124',
      subject: 'Appreciation for the career clinic',
      requesterName: 'Demo youth F',
      requesterInitials: 'DF',
      phoneMasked: '0310 ••• ••24',
      emailMasked: 'd***.f@example.test',
      location: 'Kalam',
      submittedAt: '2026-11-06T10:15:00+05:00',
      assignedTo: 'Demo reviewer 1',
      status: 'resolved',
      responseStatus: 'sent',
      history: [
        history('received', 'Received', '2026-11-06T10:15:00+05:00'),
        history('resolved', 'Resolved', '2026-11-07T11:45:00+05:00'),
      ],
    }),
    kind: 'feedback',
    feedbackType: 'suggestion',
    serviceArea: 'Services',
    message: 'The career clinic helped me shortlist two local internships. Thank you to the mentoring team.',
  },
]

const partnerships: PartnershipRecord[] = [
  {
    ...base({
      reference: 'PRT-26-0034',
      subject: 'Skills training partnership proposal',
      requesterName: 'Demo foundation A',
      requesterInitials: 'DF',
      phoneMasked: '0311 ••• ••34',
      emailMasked: 'demo.foundation@example.test',
      location: 'Swat',
      submittedAt: '2026-11-15T09:30:00+05:00',
      status: 'under_review',
      responseStatus: 'not_started',
      history: [
        history('received', 'Received', '2026-11-15T09:30:00+05:00'),
        history('under_review', 'Under review', '2026-11-16T10:00:00+05:00'),
      ],
    }),
    kind: 'partnership',
    organizationName: 'Demo Foundation for Skills',
    contactPerson: 'Demo liaison A',
    partnershipType: 'Training',
    proposal: 'Co-deliver a six-week digital skills course for 60 young people with certified trainers.',
  },
  {
    ...base({
      reference: 'PRT-26-0029',
      subject: 'Internship placement partnership',
      requesterName: 'Demo chamber of commerce',
      requesterInitials: 'DC',
      phoneMasked: '0312 ••• ••29',
      emailMasked: 'demo.chamber@example.test',
      location: 'Mingora',
      submittedAt: '2026-11-10T12:05:00+05:00',
      assignedTo: 'Demo partnerships officer',
      status: 'assigned',
      responseStatus: 'drafting',
      notes: [note('Request signed memorandum draft from the organisation before scheduling a meeting.', '2026-11-11T09:20:00+05:00')],
      history: [
        history('received', 'Received', '2026-11-10T12:05:00+05:00'),
        history('assigned', 'Assigned to Demo partnerships officer', '2026-11-11T09:15:00+05:00'),
      ],
    }),
    kind: 'partnership',
    organizationName: 'Demo Chamber of Commerce',
    contactPerson: 'Demo liaison B',
    partnershipType: 'Internships',
    proposal: 'Offer twelve paid summer internships across member businesses in the district.',
  },
  {
    ...base({
      reference: 'PRT-26-0022',
      subject: 'Media collaboration',
      requesterName: 'Demo media group',
      requesterInitials: 'DM',
      phoneMasked: '0313 ••• ••22',
      emailMasked: 'demo.media@example.test',
      location: 'Swat',
      submittedAt: '2026-11-03T15:50:00+05:00',
      assignedTo: 'Demo reviewer 2',
      status: 'closed',
      responseStatus: 'no_response_needed',
      history: [
        history('received', 'Received', '2026-11-03T15:50:00+05:00'),
        history('closed', 'Closed without response', '2026-11-05T10:40:00+05:00'),
      ],
    }),
    kind: 'partnership',
    organizationName: 'Demo Media Group',
    contactPerson: 'Demo liaison C',
    partnershipType: 'Media',
    proposal: 'Share event coverage and short interviews with the district youth audience.',
  },
]

function deliveryAttempt(state: NotificationRecord['state'], at: string, detail: string): NotificationRecord['history'][number] {
  attemptSequence += 1

  return {
    id: `ops-attempt-demo-${attemptSequence}`,
    at,
    state,
    detail,
    requestId: `REQ-DEMO-${310000 + attemptSequence}`,
  }
}

const notifications: NotificationRecord[] = [
  {
    id: 'NOT-26-1101',
    reference: 'NOT-26-1101',
    channel: 'email',
    template: 'Mentor appointment confirmation',
    recipientMasked: 'd***.y@example.test',
    relatedReference: 'MEN-26-0214',
    relatedKind: 'Mentor appointment',
    state: 'delivered',
    provider: 'Demo email provider',
    attempts: 1,
    createdAt: '2026-11-17T08:45:00+05:00',
    deliveredAt: '2026-11-17T08:46:00+05:00',
    requestId: 'REQ-DEMO-310101',
    history: [deliveryAttempt('delivered', '2026-11-17T08:46:00+05:00', 'Provider confirmed delivery.')],
  },
  {
    id: 'NOT-26-1102',
    reference: 'NOT-26-1102',
    channel: 'sms',
    template: 'Facility request acknowledgement',
    recipientMasked: '0300 ••• ••77',
    relatedReference: 'FAC-26-0077',
    relatedKind: 'Facility request',
    state: 'failed',
    provider: 'Demo SMS provider',
    attempts: 1,
    failureCode: 'SMS_PROVIDER_429',
    failureReason: 'The provider rate limit was reached before the message was accepted. No further attempts were made automatically.',
    createdAt: '2026-11-17T07:30:00+05:00',
    requestId: 'REQ-DEMO-310102',
    history: [deliveryAttempt('failed', '2026-11-17T07:31:00+05:00', 'Provider returned SMS_PROVIDER_429.')],
  },
  {
    id: 'NOT-26-1103',
    reference: 'NOT-26-1103',
    channel: 'email',
    template: 'Application status update',
    recipientMasked: 'd***.a@example.test',
    relatedReference: 'CON-26-0412',
    relatedKind: 'Contact message',
    state: 'bounced',
    provider: 'Demo email provider',
    attempts: 1,
    failureCode: 'MAILBOX_NOT_FOUND',
    failureReason: 'The recipient mailbox did not accept the message. Confirm the contact address before retrying.',
    createdAt: '2026-11-16T18:10:00+05:00',
    requestId: 'REQ-DEMO-310103',
    history: [deliveryAttempt('bounced', '2026-11-16T18:11:00+05:00', 'Provider returned MAILBOX_NOT_FOUND.')],
  },
  {
    id: 'NOT-26-1104',
    reference: 'NOT-26-1104',
    channel: 'in_app',
    template: 'Feedback response ready',
    recipientMasked: 'Demo inbox ••38',
    relatedReference: 'FDB-26-0138',
    relatedKind: 'Complaint',
    state: 'delivered',
    provider: 'Internal notification queue',
    attempts: 1,
    createdAt: '2026-11-17T08:35:00+05:00',
    deliveredAt: '2026-11-17T08:35:00+05:00',
    requestId: 'REQ-DEMO-310104',
    history: [deliveryAttempt('delivered', '2026-11-17T08:35:00+05:00', 'Visible in the recipient inbox.')],
  },
  {
    id: 'NOT-26-1105',
    reference: 'NOT-26-1105',
    channel: 'email',
    template: 'Newsletter invitation',
    recipientMasked: 'demo.member@example.test',
    relatedReference: 'FDB-26-0131',
    relatedKind: 'Suggestion',
    state: 'suppressed',
    provider: 'Demo email provider',
    attempts: 0,
    failureCode: 'RECIPIENT_OPTED_OUT',
    failureReason: 'The recipient opted out of this message category. Retrying is intentionally blocked.',
    createdAt: '2026-11-14T10:00:00+05:00',
    requestId: 'REQ-DEMO-310105',
    history: [deliveryAttempt('suppressed', '2026-11-14T10:00:00+05:00', 'Suppressed before dispatch.')],
  },
  {
    id: 'NOT-26-1106',
    reference: 'NOT-26-1106',
    channel: 'sms',
    template: 'Partnership meeting reminder',
    recipientMasked: '0311 ••• ••34',
    relatedReference: 'PRT-26-0034',
    relatedKind: 'Partnership request',
    state: 'queued',
    provider: 'Demo SMS provider',
    attempts: 0,
    createdAt: '2026-11-17T09:05:00+05:00',
    requestId: 'REQ-DEMO-310106',
    history: [deliveryAttempt('queued', '2026-11-17T09:05:00+05:00', 'Accepted by the queue.')],
  },
]

const statusHistory: StatusHistoryLogEntry[] = [
  { id: 'SH-26-0501', entityType: 'Mentor appointment', entityReference: 'MEN-26-0214', entityLabel: 'Career guidance appointment', fromStatus: '—', toStatus: 'Received', actor: 'Public submission', at: '2026-11-17T08:40:00+05:00', requestId: 'REQ-DEMO-320501' },
  { id: 'SH-26-0502', entityType: 'Facility request', entityReference: 'FAC-26-0077', entityLabel: 'Hall booking for youth dialogue', fromStatus: 'Received', toStatus: 'Under review', actor: 'Demo administrator', at: '2026-11-17T08:10:00+05:00', requestId: 'REQ-DEMO-320502' },
  { id: 'SH-26-0503', entityType: 'Contact message', entityReference: 'CON-26-0412', entityLabel: 'Question about an application status', fromStatus: '—', toStatus: 'Received', actor: 'Public submission', at: '2026-11-17T06:55:00+05:00', requestId: 'REQ-DEMO-320503' },
  { id: 'SH-26-0504', entityType: 'Complaint', entityReference: 'FDB-26-0138', entityLabel: 'Delay in event registration confirmation', fromStatus: 'Assigned', toStatus: 'In progress', actor: 'Demo administrator', at: '2026-11-17T08:35:00+05:00', note: 'Owner confirmed the provider delay.', requestId: 'REQ-DEMO-320504' },
  { id: 'SH-26-0505', entityType: 'Mentor appointment', entityReference: 'MEN-26-0209', entityLabel: 'CV review session', fromStatus: 'Assigned', toStatus: 'In progress', actor: 'Demo reviewer 1', at: '2026-11-16T15:00:00+05:00', requestId: 'REQ-DEMO-320505' },
  { id: 'SH-26-0506', entityType: 'Facility request', entityReference: 'FAC-26-0071', entityLabel: 'Computer lab access', fromStatus: 'Received', toStatus: 'Assigned', actor: 'Demo administrator', at: '2026-11-15T12:20:00+05:00', requestId: 'REQ-DEMO-320506' },
  { id: 'SH-26-0507', entityType: 'Partnership request', entityReference: 'PRT-26-0034', entityLabel: 'Skills training partnership proposal', fromStatus: 'Received', toStatus: 'Under review', actor: 'Demo administrator', at: '2026-11-16T10:00:00+05:00', requestId: 'REQ-DEMO-320507' },
  { id: 'SH-26-0508', entityType: 'Contact message', entityReference: 'CON-26-0405', entityLabel: 'Office timings enquiry', fromStatus: 'Assigned', toStatus: 'Responded', actor: 'Demo reception officer', at: '2026-11-14T14:35:00+05:00', requestId: 'REQ-DEMO-320508' },
  { id: 'SH-26-0509', entityType: 'Facility request', entityReference: 'FAC-26-0064', entityLabel: 'Sports ground maintenance', fromStatus: 'Resolved', toStatus: 'Archived', actor: 'Demo administrator', at: '2026-11-13T09:15:00+05:00', requestId: 'REQ-DEMO-320509' },
  { id: 'SH-26-0510', entityType: 'Suggestion', entityReference: 'FDB-26-0124', entityLabel: 'Appreciation for the career clinic', fromStatus: 'Received', toStatus: 'Resolved', actor: 'Demo reviewer 1', at: '2026-11-07T11:45:00+05:00', requestId: 'REQ-DEMO-320510' },
]

const auditLog: AuditLogEntry[] = [
  { id: 'AUD-26-0901', at: '2026-11-17T09:05:00+05:00', administrator: 'Demo administrator A', role: 'Administrator', action: 'Notification retry queued', entityType: 'Notification', entityReference: 'NOT-26-1102', outcome: 'success', ipMasked: '10.0.•••.14', requestId: 'REQ-DEMO-330901', detail: 'Retry was confirmed by an administrator and queued for simulated delivery.', changes: [{ field: 'delivery state', from: 'Failed', to: 'Queued' }] },
  { id: 'AUD-26-0902', at: '2026-11-17T08:35:00+05:00', administrator: 'Demo administrator A', role: 'Administrator', action: 'Status changed', entityType: 'Complaint', entityReference: 'FDB-26-0138', outcome: 'success', ipMasked: '10.0.•••.14', requestId: 'REQ-DEMO-330902', detail: 'Workflow status and response state were updated.', changes: [{ field: 'status', from: 'Assigned', to: 'In progress' }, { field: 'response state', from: 'Not started', to: 'Drafting' }] },
  { id: 'AUD-26-0903', at: '2026-11-17T08:10:00+05:00', administrator: 'Demo administrator B', role: 'Reviewer', action: 'Request opened', entityType: 'Facility request', entityReference: 'FAC-26-0077', outcome: 'success', ipMasked: '10.0.•••.27', requestId: 'REQ-DEMO-330903', detail: 'The request was opened for review.', changes: [{ field: 'status', from: 'Received', to: 'Under review' }] },
  { id: 'AUD-26-0904', at: '2026-11-16T15:00:00+05:00', administrator: 'Demo reviewer 1', role: 'Reviewer', action: 'Internal note added', entityType: 'Mentor appointment', entityReference: 'MEN-26-0209', outcome: 'success', ipMasked: '10.0.•••.31', requestId: 'REQ-DEMO-330904', detail: 'An internal note was saved. Note text is not duplicated in the audit log.', changes: [] },
  { id: 'AUD-26-0905', at: '2026-11-16T11:20:00+05:00', administrator: 'Unknown account', role: 'Unauthenticated', action: 'Audit log viewed', entityType: 'Audit log', entityReference: 'AUDIT-LOG', outcome: 'denied', ipMasked: '203.0.•••.8', requestId: 'REQ-DEMO-330905', detail: 'The server refused access because the account is not an active administrator.', changes: [] },
  { id: 'AUD-26-0906', at: '2026-11-15T12:20:00+05:00', administrator: 'Demo administrator A', role: 'Administrator', action: 'Assignment changed', entityType: 'Facility request', entityReference: 'FAC-26-0071', outcome: 'success', ipMasked: '10.0.•••.14', requestId: 'REQ-DEMO-330906', detail: 'An owner was assigned to the request.', changes: [{ field: 'assigned to', from: 'Unassigned', to: 'Demo facilities officer' }] },
  { id: 'AUD-26-0907', at: '2026-11-14T14:35:00+05:00', administrator: 'Demo reception officer', role: 'Reviewer', action: 'Response recorded', entityType: 'Contact message', entityReference: 'CON-26-0405', outcome: 'success', ipMasked: '10.0.•••.42', requestId: 'REQ-DEMO-330907', detail: 'A response was marked as sent to the requester.', changes: [{ field: 'response state', from: 'Drafting', to: 'Sent' }] },
  { id: 'AUD-26-0908', at: '2026-11-13T09:15:00+05:00', administrator: 'Demo administrator B', role: 'Reviewer', action: 'Record archived', entityType: 'Facility request', entityReference: 'FAC-26-0064', outcome: 'success', ipMasked: '10.0.•••.27', requestId: 'REQ-DEMO-330908', detail: 'The record was moved out of the active queue and kept for records.', changes: [{ field: 'status', from: 'Resolved', to: 'Archived' }] },
]

export const demoOperations = [...mentorAppointments, ...facilityRequests, ...contactMessages, ...feedback, ...partnerships]
export const demoNotifications = notifications
export const demoStatusHistory = statusHistory
export const demoAuditLog = auditLog
