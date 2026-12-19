export const VALID_GAME_KEYS = [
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
  'math-visual',
] as const;

export type ScoreGameKey = (typeof VALID_GAME_KEYS)[number];

export const VALID_DIFFICULTIES = ['explorer', 'adventurer', 'expert'] as const;
export type ScoreDifficulty = (typeof VALID_DIFFICULTIES)[number];

export const SCORE_PLAYER_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;
export const SCORE_CLIENT_ID_PATTERN = /^[A-Za-z0-9:_-]{8,128}$/;

export const MAX_SCORE = 100_000;
export const MAX_LEVEL = 50;

export interface NormalizedScoreSubmission {
  gameKey: ScoreGameKey;
  nickname: string;
  score: number;
  level: number;
  difficulty: ScoreDifficulty;
  stars: number;
  playerId: string | null;
  clientScoreId: string | null;
}

export type ScoreSubmissionParseResult =
  | { ok: true; value: NormalizedScoreSubmission }
  | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isValidGameKey(value: unknown): value is ScoreGameKey {
  return typeof value === 'string' && (VALID_GAME_KEYS as readonly string[]).includes(value);
}

export function isValidDifficulty(value: unknown): value is ScoreDifficulty {
  return typeof value === 'string' && (VALID_DIFFICULTIES as readonly string[]).includes(value);
}

export function sanitizeNickname(raw: unknown): string {
  if (typeof raw !== 'string') return 'Explorador';
  const cleaned = raw.replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ _-]/g, '').trim().slice(0, 24);
  return cleaned.length >= 2 ? cleaned : 'Explorador';
}

function parseOptionalIdentifier(
  raw: unknown,
  pattern: RegExp,
  label: string,
): { ok: true; value: string | null } | { ok: false; error: string } {
  if (raw === undefined || raw === null || raw === '') {
    return { ok: true, value: null };
  }
  if (typeof raw !== 'string' || !pattern.test(raw)) {
    return { ok: false, error: label + ' no válido.' };
  }
  return { ok: true, value: raw };
}

export function parseScoreSubmission(body: unknown): ScoreSubmissionParseResult {
  if (!isRecord(body)) {
    return { ok: false, error: 'Datos no válidos.' };
  }

  if (!isValidGameKey(body.gameKey)) {
    return { ok: false, error: 'Juego no válido.' };
  }

  const score = body.score;
  if (typeof score !== 'number' || !Number.isInteger(score) || score < 0 || score > MAX_SCORE) {
    return { ok: false, error: 'Puntuación o juego no válido.' };
  }

  const level = body.level === undefined ? 1 : body.level;
  if (typeof level !== 'number' || !Number.isInteger(level) || level < 1 || level > MAX_LEVEL) {
    return { ok: false, error: 'Puntuación o juego no válido.' };
  }

  const difficulty = body.difficulty === undefined ? 'explorer' : body.difficulty;
  if (!isValidDifficulty(difficulty)) {
    return { ok: false, error: 'Dificultad no válida.' };
  }

  const stars = body.stars === undefined ? 0 : body.stars;
  if (typeof stars !== 'number' || !Number.isInteger(stars) || stars < 0 || stars > 3) {
    return { ok: false, error: 'Estrellas no válidas.' };
  }

  const player = parseOptionalIdentifier(body.playerId, SCORE_PLAYER_ID_PATTERN, 'Identificador de jugador');
  if (!player.ok) return player;

  const clientScore = parseOptionalIdentifier(body.clientScoreId, SCORE_CLIENT_ID_PATTERN, 'Identificador de puntuación');
  if (!clientScore.ok) return clientScore;

  return {
    ok: true,
    value: {
      gameKey: body.gameKey,
      nickname: sanitizeNickname(body.nickname),
      score,
      level,
      difficulty,
      stars,
      playerId: player.value,
      clientScoreId: clientScore.value,
    },
  };
}
