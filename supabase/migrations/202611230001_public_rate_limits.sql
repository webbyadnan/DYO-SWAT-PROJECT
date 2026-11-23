begin;

create table public.public_request_limits (
  scope text not null,
  key_hash text not null,
  window_started_at timestamptz not null default timezone('utc', now()),
  request_count integer not null default 0 check (request_count >= 0),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (scope, key_hash)
);

alter table public.public_request_limits enable row level security;
alter table public.public_request_limits force row level security;
revoke all on public.public_request_limits from anon, authenticated;

create or replace function public.consume_public_rate_limit(
  p_scope text,
  p_key_hash text,
  p_window_seconds integer,
  p_request_limit integer
)
returns table (allowed boolean, retry_after_seconds integer)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_count integer;
  current_window timestamptz;
begin
  if p_window_seconds < 1 or p_request_limit < 1 then
    raise exception 'Invalid rate-limit configuration';
  end if;

  insert into public.public_request_limits (scope, key_hash, request_count)
  values (p_scope, p_key_hash, 1)
  on conflict (scope, key_hash) do update set
    request_count = case
      when public.public_request_limits.window_started_at <= timezone('utc', now()) - make_interval(secs => p_window_seconds)
        then 1
      else public.public_request_limits.request_count + 1
    end,
    window_started_at = case
      when public.public_request_limits.window_started_at <= timezone('utc', now()) - make_interval(secs => p_window_seconds)
        then timezone('utc', now())
      else public.public_request_limits.window_started_at
    end,
    updated_at = timezone('utc', now())
  returning request_count, window_started_at into current_count, current_window;

  return query select
    current_count <= p_request_limit,
    case when current_count <= p_request_limit then 0 else greatest(
      1,
      ceil(extract(epoch from (current_window + make_interval(secs => p_window_seconds) - timezone('utc', now()))))::integer
    ) end;
end;
$$;

revoke all on function public.consume_public_rate_limit(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_public_rate_limit(text, text, integer, integer) to service_role;

comment on table public.public_request_limits is 'Private, hashed request counters used by server-side public endpoint anti-abuse controls.';

commit;
