begin;

alter table public.public_youth_profiles
  add column if not exists age_group text not null default 'Youth'
  check (age_group in ('Youth', 'Ex-Youth'));

update public.public_youth_profiles publication
set age_group = case
  when extract(year from age(current_date, profile.date_of_birth)) >= 30 then 'Ex-Youth'
  else 'Youth'
end
from public.youth_profiles profile
where profile.id = publication.youth_profile_id;

commit;
