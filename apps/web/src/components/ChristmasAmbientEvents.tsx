'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type AmbientAppearance =
  | { kind: 'sleigh'; direction: 'ltr' | 'rtl'; id: number }
  | { kind: 'snowman'; leftPercent: number; id: number }
  | null;

function playSantaGreeting(isEn: boolean) {
  try {
    if (typeof window === 'undefined') return;

    // Gentle festive chime via Web Audio API
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        const start = ctx.currentTime + idx * 0.09;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.05, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.3);
      });
      window.setTimeout(() => {
        void ctx.close().catch(() => undefined);
      }, 900);
    }

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(
        isEn ? 'Ho, ho, ho! Merry Christmas!' : '¡Jo, jo, jo! ¡Feliz Navidad!'
      );
      utterance.lang = isEn ? 'en-US' : 'es-ES';
      utterance.pitch = 0.72;
      utterance.rate = 0.92;
      utterance.volume = 0.85;
      window.speechSynthesis.speak(utterance);
    }
  } catch {
    // Ignore audio errors when browser blocks unprompted playback.
  }
}

export function ChristmasAmbientEvents({
  active,
  motionEnabled,
}: {
  active: boolean;
  motionEnabled: boolean;
}) {
  const [appearance, setAppearance] = useState<AmbientAppearance>(null);
  const hasUserInteractedRef = useRef(false);
  const counterRef = useRef(0);

  const isEn = typeof document !== 'undefined' && document.documentElement.lang.startsWith('en');

  useEffect(() => {
    const markInteracted = () => {
      hasUserInteractedRef.current = true;
    };
    window.addEventListener('pointerdown', markInteracted, { passive: true, once: true });
    window.addEventListener('keydown', markInteracted, { passive: true, once: true });
    return () => {
      window.removeEventListener('pointerdown', markInteracted);
      window.removeEventListener('keydown', markInteracted);
    };
  }, []);

  const triggerRandomAppearance = useCallback(() => {
    counterRef.current += 1;
    const id = counterRef.current;
    const showSleigh = Math.random() < 0.55;

    if (showSleigh) {
      const direction = Math.random() < 0.5 ? 'ltr' : 'rtl';
      setAppearance({ kind: 'sleigh', direction, id });
      if (hasUserInteractedRef.current) {
        playSantaGreeting(isEn);
      }
      return 11500;
    }

    const leftPercent = Math.round(12 + Math.random() * 70);
    setAppearance({ kind: 'snowman', leftPercent, id });
    return 11000;
  }, [isEn]);

  useEffect(() => {
    if (!active || !motionEnabled) {
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    let showTimer = 0;
    let hideTimer = 0;
    let cancelled = false;

    const scheduleNext = (delayMs: number) => {
      showTimer = window.setTimeout(() => {
        if (cancelled) return;
        const durationMs = triggerRandomAppearance();
        hideTimer = window.setTimeout(() => {
          if (cancelled) return;
          setAppearance(null);
          const nextDelay = 28000 + Math.random() * 27000;
          scheduleNext(nextDelay);
        }, durationMs);
      }, delayMs);
    };

    const initialDelay = 10000 + Math.random() * 8000;
    scheduleNext(initialDelay);

    return () => {
      cancelled = true;
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
    };
  }, [active, motionEnabled, triggerRandomAppearance]);

  if (!active || !motionEnabled || !appearance) return null;

  if (appearance.kind === 'sleigh') {
    const isRtl = appearance.direction === 'rtl';
    return (
      <div
        key={`sleigh-${appearance.id}`}
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-1.5 z-[16] overflow-hidden motion-reduce:hidden"
      >
        <div
          className={`inline-flex flex-col items-center ${isRtl ? 'animate-santa-sleigh-rtl' : 'animate-santa-sleigh-ltr'}`}
        >
          <button
            type="button"
            onClick={() => playSantaGreeting(isEn)}
            tabIndex={-1}
            className="pointer-events-auto mb-1 rounded-full border border-amber-200/80 bg-[#fffaf0]/95 px-3 py-1 text-[11px] font-bold text-[#7c2d12] shadow-md transition-transform hover:scale-105"
          >
            {isEn ? 'Ho, ho, ho! Merry Christmas!' : '¡Jo, jo, jo! ¡Feliz Navidad!'}
          </button>

          <svg
            viewBox="0 0 220 64"
            className={`h-12 w-44 drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)] sm:h-14 sm:w-52 ${isRtl ? '-scale-x-100' : ''}`}
            fill="none"
          >
            {/* Reindeer 2 (lead) */}
            <g transform="translate(154, 18)">
              <ellipse cx="22" cy="24" rx="13" ry="7" fill="#8B5A2B" />
              <rect x="13" y="29" width="3" height="10" rx="1.5" fill="#6F431F" />
              <rect x="27" y="29" width="3" height="10" rx="1.5" fill="#6F431F" />
              <circle cx="34" cy="14" r="5.5" fill="#8B5A2B" />
              <circle cx="39.5" cy="14.5" r="2" fill="#EF4444" />
              <path d="M32 9 L30 2 M32 6 L35 3 M35 9 L38 2" stroke="#D6B48A" strokeWidth="1.6" strokeLinecap="round" />
            </g>
            {/* Reindeer 1 */}
            <g transform="translate(104, 20)">
              <ellipse cx="20" cy="22" rx="12" ry="6.5" fill="#9C6635" />
              <rect x="12" y="27" width="3" height="9" rx="1.5" fill="#7A4B23" />
              <rect x="24" y="27" width="3" height="9" rx="1.5" fill="#7A4B23" />
              <circle cx="31" cy="13" r="5" fill="#9C6635" />
              <circle cx="35.5" cy="13.5" r="1.5" fill="#1F2937" />
              <path d="M29 8 L27 2 M32 8 L35 2" stroke="#D6B48A" strokeWidth="1.5" strokeLinecap="round" />
            </g>
            {/* Reins */}
            <path d="M74 34 Q114 38 188 32" stroke="#FCD34D" strokeWidth="1.3" strokeDasharray="3 2" />
            {/* Sleigh */}
            <path d="M16 46 C22 54, 72 54, 84 44" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M18 32 L72 32 C76 32, 78 44, 68 46 L24 46 C16 46, 14 36, 18 32 Z" fill="#B91C1C" stroke="#FCD34D" strokeWidth="1.5" />
            {/* Gift sack */}
            <circle cx="30" cy="29" r="9" fill="#92400E" />
            {/* Santa */}
            <circle cx="52" cy="24" r="9" fill="#DC2626" />
            <circle cx="53" cy="14" r="6" fill="#FDE68A" />
            <path d="M47 16 Q53 23 59 16" fill="#FFFFFF" />
            <path d="M47 12 C49 5, 58 5, 60 12 Z" fill="#DC2626" />
            <circle cx="60.5" cy="11.5" r="2.2" fill="#FFFFFF" />
          </svg>
        </div>
      </div>
    );
  }

  return (
    <div
      key={`snowman-${appearance.id}`}
      aria-hidden="true"
      style={{ left: `${appearance.leftPercent}%` }}
      className="pointer-events-none fixed bottom-0 z-[16] -translate-x-1/2 motion-reduce:hidden"
    >
      <div className="animate-snowman-peek flex flex-col items-center">
        <svg viewBox="0 0 80 96" className="h-20 w-16 drop-shadow-[0_6px_14px_rgba(0,0,0,0.35)] sm:h-24 sm:w-20" fill="none">
          {/* Snow mound */}
          <ellipse cx="40" cy="92" rx="34" ry="8" fill="#F8FAFC" />
          {/* Bottom & middle body */}
          <circle cx="40" cy="68" r="20" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
          <circle cx="40" cy="43" r="14" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
          {/* Buttons */}
          <circle cx="40" cy="40" r="1.8" fill="#1E293B" />
          <circle cx="40" cy="47" r="1.8" fill="#1E293B" />
          <circle cx="40" cy="63" r="2" fill="#1E293B" />
          {/* Scarf */}
          <rect x="28" y="30" width="24" height="5" rx="2.5" fill="#DC2626" />
          <path d="M46 33 L52 46 L46 47 L42 35 Z" fill="#DC2626" />
          {/* Head */}
          <circle cx="40" cy="22" r="10.5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
          {/* Eyes & carrot nose */}
          <circle cx="36.5" cy="19.5" r="1.4" fill="#0F172A" />
          <circle cx="43.5" cy="19.5" r="1.4" fill="#0F172A" />
          <path d="M40 21.5 L49 23.5 L40 24.5 Z" fill="#F97316" />
          {/* Top hat */}
          <rect x="28" y="11" width="24" height="3" rx="1.5" fill="#1E293B" />
          <rect x="32" y="2" width="16" height="10" rx="2" fill="#1E293B" />
          <rect x="32" y="9" width="16" height="2.2" fill="#DC2626" />
          {/* Twig arms */}
          <path d="M26 42 L13 33 M17 36 L14 30" stroke="#78350F" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M54 42 L67 33 M63 36 L66 30" stroke="#78350F" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
}
