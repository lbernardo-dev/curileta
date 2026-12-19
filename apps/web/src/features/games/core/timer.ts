/**
 * Timestamp-based timer state that avoids drift from repeated setInterval
 * decrements and handles pause/resume/visibility transitions cleanly.
 */
export interface GameTimerSnapshot {
  durationMs: number;
  elapsedMs: number;
  remainingMs: number;
  isRunning: boolean;
  isPaused: boolean;
  isExpired: boolean;
  progress: number; // 0..1 elapsed ratio
}

export class GameTimer {
  private readonly durationMs: number;
  private accumulatedMs = 0;
  private startedAtMs: number | null = null;
  private paused = false;

  constructor(durationSeconds: number) {
    this.durationMs = Math.max(0, Math.round(durationSeconds * 1000));
  }

  start(nowMs: number = Date.now()): void {
    if (this.startedAtMs !== null) return;
    this.paused = false;
    this.startedAtMs = nowMs;
  }

  pause(nowMs: number = Date.now()): void {
    if (this.paused || this.startedAtMs === null) return;
    this.accumulatedMs += Math.max(0, nowMs - this.startedAtMs);
    this.startedAtMs = null;
    this.paused = true;
  }

  resume(nowMs: number = Date.now()): void {
    if (!this.paused) return;
    this.paused = false;
    this.startedAtMs = nowMs;
  }

  reset(autoStart = false, nowMs: number = Date.now()): void {
    this.accumulatedMs = 0;
    this.paused = false;
    this.startedAtMs = autoStart ? nowMs : null;
  }

  getSnapshot(nowMs: number = Date.now()): GameTimerSnapshot {
    const liveDelta = this.startedAtMs !== null ? Math.max(0, nowMs - this.startedAtMs) : 0;
    const rawElapsed = this.accumulatedMs + liveDelta;
    const elapsedMs = this.durationMs > 0 ? Math.min(this.durationMs, rawElapsed) : rawElapsed;
    const remainingMs = this.durationMs > 0 ? Math.max(0, this.durationMs - elapsedMs) : 0;
    const isExpired = this.durationMs > 0 && remainingMs === 0;
    const progress = this.durationMs > 0 ? Math.min(1, elapsedMs / this.durationMs) : 0;

    return {
      durationMs: this.durationMs,
      elapsedMs,
      remainingMs,
      isRunning: this.startedAtMs !== null && !this.paused && !isExpired,
      isPaused: this.paused,
      isExpired,
      progress,
    };
  }
}

export function formatTimerSeconds(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}
