begin;

alter table public.events
  alter column starts_at drop not null;

comment on column public.events.starts_at is
  'Optional event start date. Events may be published before a schedule is confirmed.';

comment on column public.events.ends_at is
  'Optional event end date.';

commit;
