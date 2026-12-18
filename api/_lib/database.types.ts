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

type PublicRequestLimitRow = {
  scope: string
  key_hash: string
  window_started_at: string
  request_count: number
  updated_at: string
}

type SubmissionStatus = 'new' | 'under_review' | 'needs_information' | 'shortlisted' | 'approved' | 'rejected' | 'archived'
type RequestStatus = 'new' | 'in_progress' | 'awaiting_applicant' | 'confirmed' | 'completed' | 'cancelled' | 'archived'
type PublicationStatus = 'draft' | 'scheduled' | 'published' | 'archived'
type OpportunityStatus = 'draft' | 'open' | 'closed' | 'completed' | 'archived'

type OpportunityRow = {
  id: string
  slug: string
  title: string
  summary: string
  description: string
  category: string
  organizer: string
  eligibility: string
  gender_requirement: 'any' | 'female' | 'male'
  minimum_age: number | null
  maximum_age: number | null
  location: string | null
  total_seats: number | null
  application_opens_at: string | null
  application_deadline: string | null
  status: OpportunityStatus
  application_fields: Json
  official_source_url: string | null
  cover_media_id: string | null
  media_ids: string[]
  cover_object_position: string
  published_at: string | null
  created_by: string | null
  updated_by: string | null
  created_at: string
  updated_at: string
}

type ProgramRow = {
  id: string
  slug: string
  title: string
  summary: string
  description: string
  category: string
  publication_status: PublicationStatus
  featured: boolean
  cover_media_id: string | null
  media_ids: string[]
  cover_object_position: string
  published_at: string | null
  created_by: string | null
  updated_by: string | null
  created_at: string
  updated_at: string
}

type ProgramBatchRow = {
  id: string
  program_id: string
  title: string
  registration_opens_at: string | null
  registration_deadline: string | null
  starts_at: string | null
  ends_at: string | null
  trainer_names: string[]
  venue: string | null
  capacity: number | null
  status: OpportunityStatus
  completion_report: string | null
  created_at: string
  updated_at: string
}

type EventRow = {
  id: string
  slug: string
  title: string
  summary: string
  description: string
  starts_at: string | null
  ends_at: string | null
  venue: string | null
  map_url: string | null
  capacity: number | null
  registration_enabled: boolean
  registration_deadline: string | null
  attendance_count: number | null
  audience_count: number | null
  publication_status: PublicationStatus
  cover_media_id: string | null
  media_ids: string[]
  cover_object_position: string
  published_at: string | null
  created_by: string | null
  updated_by: string | null
  created_at: string
  updated_at: string
}

type EventReportRow = {
  id: string
  event_id: string
  report_text: string
  attendance_count: number | null
  audience_count: number | null
  publication_status: PublicationStatus
  updated_by: string | null
  created_at: string
  updated_at: string
}

type NewsPostRow = {
  id: string
  slug: string
  title: string
  excerpt: string
  body: string
  category: string
  cover_media_id: string | null
  media_ids: string[]
  publication_status: PublicationStatus
  published_at: string | null
  created_by: string | null
  updated_by: string | null
  created_at: string
  updated_at: string
}

type NoticeRow = {
  id: string
  slug: string
  title: string
  body: string
  document_url: string | null
  is_urgent: boolean
  publication_status: PublicationStatus
  published_at: string | null
  expires_at: string | null
  created_by: string | null
  updated_by: string | null
  created_at: string
  updated_at: string
}

type ProjectRow = {
  id: string
  slug: string
  title: string
  summary: string
  description: string
  starts_on: string | null
  ends_on: string | null
  cover_media_id: string | null
  media_ids: string[]
  publication_status: PublicationStatus
  published_at: string | null
  created_at: string
  updated_at: string
}

type MediaAssetRow = {
  id: string
  imagekit_file_id: string
  imagekit_path: string
  url: string
  file_name: string
  mime_type: string
  size_bytes: number | null
  alt_text: string
  caption: string | null
  credit: string | null
  width: number | null
  height: number | null
  content_sha256: string | null
  status: 'draft' | 'ready' | 'published' | 'archived'
  uploaded_by: string | null
  created_at: string
  updated_at: string
}

type OfficerRow = {
  id: string
  name: string
  title: string
  email: string | null
  biography: string
  term_started_on: string | null
  term_ended_on: string | null
  portrait_media_id: string | null
  is_current: boolean
  publication_status: PublicationStatus
  display_order: number
  created_at: string
  updated_at: string
}

type ServiceRow = {
  id: string
  slug: string
  title: string
  summary: string
  description: string
  service_type: string
  request_action: string | null
  media_ids: string[]
  publication_status: PublicationStatus
  display_order: number
  created_at: string
  updated_at: string
}

