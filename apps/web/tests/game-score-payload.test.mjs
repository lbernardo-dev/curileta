import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import {
  parseScoreSubmission,
  sanitizeNickname,
  VALID_GAME_KEYS,
} from '../src/features/games/scorePayload.ts';

const readWeb = (path) => readFile(new URL(path, new URL('../', import.meta.url)), 'utf8');
const readRepo = (path) => readFile(new URL(path, new URL('../../../', import.meta.url)), 'utf8');

test('legacy score payload remains accepted with additive defaults', () => {
  const parsed = parseScoreSubmission({
    gameKey: 'memory',
    nickname: '  Ana 😊 ',
    score: 240,
    level: 18,
  });
  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.value, {
    gameKey: 'memory',
    nickname: 'Ana',
    score: 240,
    level: 18,
    difficulty: 'explorer',
    stars: 0,
    playerId: null,
    clientScoreId: null,
  });
});

test('new score payload accepts player id, idempotency key, difficulty and stars', () => {
  const parsed = parseScoreSubmission({
    gameKey: 'labyrinth',
    nickname: 'Zoe_7',
    score: 880,
    level: 17,
    difficulty: 'adventurer',
    stars: 3,
    playerId: 'pl_hf9q2n3m-1234-5678-90ab',
    clientScoreId: 'sc_client_2026-12-19T10-00-00-000Z',
  });
  assert.equal(parsed.ok, true);
  assert.equal(parsed.value.playerId, 'pl_hf9q2n3m-1234-5678-90ab');
  assert.equal(parsed.value.clientScoreId, 'sc_client_2026-12-19T10-00-00-000Z');
  assert.equal(parsed.value.difficulty, 'adventurer');
  assert.equal(parsed.value.stars, 3);
});

test('every game key is accepted and unsafe score data is rejected', () => {
  assert.equal(VALID_GAME_KEYS.length, 12);
  for (const gameKey of VALID_GAME_KEYS) {
    assert.equal(parseScoreSubmission({ gameKey, score: 0, level: 1 }).ok, true, gameKey);
  }

  const invalidPayloads = [
    null,
    [],
    {},
    { gameKey: 'chess', score: 10, level: 1 },
    { gameKey: 'memory', score: -1, level: 1 },
    { gameKey: 'memory', score: 1.5, level: 1 },
    { gameKey: 'memory', score: 100001, level: 1 },
    { gameKey: 'memory', score: '10', level: 1 },
    { gameKey: 'memory', score: 10, level: 0 },
    { gameKey: 'memory', score: 10, level: 51 },
    { gameKey: 'memory', score: 10, level: 1, difficulty: 'hard' },
    { gameKey: 'memory', score: 10, level: 1, stars: 4 },
    { gameKey: 'memory', score: 10, level: 1, playerId: 'bad id' },
    { gameKey: 'memory', score: 10, level: 1, clientScoreId: '<script>' },
  ];
  for (const payload of invalidPayloads) {
    assert.equal(parseScoreSubmission(payload).ok, false, JSON.stringify(payload));
  }
});

test('nicknames are sanitized and capped to 24 characters', () => {
  assert.equal(sanitizeNickname('🙂🙂'), 'Explorador');
  assert.equal(sanitizeNickname('<b>Lulú</b>'), 'bLulúb');
  assert.equal(sanitizeNickname('a'.repeat(40)).length, 24);
});

test('scores API uses idempotency, explicit failure status and never fakes success', async () => {
  const route = await readWeb('src/app/api/games/scores/route.ts');
  assert.match(route, /parseScoreSubmission/);
  assert.match(route, /eq\('client_score_id'/);
  assert.match(route, /idempotent: true/);
  assert.match(route, /status: 503/);
  assert.match(route, /saved: false, storageAvailable: false/);
  assert.match(route, /games:scores:post/);
  assert.match(route, /limit: 30,/);
  assert.match(route, /windowSeconds: 60,/);
  assert.match(route, /fallback: 'memory'/);
});

test('migration allows all 12 games and adds additive idempotent score columns', async () => {
  const sql = await readRepo('supabase/migrations/20261219010000_game_platform_v2.sql');
  for (const gameKey of VALID_GAME_KEYS) {
    assert.ok(sql.includes(`'${gameKey}'`), `migration must allow ${gameKey}`);
  }
  assert.match(sql, /drop constraint if exists game_scores_game_key_check/i);
  assert.match(sql, /add column if not exists player_id text/i);
  assert.match(sql, /add column if not exists client_score_id text/i);
  assert.match(sql, /add column if not exists difficulty text not null default 'explorer'/i);
  assert.match(sql, /add column if not exists stars integer not null default 0/i);
  assert.match(sql, /create unique index if not exists idx_game_scores_client_score_id/i);
  assert.match(sql, /where client_score_id is not null/i);
  assert.match(sql, /idx_game_scores_leaderboard_difficulty/i);
});
