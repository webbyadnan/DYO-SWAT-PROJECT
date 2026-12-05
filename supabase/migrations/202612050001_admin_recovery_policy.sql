begin;

insert into public.site_settings (key, value, description, is_public)
values (
  'security',
  jsonb_build_object(
    'recoveryEmail', 'admin@youthaffairsswat.com',
    'maxIncorrectAttempts', '3',
    'lockHours', '24'
  ),
  'Administrator recovery policy',
  false
)
on conflict (key) do update set
  value = public.site_settings.value || excluded.value,
  description = excluded.description,
  is_public = false,
  updated_at = timezone('utc', now());

commit;
