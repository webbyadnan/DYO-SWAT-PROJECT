begin;

alter table public.opportunities
  add column if not exists cover_media_id uuid references public.media_assets(id) on delete set null;

create index if not exists opportunities_cover_media_id_idx
  on public.opportunities (cover_media_id)
  where cover_media_id is not null;

commit;
