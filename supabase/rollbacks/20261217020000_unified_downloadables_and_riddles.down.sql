-- Rollback for 20261217020000_unified_downloadables_and_riddles.sql
begin;

drop table if exists public.seasonal_riddles;
drop function if exists public.increment_downloadable_count(text);
drop table if exists public.downloadable_resources;

commit;
