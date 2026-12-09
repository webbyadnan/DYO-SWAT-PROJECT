begin;

-- Replace the legacy "Youth Next Gen Digital Skill Hub" opportunity with the
-- real YNDSEDP program while keeping the same row (and therefore the same id).
update public.opportunities
set
  slug = 'yndsedp-2026',
  title = 'Youth NexGen Digital Skills & Entrepreneurship Development Program (YNDSEDP)',
  summary = 'A free one-month digital skills and entrepreneurship program for the youth and entrepreneurs of District Swat. Course 1 covers basic ICT; Course 2 covers entrepreneurship and e-commerce.',
  description = 'District Administration & District Youth Affairs Swat, in collaboration with GFix Digital, is delivering a free one-month training program for the youth and entrepreneurs of Swat. Course 1 builds practical ICT skills (MS Office, internet usage, AI awareness and graphics design). Course 2 develops entrepreneurship and e-commerce skills, including online selling, product photography, product listing and business digitalisation.',
  category = 'Courses & training',
  organizer = 'District Administration & District Youth Affairs Swat',
  eligibility = 'Youth, students and entrepreneurs of District Swat (male & female). Course 1 is open to learners interested in digital skills; Course 2 is for existing entrepreneurs, shopkeepers and business owners.',
  gender_requirement = 'any',
  minimum_age = null,
  maximum_age = null,
  location = 'Near Grassy Ground, DYO Office, Swat',
  total_seats = null,
  application_deadline = null,
  status = 'open',
  application_fields = '[]'::jsonb,
  official_source_url = null,
  updated_at = now()
where slug = 'youth-next-gen-digital-skill-hub'
  and not exists (
    select 1 from public.opportunities where slug = 'yndsedp-2026'
  );

-- Keep the migration idempotent: normalise the canonical row on every run.
update public.opportunities
set
  title = 'Youth NexGen Digital Skills & Entrepreneurship Development Program (YNDSEDP)',
  summary = 'A free one-month digital skills and entrepreneurship program for the youth and entrepreneurs of District Swat. Course 1 covers basic ICT; Course 2 covers entrepreneurship and e-commerce.',
  description = 'District Administration & District Youth Affairs Swat, in collaboration with GFix Digital, is delivering a free one-month training program for the youth and entrepreneurs of Swat. Course 1 builds practical ICT skills (MS Office, internet usage, AI awareness and graphics design). Course 2 develops entrepreneurship and e-commerce skills, including online selling, product photography, product listing and business digitalisation.',
  category = 'Courses & training',
  organizer = 'District Administration & District Youth Affairs Swat',
  eligibility = 'Youth, students and entrepreneurs of District Swat (male & female). Course 1 is open to learners interested in digital skills; Course 2 is for existing entrepreneurs, shopkeepers and business owners.',
  gender_requirement = 'any',
  minimum_age = null,
  maximum_age = null,
  location = 'Near Grassy Ground, DYO Office, Swat',
  total_seats = null,
  application_deadline = null,
  status = 'open',
  application_fields = '[]'::jsonb,
  official_source_url = null,
  updated_at = now()
where slug = 'yndsedp-2026';

-- Remove the obsolete NextGen wording from the public program record.
update public.programs
set
  summary = 'A free one-month digital skills and entrepreneurship program for the youth and entrepreneurs of District Swat, delivered by District Youth Affairs Swat with GFix Digital. Course 1: Basic Information Communication Technology (ICT). Course 2: Advanced Course - Entrepreneurship and E-Commerce.',
  description = 'A free one-month digital skills and entrepreneurship program for the youth and entrepreneurs of District Swat, delivered by District Youth Affairs Swat with GFix Digital. Course 1: Basic Information Communication Technology (ICT). Course 2: Advanced Course - Entrepreneurship and E-Commerce.',
  updated_at = now()
where slug = 'yndsedp-2026';

-- Normalise the stored program content: fix the title typo, backfill the
-- public subtitle, and persist the legacy keys the public UI understands.
update public.program_content
set
  content = jsonb_set(
    jsonb_set(
      jsonb_set(content, '{title}', to_jsonb('Youth NexGen Digital Skills & Entrepreneurship Development Program (YNDSEDP)'::text), true),
      '{subtitle}',
      to_jsonb(coalesce(content->>'subtitle', content->>'description', 'Equipping the youth and entrepreneurs of District Swat with practical digital skills, e-commerce knowledge and freelancing readiness.'::text)),
      true
    ),
    '{whatsappGroupUrl}',
    to_jsonb(coalesce(content->>'whatsappGroupUrl', content->'closedNotice'->>'whatsappUrl', 'https://chat.whatsapp.com/'::text)),
    true
  ),
  updated_at = now()
where program_slug = 'yndsedp-2026';

commit;