type MentorRow = {
  id: string
  slug: string
  name: string
  title: string
  biography: string
  expertise: string[]
  portrait_media_id: string | null
  publication_status: PublicationStatus
  display_order: number
  created_at: string
  updated_at: string
}

type GalleryAlbumRow = {
  id: string
  slug: string
  title: string
  description: string
  cover_media_id: string | null
  publication_status: PublicationStatus
  published_at: string | null
  created_at: string
  updated_at: string
}

type GalleryItemRow = {
  id: string
  album_id: string
  media_id: string
  display_order: number
  created_at: string
}

type SiteSettingRow = {
  key: string
  value: Json
  description: string | null
  is_public: boolean
  updated_by: string | null
  updated_at: string
}

type MentorAvailabilityRow = {
  id: string
  mentor_id: string
  starts_at: string
  ends_at: string
  is_available: boolean
}

type PublicYouthProfileRow = {
  youth_profile_id: string
  public_name: string
  public_biography: string
  public_achievements: string
  age_group: 'Youth' | 'Ex-Youth'
  portrait_media_id: string | null
  is_published: boolean
  published_at: string | null
  updated_by: string | null
  updated_at: string
}

type ApplicationRow = {
  id: string
  reference_number: string
  opportunity_id: string
  full_name: string
  guardian_name: string | null
  date_of_birth: string | null
  gender: string | null
  phone: string
  email: string | null
  address: string | null
  district: string
  answers: Json
  status: SubmissionStatus
  submitted_at: string
  updated_at: string
}

type YouthProfileRow = {
  id: string
  reference_number: string
  full_name: string
  guardian_name: string | null
  date_of_birth: string
  gender: string | null
  phone: string
  email: string | null
  address: string | null
  district: string
  biography: string | null
  achievements: string | null
  evidence: Json
  review_status: SubmissionStatus
  submitted_at: string
  updated_at: string
}

type VolunteerRegistrationRow = {
  id: string
  reference_number: string
  full_name: string
  phone: string
  email: string | null
  date_of_birth: string | null
  interests: string[]
  availability: string | null
  skills: string | null
  status: SubmissionStatus
  submitted_at: string
  updated_at: string
}

type AppointmentRow = {
  id: string
  reference_number: string
  mentor_id: string | null
  request_type: string
  full_name: string
  phone: string
  email: string | null
  preferred_at: string | null
  message: string
  status: RequestStatus
  submitted_at: string
  updated_at: string
}

type ContactMessageRow = {
  id: string
  reference_number: string
  message_type: 'contact' | 'complaint' | 'suggestion'
  full_name: string
  phone: string | null
  email: string | null
  subject: string
  message: string
  status: RequestStatus
  assigned_to: string | null
  internal_notes: string | null
  submitted_at: string
  updated_at: string
}

type ApplicationDocumentRow = {
  id: string
  application_id: string
  storage_path: string
  document_type: string
  original_filename: string
  mime_type: string
  size_bytes: number
  created_at: string
}

type YouthDocumentRow = {
  id: string
  youth_profile_id: string
  storage_path: string
  document_type: string
  original_filename: string
  mime_type: string
  size_bytes: number
  created_at: string
}

type ApplicationNoteRow = {
  id: number
  application_id: string
  note: string
  author_id: string
  created_at: string
  updated_at: string
}

type FacilityRequestRow = {
  id: string
  reference_number: string
  facility: string
  full_name: string
  organization: string | null
  phone: string
  email: string | null
  requested_start: string | null
  requested_end: string | null
  participant_count: number | null
  purpose: string
  status: RequestStatus
  assigned_to: string | null
  internal_notes: string | null
  submitted_at: string
  updated_at: string
}

type PartnershipRequestRow = {
  id: string
  reference_number: string
  organization: string
  contact_name: string
  phone: string
  email: string | null
  request_type: string
  proposal: string
  status: RequestStatus
  assigned_to: string | null
  internal_notes: string | null
  submitted_at: string
  updated_at: string
}

type NotificationTemplateRow = {
  id: string
  key: string
  channel: 'email' | 'sms'
  subject_template: string | null
  body_template: string
  is_active: boolean
  updated_by: string | null
  created_at: string
  updated_at: string
}

type NotificationDeliveryRow = {
  id: string
  template_id: string | null
  channel: 'email' | 'sms'
  recipient_masked: string
  recipient_address: string | null
  provider_message_id: string | null
  status: 'queued' | 'sending' | 'sent' | 'failed' | 'cancelled'
  failure_code: string | null
  failure_message: string | null
  idempotency_key: string
  attempts: number
  queued_at: string
  sent_at: string | null
  updated_at: string
}

