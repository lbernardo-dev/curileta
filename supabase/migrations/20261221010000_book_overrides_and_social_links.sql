-- Add canonical book overrides (title, metadata, links, front/back cover & A+ panels)
-- and site-wide dynamic social media profiles managed from /admin/redes.

alter table public.book_catalog_settings
  add column if not exists book_overrides jsonb not null default '{}'::jsonb
  check (jsonb_typeof(book_overrides) = 'object');

create table if not exists public.site_social_links (
  setting_key text primary key check (setting_key = 'official'),
  profiles jsonb not null default '[]'::jsonb check (jsonb_typeof(profiles) = 'array'),
  links jsonb not null default '{}'::jsonb check (jsonb_typeof(links) = 'object'),
  default_hashtags text[] not null default array['#Curileta', '#LasAventurasDeCurileta', '#CuentosInfantiles']::text[],
  share_intro_es text not null default '',
  share_intro_en text not null default '',
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.site_social_links
  add column if not exists profiles jsonb not null default '[]'::jsonb;

alter table public.site_social_links enable row level security;
revoke all on public.site_social_links from anon, authenticated;
grant all on public.site_social_links to service_role;
