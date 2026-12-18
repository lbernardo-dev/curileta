-- Admin route masking (stealth gate) configuration
create table if not exists public.admin_security_settings (
  setting_key text primary key,
  gate_enabled boolean not null default false,
  code_hash text not null default '',
  code_encrypted text not null default '',
  updated_by uuid,
  updated_at timestamptz not null default now()
);

alter table public.admin_security_settings enable row level security;

revoke all on public.admin_security_settings from anon, authenticated;
grant all on public.admin_security_settings to service_role;
