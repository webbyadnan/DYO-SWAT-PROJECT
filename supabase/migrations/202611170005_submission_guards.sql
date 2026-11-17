begin;

create unique index applications_one_active_phone_per_opportunity
on public.applications (opportunity_id, phone)
where status <> 'archived';

create unique index youth_profiles_one_active_phone
on public.youth_profiles (phone)
where review_status <> 'archived';

create unique index volunteer_registrations_one_active_phone
on public.volunteer_registrations (phone)
where status <> 'archived';

comment on index public.applications_one_active_phone_per_opportunity is
  'Prevents duplicate active applications after API phone normalization.';

comment on index public.youth_profiles_one_active_phone is
  'Prevents duplicate active youth registry profiles after API phone normalization.';

comment on index public.volunteer_registrations_one_active_phone is
  'Prevents duplicate active volunteer registrations after API phone normalization.';

commit;
