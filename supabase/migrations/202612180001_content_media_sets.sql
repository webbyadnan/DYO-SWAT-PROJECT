begin;

-- Ordered public image sets for managed content. The first item remains the
-- cover so existing clients keep working during rollout.
alter table public.opportunities add column if not exists media_ids uuid[] not null default '{}';
alter table public.programs add column if not exists media_ids uuid[] not null default '{}';
alter table public.news_posts add column if not exists media_ids uuid[] not null default '{}';
alter table public.projects add column if not exists media_ids uuid[] not null default '{}';
alter table public.services add column if not exists media_ids uuid[] not null default '{}';

update public.opportunities set media_ids = array[cover_media_id]
where cover_media_id is not null and cardinality(media_ids) = 0;
update public.programs set media_ids = array[cover_media_id]
where cover_media_id is not null and cardinality(media_ids) = 0;
update public.news_posts set media_ids = array[cover_media_id]
where cover_media_id is not null and cardinality(media_ids) = 0;
update public.projects set media_ids = array[cover_media_id]
where cover_media_id is not null and cardinality(media_ids) = 0;

alter table public.opportunities add constraint opportunities_media_ids_limit check (cardinality(media_ids) <= 5);
alter table public.programs add constraint programs_media_ids_limit check (cardinality(media_ids) <= 5);
alter table public.news_posts add constraint news_posts_media_ids_limit check (cardinality(media_ids) <= 5);
alter table public.projects add constraint projects_media_ids_limit check (cardinality(media_ids) <= 5);
alter table public.services add constraint services_media_ids_limit check (cardinality(media_ids) <= 5);

commit;
