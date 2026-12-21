-- COPPA & GDPR compliant newsletter system with pluggable email provider (Resend / Brevo),
-- mandatory double opt-in, adult-only declaration, one-click unsubscribe and scheduled campaigns.

create table if not exists public.newsletter_settings (
  setting_key text primary key check (setting_key = 'default'),
  enabled boolean not null default false,
  provider text not null default 'auto' check (provider in ('auto', 'resend', 'brevo')),
  frequency text not null default 'weekly' check (frequency in ('weekly', 'biweekly', 'eventual')),
  sender_name text not null default 'Las Aventuras de Curileta',
  reply_to_email text not null default '',
  footer_note_es text not null default 'Recibes este correo porque una persona adulta confirmó su suscripción voluntaria a Las Aventuras de Curileta.',
  footer_note_en text not null default 'You are receiving this email because an adult confirmed a voluntary subscription to The Adventures of Curileta.',
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  locale text not null default 'es' check (locale in ('es', 'en')),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'unsubscribed')),
  adult_confirmed boolean not null default false,
  consent_version text not null default '2026-12-21-v1',
  confirm_token_hash text,
  confirm_expires_at timestamptz,
  unsubscribe_token_hash text not null,
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_newsletter_subscribers_status_locale
  on public.newsletter_subscribers (status, locale);

create index if not exists idx_newsletter_subscribers_confirm_token
  on public.newsletter_subscribers (confirm_token_hash)
  where confirm_token_hash is not null;

create index if not exists idx_newsletter_subscribers_unsubscribe_token
  on public.newsletter_subscribers (unsubscribe_token_hash);

create table if not exists public.newsletter_campaigns (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'story' check (kind in ('story', 'letter', 'postcard', 'update')),
  locale text not null default 'es' check (locale in ('es', 'en', 'both')),
  subject_es text not null default '',
  subject_en text not null default '',
  preheader_es text not null default '',
  preheader_en text not null default '',
  title_es text not null default '',
  title_en text not null default '',
  body_es text not null default '',
  body_en text not null default '',
  cta_label_es text not null default '',
  cta_label_en text not null default '',
  cta_url text not null default '',
  image_url text not null default '',
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'sending', 'sent', 'failed')),
  scheduled_at timestamptz,
  sent_at timestamptz,
  sent_count integer not null default 0 check (sent_count >= 0),
  failed_count integer not null default 0 check (failed_count >= 0),
  last_error text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_newsletter_campaigns_scheduled
  on public.newsletter_campaigns (status, scheduled_at);

alter table public.newsletter_settings enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.newsletter_campaigns enable row level security;

revoke all on public.newsletter_settings from anon, authenticated;
revoke all on public.newsletter_subscribers from anon, authenticated;
revoke all on public.newsletter_campaigns from anon, authenticated;

grant all on public.newsletter_settings to service_role;
grant all on public.newsletter_subscribers to service_role;
grant all on public.newsletter_campaigns to service_role;
