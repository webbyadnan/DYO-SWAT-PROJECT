begin;

-- YNDSEDP is managed only from Applications -> YNDSEDP Program. It is not a
-- generic opportunity or training-program directory record. Preserve every
-- dedicated batch, applicant, interviewer and program-content record.
delete from public.opportunities as opportunity
where opportunity.slug in ('yndsedp-2026', 'youth-next-gen-digital-skill-hub')
  and not exists (
    select 1
    from public.applications as application
    where application.opportunity_id = opportunity.id
  );

delete from public.programs as program
where program.slug in ('yndsedp-2026', 'youth-next-gen-digital-skill-hub')
  and not exists (
    select 1
    from public.program_batches as batch
    where batch.program_id = program.id
  );

commit;
