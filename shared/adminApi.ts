import { z } from 'zod'

/** Runtime contracts for the protected admin API. All values are safe admin DTOs. */

export const adminAccessRoleSchema = z.enum(['administrator', 'manager', 'content_editor', 'support'])
export const adminPermissionSchema = z.enum(['dashboard', 'reviews', 'delivery', 'content', 'media', 'requests', 'notifications', 'logs', 'settings', 'staff'])

export const adminSessionSchema = z.object({
  userId: z.string().min(1),
  email: z.string().min(1).nullable(),
  displayName: z.string().min(1),
  role: z.literal('admin'),
  accessRole: adminAccessRoleSchema.default('administrator'),
  permissions: z.array(adminPermissionSchema).default(['dashboard', 'reviews', 'delivery', 'content', 'media', 'requests', 'notifications', 'logs', 'settings', 'staff']),
  mustChangePassword: z.boolean().default(false),
})

export type AdminSession = z.infer<typeof adminSessionSchema>

export const adminStaffRecordSchema = z.object({
  userId: z.string().uuid(),
  email: z.string().email(),
  displayName: z.string().trim().min(1).max(120),
  accessRole: adminAccessRoleSchema,
  permissions: z.array(adminPermissionSchema),
  isActive: z.boolean(),
  mustChangePassword: z.boolean(),
  createdAt: z.string(),
  lastSignInAt: z.string().nullable(),
})

export const adminStaffListSchema = z.object({ items: z.array(adminStaffRecordSchema) })
export const adminStaffCreateSchema = z.object({
  email: z.string().email().max(254),
  displayName: z.string().trim().min(2).max(120),
  temporaryPassword: z.string().min(12).max(128),
  accessRole: adminAccessRoleSchema,
  permissions: z.array(adminPermissionSchema).min(1),
})
export const adminStaffUpdateSchema = z.object({
  displayName: z.string().trim().min(2).max(120),
  accessRole: adminAccessRoleSchema,
  permissions: z.array(adminPermissionSchema).min(1),
  isActive: z.boolean(),
})
export type AdminAccessRole = z.infer<typeof adminAccessRoleSchema>
export type AdminPermission = z.infer<typeof adminPermissionSchema>
export type AdminStaffRecord = z.infer<typeof adminStaffRecordSchema>

export const adminKindSchema = z.enum([
  'application',
  'youth-profile',
  'volunteer',
  'mentor-appointment',
  'facility-request',
  'contact-message',
  'feedback',
  'partnership',
])

export const adminDocumentSchema = z.object({
  id: z.string(),
  label: z.string(),
  category: z.enum(['identity', 'photo', 'certificate', 'portfolio', 'consent', 'other']),
  fileName: z.string(),
  sizeLabel: z.string(),
  uploadedAt: z.string(),
})

export const adminEligibilitySchema = z.object({
  question: z.string(),
  answer: z.string(),
  outcome: z.enum(['meets', 'does-not-meet', 'needs-review']),
})

export const adminNoteSchema = z.object({
  id: z.string(),
  author: z.string(),
  body: z.string(),
  createdAt: z.string(),
})

export const adminHistorySchema = z.object({
  id: z.string(),
  status: z.string(),
  label: z.string(),
  actor: z.string(),
  at: z.string(),
  note: z.string().optional(),
})

export const adminConsentSchema = z.object({
  given: z.boolean(),
  scope: z.string(),
  guardianIncluded: z.boolean(),
  recordedAt: z.string().optional(),
  recordedBy: z.string().optional(),
})

