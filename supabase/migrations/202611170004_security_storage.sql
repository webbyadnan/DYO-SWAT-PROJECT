begin;

create or replace function public.enforce_public_youth_consent()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.is_published and not exists (
    select 1
    from public.youth_profiles profile
    join public.youth_consents consent on consent.youth_profile_id = profile.id
    where profile.id = new.youth_profile_id
      and profile.review_status = 'approved'
      and consent.status = 'granted'
  ) then
    raise exception 'A youth profile requires approved review and granted consent before publication.'
      using errcode = '23514';
  end if;

  if new.is_published and new.published_at is null then
    new.published_at = timezone('utc', now());
  end if;

  return new;
end;
$$;

create trigger public_youth_profiles_enforce_consent
before insert or update on public.public_youth_profiles
for each row execute function public.enforce_public_youth_consent();

create or replace function public.is_youth_profile_public(profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.public_youth_profiles public_profile
    join public.youth_profiles private_profile
      on private_profile.id = public_profile.youth_profile_id
    join public.youth_consents consent
      on consent.youth_profile_id = public_profile.youth_profile_id
    where public_profile.youth_profile_id = profile_id
      and public_profile.is_published = true
      and public_profile.published_at is not null
      and private_profile.review_status = 'approved'
      and consent.status = 'granted'
  );
$$;

revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.enforce_public_youth_consent() from public, anon, authenticated;
revoke all on function public.is_youth_profile_public(uuid) from public;
grant execute on function public.is_youth_profile_public(uuid) to anon, authenticated, service_role;
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant usage on schema public to anon, authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'admin_profiles', 'opportunities', 'programs', 'program_batches', 'events',
    'applications', 'application_documents', 'application_status_history',
    'application_notes', 'event_registrations', 'event_reports', 'event_partners',
    'youth_profiles', 'youth_talents', 'youth_consents', 'public_youth_profiles',
    'volunteer_registrations', 'contribution_requests', 'mentors',
    'mentor_availability', 'appointments', 'facility_requests', 'news_posts',
    'notices', 'projects', 'reports', 'media_assets', 'gallery_albums',
    'gallery_items', 'officers', 'services', 'site_settings', 'contact_messages',
    'partnership_requests', 'notification_templates', 'notification_deliveries',
    'audit_logs'
  ]
  loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('alter table public.%I force row level security', table_name);
    execute format(
      'create policy %I on public.%I for all to authenticated using ((select public.is_active_admin())) with check ((select public.is_active_admin()))',
      table_name || '_active_admin_all',
      table_name
    );
  end loop;
end $$;

grant select on public.opportunities, public.programs, public.program_batches,
  public.events, public.event_reports, public.event_partners,
  public.public_youth_profiles, public.youth_talents,
  public.mentors, public.mentor_availability, public.news_posts, public.notices,
  public.projects, public.reports, public.media_assets, public.gallery_albums,
  public.gallery_items, public.officers, public.services, public.site_settings
to anon, authenticated;

create policy opportunities_public_read on public.opportunities
for select to anon, authenticated
using (published_at is not null and status in ('open', 'closed', 'completed'));

create policy programs_public_read on public.programs
for select to anon, authenticated
using (publication_status = 'published' and published_at is not null);

create policy program_batches_public_read on public.program_batches
for select to anon, authenticated
using (exists (
  select 1 from public.programs
  where programs.id = program_batches.program_id
    and programs.publication_status = 'published'
    and programs.published_at is not null
));

create policy events_public_read on public.events
for select to anon, authenticated
using (publication_status = 'published' and published_at is not null);

create policy event_reports_public_read on public.event_reports
for select to anon, authenticated
using (publication_status = 'published' and exists (
  select 1 from public.events
  where events.id = event_reports.event_id
    and events.publication_status = 'published'
));

create policy event_partners_public_read on public.event_partners
for select to anon, authenticated
using (exists (
  select 1 from public.events
  where events.id = event_partners.event_id
    and events.publication_status = 'published'
));

create policy public_youth_profiles_read on public.public_youth_profiles
for select to anon, authenticated
using ((select public.is_youth_profile_public(youth_profile_id)));

create policy youth_talents_public_read on public.youth_talents
for select to anon, authenticated
using ((select public.is_youth_profile_public(youth_profile_id)));

create policy mentors_public_read on public.mentors
for select to anon, authenticated
using (publication_status = 'published');

create policy mentor_availability_public_read on public.mentor_availability
for select to anon, authenticated
using (is_available = true and starts_at > timezone('utc', now()) and exists (
  select 1 from public.mentors
  where mentors.id = mentor_availability.mentor_id
    and mentors.publication_status = 'published'
));

create policy news_posts_public_read on public.news_posts
for select to anon, authenticated
using (publication_status = 'published' and published_at is not null);

create policy notices_public_read on public.notices
for select to anon, authenticated
using (
  publication_status = 'published'
  and published_at is not null
  and (expires_at is null or expires_at > timezone('utc', now()))
);

create policy projects_public_read on public.projects
for select to anon, authenticated
using (publication_status = 'published' and published_at is not null);

create policy reports_public_read on public.reports
for select to anon, authenticated
using (publication_status = 'published' and published_at is not null);

create policy media_assets_public_read on public.media_assets
for select to anon, authenticated
using (status = 'published');

create policy gallery_albums_public_read on public.gallery_albums
for select to anon, authenticated
using (publication_status = 'published' and published_at is not null);

create policy gallery_items_public_read on public.gallery_items
for select to anon, authenticated
using (exists (
  select 1
  from public.gallery_albums album
  join public.media_assets media on media.id = gallery_items.media_id
  where album.id = gallery_items.album_id
    and album.publication_status = 'published'
    and media.status = 'published'
));

create policy officers_public_read on public.officers
for select to anon, authenticated
using (publication_status = 'published');

create policy services_public_read on public.services
for select to anon, authenticated
using (publication_status = 'published');

create policy site_settings_public_read on public.site_settings
for select to anon, authenticated
using (is_public = true);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'application-documents',
  'application-documents',
  false,
  10485760,
  array['application/pdf', 'image/jpeg', 'image/png']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy application_documents_admin_read
on storage.objects for select to authenticated
using (bucket_id = 'application-documents' and (select public.is_active_admin()));

create policy application_documents_admin_update
on storage.objects for update to authenticated
using (bucket_id = 'application-documents' and (select public.is_active_admin()))
with check (bucket_id = 'application-documents' and (select public.is_active_admin()));

create policy application_documents_admin_delete
on storage.objects for delete to authenticated
using (bucket_id = 'application-documents' and (select public.is_active_admin()));

comment on table public.applications is 'Private submissions. Public clients submit and check status only through validated server endpoints.';
comment on table public.youth_profiles is 'Private youth registry source data; never grant public read access.';
comment on table public.public_youth_profiles is 'Admin-curated projection publishable only after approved review and granted consent.';
comment on table public.application_documents is 'Metadata for private files stored in the application-documents Supabase Storage bucket.';

commit;
