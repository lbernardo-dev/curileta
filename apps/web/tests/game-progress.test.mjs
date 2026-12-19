import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  LEGACY_PROGRESS_STORAGE_KEY,
  PROGRESS_STORAGE_KEY,
  RECOVERY_STORAGE_KEY,
  createInitialProgress,
  createPendingScore,
  createPlayerId,
  loadGamesProgress,
  sanitizeProgressState,
  saveGamesProgress,
} from '../src/features/games/gameProgress.ts';

class MemoryStorage {
  constructor() {
    this.map = new Map();
    this.failKey = null;
  }
  getItem(key) {
    return this.map.has(key) ? this.map.get(key) : null;
  }
  setItem(key, value) {
    if (this.failKey === key) {
      const error = new Error('Quota exceeded');
      error.name = 'QuotaExceededError';
      throw error;
    }
    this.map.set(key, String(value));
  }
  removeItem(key) {
    this.map.delete(key);
  }
}

test('initial progress is versioned with a stable anonymous player id and all 12 games', () => {
  const state = createInitialProgress();
  assert.equal(state.version, 2);
  assert.match(state.playerId, /^[A-Za-z0-9_-]{8,64}$/);
  assert.equal(Object.keys(state.games).length, 12);
  assert.deepEqual(state.pendingScores, []);
  assert.equal(state.audioMuted, false);
  assert.equal(state.games.labyrinth.difficulty, 'explorer');
  assert.match(createPlayerId(), /^pl_[A-Za-z0-9_-]{8,64}$/);
});

test('v1 progress migrates to v2, sanitizes unsafe values and keeps one player id', () => {
  const storage = new MemoryStorage();
  const legacy = {
    nickname: 'Lulú',
    games: {
      labyrinth: {
        unlockedLevel: 99,
        bestScore: 'not-a-number',
        starsByLevel: { 1: 5, 2: '2', 18: -1, 99: 3, abc: 3 },
      },
      tracing: { unlockedLevel: 0, bestScore: -50 },
      memory: { unlockedLevel: 4, bestScore: 340, starsByLevel: { 3: 2 } },
    },
  };
  storage.setItem(LEGACY_PROGRESS_STORAGE_KEY, JSON.stringify(legacy));

  const migrated = loadGamesProgress(storage);
  assert.equal(migrated.source, 'migrated-v1');
  assert.equal(migrated.warning, undefined);
  assert.equal(migrated.state.version, 2);
  assert.equal(migrated.state.nickname, 'Lulú');
  assert.match(migrated.state.playerId, /^[A-Za-z0-9_-]{8,64}$/);
  assert.equal(migrated.state.games.labyrinth.unlockedLevel, 18);
  assert.equal(migrated.state.games.labyrinth.bestScore, 0);
  assert.deepEqual(migrated.state.games.labyrinth.starsByLevel, { 1: 3 });
  assert.equal(migrated.state.games.tracing.unlockedLevel, 1);
  assert.equal(migrated.state.games.tracing.bestScore, 0);
  assert.equal(migrated.state.games.memory.unlockedLevel, 4);
  assert.equal(migrated.state.games.memory.bestScore, 340);
  assert.equal(storage.getItem(PROGRESS_STORAGE_KEY) !== null, true);
  assert.equal(storage.getItem(LEGACY_PROGRESS_STORAGE_KEY), null);

  const reloaded = loadGamesProgress(storage);
  assert.equal(reloaded.source, 'v2');
  assert.equal(reloaded.state.playerId, migrated.state.playerId);
  assert.equal(reloaded.state.games.memory.bestScore, 340);
});

test('corrupt stored progress is backed up and recovered without crashing', () => {
  const storage = new MemoryStorage();
  storage.setItem(PROGRESS_STORAGE_KEY, '{broken-json');

  const result = loadGamesProgress(storage);
  assert.equal(result.source, 'recovered');
  assert.equal(result.warning, 'corrupt-data');
  assert.match(result.state.playerId, /^pl_[A-Za-z0-9_-]{8,64}$/);
  assert.equal(storage.getItem(PROGRESS_STORAGE_KEY), null);

  const recovery = JSON.parse(storage.getItem(RECOVERY_STORAGE_KEY));
  assert.equal(recovery.raw, '{broken-json');
  assert.equal(typeof recovery.capturedAt, 'string');
});

