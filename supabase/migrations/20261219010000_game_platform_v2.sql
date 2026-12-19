-- Game platform v2: allow all 12 games, anonymous player identity, idempotent score submissions,
-- difficulty and star metadata. Additive migration: existing rows keep working with defaults.

alter table public.game_scores
  drop constraint if exists game_scores_game_key_check;

alter table public.game_scores
  add constraint game_scores_game_key_check check (
    game_key in (
      'labyrinth',
      'tracing',
      'words',
      'colors-numbers',
      'geography',
      'arcade',
      'memory',
      'music',
      'pattern',
      'shadows',
      'catch',
      'math-visual'
    )
  );

alter table public.game_scores
  add column if not exists player_id text,
  add column if not exists client_score_id text,
  add column if not exists difficulty text not null default 'explorer',
  add column if not exists stars integer not null default 0;

alter table public.game_scores
  drop constraint if exists game_scores_player_id_check,
  drop constraint if exists game_scores_client_score_id_check,
  drop constraint if exists game_scores_difficulty_check,
  drop constraint if exists game_scores_stars_check;

alter table public.game_scores
  add constraint game_scores_player_id_check check (
    player_id is null or player_id ~ '^[A-Za-z0-9_-]{8,64}$'
  ),
  add constraint game_scores_client_score_id_check check (
    client_score_id is null or client_score_id ~ '^[A-Za-z0-9:_-]{8,128}$'
  ),
  add constraint game_scores_difficulty_check check (
    difficulty in ('explorer', 'adventurer', 'expert')
  ),
  add constraint game_scores_stars_check check (stars between 0 and 3);

create unique index if not exists idx_game_scores_client_score_id
  on public.game_scores (client_score_id)
  where client_score_id is not null;

create index if not exists idx_game_scores_leaderboard_difficulty
  on public.game_scores (game_key, difficulty, score desc, created_at desc);

comment on column public.game_scores.player_id is 'Identificador anónimo local del jugador; nunca se expone en lecturas públicas.';
comment on column public.game_scores.client_score_id is 'Clave de idempotencia generada por el cliente para evitar puntuaciones duplicadas.';
