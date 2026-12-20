export const GAME_KEYS = [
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

export type GameKey = (typeof GAME_KEYS)[number];

export const DIFFICULTIES = ['explorer', 'adventurer', 'expert'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const GAME_MAX_LEVELS: Record<GameKey, number> = {
  labyrinth: 18,
  tracing: 30,
  words: 24,
  'colors-numbers': 23,
  geography: 23,
  arcade: 18,
  memory: 18,
  music: 18,
  pattern: 18,
  shadows: 18,
  catch: 18,
  'math-visual': 18,
};

export interface GameProgressEntry {
  unlockedLevel: number;
  bestScore: number;
  starsByLevel: Record<number, number>;
  difficulty: Difficulty;
}

export interface PendingScore {
  id: string;
  gameKey: GameKey;
  score: number;
  level: number;
  stars: number;
  difficulty: Difficulty;
  createdAt: string;
  attempts: number;
  lastError?: string;
}

export interface GamesProgressState {
  version: 2;
  playerId: string;
  nickname: string;
  audioMuted: boolean;
  autoAdvance: boolean;
  /** Bonus stars earned from optional daily challenges (never lost on reload). */
  bonusStars: number;
  /** Local date key of the last claimed daily challenge reward. */
  dailyBonusDate: string | null;
  favorites: GameKey[];
  lastPlayed: GameKey[];
  seenGuides: GameKey[];
  games: Record<GameKey, GameProgressEntry>;
  pendingScores: PendingScore[];
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export type SaveProgressError = 'quota' | 'unavailable' | 'serialization' | 'verification-failed';

export type SaveProgressResult = { ok: true } | { ok: false; error: SaveProgressError };

export type LoadProgressWarning =
  | 'corrupt-data'
  | 'storage-unavailable'
  | 'legacy-migration-save-failed';

export interface LoadProgressResult {
  state: GamesProgressState;
  source: 'v2' | 'migrated-v1' | 'initial' | 'recovered';
  warning?: LoadProgressWarning;
}

export interface PendingScoreInput {
  gameKey: GameKey;
  score: number;
  level: number;
  stars: number;
  difficulty?: Difficulty;
}

export const PROGRESS_STORAGE_KEY = 'curileta-games-progress-v2';
export const LEGACY_PROGRESS_STORAGE_KEY = 'curileta-games-progress-v1';
export const RECOVERY_STORAGE_KEY = 'curileta-games-progress-recovery';
export const MAX_PENDING_SCORES = 50;
export const MAX_SCORE = 100_000;

const PLAYER_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;
const CLIENT_SCORE_ID_PATTERN = /^[A-Za-z0-9:_-]{8,128}$/;
const LEVEL_KEY_PATTERN = /^[1-9][0-9]*$/;
const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clampInteger(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  const integer = Math.trunc(value);
  return Math.min(max, Math.max(min, integer));
}

function isDifficulty(value: unknown): value is Difficulty {
  return typeof value === 'string' && (DIFFICULTIES as readonly string[]).includes(value);
}

function isGameKey(value: unknown): value is GameKey {
  return typeof value === 'string' && (GAME_KEYS as readonly string[]).includes(value);
}

export function createPlayerId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return 'pl_' + crypto.randomUUID();
    }
  } catch {
    // Fall through to the deterministic-safe random fallback below.
  }
  return 'pl_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 12);
}

export function createScoreId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return 'sc_' + crypto.randomUUID();
    }
  } catch {
    // Fall through to the timestamp fallback below.
  }
  return 'sc_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 12);
}

function defaultEntry(): GameProgressEntry {
  return {
    unlockedLevel: 1,
    bestScore: 0,
    starsByLevel: {},
    difficulty: 'explorer',
  };
}

export function createInitialProgress(playerId: string = createPlayerId()): GamesProgressState {
  const games = {} as Record<GameKey, GameProgressEntry>;
  for (const key of GAME_KEYS) {
    games[key] = defaultEntry();
  }
  return {
    version: 2,
    playerId: PLAYER_ID_PATTERN.test(playerId) ? playerId : createPlayerId(),
    nickname: '',
    audioMuted: false,
    autoAdvance: true,
    bonusStars: 0,
    dailyBonusDate: null,
    favorites: [],
    lastPlayed: [],
    seenGuides: [],
    games,
    pendingScores: [],
  };
}

