import { isAudioBusAudible, setAudioBusMuted, type AudioBus } from '@/lib/audioManager';

let sharedCtx: AudioContext | null = null;
let globalMuted = false;

export function setGameAudioMuted(muted: boolean) {
  globalMuted = muted;
  setAudioBusMuted('interface', muted);
  setAudioBusMuted('effects', muted);
}

export function isGameAudioMuted() {
  return globalMuted;
}

function getContext(): AudioContext | null {
  if (globalMuted || typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedCtx) sharedCtx = new Ctx();
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => undefined);
  }
  return sharedCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  delay = 0,
  gainVal = 0.08,
  bus: AudioBus = 'effects',
) {
  const ctx = getContext();
  if (!ctx || !isAudioBusAudible(bus)) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainVal, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playTap() {
  playTone(520, 0.07, 'sine', 0, 0.05, 'interface');
}

export function playJump() {
  const ctx = getContext();
  if (!ctx || !isAudioBusAudible('effects')) return;
  const start = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(280, start);
  osc.frequency.exponentialRampToValueAtTime(560, start + 0.14);
  gain.gain.setValueAtTime(0.07, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.15);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + 0.16);
}

export function playSparkle() {
  playTone(880, 0.12, 'triangle', 0, 0.06, 'interface');
  playTone(1174.66, 0.14, 'triangle', 0.06, 0.06, 'interface');
}

export function playSuccess() {
  playTone(523.25, 0.14, 'triangle', 0, 0.08);
  playTone(659.25, 0.16, 'triangle', 0.08, 0.08);
  playTone(783.99, 0.22, 'triangle', 0.16, 0.08);
}

export function playLevelUp() {
  playTone(523.25, 0.12, 'triangle', 0, 0.08);
  playTone(659.25, 0.12, 'triangle', 0.09, 0.08);
  playTone(783.99, 0.12, 'triangle', 0.18, 0.08);
  playTone(1046.5, 0.3, 'triangle', 0.27, 0.09);
}

export function playError() {
  playTone(220, 0.16, 'sawtooth', 0, 0.04);
  playTone(185, 0.2, 'sawtooth', 0.09, 0.04);
}

export function playNote(freq: number, duration = 0.28) {
  playTone(freq, duration, 'triangle', 0, 0.09);
}

export function playGrandVictory() {
  const melody = [
    { f: 523.25, d: 0.14, t: 0 },
    { f: 659.25, d: 0.14, t: 0.11 },
    { f: 783.99, d: 0.14, t: 0.22 },
    { f: 1046.5, d: 0.22, t: 0.34 },
    { f: 783.99, d: 0.12, t: 0.54 },
    { f: 1046.5, d: 0.45, t: 0.66 },
  ];
  for (const n of melody) {
    playTone(n.f, n.d, 'triangle', n.t, 0.1);
  }
}
