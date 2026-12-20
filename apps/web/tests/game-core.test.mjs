import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createSeededRandom,
  hashStringToSeed,
  shuffleWithRng,
} from '../src/features/games/core/seededRandom.ts';
import { CURILETA_ALBUM_CARDS, getUnlockedAlbumCards } from '../src/features/games/core/album.ts';
import {
  getDifficultyProfile,
  suggestDifficultyAdjustment,
  trimHintOptions,
} from '../src/features/games/core/difficulty.ts';
import {
  calculateLevelScore,
  calculateLevelStars,
  calculateScoreBreakdown,
} from '../src/features/games/core/scoring.ts';
import {
  GameTimer,
  formatTimerSeconds,
} from '../src/features/games/core/timer.ts';
import {
  countCompletedLevels,
  countPlayedGames,
  countTotalStars,
  getUnlockedAchievementIds,
} from '../src/features/games/core/achievements.ts';
import {
  applyDailyChallengeBonus,
  formatLocalDateKey,
  getDailyChallenge,
} from '../src/features/games/core/daily.ts';
import { GAME_CATALOG } from '../src/features/games/gameCatalog.ts';
import { WORD_LEVELS } from '../src/features/games/core/content/words.ts';
import { COLORS_NUMBERS_LEVELS } from '../src/features/games/core/content/colorsNumbers.ts';
import {
  GEOGRAPHY_LEVELS,
  STOP_COORDS,
} from '../src/features/games/core/content/geography.ts';
import { TRACE_LEVELS } from '../src/features/games/core/content/tracing.ts';
import { LABYRINTH_LEVEL_SIZES } from '../src/features/games/core/content/labyrinth.ts';
import {
  PARTNER_BANNER_CONFIG,
  isSafePartnerUrl,
  shouldShowPartnerBanner,
} from '../src/features/games/core/partnerBanner.ts';
import {
  GAME_MAX_LEVELS,
  createInitialProgress,
  sanitizeProgressState,
} from '../src/features/games/gameProgress.ts';

test('seeded random produces reproducible sequences and shuffles without mutating input', () => {
  const seed = hashStringToSeed('curileta-level-1');
  const rngA = createSeededRandom(seed);
  const rngB = createSeededRandom(seed);
  const seqA = [rngA(), rngA(), rngA()];
  const seqB = [rngB(), rngB(), rngB()];
  assert.deepEqual(seqA, seqB);

  const original = [1, 2, 3, 4, 5, 6];
  const shuffled = shuffleWithRng(original, createSeededRandom(seed));
  assert.deepEqual(original, [1, 2, 3, 4, 5, 6]);
  assert.deepEqual([...shuffled].sort((a, b) => a - b), original);
});

test('difficulty profiles scale lives, timer, hints and score multiplier coherently', () => {
  const explorer = getDifficultyProfile('explorer');
  const adventurer = getDifficultyProfile('adventurer');
  const expert = getDifficultyProfile('expert');

  assert.equal(explorer.timedByDefault, false);
  assert.equal(explorer.hintsEnabled, true);
  assert.ok(explorer.lives > adventurer.lives);
  assert.ok(adventurer.lives > expert.lives);
  assert.ok(explorer.scoreMultiplier < adventurer.scoreMultiplier);
  assert.ok(adventurer.scoreMultiplier < expert.scoreMultiplier);

  assert.deepEqual(
    suggestDifficultyAdjustment('adventurer', { accuracy: 0.4, mistakes: 5, completedQuickly: false }),
    { suggested: 'explorer', showExtraHint: true },
  );
  assert.deepEqual(
    suggestDifficultyAdjustment('explorer', { accuracy: 1, mistakes: 0, completedQuickly: true }),
    { suggested: 'adventurer', showExtraHint: false },
  );
});

