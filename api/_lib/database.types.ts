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
  published_at: string | null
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
  published_at: string | null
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
}

type EventRow = {
  id: string
  slug: string
  title: string
  summary: string
  description: string
  starts_at: string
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
  published_at: string | null
}

type NewsPostRow = {
  id: string
  slug: string
  title: string
  excerpt: string
  body: string
  category: string
  cover_media_id: string | null
  publication_status: PublicationStatus
  published_at: string | null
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
  status: 'draft' | 'ready' | 'published' | 'archived'
}

type OfficerRow = {
  id: string
  name: string
  title: string
  biography: string
  term_started_on: string | null
  term_ended_on: string | null
  portrait_media_id: string | null
  is_current: boolean
  publication_status: PublicationStatus
  display_order: number
}

type ServiceRow = {
  id: string
  slug: string
  title: string
  summary: string
  description: string
  service_type: string
  request_action: string | null
  publication_status: PublicationStatus
  display_order: number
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
  portrait_media_id: string | null
  is_published: boolean
  published_at: string | null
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
  submitted_at: string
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
        Insert: Partial<EventRow> & Pick<EventRow, 'slug' | 'title' | 'starts_at'>
        Update: Partial<EventRow>
        Relationships: []
      }
      news_posts: {
        Row: NewsPostRow
        Insert: Partial<NewsPostRow> & Pick<NewsPostRow, 'slug' | 'title'>
        Update: Partial<NewsPostRow>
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
        }
        Insert: {
          id?: string
          youth_profile_id: string
          status?: 'pending' | 'granted' | 'withdrawn'
          consented_at?: string | null
        }
        Update: never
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
      contact_messages: {
        Row: ContactMessageRow
        Insert: Partial<ContactMessageRow> & Pick<ContactMessageRow, 'full_name' | 'subject' | 'message'>
        Update: Partial<ContactMessageRow>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      is_active_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
    }
    Enums: { admin_role: 'admin' }
    CompositeTypes: Record<string, never>
  }
}
