begin;

-- Keep the YNDSEDP public application card and its long-term program record
-- on the same reviewed Media Library image. Existing administrator choices
-- are never overwritten.
with cover as (
  select id
  from public.media_assets
  where status = 'published'
    and file_name = 'Next Gen hub'
  order by updated_at desc
  limit 1
)
update public.opportunities
set cover_media_id = cover.id,
    updated_at = now()
from cover
where opportunities.slug = 'yndsedp-2026'
  and opportunities.cover_media_id is null;

with cover as (
  select id
  from public.media_assets
  where status = 'published'
    and file_name = 'Next Gen hub'
  order by updated_at desc
  limit 1
)
update public.programs
set cover_media_id = cover.id,
    updated_at = now()
from cover
where programs.slug = 'yndsedp-2026'
  and programs.cover_media_id is null;

-- Correct the newly prepared Batch 5 schedule and replace legacy Batch 4
-- closed-state copy. The dedicated program workspace is the canonical source
-- for the public opportunity/program listings.
update public.yndsedp_batches
set deadline = '2026-12-31',
    interview_date = '2026-12-31'
where program_slug = 'yndsedp-2026'
  and batch_number = 5
  and (deadline = '2026-12-30' or interview_date = '2026-12-30');

update public.program_content
set content = jsonb_set(
    jsonb_set(
      jsonb_set(
        jsonb_set(
          content,
          '{closedNotice,badge}',
          to_jsonb('Admissions Closed'::text),
          true
        ),
        '{closedNotice,title}',
        to_jsonb('Batch 5 Admissions Will Start Soon'::text),
        true
      ),
      '{closedNotice,message}',
      to_jsonb('Registrations are currently closed. Batch 5 admissions will start soon. Check an existing application below or join the official DYO Swat WhatsApp community for updates.'::text),
      true
    ),
    '{interviewDate}',
    to_jsonb('31 December 2026'::text),
    true
  ),
  updated_at = now()
where program_slug = 'yndsedp-2026';

update public.program_content
set content = jsonb_set(
  content,
  '{closedNotice,bullets}',
  jsonb_build_array(
    'Batch 5 opening details will be announced by District Youth Affairs Swat.',
    'Already applied? Use the status checker below.',
    'Join the official WhatsApp group for admissions updates.'
  ),
  true
)
where program_slug = 'yndsedp-2026';

commit;
