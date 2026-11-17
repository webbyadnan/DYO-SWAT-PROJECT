begin;

create table public.opportunities (
  id uuid primary key default extensions.gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 3 and 180),
  summary text not null default '',
  description text not null default '',
  category text not null,
  organizer text not null,
  eligibility text not null default '',
  gender_requirement text not null default 'any' check (gender_requirement in ('any', 'female', 'male')),
  minimum_age smallint check (minimum_age between 10 and 100),
  maximum_age smallint check (maximum_age between 10 and 100),
  location text,
  total_seats integer check (total_seats is null or total_seats >= 0),
  application_opens_at timestamptz,
  application_deadline timestamptz,
  status public.opportunity_status not null default 'draft',
  application_fields jsonb not null default '[]'::jsonb check (jsonb_typeof(application_fields) = 'array'),
  official_source_url text,
  seo_title text,
  seo_description text,
  published_at timestamptz,
  created_by uuid references public.admin_profiles(user_id) on delete set null,
  updated_by uuid references public.admin_profiles(user_id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (minimum_age is null or maximum_age is null or minimum_age <= maximum_age),
  check (application_opens_at is null or application_deadline is null or application_opens_at <= application_deadline)
);

create table public.programs (
  id uuid primary key default extensions.gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null,
  summary text not null default '',
  description text not null default '',
  category text not null,
  publication_status public.publication_status not null default 'draft',
  featured boolean not null default false,
  cover_media_id uuid,
  published_at timestamptz,
  created_by uuid references public.admin_profiles(user_id) on delete set null,
  updated_by uuid references public.admin_profiles(user_id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.program_batches (
  id uuid primary key default extensions.gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  title text not null,
  registration_opens_at timestamptz,
  registration_deadline timestamptz,
  starts_at timestamptz,
  ends_at timestamptz,
  trainer_names text[] not null default '{}',
  venue text,
  capacity integer check (capacity is null or capacity >= 0),
  status public.opportunity_status not null default 'draft',
  completion_report text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (registration_opens_at is null or registration_deadline is null or registration_opens_at <= registration_deadline),
  check (starts_at is null or ends_at is null or starts_at <= ends_at)
);

create table public.events (
  id uuid primary key default extensions.gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null,
  summary text not null default '',
  description text not null default '',
  starts_at timestamptz not null,
  ends_at timestamptz,
  venue text,
  map_url text,
  capacity integer check (capacity is null or capacity >= 0),
  registration_enabled boolean not null default false,
  registration_deadline timestamptz,
  attendance_count integer check (attendance_count is null or attendance_count >= 0),
  audience_count integer check (audience_count is null or audience_count >= 0),
  publication_status public.publication_status not null default 'draft',
  cover_media_id uuid,
  published_at timestamptz,
  created_by uuid references public.admin_profiles(user_id) on delete set null,
  updated_by uuid references public.admin_profiles(user_id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (ends_at is null or starts_at <= ends_at)
);

create table public.applications (
  id uuid primary key default extensions.gen_random_uuid(),
  reference_number text not null unique default public.make_reference('APP'),
  opportunity_id uuid not null references public.opportunities(id) on delete restrict,
  full_name text not null,
  guardian_name text,
  date_of_birth date,
  gender text,
  phone text not null,
  email text,
  address text,
  district text not null default 'Swat',
  answers jsonb not null default '{}'::jsonb check (jsonb_typeof(answers) = 'object'),
  status public.submission_status not null default 'new',
  submitted_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.application_documents (
  id uuid primary key default extensions.gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  storage_path text not null unique,
  document_type text not null,
  original_filename text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes between 1 and 10485760),
  created_at timestamptz not null default timezone('utc', now())
);

create table public.application_status_history (
  id bigint generated by default as identity primary key,
  application_id uuid not null references public.applications(id) on delete cascade,
  from_status public.submission_status,
  to_status public.submission_status not null,
  public_message text,
  changed_by uuid references public.admin_profiles(user_id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.application_notes (
  id bigint generated by default as identity primary key,
  application_id uuid not null references public.applications(id) on delete cascade,
  note text not null check (char_length(note) between 1 and 4000),
  author_id uuid not null references public.admin_profiles(user_id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.event_registrations (
  id uuid primary key default extensions.gen_random_uuid(),
  reference_number text not null unique default public.make_reference('EVT'),
  event_id uuid not null references public.events(id) on delete restrict,
  full_name text not null,
  phone text not null,
  email text,
  age smallint check (age is null or age between 10 and 100),
  status public.request_status not null default 'new',
  submitted_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.event_reports (
  id uuid primary key default extensions.gen_random_uuid(),
  event_id uuid not null unique references public.events(id) on delete cascade,
  report_text text not null default '',
  attendance_count integer check (attendance_count is null or attendance_count >= 0),
  audience_count integer check (audience_count is null or audience_count >= 0),
  publication_status public.publication_status not null default 'draft',
  updated_by uuid references public.admin_profiles(user_id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.event_partners (
  id uuid primary key default extensions.gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null,
  website_url text,
  logo_media_id uuid,
  display_order integer not null default 0,
  unique (event_id, name)
);

create table public.youth_profiles (
  id uuid primary key default extensions.gen_random_uuid(),
  reference_number text not null unique default public.make_reference('YTH'),
  full_name text not null,
  guardian_name text,
  date_of_birth date not null,
  gender text,
  phone text not null,
  email text,
  address text,
  district text not null default 'Swat',
  biography text,
  achievements text,
  evidence jsonb not null default '[]'::jsonb check (jsonb_typeof(evidence) = 'array'),
  review_status public.submission_status not null default 'new',
  submitted_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.youth_talents (
  id uuid primary key default extensions.gen_random_uuid(),
  youth_profile_id uuid not null references public.youth_profiles(id) on delete cascade,
  category text not null,
  details text,
  unique (youth_profile_id, category)
);

create table public.youth_consents (
  id uuid primary key default extensions.gen_random_uuid(),
  youth_profile_id uuid not null unique references public.youth_profiles(id) on delete cascade,
  status public.consent_status not null default 'pending',
  consented_at timestamptz,
  withdrawn_at timestamptz,
  evidence_path text,
  reviewed_by uuid references public.admin_profiles(user_id) on delete set null,
  updated_at timestamptz not null default timezone('utc', now()),
  check ((status <> 'granted') or consented_at is not null),
  check ((status <> 'withdrawn') or withdrawn_at is not null)
);

create table public.public_youth_profiles (
  youth_profile_id uuid primary key references public.youth_profiles(id) on delete cascade,
  public_name text not null,
  public_biography text not null default '',
  public_achievements text not null default '',
  portrait_media_id uuid,
  is_published boolean not null default false,
  published_at timestamptz,
  updated_by uuid references public.admin_profiles(user_id) on delete set null,
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.volunteer_registrations (
  id uuid primary key default extensions.gen_random_uuid(),
  reference_number text not null unique default public.make_reference('VOL'),
  full_name text not null,
  phone text not null,
  email text,
  date_of_birth date,
  interests text[] not null default '{}',
  availability text,
  skills text,
  status public.submission_status not null default 'new',
  submitted_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.contribution_requests (
  id uuid primary key default extensions.gen_random_uuid(),
  reference_number text not null unique default public.make_reference('CON'),
  contribution_type text not null check (contribution_type in ('volunteering', 'donation', 'public_participation', 'other')),
  full_name text not null,
  organization text,
  phone text not null,
  email text,
  message text not null,
  status public.request_status not null default 'new',
  submitted_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

commit;
