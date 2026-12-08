begin;

create table public.program_applications (
  id serial primary key,
  registration_id varchar(50) unique not null,
  program_slug varchar(100) not null default 'yndsedp-2026',
  program_title varchar(255) not null default 'Youth NexGen Digital Skills & Entrepreneurship Development Program (YNDSEDP)',
  course_applied varchar(255) not null,
  full_name varchar(200) not null,
  father_name varchar(200) not null,
  email varchar(200),
  cnic varchar(50),
  gender varchar(20),
  qualification varchar(100),
  whatsapp varchar(50),
  domicile_url text,
  domicile_filename varchar(255),
  status varchar(50) not null default 'Applied',
  batch_number int not null default 1,
  interview_date date default '2026-09-29',
  interview_status varchar(50) not null default 'Pending',
  interview_score int,
  interview_rubric jsonb not null default '{}'::jsonb,
  interview_notes text,
  interviewer_name varchar(100),
  interviewer_id integer,
  interviewer_email varchar(255),
  interview_claimed_by varchar(100),
  interview_claimed_by_name varchar(150),
  interview_claimed_at timestamptz,
  confirmation boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index idx_prog_app_reg_id on public.program_applications(registration_id);
create index idx_prog_app_slug on public.program_applications(program_slug);
create index idx_prog_app_course on public.program_applications(course_applied);
create index idx_prog_app_cnic on public.program_applications(cnic);
create index idx_prog_app_whatsapp on public.program_applications(whatsapp);
create index idx_prog_app_status on public.program_applications(status);
create index idx_prog_app_batch on public.program_applications(batch_number);
create index idx_prog_app_interview_status on public.program_applications(interview_status);
create index idx_prog_app_created on public.program_applications(created_at desc);

alter table public.program_applications enable row level security;
alter table public.program_applications force row level security;
revoke all on public.program_applications from anon, authenticated;

create table public.yndsedp_batches (
  id serial primary key,
  program_slug varchar(100) not null default 'yndsedp-2026',
  batch_number int not null,
  created_at timestamptz not null default timezone('utc', now()),
  unique(program_slug, batch_number)
);

alter table public.yndsedp_batches enable row level security;
alter table public.yndsedp_batches force row level security;
revoke all on public.yndsedp_batches from anon, authenticated;

create table public.program_content (
  program_slug varchar(100) primary key,
  content jsonb not null,
  updated_at timestamptz not null default timezone('utc', now()),
  updated_by varchar(100)
);

alter table public.program_content enable row level security;
alter table public.program_content force row level security;
revoke all on public.program_content from anon, authenticated;

create table public.program_interviewers (
  id serial primary key,
  full_name varchar(160) not null,
  email varchar(255) not null unique,
  role_title varchar(100) not null default 'Interviewer',
  password_hash text not null,
  active boolean not null default true,
  must_change_password boolean not null default true,
  last_login_at timestamptz,
  created_by text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.program_interviewers enable row level security;
alter table public.program_interviewers force row level security;
revoke all on public.program_interviewers from anon, authenticated;

insert into public.site_settings (key, value, description, is_public)
values (
  'yndsedp_form_status',
  '"closed"'::jsonb,
  'YNDSEDP public registration form status (open or closed)',
  true
)
on conflict (key) do nothing;

commit;