export type AdminCaseMetadataRow = {
  entity_type: string
  entity_id: string
  assigned_to: string | null
  workflow_status: string | null
  response_status: 'not_started' | 'drafting' | 'sent' | 'no_response_needed'
  priority: 'normal' | 'high' | 'urgent'
  channel: 'web' | 'phone' | 'in_person' | 'email'
  updated_at: string
  updated_by: string | null
}

type AdminInternalNoteRow = {
  id: number
  entity_type: string
  entity_id: string
  author_id: string
  body: string
  created_at: string
  updated_at: string
}

type ProgramApplicationRow = {
  id: number
  registration_id: string
  program_slug: string
  program_title: string
  course_applied: string
  full_name: string
  father_name: string
  email: string | null
  cnic: string | null
  gender: string | null
  qualification: string | null
  whatsapp: string | null
  domicile_url: string | null
  domicile_filename: string | null
  status: string
  batch_number: number
  interview_date: string | null
  interview_status: string
  interview_score: number | null
  interview_rubric: Json
  interview_notes: string | null
  interviewer_name: string | null
  interviewer_id: number | null
  interviewer_email: string | null
  interview_claimed_by: string | null
  interview_claimed_by_name: string | null
  interview_claimed_at: string | null
  confirmation: boolean
  created_at: string
  updated_at: string
}

type YndsedpBatchRow = {
  id: number
  program_slug: string
  batch_number: number
  deadline: string | null
  interview_date: string | null
  created_at: string
}

type ProgramContentRow = {
  program_slug: string
  content: Json
  updated_at: string
  updated_by: string | null
}

