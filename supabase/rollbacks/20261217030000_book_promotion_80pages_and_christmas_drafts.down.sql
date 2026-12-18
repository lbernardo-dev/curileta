-- Rollback for 20261217030000_book_promotion_80pages_and_christmas_drafts.sql
begin;

delete from public.managed_content_entries
where content_type = 'video'
  and content_id in ('yt-QxI_o25oFE8', 'yt-a-h6oGa1My4')
  and status = 'draft'
  and is_published = false;

delete from public.site_events
where slug = 'navidad-reyes'
  and status = 'draft'
  and enabled = false;

commit;
