begin;

create table public.mentors (
  id uuid primary key default extensions.gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null,
  title text not null,
  biography text not null default '',
  expertise text[] not null default '{}',
  portrait_media_id uuid,
  publication_status public.publication_status not null default 'draft',
  display_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.mentor_availability (
  id uuid primary key default extensions.gen_random_uuid(),
  mentor_id uuid not null references public.mentors(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  is_available boolean not null default true,
  check (starts_at < ends_at),
  unique (mentor_id, starts_at, ends_at)
);

create table public.appointments (
  id uuid primary key default extensions.gen_random_uuid(),
  reference_number text not null unique default public.make_reference('APT'),
  mentor_id uuid references public.mentors(id) on delete set null,
  request_type text not null default 'mentor_appointment',
  full_name text not null,
  phone text not null,
  email text,
  preferred_at timestamptz,
  message text not null default '',
  status public.request_status not null default 'new',
  assigned_to uuid references public.admin_profiles(user_id) on delete set null,
  internal_notes text,
  submitted_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.facility_requests (
  id uuid primary key default extensions.gen_random_uuid(),
  reference_number text not null unique default public.make_reference('FAC'),
  facility text not null,
  full_name text not null,
  organization text,
  phone text not null,
  email text,
  requested_start timestamptz,
  requested_end timestamptz,
  participant_count integer check (participant_count is null or participant_count >= 1),
  purpose text not null,
  status public.request_status not null default 'new',
  assigned_to uuid references public.admin_profiles(user_id) on delete set null,
  internal_notes text,
  submitted_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (requested_start is null or requested_end is null or requested_start < requested_end)
);

create table public.news_posts (
  id uuid primary key default extensions.gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null,
  excerpt text not null default '',
  body text not null default '',
  category text not null default 'news',
  cover_media_id uuid,
  publication_status public.publication_status not null default 'draft',
  published_at timestamptz,
  created_by uuid references public.admin_profiles(user_id) on delete set null,
  updated_by uuid references public.admin_profiles(user_id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.notices (
  id uuid primary key default extensions.gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null,
  body text not null default '',
  document_url text,
  is_urgent boolean not null default false,
  publication_status public.publication_status not null default 'draft',
  published_at timestamptz,
  expires_at timestamptz,
  created_by uuid references public.admin_profiles(user_id) on delete set null,
  updated_by uuid references public.admin_profiles(user_id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.projects (
  id uuid primary key default extensions.gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null,
  summary text not null default '',
  description text not null default '',
  starts_on date,
  ends_on date,
  cover_media_id uuid,
  publication_status public.publication_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (starts_on is null or ends_on is null or starts_on <= ends_on)
);

create table public.reports (
  id uuid primary key default extensions.gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null,
  report_type text not null,
  reporting_period text,
  summary text not null default '',
  document_url text,
  publication_status public.publication_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.media_assets (
  id uuid primary key default extensions.gen_random_uuid(),
  imagekit_file_id text not null unique,
  imagekit_path text not null unique,
  url text not null,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  alt_text text not null default '',
  caption text,
  credit text,
  status public.media_status not null default 'draft',
  uploaded_by uuid references public.admin_profiles(user_id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.gallery_albums (
  id uuid primary key default extensions.gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null,
  description text not null default '',
  cover_media_id uuid references public.media_assets(id) on delete set null,
  publication_status public.publication_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.gallery_items (
  id uuid primary key default extensions.gen_random_uuid(),
  album_id uuid not null references public.gallery_albums(id) on delete cascade,
  media_id uuid not null references public.media_assets(id) on delete restrict,
  display_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  unique (album_id, media_id)
);

alter table public.programs add constraint programs_cover_media_fk foreign key (cover_media_id) references public.media_assets(id) on delete set null;
alter table public.events add constraint events_cover_media_fk foreign key (cover_media_id) references public.media_assets(id) on delete set null;
alter table public.event_partners add constraint event_partners_logo_media_fk foreign key (logo_media_id) references public.media_assets(id) on delete set null;
alter table public.public_youth_profiles add constraint public_youth_portrait_media_fk foreign key (portrait_media_id) references public.media_assets(id) on delete set null;
alter table public.mentors add constraint mentors_portrait_media_fk foreign key (portrait_media_id) references public.media_assets(id) on delete set null;
alter table public.news_posts add constraint news_cover_media_fk foreign key (cover_media_id) references public.media_assets(id) on delete set null;
alter table public.projects add constraint projects_cover_media_fk foreign key (cover_media_id) references public.media_assets(id) on delete set null;

create table public.officers (
  id uuid primary key default extensions.gen_random_uuid(),
  name text not null,
  title text not null default 'District Youth Officer, Swat',
  biography text not null default '',
  term_started_on date,
  term_ended_on date,
  portrait_media_id uuid references public.media_assets(id) on delete set null,
  is_current boolean not null default false,
  publication_status public.publication_status not null default 'draft',
  display_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (term_started_on is null or term_ended_on is null or term_started_on <= term_ended_on),
  check (not is_current or term_ended_on is null)
);

create unique index officers_one_current_idx on public.officers (is_current) where is_current = true;

create table public.services (
  id uuid primary key default extensions.gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null,
  summary text not null default '',
  description text not null default '',
  service_type text not null,
  request_action text,
  publication_status public.publication_status not null default 'draft',
  display_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.site_settings (
  key text primary key check (key ~ '^[a-z0-9]+(?:[._-][a-z0-9]+)*$'),
  value jsonb not null,
  description text,
  is_public boolean not null default false,
  updated_by uuid references public.admin_profiles(user_id) on delete set null,
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.contact_messages (
  id uuid primary key default extensions.gen_random_uuid(),
  reference_number text not null unique default public.make_reference('MSG'),
  message_type text not null default 'contact' check (message_type in ('contact', 'complaint', 'suggestion')),
  full_name text not null,
  phone text,
  email text,
  subject text not null,
  message text not null,
  status public.request_status not null default 'new',
  assigned_to uuid references public.admin_profiles(user_id) on delete set null,
  internal_notes text,
  submitted_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.partnership_requests (
  id uuid primary key default extensions.gen_random_uuid(),
  reference_number text not null unique default public.make_reference('PAR'),
  organization text not null,
  contact_name text not null,
  phone text not null,
  email text,
  request_type text not null,
  proposal text not null,
  status public.request_status not null default 'new',
  assigned_to uuid references public.admin_profiles(user_id) on delete set null,
  internal_notes text,
  submitted_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.notification_templates (
  id uuid primary key default extensions.gen_random_uuid(),
  key text not null unique,
  channel text not null default 'email' check (channel in ('email', 'sms')),
  subject_template text,
  body_template text not null,
  is_active boolean not null default true,
  updated_by uuid references public.admin_profiles(user_id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.notification_deliveries (
  id uuid primary key default extensions.gen_random_uuid(),
  template_id uuid references public.notification_templates(id) on delete set null,
  channel text not null check (channel in ('email', 'sms')),
  recipient_masked text not null,
  provider_message_id text,
  status public.delivery_status not null default 'queued',
  failure_code text,
  failure_message text,
  idempotency_key text not null unique,
  attempts smallint not null default 0 check (attempts >= 0),
  queued_at timestamptz not null default timezone('utc', now()),
  sent_at timestamptz,
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.audit_logs (
  id bigint generated by default as identity primary key,
  actor_id uuid references public.admin_profiles(user_id) on delete set null,
  request_id uuid,
  action text not null,
  entity_type text not null,
  entity_id text,
  before_summary jsonb,
  after_summary jsonb,
  ip_hash text,
  created_at timestamptz not null default timezone('utc', now())
);

create index applications_status_submitted_idx on public.applications (status, submitted_at desc);
create index youth_profiles_status_submitted_idx on public.youth_profiles (review_status, submitted_at desc);
create index volunteer_status_submitted_idx on public.volunteer_registrations (status, submitted_at desc);
create index events_publication_starts_idx on public.events (publication_status, starts_at);
create index opportunities_status_deadline_idx on public.opportunities (status, application_deadline);
create index content_news_published_idx on public.news_posts (publication_status, published_at desc);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
create index notification_deliveries_status_idx on public.notification_deliveries (status, queued_at desc);

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'opportunities', 'programs', 'program_batches', 'events', 'applications',
    'application_notes', 'event_registrations', 'event_reports', 'youth_profiles',
    'youth_consents', 'public_youth_profiles', 'volunteer_registrations',
    'contribution_requests', 'mentors', 'appointments', 'facility_requests',
    'news_posts', 'notices', 'projects', 'reports', 'media_assets', 'gallery_albums',
    'officers', 'services', 'contact_messages', 'partnership_requests',
    'notification_templates', 'notification_deliveries'
  ]
  loop
    execute format(
      'create trigger %I_set_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      table_name,
      table_name
    );
  end loop;
end $$;

commit;
