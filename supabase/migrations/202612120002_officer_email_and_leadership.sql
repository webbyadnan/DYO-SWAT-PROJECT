begin;

alter table public.officers
  add column if not exists email text;

alter table public.officers
  drop constraint if exists officers_email_format_check;

alter table public.officers
  add constraint officers_email_format_check
  check (email is null or email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$');

update public.officers
set
  name = 'Mr. Haider Ali',
  title = 'District Youth Officer Swat',
  email = 'youthofficeswat@gmail.com',
  updated_at = timezone('utc', now())
where is_current = true;

update public.site_settings
set
  value = jsonb_set(
    jsonb_set(value, '{leader2Name}', to_jsonb('Mr. Haider Ali'::text), true),
    '{leader2Title}', to_jsonb('District Youth Officer Swat'::text), true
  ),
  updated_at = timezone('utc', now())
where key = 'homepage';

commit;