test('explorer hints trim one wrong option without removing the answer or mutating input', () => {
  const options = ['a', 'b', 'c', 'd'];
  const correct = 'b';
  const explorer = trimHintOptions(options, (option) => option === correct, 'explorer');
  const adventurer = trimHintOptions(options, (option) => option === correct, 'adventurer');
  const expert = trimHintOptions(options, (option) => option === correct, 'expert');
  const tiny = trimHintOptions(['a', 'b'], (option) => option === 'a', 'explorer');

  assert.deepEqual(options, ['a', 'b', 'c', 'd']);
  assert.equal(explorer.length, 3);
  assert.ok(explorer.includes(correct));
  assert.deepEqual(adventurer, options);
  assert.deepEqual(expert, options);
  assert.deepEqual(tiny, ['a', 'b']);
});

test('scoring and star calculation reward accuracy and clamp within valid bounds', () => {
  const cleanExplorer = calculateLevelScore({ level: 1, mistakes: 0, difficulty: 'explorer' });
  const cleanExpert = calculateLevelScore({ level: 1, mistakes: 0, difficulty: 'expert' });
  const messyExplorer = calculateLevelScore({ level: 1, mistakes: 5, difficulty: 'explorer' });

  assert.ok(cleanExpert > cleanExplorer);
  assert.ok(cleanExplorer > messyExplorer);
  assert.ok(messyExplorer >= 10);

  assert.equal(calculateLevelStars({ mistakes: 0, difficulty: 'explorer', bonusCompleted: true }), 3);
  assert.equal(calculateLevelStars({ mistakes: 3, difficulty: 'explorer' }), 2);
  assert.equal(calculateLevelStars({ mistakes: 10, difficulty: 'expert' }), 1);

  const clean = calculateScoreBreakdown({ level: 3, mistakes: 0, bonusObjectives: 2, difficulty: 'adventurer', timeRemainingRatio: 0.5 });
  assert.equal(clean.cleanBonus, 50);
  assert.equal(clean.objectiveBonus, 70);
  assert.equal(clean.timeBonus, 13);
  assert.equal(clean.total, calculateLevelScore({ level: 3, mistakes: 0, bonusObjectives: 2, difficulty: 'adventurer', timeRemainingRatio: 0.5 }));
  assert.ok(calculateScoreBreakdown({ level: 1, mistakes: 99 }).total >= 10);
});

test('every game catalog entry has a real character, skill, objective and scoring guidance', () => {
  assert.equal(new Set(GAME_CATALOG.map((entry) => entry.key)).size, 12);
  for (const entry of GAME_CATALOG) {
    assert.ok(entry.characterName.length > 2, entry.key);
    assert.match(entry.characterImage, /^\/images\/characters\/avatars\/.+\.webp$/, entry.key);
    assert.ok(entry.skillEs && entry.skillEn && entry.objectiveEs && entry.objectiveEn, entry.key);
    assert.ok(entry.scoringTipEs && entry.scoringTipEn && entry.imageAltEs && entry.imageAltEn, entry.key);
  }
});

test('GameTimer pauses, resumes, resets and expires accurately using timestamps', () => {
  const timer = new GameTimer(10);
  timer.start(1000);
  timer.pause(4000);

  const pausedSnap = timer.getSnapshot(9000);
  assert.equal(pausedSnap.elapsedMs, 3000);
  assert.equal(pausedSnap.remainingMs, 7000);
  assert.equal(pausedSnap.isPaused, true);
  assert.equal(pausedSnap.isRunning, false);

  timer.resume(10000);
  const runningSnap = timer.getSnapshot(13000);
  assert.equal(runningSnap.elapsedMs, 6000);
  assert.equal(runningSnap.remainingMs, 4000);
  assert.equal(runningSnap.isRunning, true);
  assert.equal(formatTimerSeconds(runningSnap.remainingMs), '0:04');

  const expiredSnap = timer.getSnapshot(20000);
  assert.equal(expiredSnap.remainingMs, 0);
  assert.equal(expiredSnap.isExpired, true);

  timer.reset(false, 25000);
  assert.equal(timer.getSnapshot(25000).elapsedMs, 0);
});

