-- Phase 1C: Enforce single real Amazon-promoted book (La Vuelta al Mundo, 80 pages,
-- ASINs B0H2CT8S14 paperback & B0H1ZR6RV7 hardcover), archive noise entries,
-- and seed Christmas/Reyes event & videos strictly in DRAFT status (requires Lester's OK to publish).
begin;

-- 1. Ensure official book has 80 pages and both Amazon formats; archive any other book entries
update public.managed_content_entries
set payload = payload
  || jsonb_build_object(
    'pageCount', 80,
    'formats', jsonb_build_array(
      jsonb_build_object(
        'id', 'paperback',
        'label', jsonb_build_object('es', 'Tapa blanda', 'en', 'Paperback'),
        'asin', 'B0H2CT8S14',
        'url', 'https://www.amazon.com/dp/B0H2CT8S14'
      ),
      jsonb_build_object(
        'id', 'hardcover',
        'label', jsonb_build_object('es', 'Tapa dura', 'en', 'Hardcover'),
        'asin', 'B0H1ZR6RV7',
        'url', 'https://www.amazon.com/dp/B0H1ZR6RV7'
      )
    )
  ),
  updated_at = now()
where content_type = 'book'
  and content_id = 'las-aventuras-de-curileta';

update public.managed_content_entries
set status = 'archived',
    is_published = false,
    updated_at = now()
where content_type = 'book'
  and content_id <> 'las-aventuras-de-curileta';

-- 2. Seed Christmas / Reyes seasonal event in DRAFT (enabled = false, status = 'draft')
insert into public.site_events (
  slug, name, description, theme_key,
  starts_at, ends_at, time_zone, activation_mode,
  enabled, manual_active, priority, status,
  palette, effects
) values (
  'navidad-reyes',
  '{"es":"Navidad y Reyes con Curileta","en":"Christmas & Three Kings with Curileta"}'::jsonb,
  '{"es":"Especial de Navidad hasta Reyes con vídeos sin spoilers, cartas imprimibles y acertijos de invierno.","en":"Christmas to Three Kings special with spoiler-free videos, printable letters, and winter riddles."}'::jsonb,
  'christmas',
  '2026-12-17T00:00:00+01:00'::timestamptz,
  '2027-01-06T23:59:59+01:00'::timestamptz,
  'Europe/Madrid',
  'scheduled',
  false,
  false,
  90,
  'draft',
  '{"accent":"#b91c1c","accentStrong":"#7f1d1d","canvasLight":"#fdfaf6","surfaceLight":"#f7efe6","textLight":"#1f1612","canvasDark":"#131209","surfaceDark":"#1f1f1f","textDark":"#f8f4ee"}'::jsonb,
  '{"decorationsEnabled":true,"motionEnabled":true,"decorationCount":18,"decorationSpeed":"steady","decorationOpacity":0.42,"soundEnabled":false,"scareEffectsEnabled":false}'::jsonb
)
on conflict (slug) do nothing;

-- 3. Seed featured Christmas YouTube videos strictly in DRAFT (status = 'draft', is_published = false)
insert into public.managed_content_entries (
  content_type, content_id, slug, payload, sort_order, is_published, status
) values
  (
    'video',
    'yt-QxI_o25oFE8',
    'curileta-navidad-destacado',
    '{"youtubeId":"QxI_o25oFE8","category":"especial","season":"christmas","featured":true,"spoilerFree":true,"title":{"es":"Especial de Navidad de Curileta","en":"Curileta Christmas Special"},"description":{"es":"Vídeo destacado de la temporada de Navidad hasta Reyes.","en":"Featured video for the Christmas to Three Kings season."}}'::jsonb,
    1,
    false,
    'draft'
  ),
  (
    'video',
    'yt-a-h6oGa1My4',
    'curileta-especial-navidad',
    '{"youtubeId":"a-h6oGa1My4","category":"especial","season":"christmas","featured":false,"spoilerFree":true,"title":{"es":"Aventura especial de Navidad","en":"Christmas Special Adventure"},"description":{"es":"Avance especial de Navidad sin spoilers para disfrutar en familia.","en":"Spoiler-free Christmas special preview for families."}}'::jsonb,
    2,
    false,
    'draft'
  )
on conflict (content_type, content_id) do nothing;

commit;