type ProgramInterviewerRow = {
  id: number
  full_name: string
  email: string
  role_title: string
  password_hash: string
  active: boolean
  must_change_password: boolean
  last_login_at: string | null
  created_by: string | null
  created_at: string
  updated_at: string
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
      public_request_limits: {
        Row: PublicRequestLimitRow
        Insert: Omit<PublicRequestLimitRow, 'window_started_at' | 'request_count' | 'updated_at'> & { window_started_at?: string; request_count?: number; updated_at?: string }
        Update: Partial<Omit<PublicRequestLimitRow, 'scope' | 'key_hash'>>
        Relationships: []
      }
      admin_case_metadata: {
        Row: AdminCaseMetadataRow
        Insert: Partial<AdminCaseMetadataRow> & Pick<AdminCaseMetadataRow, 'entity_type' | 'entity_id'>
        Update: Partial<Omit<AdminCaseMetadataRow, 'entity_type' | 'entity_id'>>
        Relationships: []
      }
      admin_internal_notes: {
        Row: AdminInternalNoteRow
        Insert: Partial<AdminInternalNoteRow> & Pick<AdminInternalNoteRow, 'entity_type' | 'entity_id' | 'author_id' | 'body'>
        Update: Partial<Omit<AdminInternalNoteRow, 'id' | 'entity_type' | 'entity_id' | 'author_id'>>
        Relationships: []
      }
      application_documents: {
        Row: ApplicationDocumentRow
        Insert: Omit<ApplicationDocumentRow, 'id' | 'created_at'> & { id?: string; created_at?: string }
        Update: Partial<Omit<ApplicationDocumentRow, 'id' | 'application_id'>>
        Relationships: []
      }
      youth_documents: {
        Row: YouthDocumentRow
        Insert: Omit<YouthDocumentRow, 'id' | 'created_at'> & { id?: string; created_at?: string }
        Update: Partial<Omit<YouthDocumentRow, 'id' | 'youth_profile_id'>>
        Relationships: []
      }
      application_notes: {
        Row: ApplicationNoteRow
        Insert: Omit<ApplicationNoteRow, 'id' | 'created_at' | 'updated_at'> & { id?: number; created_at?: string; updated_at?: string }
        Update: Partial<Omit<ApplicationNoteRow, 'id' | 'application_id' | 'author_id'>>
        Relationships: []
      }
      opportunities: {
        Row: OpportunityRow
        Insert: Partial<OpportunityRow> & Pick<OpportunityRow, 'slug' | 'title' | 'category' | 'organizer'>
        Update: Partial<OpportunityRow>
        Relationships: []
      }
      programs: {
        Row: ProgramRow
        Insert: Partial<ProgramRow> & Pick<ProgramRow, 'slug' | 'title' | 'category'>
        Update: Partial<ProgramRow>
        Relationships: []
      }
      program_batches: {
        Row: ProgramBatchRow
        Insert: Partial<ProgramBatchRow> & Pick<ProgramBatchRow, 'program_id' | 'title'>
        Update: Partial<ProgramBatchRow>
        Relationships: []
      }
      events: {
        Row: EventRow
        Insert: Partial<EventRow> & Pick<EventRow, 'slug' | 'title'>
        Update: Partial<EventRow>
        Relationships: []
      }
      event_reports: {
        Row: EventReportRow
        Insert: Partial<EventReportRow> & Pick<EventReportRow, 'event_id'>
        Update: Partial<EventReportRow>
        Relationships: []
      }
      news_posts: {
        Row: NewsPostRow
        Insert: Partial<NewsPostRow> & Pick<NewsPostRow, 'slug' | 'title'>
        Update: Partial<NewsPostRow>
        Relationships: []
      }
      notices: {
        Row: NoticeRow
        Insert: Partial<NoticeRow> & Pick<NoticeRow, 'slug' | 'title'>
        Update: Partial<NoticeRow>
        Relationships: []
      }
      projects: {
        Row: ProjectRow
        Insert: Partial<ProjectRow> & Pick<ProjectRow, 'slug' | 'title'>
        Update: Partial<ProjectRow>
        Relationships: []
      }
      media_assets: {
        Row: MediaAssetRow
        Insert: Partial<MediaAssetRow> & Pick<MediaAssetRow, 'imagekit_file_id' | 'imagekit_path' | 'url' | 'file_name' | 'mime_type'>
        Update: Partial<MediaAssetRow>
        Relationships: []
      }
      officers: {
        Row: OfficerRow
        Insert: Partial<OfficerRow> & Pick<OfficerRow, 'name'>
        Update: Partial<OfficerRow>
        Relationships: []
      }
      services: {
        Row: ServiceRow
        Insert: Partial<ServiceRow> & Pick<ServiceRow, 'slug' | 'title' | 'service_type'>
        Update: Partial<ServiceRow>
        Relationships: []
      }
      mentors: {
        Row: MentorRow
        Insert: Partial<MentorRow> & Pick<MentorRow, 'slug' | 'name' | 'title'>
        Update: Partial<MentorRow>
        Relationships: []
      }
      gallery_albums: {
        Row: GalleryAlbumRow
        Insert: Partial<GalleryAlbumRow> & Pick<GalleryAlbumRow, 'slug' | 'title'>
        Update: Partial<GalleryAlbumRow>
        Relationships: []
      }
      gallery_items: {
        Row: GalleryItemRow
        Insert: Partial<GalleryItemRow> & Pick<GalleryItemRow, 'album_id' | 'media_id'>
        Update: Partial<Omit<GalleryItemRow, 'id' | 'album_id' | 'media_id' | 'created_at'>>
        Relationships: []
      }
      site_settings: {
        Row: SiteSettingRow
        Insert: Partial<SiteSettingRow> & Pick<SiteSettingRow, 'key' | 'value'>
        Update: Partial<Omit<SiteSettingRow, 'key'>>
        Relationships: []
      }
      mentor_availability: {
        Row: MentorAvailabilityRow
        Insert: Partial<MentorAvailabilityRow> & Pick<MentorAvailabilityRow, 'mentor_id' | 'starts_at' | 'ends_at'>
        Update: Partial<MentorAvailabilityRow>
        Relationships: []
      }
      public_youth_profiles: {
        Row: PublicYouthProfileRow
        Insert: Partial<PublicYouthProfileRow> & Pick<PublicYouthProfileRow, 'youth_profile_id' | 'public_name'>
        Update: Partial<PublicYouthProfileRow>
        Relationships: []
      }
      applications: {
        Row: ApplicationRow
        Insert: Partial<ApplicationRow> & Pick<ApplicationRow, 'opportunity_id' | 'full_name' | 'phone'>
        Update: Partial<ApplicationRow>
        Relationships: []
      }
      application_status_history: {
        Row: {
          id: number
          application_id: string
          from_status: SubmissionStatus | null
          to_status: SubmissionStatus
          public_message: string | null
          changed_by: string | null
          created_at: string
        }
        Insert: {
          application_id: string
          from_status?: SubmissionStatus | null
          to_status: SubmissionStatus
          public_message?: string | null
          changed_by?: string | null
          created_at?: string
        }
        Update: never
        Relationships: []
      }
      youth_profiles: {
        Row: YouthProfileRow
        Insert: Partial<YouthProfileRow> & Pick<YouthProfileRow, 'full_name' | 'date_of_birth' | 'phone'>
        Update: Partial<YouthProfileRow>
        Relationships: []
      }
      youth_talents: {
        Row: { id: string; youth_profile_id: string; category: string; details: string | null }
        Insert: { id?: string; youth_profile_id: string; category: string; details?: string | null }
        Update: never
        Relationships: []
      }
      youth_consents: {
        Row: {
          id: string
          youth_profile_id: string
          status: 'pending' | 'granted' | 'withdrawn'
          consented_at: string | null
          withdrawn_at: string | null
          evidence_path: string | null
          reviewed_by: string | null
          updated_at: string
        }
        Insert: {
          id?: string
          youth_profile_id: string
          status?: 'pending' | 'granted' | 'withdrawn'
          consented_at?: string | null
          withdrawn_at?: string | null
          evidence_path?: string | null
          reviewed_by?: string | null
          updated_at?: string
        }
        Update: {
          status?: 'pending' | 'granted' | 'withdrawn'
          consented_at?: string | null
          withdrawn_at?: string | null
          evidence_path?: string | null
          reviewed_by?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      volunteer_registrations: {
        Row: VolunteerRegistrationRow
        Insert: Partial<VolunteerRegistrationRow> & Pick<VolunteerRegistrationRow, 'full_name' | 'phone'>
        Update: Partial<VolunteerRegistrationRow>
        Relationships: []
      }
      appointments: {
        Row: AppointmentRow
        Insert: Partial<AppointmentRow> & Pick<AppointmentRow, 'full_name' | 'phone'>
        Update: Partial<AppointmentRow>
        Relationships: []
      }
      facility_requests: {
        Row: FacilityRequestRow
        Insert: Partial<FacilityRequestRow> & Pick<FacilityRequestRow, 'facility' | 'full_name' | 'phone' | 'purpose'>
        Update: Partial<FacilityRequestRow>
        Relationships: []
      }
      contact_messages: {
        Row: ContactMessageRow
        Insert: Partial<ContactMessageRow> & Pick<ContactMessageRow, 'full_name' | 'subject' | 'message'>
        Update: Partial<ContactMessageRow>
        Relationships: []
      }
      partnership_requests: {
        Row: PartnershipRequestRow
        Insert: Partial<PartnershipRequestRow> & Pick<PartnershipRequestRow, 'organization' | 'contact_name' | 'phone' | 'request_type' | 'proposal'>
        Update: Partial<PartnershipRequestRow>
        Relationships: []
      }
      notification_templates: {
        Row: NotificationTemplateRow
        Insert: Omit<NotificationTemplateRow, 'id' | 'created_at' | 'updated_at'> & { id?: string; created_at?: string; updated_at?: string }
        Update: Partial<Omit<NotificationTemplateRow, 'id' | 'key'>>
        Relationships: []
      }
      notification_deliveries: {
        Row: NotificationDeliveryRow
        Insert: Omit<NotificationDeliveryRow, 'id' | 'queued_at' | 'updated_at'> & { id?: string; queued_at?: string; updated_at?: string }
        Update: Partial<Omit<NotificationDeliveryRow, 'id' | 'queued_at'>>
        Relationships: []
      }
      program_applications: {
        Row: ProgramApplicationRow
        Insert: Omit<ProgramApplicationRow, 'id' | 'created_at' | 'updated_at'> & { id?: number; created_at?: string; updated_at?: string }
        Update: Partial<Omit<ProgramApplicationRow, 'id'>>
        Relationships: []
      }
      yndsedp_batches: {
        Row: YndsedpBatchRow
        Insert: Omit<YndsedpBatchRow, 'id' | 'created_at' | 'deadline' | 'interview_date'> & { id?: number; created_at?: string; deadline?: string | null; interview_date?: string | null }
        Update: Partial<Omit<YndsedpBatchRow, 'id'>>
        Relationships: []
      }
      program_content: {
        Row: ProgramContentRow
        Insert: Omit<ProgramContentRow, 'updated_at'> & { updated_at?: string }
        Update: Partial<Omit<ProgramContentRow, 'program_slug'>>
        Relationships: []
      }
      program_interviewers: {
        Row: ProgramInterviewerRow
        Insert: Omit<ProgramInterviewerRow, 'id' | 'created_at' | 'updated_at'> & { id?: number; created_at?: string; updated_at?: string }
        Update: Partial<Omit<ProgramInterviewerRow, 'id'>>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      is_active_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      consume_public_rate_limit: {
        Args: { p_scope: string; p_key_hash: string; p_window_seconds: number; p_request_limit: number }
        Returns: Array<{ allowed: boolean; retry_after_seconds: number }>
      }
    }
    Enums: { admin_role: 'admin' }
    CompositeTypes: Record<string, never>
  }
}
