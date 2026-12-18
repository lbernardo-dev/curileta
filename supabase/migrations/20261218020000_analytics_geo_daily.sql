-- Anonymous daily visit counts by country and city (no IP or personal data stored)
create table if not exists public.analytics_geo_daily (
  day date not null default current_date,
  country_code text not null,
  city text not null default '',
  visit_count integer not null default 0,
  primary key (day, country_code, city)
);

alter table public.analytics_geo_daily enable row level security;

revoke all on public.analytics_geo_daily from anon, authenticated;
grant all on public.analytics_geo_daily to service_role;

create or replace function public.record_geo_visit(
  p_country_code text,
  p_city text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_country text := upper(substr(coalesce(nullif(trim(p_country_code), ''), 'XX'), 1, 2));
  v_city text := substr(coalesce(trim(p_city), ''), 1, 80);
begin
  if v_country = 'XX' or v_country !~ '^[A-Z]{2}$' then
    return;
  end if;

  insert into public.analytics_geo_daily (day, country_code, city, visit_count)
  values (current_date, v_country, v_city, 1)
  on conflict (day, country_code, city)
  do update set visit_count = public.analytics_geo_daily.visit_count + 1;
end;
$$;

revoke all on function public.record_geo_visit(text, text) from public;
grant execute on function public.record_geo_visit(text, text) to service_role;
