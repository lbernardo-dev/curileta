-- Phase 1B: Unified downloadable_resources (sheets, Santa/Reyes letters, envelopes, masks, wallpapers)
-- and managed seasonal_riddles with difficulty, hints, hidden answers, and scheduling.
begin;

create table if not exists public.downloadable_resources (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 120),
  resource_kind text not null check (resource_kind in (
    'coloring_sheet',
    'santa_letter',
    'reyes_letter',
    'envelope',
    'mask',
    'wallpaper_mobile',
    'wallpaper_desktop',
    'wallpaper_tablet',
    'printable'
  )),
  season_key text not null default 'all' check (season_key in (
    'all', 'halloween', 'christmas', 'new_year', 'reyes', 'spring', 'summer'
  )),
  event_id uuid references public.site_events(id) on delete set null,
  character_slug text check (character_slug is null or character_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  age_range text not null default 'all' check (age_range in ('all', '3-5', '6-8', '9-12')),
  locale_scope text not null default 'both' check (locale_scope in ('both', 'es', 'en')),
  title jsonb not null check (
    jsonb_typeof(title) = 'object'
    and jsonb_typeof(title->'es') = 'string'
    and jsonb_typeof(title->'en') = 'string'
  ),
  description jsonb not null default '{"es":"","en":""}'::jsonb check (
    jsonb_typeof(description) = 'object'
    and jsonb_typeof(description->'es') = 'string'
    and jsonb_typeof(description->'en') = 'string'
  ),
  file_url text not null default '',
  file_path text not null default '',
  thumbnail_webp_url text not null default '',
  thumbnail_webp_path text not null default '',
  dimensions text not null default '',
  sort_order integer not null default 0 check (sort_order between 0 and 10000),
  is_featured boolean not null default false,
  download_count integer not null default 0 check (download_count >= 0),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  starts_at timestamptz,
  ends_at timestamptz,
  deleted_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

create index if not exists downloadable_resources_public_idx
  on public.downloadable_resources (status, season_key, resource_kind, sort_order)
  where deleted_at is null;

alter table public.downloadable_resources enable row level security;
revoke all on public.downloadable_resources from public, anon, authenticated;
grant all on public.downloadable_resources to service_role;

-- Backfill existing published/draft masks into unified downloadable_resources
insert into public.downloadable_resources (
  slug, resource_kind, season_key, character_slug, title, description,
  file_url, file_path, thumbnail_webp_url, thumbnail_webp_path,
  dimensions, sort_order, status, deleted_at, created_by, updated_by, created_at, updated_at
)
select
  'mask-' || m.slug,
  'mask',
  'all',
  m.character_slug,
  m.title,
  m.description,
  m.printable_pdf_url,
  m.printable_pdf_path,
  m.preview_image_url,
  m.preview_image_path,
  'A4',
  m.sort_order,
  coalesce(m.status, case when m.is_published then 'published' else 'draft' end),
  m.deleted_at,
  m.created_by,
  m.updated_by,
  m.created_at,
  m.updated_at
from public.character_masks m
on conflict (slug) do nothing;

-- Backfill existing event printables into unified downloadable_resources
insert into public.downloadable_resources (
  slug, resource_kind, season_key, event_id, title, description,
  file_url, file_path, dimensions, sort_order, status, deleted_at,
  created_by, updated_by, created_at, updated_at
)
select
  'printable-' || p.slug,
  case when p.resource_type = 'coloring' then 'coloring_sheet' else 'printable' end,
  coalesce(e.theme_key, 'all'),
  p.event_id,
  p.title,
  p.description,
  p.file_url,
  p.file_path,
  'A4',
  p.sort_order,
  coalesce(p.status, case when p.is_published then 'published' else 'draft' end),
  p.deleted_at,
  p.created_by,
  p.updated_by,
  p.created_at,
  p.updated_at
from public.event_printables p
left join public.site_events e on e.id = p.event_id
on conflict (slug) do nothing;

-- Anonymous download counter (zero PII, no user tracking)
create or replace function public.increment_downloadable_count(p_slug text)
returns integer
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  new_count integer;
begin
  update public.downloadable_resources
  set download_count = download_count + 1,
      updated_at = now()
  where slug = p_slug
    and status = 'published'
    and deleted_at is null
  returning download_count into new_count;

  return coalesce(new_count, 0);
end;
$$;

revoke all on function public.increment_downloadable_count(text) from public, anon, authenticated;
grant execute on function public.increment_downloadable_count(text) to service_role;

-- Managed seasonal riddles with difficulty, hint, hidden answer, and scheduling
create table if not exists public.seasonal_riddles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 120),
  event_id uuid references public.site_events(id) on delete set null,
  season_key text not null default 'all' check (season_key in (
    'all', 'halloween', 'christmas', 'new_year', 'reyes', 'spring', 'summer'
  )),
  difficulty text not null default 'easy' check (difficulty in ('easy', 'medium', 'hard')),
  title jsonb not null check (
    jsonb_typeof(title) = 'object'
    and jsonb_typeof(title->'es') = 'string'
    and jsonb_typeof(title->'en') = 'string'
  ),
  prompt jsonb not null check (
    jsonb_typeof(prompt) = 'object'
    and jsonb_typeof(prompt->'es') = 'string'
    and jsonb_typeof(prompt->'en') = 'string'
  ),
  hint jsonb not null default '{"es":"","en":""}'::jsonb check (
    jsonb_typeof(hint) = 'object'
    and jsonb_typeof(hint->'es') = 'string'
    and jsonb_typeof(hint->'en') = 'string'
  ),
  answer jsonb not null check (
    jsonb_typeof(answer) = 'object'
    and jsonb_typeof(answer->'es') = 'string'
    and jsonb_typeof(answer->'en') = 'string'
  ),
  sort_order integer not null default 0 check (sort_order between 0 and 10000),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  starts_at timestamptz,
  ends_at timestamptz,
  deleted_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

create index if not exists seasonal_riddles_public_idx
  on public.seasonal_riddles (status, season_key, sort_order)
  where deleted_at is null;

alter table public.seasonal_riddles enable row level security;
revoke all on public.seasonal_riddles from public, anon, authenticated;
grant all on public.seasonal_riddles to service_role;

commit;
