begin;

alter table public.events
  add column if not exists media_ids uuid[] not null default '{}'::uuid[];

alter table public.events
  drop constraint if exists events_media_limit;

alter table public.events
  add constraint events_media_limit
  check (cardinality(media_ids) <= 5);

update public.events
set media_ids = array[cover_media_id]
where cover_media_id is not null
  and cardinality(media_ids) = 0;

comment on column public.events.media_ids is
  'Ordered public event images. The first image is the card cover; maximum five.';

commit;
