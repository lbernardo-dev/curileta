-- Phase 1A: Content lifecycle (draft/published/archived), recoverable trash (deleted_at),
-- scheduled publishing, and immutable revision history (content_revisions).
begin;

-- 1. Extend managed_content_entries with lifecycle columns
alter table public.managed_content_entries
  add column if not exists status text,
  add column if not exists deleted_at timestamptz,
  add column if not exists published_at timestamptz,
  add column if not exists scheduled_publish_at timestamptz;

update public.managed_content_entries
set
  status = coalesce(status, case when is_published then 'published' else 'draft' end),
  deleted_at = case when is_deleted and deleted_at is null then updated_at else deleted_at end,
  published_at = case when is_published and published_at is null then coalesce(updated_at, created_at, now()) else published_at end
where status is null
   or (is_deleted and deleted_at is null)
   or (is_published and published_at is null);

alter table public.managed_content_entries
  alter column status set default 'draft',
  alter column status set not null;

alter table public.managed_content_entries
  drop constraint if exists managed_content_entries_status_check;
alter table public.managed_content_entries
  add constraint managed_content_entries_status_check
  check (status in ('draft', 'published', 'archived'));

create index if not exists managed_content_entries_lifecycle_idx
  on public.managed_content_entries (content_type, status, sort_order, content_id)
  where deleted_at is null and not is_deleted;

-- Keep legacy booleans (is_published, is_deleted) and new lifecycle columns synchronized
create or replace function public.sync_managed_content_lifecycle()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if tg_op = 'INSERT' then
    if new.status is null then
      new.status := case when coalesce(new.is_published, false) then 'published' else 'draft' end;
    end if;
    new.is_published := (new.status = 'published');
    if new.deleted_at is not null then
      new.is_deleted := true;
    elsif coalesce(new.is_deleted, false) then
      new.deleted_at := now();
    end if;
    if new.status = 'published' and new.published_at is null then
      new.published_at := now();
    end if;
  else
    if new.status is distinct from old.status then
      new.is_published := (new.status = 'published');
    elsif new.is_published is distinct from old.is_published then
      new.status := case when new.is_published then 'published' else 'draft' end;
    end if;

    if new.deleted_at is distinct from old.deleted_at then
      new.is_deleted := (new.deleted_at is not null);
    elsif new.is_deleted is distinct from old.is_deleted then
      new.deleted_at := case when new.is_deleted then now() else null end;
    end if;

    if new.status = 'published' and old.status is distinct from 'published' and new.published_at is null then
      new.published_at := now();
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists managed_content_entries_lifecycle_sync_trigger on public.managed_content_entries;
create trigger managed_content_entries_lifecycle_sync_trigger
  before insert or update on public.managed_content_entries
  for each row execute function public.sync_managed_content_lifecycle();

revoke all on function public.sync_managed_content_lifecycle() from public, anon, authenticated;

-- 2. Extend specialized editorial tables with status and deleted_at
alter table public.site_events
  add column if not exists status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  add column if not exists deleted_at timestamptz;

update public.site_events
set status = case when enabled then 'published' else 'draft' end
where status = 'draft' and enabled = true;

alter table public.event_printables
  add column if not exists status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  add column if not exists deleted_at timestamptz;

update public.event_printables
set status = case when is_published then 'published' else 'draft' end
where status = 'draft' and is_published = true;

alter table public.character_masks
  add column if not exists status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  add column if not exists deleted_at timestamptz;

update public.character_masks
set status = case when is_published then 'published' else 'draft' end
where status = 'draft' and is_published = true;

-- 3. Extend admin_audit_log action vocabulary
alter table public.admin_audit_log
  drop constraint if exists admin_audit_log_action_check;
alter table public.admin_audit_log
  add constraint admin_audit_log_action_check
  check (action in ('create', 'update', 'publish', 'unpublish', 'archive', 'delete', 'restore', 'revert', 'purge'));

-- 4. Create content_revisions table for version history and 1-click revert
create table if not exists public.content_revisions (
  id uuid primary key default gen_random_uuid(),
  resource_type text not null,
  resource_id text not null,
  version_number integer not null default 1 check (version_number >= 1),
  action text not null check (action in ('create', 'update', 'publish', 'unpublish', 'archive', 'delete', 'restore', 'revert')),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  slug text,
  payload jsonb not null default '{}'::jsonb check (jsonb_typeof(payload) = 'object'),
  actor_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists content_revisions_lookup_idx
  on public.content_revisions (resource_type, resource_id, version_number desc, created_at desc);

alter table public.content_revisions enable row level security;
revoke all on public.content_revisions from public, anon, authenticated;
grant all on public.content_revisions to service_role;

create or replace function public.record_managed_content_revision()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  next_version integer;
  rev_action text;
begin
  if tg_op = 'UPDATE'
     and old.payload is not distinct from new.payload
     and old.status is not distinct from new.status
     and old.slug is not distinct from new.slug
     and old.deleted_at is not distinct from new.deleted_at then
    return new;
  end if;

  select coalesce(max(version_number), 0) + 1
    into next_version
  from public.content_revisions
  where resource_type = new.content_type
    and resource_id = new.content_id;

  if tg_op = 'INSERT' then
    rev_action := 'create';
  elsif old.deleted_at is distinct from new.deleted_at then
    rev_action := case when new.deleted_at is not null then 'delete' else 'restore' end;
  elsif old.status is distinct from new.status then
    rev_action := case
      when new.status = 'published' then 'publish'
      when new.status = 'archived' then 'archive'
      else 'unpublish'
    end;
  else
    rev_action := 'update';
  end if;

  insert into public.content_revisions (
    resource_type,
    resource_id,
    version_number,
    action,
    status,
    slug,
    payload,
    actor_user_id
  ) values (
    new.content_type,
    new.content_id,
    next_version,
    rev_action,
    new.status,
    new.slug,
    new.payload,
    new.updated_by
  );

  return new;
end;
$$;

drop trigger if exists managed_content_entries_revision_trigger on public.managed_content_entries;
create trigger managed_content_entries_revision_trigger
  after insert or update on public.managed_content_entries
  for each row execute function public.record_managed_content_revision();

revoke all on function public.record_managed_content_revision() from public, anon, authenticated;

commit;