test('achievements evaluate unlocked badges cleanly from progress state', () => {
  const state = createInitialProgress();
  assert.equal(countTotalStars(state), 0);
  assert.equal(countCompletedLevels(state), 0);
  assert.equal(countPlayedGames(state), 0);
  assert.deepEqual(getUnlockedAchievementIds(state), []);

  state.games.labyrinth.starsByLevel = { 1: 3, 2: 3, 3: 3 };
  state.games.labyrinth.unlockedLevel = 4;
  state.games.words.starsByLevel = { 1: 2 };
  state.games.words.unlockedLevel = 2;

  assert.equal(countTotalStars(state), 11);
  assert.equal(countCompletedLevels(state), 4);
  assert.equal(countPlayedGames(state), 2);
  const unlocked = getUnlockedAchievementIds(state);
  assert.ok(unlocked.includes('first-level'));
  assert.ok(unlocked.includes('ten-stars'));
  assert.ok(unlocked.includes('maze-guide'));
});

test('daily challenge is deterministic per date and uses valid catalog entries', () => {
  const date = new Date(2026, 11, 19);
  const first = getDailyChallenge(date);
  const second = getDailyChallenge(date);
  assert.equal(first.dateKey, formatLocalDateKey(date));
  assert.deepEqual(first, second);
  assert.ok(first.goalEs.length > 5);
  assert.ok(first.goalEn.length > 5);
});

test('daily challenge bonus is granted once per local day for the featured game', () => {
  const date = new Date(2026, 11, 19);
  const nextDay = new Date(2026, 11, 20);
  const daily = getDailyChallenge(date);
  const nextDaily = getDailyChallenge(nextDay);
  const otherKey = daily.gameKey === 'labyrinth' ? 'memory' : 'labyrinth';
  const start = createInitialProgress();

  const ignored = applyDailyChallengeBonus(start, otherKey, date);
  assert.equal(ignored.awarded, 0);
  assert.equal(ignored.state, start);

  const first = applyDailyChallengeBonus(start, daily.gameKey, date);
  assert.equal(first.awarded, daily.rewardStars);
  assert.equal(first.state.bonusStars, daily.rewardStars);
  assert.equal(first.state.dailyBonusDate, daily.dateKey);
  assert.equal(countTotalStars(first.state), daily.rewardStars);

  const repeat = applyDailyChallengeBonus(first.state, daily.gameKey, date);
  assert.equal(repeat.awarded, 0);
  assert.equal(repeat.state.bonusStars, daily.rewardStars);

  const next = applyDailyChallengeBonus(first.state, nextDaily.gameKey, nextDay);
  assert.equal(next.awarded, nextDaily.rewardStars);
  assert.equal(next.state.bonusStars, daily.rewardStars + nextDaily.rewardStars);
  assert.equal(next.state.dailyBonusDate, nextDaily.dateKey);
  assert.equal(countTotalStars(next.state), daily.rewardStars + nextDaily.rewardStars);
});

test('catalog level counts stay aligned with progress limits and authored level content', () => {
  assert.equal(GAME_CATALOG.length, 12);
  assert.equal(Object.keys(GAME_MAX_LEVELS).length, GAME_CATALOG.length);
  for (const entry of GAME_CATALOG) {
    assert.equal(entry.levels, GAME_MAX_LEVELS[entry.key], entry.key + ' catalog levels');
  }
  assert.equal(WORD_LEVELS.length, GAME_MAX_LEVELS.words);
  assert.equal(COLORS_NUMBERS_LEVELS.length, GAME_MAX_LEVELS['colors-numbers']);
  assert.equal(GEOGRAPHY_LEVELS.length, GAME_MAX_LEVELS.geography);
  assert.equal(TRACE_LEVELS.length, GAME_MAX_LEVELS.tracing);
  assert.equal(LABYRINTH_LEVEL_SIZES.length, GAME_MAX_LEVELS.labyrinth);
  assert.equal(GEOGRAPHY_LEVELS.length, 23);
  for (const stop of GEOGRAPHY_LEVELS) {
    assert.ok(STOP_COORDS[stop.correctId], 'missing map coords for ' + stop.correctId);
  }
});

