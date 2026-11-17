-- Safe local-development seed. It contains no real people, phone numbers or official claims.
-- An administrator is not seeded because admin_profiles must reference a real invited auth.users row.

insert into public.site_settings (key, value, description, is_public)
values
  ('office.contact', '{"phone":"Demo only","email":"demo@example.invalid"}', 'Replace with reviewed DYO contact information.', true),
  ('office.hours', '{"days":"Monday to Friday","opens":"09:00","closes":"17:00"}', 'Demo office hours.', true),
  ('homepage.urgent_banner', '{"enabled":false,"message":""}', 'Homepage urgent announcement.', true)
on conflict (key) do nothing;

insert into public.programs (slug, title, summary, description, category, publication_status)
values (
  'demo-digital-skills',
  'Demo Digital Skills Program',
  'Demonstration record for local development only.',
  'This content is not an official announcement.',
  'Digital skills',
  'draft'
)
on conflict (slug) do nothing;

insert into public.opportunities (
  slug, title, summary, description, category, organizer, eligibility, status
)
values (
  'demo-training-opportunity',
  'Demo Training Opportunity',
  'Demonstration record for local development only.',
  'This content is intentionally unpublished and must not be presented as official DYO information.',
  'Training',
  'DYO Swat — demo data',
  'Demo eligibility only',
  'draft'
)
on conflict (slug) do nothing;
