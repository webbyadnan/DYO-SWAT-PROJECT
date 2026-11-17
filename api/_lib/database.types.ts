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

type OpportunityRow = {
  id: string
  slug: string
  status: 'draft' | 'open' | 'closed' | 'completed' | 'archived'
  application_opens_at: string | null
  application_deadline: string | null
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
        Insert: Partial<OpportunityRow> & Pick<OpportunityRow, 'slug'>
        Update: Partial<OpportunityRow>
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