export const adminReviewRecordSchema = z.object({
  kind: z.enum(['application', 'youth-profile', 'volunteer']),
  id: z.string(),
  reference: z.string(),
  applicantName: z.string(),
  applicantInitials: z.string(),
  phoneMasked: z.string(),
  emailMasked: z.string(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  city: z.string(),
  age: z.number(),
  submittedAt: z.string(),
  assignedReviewer: z.string(),
  status: z.string(),
  consent: adminConsentSchema,
  documents: z.array(adminDocumentSchema),
  eligibility: z.array(adminEligibilitySchema),
  notes: z.array(adminNoteSchema),
  history: z.array(adminHistorySchema),
  opportunity: z.object({
    id: z.string(),
    title: z.string(),
    category: z.string(),
  }).nullable(),
  youth: z.object({
    talentCategory: z.string(),
    talentSummary: z.string(),
    publicationState: z.enum(['private', 'publishable', 'published']),
  }).nullable(),
  volunteer: z.object({
    interestArea: z.string(),
    availability: z.string(),
    skills: z.array(z.string()),
  }).nullable(),
})

export const adminOperationRecordSchema = z.object({
  kind: z.enum([
    'mentor-appointment',
    'facility-request',
    'contact-message',
    'feedback',
    'partnership',
  ]),
  id: z.string(),
  reference: z.string(),
  subject: z.string(),
  requesterName: z.string(),
  requesterInitials: z.string(),
  phoneMasked: z.string(),
  emailMasked: z.string(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  location: z.string(),
  submittedAt: z.string(),
  assignedTo: z.string(),
  status: z.string(),
  responseStatus: z.enum(['not_started', 'drafting', 'sent', 'no_response_needed']),
  priority: z.enum(['normal', 'high', 'urgent']),
  channel: z.enum(['web', 'phone', 'in_person', 'email']),
  notes: z.array(adminNoteSchema),
  history: z.array(adminHistorySchema),
  mentor: z.object({
    mentorName: z.string(),
    appointmentAt: z.string(),
    durationLabel: z.string(),
    mode: z.enum(['in_person', 'online']),
    purpose: z.string(),
  }).nullable(),
  facility: z.object({
    facilityName: z.string(),
    facilityType: z.string(),
    requestType: z.string(),
    preferredAt: z.string(),
    expectedAttendees: z.number(),
    purpose: z.string(),
  }).nullable(),
  contact: z.object({ topic: z.string(), message: z.string() }).nullable(),
  feedback: z.object({
    feedbackType: z.enum(['complaint', 'suggestion']),
    serviceArea: z.string(),
    message: z.string(),
  }).nullable(),
  partnership: z.object({
    organizationName: z.string(),
    contactPerson: z.string(),
    partnershipType: z.string(),
    proposal: z.string(),
  }).nullable(),
})

export const adminNotificationAttemptSchema = z.object({
  id: z.string(),
  at: z.string(),
  state: z.enum(['queued', 'sending', 'delivered', 'failed', 'bounced', 'suppressed']),
  detail: z.string(),
  requestId: z.string(),
})

export const adminNotificationRecordSchema = z.object({
  id: z.string(),
  reference: z.string(),
  channel: z.enum(['email', 'sms', 'in_app']),
  template: z.string(),
  recipientMasked: z.string(),
  recipientAddress: z.string().optional(),
  relatedReference: z.string(),
  relatedKind: z.string(),
  state: z.enum(['queued', 'sending', 'delivered', 'failed', 'bounced', 'suppressed']),
  provider: z.string(),
  attempts: z.number(),
  failureCode: z.string().optional(),
  failureReason: z.string().optional(),
  createdAt: z.string(),
  deliveredAt: z.string().optional(),
  requestId: z.string(),
  history: z.array(adminNotificationAttemptSchema),
})

export const adminStatusLogSchema = z.object({
  id: z.string(),
  entityType: z.string(),
  entityReference: z.string(),
  entityLabel: z.string(),
  fromStatus: z.string(),
  toStatus: z.string(),
  actor: z.string(),
  at: z.string(),
  note: z.string().optional(),
  requestId: z.string(),
})

export const adminAuditLogSchema = z.object({
  id: z.string(),
  at: z.string(),
  administrator: z.string(),
  role: z.enum(['Administrator', 'Not authenticated']),
  action: z.string(),
  entityType: z.string(),
  entityReference: z.string(),
  outcome: z.enum(['success', 'denied', 'failure']),
  ipMasked: z.string(),
  requestId: z.string(),
  detail: z.string(),
  changes: z.array(z.object({ field: z.string(), from: z.string(), to: z.string() })),
})

export const adminReviewKindSchema = adminReviewRecordSchema.shape.kind
export const adminOperationKindSchema = adminOperationRecordSchema.shape.kind
export const adminLogViewSchema = z.enum(['status-history', 'audit-log'])

export const adminReplyBodySchema = z.object({
  recipientEmail: z.string().email().max(254),
  recipientName: z.string().trim().min(1).max(120),
  referenceNumber: z.string().trim().min(1).max(80),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(5).max(5000),
  relatedKind: adminKindSchema,
  relatedId: z.string().min(1).max(120),
})

export const adminReplyResultSchema = z.object({ status: z.literal('sent') })
export type AdminReplyBody = z.infer<typeof adminReplyBodySchema>

export type AdminLogView = z.infer<typeof adminLogViewSchema>

export const adminPaginationSchema = z.object({
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  total: z.number().int().min(0),
})

function queryInteger(fallback: number, minimum: number, maximum: number) {
  return z.preprocess(
    (value) => {
      if (value === undefined || value === '') return fallback
      const parsed = typeof value === 'number' ? value : Number(value)
      return Number.isFinite(parsed) ? parsed : value
    },
    z.number().int().min(minimum).max(maximum),
  )
}

function queryBoolean() {
  return z.preprocess(
    (value) => value === true || value === 'true' || value === '1',
    z.boolean(),
  )
}

function optionalQueryText(maximum: number) {
  return z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().trim().max(maximum).optional(),
  )
}

export const adminListQuerySchema = z.object({
  page: queryInteger(1, 1, 10000),
  pageSize: queryInteger(25, 1, 100),
  search: optionalQueryText(200),
  status: optionalQueryText(60),
  type: optionalQueryText(120),
  dateFrom: optionalQueryText(10),
  dateTo: optionalQueryText(10),
  responseStatus: optionalQueryText(60),
  assignee: optionalQueryText(200),
  includeArchived: queryBoolean(),
  channel: optionalQueryText(60),
  state: optionalQueryText(60),
})

export const adminLogQuerySchema = z.object({
  page: queryInteger(1, 1, 10000),
  pageSize: queryInteger(25, 1, 100),
  search: optionalQueryText(200),
  entityType: optionalQueryText(120),
  actor: optionalQueryText(200),
  outcome: optionalQueryText(60),
  dateFrom: optionalQueryText(10),
  dateTo: optionalQueryText(10),
})

export type AdminListQueryDTO = z.infer<typeof adminListQuerySchema>
export type AdminLogQueryDTO = z.infer<typeof adminLogQuerySchema>

export const adminReviewListDataSchema = adminPaginationSchema.extend({
  items: z.array(adminReviewRecordSchema),
  summary: z.object({
    total: z.number().int().min(0),
    awaiting: z.number().int().min(0),
    decided: z.number().int().min(0),
    consentPending: z.number().int().min(0),
  }),
  typeOptions: z.array(z.string()),
})

export const adminOperationListDataSchema = adminPaginationSchema.extend({
  items: z.array(adminOperationRecordSchema),
  summary: z.object({
    total: z.number().int().min(0),
    awaiting: z.number().int().min(0),
    needsResponse: z.number().int().min(0),
    archived: z.number().int().min(0),
  }),
  typeOptions: z.array(z.string()),
  assigneeOptions: z.array(z.object({ id: z.string(), label: z.string() })),
})

export const adminNotificationListDataSchema = adminPaginationSchema.extend({
  items: z.array(adminNotificationRecordSchema),
  summary: z.object({
    total: z.number().int().min(0),
    delivered: z.number().int().min(0),
    needsAttention: z.number().int().min(0),
    queued: z.number().int().min(0),
  }),
})

export const adminNotificationClearResultSchema = z.object({
  cleared: z.number().int().min(0),
})

export const adminLogListDataSchema = adminPaginationSchema.extend({
  items: z.array(z.union([adminStatusLogSchema, adminAuditLogSchema])),
  entityTypes: z.array(z.string()),
  actors: z.array(z.string()),
})

export const adminActionSchema = z.object({
  action: z.string().trim().min(1).max(60),
})

export const adminNoteBodySchema = z.object({
  body: z.string().trim().min(1).max(4000),
})

export const adminAssigneeSchema = z.object({
  assignee: z.uuid(),
})

export const adminResponseSchema = z.object({
  responseStatus: z.enum(['not_started', 'drafting', 'sent', 'no_response_needed']),
})

export const adminDocumentUrlSchema = z.object({
  id: z.string(),
  label: z.string(),
  fileName: z.string(),
  sizeLabel: z.string(),
  uploadedAt: z.string(),
  url: z.url(),
  expiresAt: z.string(),
})

export type AdminReviewKind = z.infer<typeof adminReviewRecordSchema>['kind']
export type AdminOperationKind = z.infer<typeof adminOperationRecordSchema>['kind']
export type AdminReviewRecordDTO = z.infer<typeof adminReviewRecordSchema>
export type AdminOperationRecordDTO = z.infer<typeof adminOperationRecordSchema>
export type AdminNotificationRecordDTO = z.infer<typeof adminNotificationRecordSchema>
export type AdminStatusLogDTO = z.infer<typeof adminStatusLogSchema>
export type AdminAuditLogDTO = z.infer<typeof adminAuditLogSchema>
export type AdminReviewListData = z.infer<typeof adminReviewListDataSchema>
export type AdminOperationListData = z.infer<typeof adminOperationListDataSchema>
export type AdminNotificationListData = z.infer<typeof adminNotificationListDataSchema>
export type AdminNotificationClearResult = z.infer<typeof adminNotificationClearResultSchema>
export type AdminLogListData = z.infer<typeof adminLogListDataSchema>
export type AdminDocumentUrlDTO = z.infer<typeof adminDocumentUrlSchema>
