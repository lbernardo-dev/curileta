-- Add chapter-by-chapter audio storage for books and anonymous score table for /juegos.

alter table public.book_catalog_settings
  add column if not exists book_chapters jsonb not null default '{}'::jsonb;

create table if not exists public.game_scores (
  id uuid primary key default gen_random_uuid(),
  game_key text not null check (game_key in ('labyrinth', 'tracing', 'words', 'colors-numbers', 'geography', 'arcade')),
  nickname text not null check (char_length(nickname) between 1 and 24),
  score integer not null check (score >= 0 and score <= 100000),
  level integer not null default 1 check (level >= 1 and level <= 50),
  created_at timestamptz not null default now()
);

create index if not exists idx_game_scores_leaderboard
  on public.game_scores (game_key, score desc, created_at desc);

alter table public.game_scores enable row level security;
