begin;

alter table public.media_assets
  add column if not exists content_sha256 text;

alter table public.media_assets
  drop constraint if exists media_assets_content_sha256_format_check;

alter table public.media_assets
  add constraint media_assets_content_sha256_format_check
  check (content_sha256 is null or content_sha256 ~ '^[a-f0-9]{64}$');

create unique index if not exists media_assets_content_sha256_unique_idx
  on public.media_assets (content_sha256)
  where content_sha256 is not null;

commit;