function sanitizeEntry(raw: unknown, maxLevel: number): GameProgressEntry {
  const entry = defaultEntry();
  if (!isRecord(raw)) return entry;

  entry.unlockedLevel = clampInteger(raw.unlockedLevel, 1, maxLevel, 1);
  entry.bestScore = clampInteger(raw.bestScore, 0, MAX_SCORE, 0);
  entry.difficulty = isDifficulty(raw.difficulty) ? raw.difficulty : 'explorer';

  if (isRecord(raw.starsByLevel)) {
    for (const [levelKey, rawStars] of Object.entries(raw.starsByLevel)) {
      if (!LEVEL_KEY_PATTERN.test(levelKey)) continue;
      const level = Number(levelKey);
      if (!Number.isInteger(level) || level < 1 || level > maxLevel) continue;
      const stars = clampInteger(rawStars, 0, 3, 0);
      if (stars > 0) entry.starsByLevel[level] = stars;
    }
  }

  return entry;
}

function sanitizePendingScore(raw: unknown): PendingScore | null {
  if (!isRecord(raw)) return null;
  if (!isGameKey(raw.gameKey)) return null;
  if (typeof raw.id !== 'string' || !CLIENT_SCORE_ID_PATTERN.test(raw.id)) return null;
  if (typeof raw.score !== 'number' || !Number.isInteger(raw.score) || raw.score < 0 || raw.score > MAX_SCORE) {
    return null;
  }
  if (typeof raw.level !== 'number' || !Number.isInteger(raw.level) || raw.level < 1 || raw.level > GAME_MAX_LEVELS[raw.gameKey]) {
    return null;
  }
  const stars = clampInteger(raw.stars, 0, 3, 0);
  const difficulty = isDifficulty(raw.difficulty) ? raw.difficulty : 'explorer';
  const createdAt =
    typeof raw.createdAt === 'string' && !Number.isNaN(Date.parse(raw.createdAt))
      ? raw.createdAt
      : new Date().toISOString();
  const attempts = clampInteger(raw.attempts, 0, 10_000, 0);
  const pending: PendingScore = {
    id: raw.id,
    gameKey: raw.gameKey,
    score: raw.score,
    level: raw.level,
    stars,
    difficulty,
    createdAt,
    attempts,
  };
  if (typeof raw.lastError === 'string' && raw.lastError.trim()) {
    pending.lastError = raw.lastError.slice(0, 160);
  }
  return pending;
}

function sanitizeGameKeyList(raw: unknown, maxItems: number): GameKey[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<GameKey>();
  const result: GameKey[] = [];
  for (const item of raw) {
    if (!isGameKey(item) || seen.has(item)) continue;
    seen.add(item);
    result.push(item);
    if (result.length >= maxItems) break;
  }
  return result;
}

export function sanitizeProgressState(raw: unknown): GamesProgressState {
  const fallbackPlayerId = createPlayerId();
  if (!isRecord(raw)) return createInitialProgress(fallbackPlayerId);

  const state = createInitialProgress(
    typeof raw.playerId === 'string' && PLAYER_ID_PATTERN.test(raw.playerId) ? raw.playerId : fallbackPlayerId,
  );
  state.nickname = typeof raw.nickname === 'string' ? raw.nickname.slice(0, 24) : '';
  state.audioMuted = raw.audioMuted === true;
  state.autoAdvance = raw.autoAdvance !== false;
  state.bonusStars = clampInteger(raw.bonusStars, 0, 5000, 0);
  state.dailyBonusDate =
    typeof raw.dailyBonusDate === 'string' && DATE_KEY_PATTERN.test(raw.dailyBonusDate)
      ? raw.dailyBonusDate
      : null;
  state.favorites = sanitizeGameKeyList(raw.favorites, GAME_KEYS.length);
  state.lastPlayed = sanitizeGameKeyList(raw.lastPlayed, 6);
  state.seenGuides = sanitizeGameKeyList(raw.seenGuides, GAME_KEYS.length);

  if (isRecord(raw.games)) {
    for (const key of GAME_KEYS) {
      state.games[key] = sanitizeEntry(raw.games[key], GAME_MAX_LEVELS[key]);
    }
  }

  if (Array.isArray(raw.pendingScores)) {
    const seen = new Set<string>();
    const pending: PendingScore[] = [];
    for (const item of raw.pendingScores) {
      const clean = sanitizePendingScore(item);
      if (!clean || seen.has(clean.id)) continue;
      seen.add(clean.id);
      pending.push(clean);
    }
    state.pendingScores = pending.slice(-MAX_PENDING_SCORES);
  }

  return state;
}

function getDefaultStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function backupCorruptData(store: StorageLike, raw: string) {
  try {
    store.setItem(
      RECOVERY_STORAGE_KEY,
      JSON.stringify({
        capturedAt: new Date().toISOString(),
        raw: raw.slice(0, 100_000),
      }),
    );
  } catch {
    // If even the recovery copy cannot be written, the caller still reports the corruption.
  }
}