test('wrongly shaped v2 payload is treated as corrupt instead of being spread into state', () => {
  const storage = new MemoryStorage();
  storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ version: 2, games: [] }));
  const result = loadGamesProgress(storage);
  assert.equal(result.source, 'recovered');
  assert.equal(result.warning, 'corrupt-data');
  assert.equal(Object.keys(result.state.games).length, 12);
});

test('sanitizer drops invalid pending scores, deduplicates ids and clamps fields', () => {
  const raw = JSON.parse(`{
    "version": 2,
    "playerId": "pl_12345678",
    "nickname": "Nina",
    "audioMuted": true,
    "games": {
      "labyrinth": { "unlockedLevel": 3, "bestScore": 500, "starsByLevel": { "1": 9, "2": 0 }, "difficulty": "expert" },
      "__proto__": { "polluted": true }
    },
    "pendingScores": [
      { "id": "sc_valid-12345", "gameKey": "memory", "score": 500, "level": 18, "stars": 9, "difficulty": "expert", "attempts": -2 },
      { "id": "sc_valid-12345", "gameKey": "memory", "score": 999, "level": 18 },
      { "id": "short", "gameKey": "memory", "score": 10, "level": 1 },
      { "id": "sc_invalid_game", "gameKey": "chess", "score": 10, "level": 1 },
      { "id": "sc_invalid_level", "gameKey": "memory", "score": 10, "level": 99 },
      { "id": "sc_invalid_score", "gameKey": "tracing", "score": -5, "level": 1 },
      { "id": "sc_second-12345", "gameKey": "tracing", "score": 120, "level": 2, "stars": 2, "difficulty": "bogus" }
    ]
  }`);

  const state = sanitizeProgressState(raw);
  assert.equal(state.audioMuted, true);
  assert.equal(state.games.labyrinth.unlockedLevel, 3);
  assert.equal(state.games.labyrinth.bestScore, 500);
  assert.deepEqual(state.games.labyrinth.starsByLevel, { 1: 3 });
  assert.equal(state.games.labyrinth.difficulty, 'expert');
  assert.equal(Object.prototype.polluted, undefined);
  assert.equal(state.pendingScores.length, 2);
  assert.deepEqual(state.pendingScores[0], {
    id: 'sc_valid-12345',
    gameKey: 'memory',
    score: 500,
    level: 18,
    stars: 3,
    difficulty: 'expert',
    createdAt: state.pendingScores[0].createdAt,
    attempts: 0,
  });
  assert.equal(state.pendingScores[1].difficulty, 'explorer');
});

test('save confirms what was actually written and reports quota failures', () => {
  const storage = new MemoryStorage();
  const state = createInitialProgress();
  assert.deepEqual(saveGamesProgress(state, storage), { ok: true });
  assert.deepEqual(JSON.parse(storage.getItem(PROGRESS_STORAGE_KEY)), state);

  storage.failKey = PROGRESS_STORAGE_KEY;
  assert.deepEqual(saveGamesProgress(state, storage), { ok: false, error: 'quota' });
});

test('pending score ids are idempotency-ready and inputs are clamped', () => {
  const pending = createPendingScore(
    { gameKey: 'labyrinth', score: 150000, level: 99, stars: 7 },
    { id: 'sc_client-fixed-123', createdAt: '2026-12-19T10:00:00.000Z' },
  );
  assert.equal(pending.id, 'sc_client-fixed-123');
  assert.equal(pending.score, 100000);
  assert.equal(pending.level, 18);
  assert.equal(pending.stars, 3);
  assert.equal(pending.difficulty, 'explorer');
  assert.equal(pending.createdAt, '2026-12-19T10:00:00.000Z');
  assert.equal(pending.attempts, 0);
});
