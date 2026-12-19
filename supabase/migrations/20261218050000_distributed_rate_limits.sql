-- Distributed fixed-window rate limiting shared across serverless instances.
-- Buckets store only hashed scope identifiers and expire automatically.

create table if not exists public.rate_limit_buckets (
  bucket_key text primary key check (char_length(bucket_key) between 8 and 128),
  request_count integer not null default 0 check (request_count >= 0),
  window_started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  updated_at timestamptz not null default now()
);

create index if not exists rate_limit_buckets_expires_at_idx
  on public.rate_limit_buckets (expires_at);

alter table public.rate_limit_buckets enable row level security;
revoke all on public.rate_limit_buckets from public, anon, authenticated;
grant all on public.rate_limit_buckets to service_role;

create or replace function public.consume_rate_limit(
  p_bucket_key text,
  p_limit integer,
  p_window_seconds integer
) returns table (allowed boolean, remaining integer, retry_after_seconds integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_row public.rate_limit_buckets%rowtype;
begin
  if p_bucket_key is null or char_length(p_bucket_key) < 8 or char_length(p_bucket_key) > 128 then
    raise exception 'Invalid rate limit key';
  end if;

  if p_limit is null or p_limit < 1 or p_limit > 10000 then
    raise exception 'Invalid rate limit';
  end if;

  if p_window_seconds is null or p_window_seconds < 1 or p_window_seconds > 86400 then
    raise exception 'Invalid rate limit window';
  end if;

  insert into public.rate_limit_buckets as bucket (
    bucket_key, request_count, window_started_at, expires_at, updated_at
  )
  values (
    p_bucket_key, 1, v_now, v_now + make_interval(secs => p_window_seconds), v_now
  )
  on conflict (bucket_key) do update
    set request_count = case
          when bucket.expires_at <= v_now then 1
          else least(bucket.request_count + 1, p_limit + 1)
        end,
        window_started_at = case
          when bucket.expires_at <= v_now then v_now
          else bucket.window_started_at
        end,
        expires_at = case
          when bucket.expires_at <= v_now then v_now + make_interval(secs => p_window_seconds)
          else bucket.expires_at
        end,
        updated_at = v_now
  returning bucket.* into v_row;

  if v_row.request_count > p_limit then
    return query
      select false,
             0,
             greatest(1, ceil(extract(epoch from (v_row.expires_at - v_now)))::integer);
    return;
  end if;

  return query
    select true,
           greatest(p_limit - v_row.request_count, 0),
           0;
end;
$$;

revoke all on function public.consume_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;

create or replace function public.purge_expired_rate_limits()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted integer;
begin
  delete from public.rate_limit_buckets
   where expires_at < now() - interval '1 day';
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function public.purge_expired_rate_limits() from public, anon, authenticated;
grant execute on function public.purge_expired_rate_limits() to service_role;