test('partner banner points to JuegaLindo.com over HTTPS and strictly validates URLs', () => {
  assert.equal(PARTNER_BANNER_CONFIG.enabled, true);
  assert.equal(PARTNER_BANNER_CONFIG.partnerName, 'JuegaLindo.com');
  assert.equal(PARTNER_BANNER_CONFIG.destinationUrl, 'https://juegalindo.com');
  assert.equal(PARTNER_BANNER_CONFIG.placement, 'hub-footer');
  assert.equal(shouldShowPartnerBanner(PARTNER_BANNER_CONFIG, 'es'), true);
  assert.equal(isSafePartnerUrl('https://example.com'), true);
  assert.equal(isSafePartnerUrl('http://example.com'), false);
  assert.equal(isSafePartnerUrl('javascript:alert(1)'), false);

  const disabledConfig = { ...PARTNER_BANNER_CONFIG, enabled: false };
  assert.equal(shouldShowPartnerBanner(disabledConfig, 'es'), false);

  const activeConfig = {
    ...PARTNER_BANNER_CONFIG,
    enabled: true,
    partnerName: 'Partner Example',
    destinationUrl: 'https://example.com',
    startDate: '2026-01-01T00:00:00Z',
    endDate: '2027-01-01T00:00:00Z',
  };
  assert.equal(shouldShowPartnerBanner(activeConfig, 'es', new Date('2026-06-01T00:00:00Z')), true);
  assert.equal(shouldShowPartnerBanner(activeConfig, 'fr', new Date('2026-06-01T00:00:00Z')), false);
  assert.equal(shouldShowPartnerBanner(activeConfig, 'es', new Date('2028-06-01T00:00:00Z')), false);
});

test('sanitizeProgressState preserves valid favorites, lastPlayed, seenGuides and autoAdvance defaults', () => {
  const clean = sanitizeProgressState({
    version: 2,
    playerId: 'pl_1234567890abcdef',
    favorites: ['labyrinth', 'labyrinth', 'invalid-key', 'memory'],
    lastPlayed: ['music', 'music', 'arcade'],
    seenGuides: ['tracing', 'unknown'],
    autoAdvance: false,
  });

  assert.deepEqual(clean.favorites, ['labyrinth', 'memory']);
  assert.deepEqual(clean.lastPlayed, ['music', 'arcade']);
  assert.deepEqual(clean.seenGuides, ['tracing']);
  assert.equal(clean.autoAdvance, false);

  const defaulted = sanitizeProgressState({ version: 2, playerId: 'pl_1234567890abcdef' });
  assert.equal(defaulted.autoAdvance, true);
  assert.deepEqual(defaulted.favorites, []);
  assert.equal(defaulted.bonusStars, 0);
  assert.equal(defaulted.dailyBonusDate, null);
});

test('sanitizer clamps daily bonus fields and preserves valid reward dates', () => {
  const invalid = sanitizeProgressState({
    version: 2,
    playerId: 'pl_1234567890abcdef',
    bonusStars: -5,
    dailyBonusDate: '19/12/2026',
  });
  assert.equal(invalid.bonusStars, 0);
  assert.equal(invalid.dailyBonusDate, null);

  const clamped = sanitizeProgressState({
    version: 2,
    playerId: 'pl_1234567890abcdef',
    bonusStars: 99999,
    dailyBonusDate: '2026-12-19',
  });
  assert.equal(clamped.bonusStars, 5000);
  assert.equal(clamped.dailyBonusDate, '2026-12-19');
});

test('album unlocks official Curileta cards progressively by total stars', () => {
  assert.equal(CURILETA_ALBUM_CARDS.length, 12);
  assert.equal(getUnlockedAlbumCards(0).length, 1);
  assert.equal(getUnlockedAlbumCards(10).length, 4);
  assert.equal(getUnlockedAlbumCards(80).length, 12);
});
