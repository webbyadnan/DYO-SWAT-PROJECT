begin;

alter table public.yndsedp_batches
  add column if not exists deadline date,
  add column if not exists interview_date date;

commit;
