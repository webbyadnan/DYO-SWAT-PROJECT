begin;

create extension if not exists pgcrypto with schema extensions;

create type public.admin_role as enum ('admin');
create type public.publication_status as enum ('draft', 'scheduled', 'published', 'archived');
create type public.opportunity_status as enum ('draft', 'open', 'closed', 'completed', 'archived');
create type public.submission_status as enum ('new', 'under_review', 'needs_information', 'shortlisted', 'approved', 'rejected', 'archived');
create type public.request_status as enum ('new', 'in_progress', 'awaiting_applicant', 'confirmed', 'completed', 'cancelled', 'archived');
create type public.consent_status as enum ('pending', 'granted', 'withdrawn');
create type public.media_status as enum ('draft', 'ready', 'published', 'archived');
create type public.delivery_status as enum ('queued', 'sending', 'sent', 'failed', 'cancelled');

create sequence public.submission_reference_sequence start with 1000;

create or replace function public.make_reference(prefix text)
returns text
language sql
volatile
set search_path = ''
as $$
  select upper(regexp_replace(prefix, '[^a-zA-Z0-9]', '', 'g'))
    || '-' || to_char(timezone('utc', now()), 'YY')
    || '-' || lpad(nextval('public.submission_reference_sequence')::text, 6, '0');
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table public.admin_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role public.admin_role not null default 'admin',
  display_name text not null check (char_length(display_name) between 2 and 120),
  is_active boolean not null default true,
  invited_by uuid references public.admin_profiles(user_id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create or replace function public.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_profiles
    where user_id = auth.uid()
      and role = 'admin'
      and is_active = true
  );
$$;

revoke all on function public.make_reference(text) from public, anon, authenticated;
grant execute on function public.make_reference(text) to authenticated, service_role;
revoke all on function public.is_active_admin() from public;
grant execute on function public.is_active_admin() to authenticated, service_role;

create trigger admin_profiles_set_updated_at
before update on public.admin_profiles
for each row execute function public.set_updated_at();

comment on function public.is_active_admin() is 'Security-definer authorization check used by RLS. Hidden routes are never treated as authentication.';
comment on table public.admin_profiles is 'Invite-only DYO administrators. The application has one full-access admin role.';

commit;
