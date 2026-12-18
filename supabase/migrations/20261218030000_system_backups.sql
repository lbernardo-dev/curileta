-- System backups metadata table and private storage bucket
create table if not exists public.system_backups (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('full', 'incremental')),
  base_backup_id uuid references public.system_backups(id) on delete set null,
  since_at timestamptz,
  schema_version text not null,
  row_count integer not null default 0,
  byte_size integer not null default 0,
  tables_summary jsonb not null default '{}'::jsonb,
  storage_path text not null,
  created_by uuid,
  created_at timestamptz not null default now()
);

create index if not exists system_backups_created_at_idx
  on public.system_backups (created_at desc);

alter table public.system_backups enable row level security;

revoke all on public.system_backups from anon, authenticated;
grant all on public.system_backups to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'curileta-backups',
  'curileta-backups',
  false,
  52428800,
  array['application/json', 'application/gzip']
)
on conflict (id) do nothing;
