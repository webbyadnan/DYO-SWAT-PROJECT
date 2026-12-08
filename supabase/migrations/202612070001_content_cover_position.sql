begin;

alter table public.opportunities add column if not exists cover_object_position text not null default '50% 50%';
alter table public.programs add column if not exists cover_object_position text not null default '50% 50%';
alter table public.events add column if not exists cover_object_position text not null default '50% 50%';

alter table public.opportunities drop constraint if exists opportunities_cover_object_position_check;
alter table public.opportunities add constraint opportunities_cover_object_position_check check (cover_object_position ~ '^[0-9]{1,3}% [0-9]{1,3}%$');
alter table public.programs drop constraint if exists programs_cover_object_position_check;
alter table public.programs add constraint programs_cover_object_position_check check (cover_object_position ~ '^[0-9]{1,3}% [0-9]{1,3}%$');
alter table public.events drop constraint if exists events_cover_object_position_check;
alter table public.events add constraint events_cover_object_position_check check (cover_object_position ~ '^[0-9]{1,3}% [0-9]{1,3}%$');

commit;
