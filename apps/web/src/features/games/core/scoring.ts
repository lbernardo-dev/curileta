import type { Difficulty } from '../gameProgress';

const MAX_SCORE = 100_000;

const DIFFICULTY_SCORE_MULTIPLIERS: Record<Difficulty, number> = {
  explorer: 1.0,
  adventurer: 1.25,
  expert: 1.5,
};

const DIFFICULTY_ERROR_TOLERANCE: Record<Difficulty, number> = {
  explorer: 2,
  adventurer: 1,
  expert: 0,
};

export interface ScoreCalculationInput {
  level: number;
  basePoints?: number;
  mistakes?: number;
  bonusObjectives?: number;
  difficulty?: Difficulty;
  /** Optional time bonus ratio between 0 and 1 (never required). */
  timeRemainingRatio?: number;
}

/**
 * Computes a consistent, bounded level score that rewards completion,
 * accuracy and bonus objectives over pure speed.
 */
export interface ScoreBreakdown {
  base: number;
  accuracyPenalty: number;
  objectiveBonus: number;
  cleanBonus: number;
  timeBonus: number;
  difficultyMultiplier: number;
  total: number;
}

/** Transparent score breakdown shown to families; completion always earns points. */
export function calculateScoreBreakdown(input: ScoreCalculationInput): ScoreBreakdown {
  const level = Math.max(1, Math.trunc(input.level));
  const basePoints = Math.max(10, Math.trunc(input.basePoints ?? 100));
  const mistakes = Math.max(0, Math.trunc(input.mistakes ?? 0));
  const bonusObjectives = Math.max(0, Math.trunc(input.bonusObjectives ?? 0));
  const multiplier = DIFFICULTY_SCORE_MULTIPLIERS[input.difficulty ?? 'explorer'] ?? 1.0;

  const rawBase = basePoints + (level - 1) * 20;
  const accuracyPenalty = Math.min(Math.floor(rawBase * 0.45), mistakes * 12);
  const objectiveBonus = bonusObjectives * 35;
  const timeRatio = Math.max(0, Math.min(1, input.timeRemainingRatio ?? 0));
  const gentleTimeBonus = Math.round(timeRatio * 25);

  const cleanBonus = mistakes === 0 ? 50 : mistakes === 1 ? 20 : 0;
  const total = Math.max(
    10,
    Math.min(
      MAX_SCORE,
      Math.round((rawBase - accuracyPenalty + objectiveBonus + cleanBonus + gentleTimeBonus) * multiplier),
    ),
  );
  return {
    base: rawBase,
    accuracyPenalty,
    objectiveBonus,
    cleanBonus,
    timeBonus: gentleTimeBonus,
    difficultyMultiplier: multiplier,
    total,
  };
}

export function calculateLevelScore(input: ScoreCalculationInput): number {
  return calculateScoreBreakdown(input).total;
}

/**
 * Awards 1 to 3 stars for a completed level. Completing a level always grants
 * at least 1 star so children are encouraged to keep progressing.
 */
export function calculateLevelStars(input: {
  mistakes: number;
  difficulty?: Difficulty;
  bonusCompleted?: boolean;
}): 1 | 2 | 3 {
  const mistakes = Math.max(0, Math.trunc(input.mistakes));
  const tolerance = DIFFICULTY_ERROR_TOLERANCE[input.difficulty ?? 'explorer'] ?? 2;

  if (mistakes <= tolerance && input.bonusCompleted !== false) return 3;
  if (mistakes <= tolerance + 2) return 2;
  return 1;
}