function removeKey(store: StorageLike, key: string) {
  try {
    store.removeItem?.(key);
  } catch {
    // Removing the broken source is best effort; the recovery copy is already kept.
  }
}

function parseStoredProgress(raw: string): GamesProgressState | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;
    if (parsed.version !== undefined && parsed.version !== 2 && parsed.version !== 1) return null;
    if (parsed.games !== undefined && !isRecord(parsed.games)) return null;
    if (parsed.pendingScores !== undefined && !Array.isArray(parsed.pendingScores)) return null;
    return sanitizeProgressState(parsed);
  } catch {
    return null;
  }
}

export function loadGamesProgress(storage?: StorageLike | null): LoadProgressResult {
  const store = storage === undefined ? getDefaultStorage() : storage;
  if (!store) {
    return { state: createInitialProgress(), source: 'initial', warning: 'storage-unavailable' };
  }

  let rawV2: string | null;
  try {
    rawV2 = store.getItem(PROGRESS_STORAGE_KEY);
  } catch {
    return { state: createInitialProgress(), source: 'initial', warning: 'storage-unavailable' };
  }

  if (rawV2) {
    const parsed = parseStoredProgress(rawV2);
    if (parsed) {
      return { state: parsed, source: 'v2' };
    }
    backupCorruptData(store, rawV2);
    removeKey(store, PROGRESS_STORAGE_KEY);
    return { state: createInitialProgress(), source: 'recovered', warning: 'corrupt-data' };
  }

  let rawV1: string | null = null;
  try {
    rawV1 = store.getItem(LEGACY_PROGRESS_STORAGE_KEY);
  } catch {
    return { state: createInitialProgress(), source: 'initial', warning: 'storage-unavailable' };
  }

  if (!rawV1) {
    return { state: createInitialProgress(), source: 'initial' };
  }

  let legacyParsed: unknown;
  try {
    legacyParsed = JSON.parse(rawV1);
  } catch {
    backupCorruptData(store, rawV1);
    removeKey(store, LEGACY_PROGRESS_STORAGE_KEY);
    return { state: createInitialProgress(), source: 'recovered', warning: 'corrupt-data' };
  }

  if (!isRecord(legacyParsed) || (legacyParsed.games !== undefined && !isRecord(legacyParsed.games))) {
    backupCorruptData(store, rawV1);
    removeKey(store, LEGACY_PROGRESS_STORAGE_KEY);
    return { state: createInitialProgress(), source: 'recovered', warning: 'corrupt-data' };
  }

  const migrated = sanitizeProgressState(legacyParsed);
  const saveResult = saveGamesProgress(migrated, store);
  if (saveResult.ok) {
    removeKey(store, LEGACY_PROGRESS_STORAGE_KEY);
    return { state: migrated, source: 'migrated-v1' };
  }
  return { state: migrated, source: 'migrated-v1', warning: 'legacy-migration-save-failed' };
}

export function saveGamesProgress(state: GamesProgressState, storage?: StorageLike | null): SaveProgressResult {
  const store = storage === undefined ? getDefaultStorage() : storage;
  if (!store) return { ok: false, error: 'unavailable' };

  let serialized: string;
  try {
    serialized = JSON.stringify(state);
  } catch {
    return { ok: false, error: 'serialization' };
  }

  try {
    store.setItem(PROGRESS_STORAGE_KEY, serialized);
    if (store.getItem(PROGRESS_STORAGE_KEY) !== serialized) {
      return { ok: false, error: 'verification-failed' };
    }
    return { ok: true };
  } catch (error) {
    const name = isRecord(error) && typeof error.name === 'string' ? error.name : '';
    if (name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED') {
      return { ok: false, error: 'quota' };
    }
    return { ok: false, error: 'unavailable' };
  }
}

export function createPendingScore(
  input: PendingScoreInput,
  options?: { id?: string; createdAt?: string },
): PendingScore {
  const id = options?.id && CLIENT_SCORE_ID_PATTERN.test(options.id) ? options.id : createScoreId();
  return {
    id,
    gameKey: input.gameKey,
    score: clampInteger(input.score, 0, MAX_SCORE, 0),
    level: clampInteger(input.level, 1, GAME_MAX_LEVELS[input.gameKey], 1),
    stars: clampInteger(input.stars, 0, 3, 0),
    difficulty: input.difficulty && isDifficulty(input.difficulty) ? input.difficulty : 'explorer',
    createdAt:
      options?.createdAt && !Number.isNaN(Date.parse(options.createdAt))
        ? options.createdAt
        : new Date().toISOString(),
    attempts: 0,
  };
}
