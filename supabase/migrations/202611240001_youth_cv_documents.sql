begin;

create table if not exists public.youth_documents (
  id uuid primary key default extensions.gen_random_uuid(),
  youth_profile_id uuid not null references public.youth_profiles(id) on delete cascade,
  storage_path text not null unique,
  document_type text not null default 'cv',
  original_filename text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes between 1 and 5242880),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists youth_documents_profile_idx on public.youth_documents (youth_profile_id);

alter table public.youth_documents enable row level security;

create policy "youth_documents_admin_select" on public.youth_documents
  for select to authenticated
  using (exists (select 1 from public.admin_profiles ap where ap.user_id = auth.uid() and ap.is_active = true));

create policy "youth_documents_admin_insert" on public.youth_documents
  for insert to authenticated
  with check (exists (select 1 from public.admin_profiles ap where ap.user_id = auth.uid() and ap.is_active = true));

create policy "youth_documents_admin_delete" on public.youth_documents
  for delete to authenticated
  using (exists (select 1 from public.admin_profiles ap where ap.user_id = auth.uid() and ap.is_active = true));

commit;
