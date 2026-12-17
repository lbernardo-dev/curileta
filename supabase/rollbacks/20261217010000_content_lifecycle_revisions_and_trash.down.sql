-- Rollback for 20261217010000_content_lifecycle_revisions_and_trash.sql
begin;

drop trigger if exists managed_content_entries_revision_trigger on public.managed_content_entries;
drop function if exists public.record_managed_content_revision();
drop table if exists public.content_revisions;

drop trigger if exists managed_content_entries_lifecycle_sync_trigger on public.managed_content_entries;
drop function if exists public.sync_managed_content_lifecycle();

alter table public.character_masks drop column if exists deleted_at, drop column if exists status;
alter table public.event_printables drop column if exists deleted_at, drop column if exists status;
alter table public.site_events drop column if exists deleted_at, drop column if exists status;

drop index if exists public.managed_content_entries_lifecycle_idx;
alter table public.managed_content_entries
  drop constraint if exists managed_content_entries_status_check,
  drop column if exists scheduled_publish_at,
  drop column if exists published_at,
  drop column if exists deleted_at,
  drop column if exists status;

alter table public.admin_audit_log
  drop constraint if exists admin_audit_log_action_check;
alter table public.admin_audit_log
  add constraint admin_audit_log_action_check
  check (action in ('create', 'update', 'publish', 'unpublish', 'delete', 'restore'));

commit;
