'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { isAudioEnvironmentSuspended, registerAudioEnvironmentMedia } from '@/lib/audioManager';

type AmbientAppearance =
  | { kind: 'sleigh'; direction: 'ltr' | 'rtl'; id: number }
  | { kind: 'snowman'; leftPercent: number; id: number }
  | null;

const SANTA_AUDIO_URL = '/audio/christmas/santa-hohoho.mp3';

function getOrCreateSantaAudio(audioRef: React.MutableRefObject<HTMLAudioElement | null>) {
  if (typeof window === 'undefined') return null;
  if (!audioRef.current) {
    const audio = new Audio(SANTA_AUDIO_URL);
    audio.preload = 'auto';
    audio.volume = 0.9;
    audioRef.current = audio;
  }
  return audioRef.current;
}

function playSantaAudio(
  audioRef: React.MutableRefObject<HTMLAudioElement | null>,
  onBlocked?: () => void,
) {
  if (isAudioEnvironmentSuspended()) return;
  try {
    const audio = getOrCreateSantaAudio(audioRef);
    if (!audio) return;
    audio.muted = false;
    audio.volume = 0.9;
    audio.currentTime = 0;
    const promise = audio.play();
    if (promise) {
      void promise.catch(() => {
        onBlocked?.();
      });
    }
  } catch {
    onBlocked?.();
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
  const [audioBlocked, setAudioBlocked] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const counterRef = useRef(0);

  const isEn = typeof document !== 'undefined' && document.documentElement.lang.startsWith('en');

  useEffect(() => {
    const audio = getOrCreateSantaAudio(audioRef);
    if (!audio) return undefined;
    const unregister = registerAudioEnvironmentMedia(audio, { restoreOnUnsuspend: false });
    return () => {
      unregister();
      audio.pause();
      audio.currentTime = 0;
    };
  }, []);

  useEffect(() => {
    if (!active || !motionEnabled) {
      const audio = audioRef.current;
      if (audio && !audio.paused) {
        audio.pause();
        audio.currentTime = 0;
      }
      return undefined;
    }
    const audio = getOrCreateSantaAudio(audioRef);
    const unlockAudio = () => {
      if (!audio || isAudioEnvironmentSuspended()) return;
      try {
        // Unlock the Audio element on the first user gesture so timed appearances can play sound in Safari/Chrome
        audio.muted = true;
        const p = audio.play();
        if (p) {
          void p
            .then(() => {
              audio.pause();
              audio.currentTime = 0;
              audio.muted = false;
              setAudioBlocked(false);
            })
            .catch(() => {
              audio.muted = false;
            });
        }
      } catch {
        audio.muted = false;
      }
    };
    window.addEventListener('pointerdown', unlockAudio, { passive: true, once: true });
    window.addEventListener('keydown', unlockAudio, { passive: true, once: true });
    window.addEventListener('touchstart', unlockAudio, { passive: true, once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
    };
  }, [active, motionEnabled]);

  const triggerRandomAppearance = useCallback(() => {
    counterRef.current += 1;
    const id = counterRef.current;
    const showSleigh = Math.random() < 0.55;

    if (showSleigh) {
      const direction = Math.random() < 0.5 ? 'ltr' : 'rtl';
      setAppearance({ kind: 'sleigh', direction, id });
      setAudioBlocked(false);
      playSantaAudio(audioRef, () => setAudioBlocked(true));
      return 12500;
    }

    const leftPercent = Math.round(12 + Math.random() * 70);
    setAppearance({ kind: 'snowman', leftPercent, id });
    return 11000;
  }, []);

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
        className="pointer-events-none fixed inset-x-0 bottom-2 z-[16] overflow-hidden motion-reduce:hidden"
      >
        <div
          className={`inline-flex flex-col items-center ${isRtl ? 'animate-santa-sleigh-rtl' : 'animate-santa-sleigh-ltr'}`}
        >
          <button
            type="button"
            onClick={() => {
              setAudioBlocked(false);
              playSantaAudio(audioRef);
            }}
            tabIndex={-1}
            className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-amber-300/90 bg-gradient-to-r from-[#fffaf0] to-[#fef3c7] px-3.5 py-1 text-xs font-bold text-[#7c2d12] shadow-lg transition-transform hover:scale-105"
          >
            <span>🎅</span>
            <span>{isEn ? 'Ho, ho, ho! Merry Christmas!' : '¡Jo, jo, jo! ¡Feliz Navidad!'}</span>
            {audioBlocked && <span aria-hidden="true">🔊</span>}
          </button>

          <svg
            viewBox="0 0 320 96"
            className={`h-20 w-64 drop-shadow-[0_10px_18px_rgba(0,0,0,0.5)] sm:h-24 sm:w-80 ${isRtl ? '-scale-x-100' : ''}`}
            fill="none"
          >
            <defs>
              <linearGradient id="sleighBodyGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#EF4444" />
                <stop offset="100%" stopColor="#991B1B" />
              </linearGradient>
              <linearGradient id="goldTrimGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FDE68A" />
                <stop offset="50%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#FEF3C7" />
              </linearGradient>
              <radialGradient id="rudolphGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FF3B30" stopOpacity="1" />
                <stop offset="50%" stopColor="#EF4444" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Magic golden stardust trail */}
            <g className="animate-pulse">
              <circle cx="14" cy="64" r="2.2" fill="#FDE68A" opacity="0.85" />
              <circle cx="26" cy="56" r="1.6" fill="#FEF3C7" opacity="0.7" />
              <circle cx="8" cy="50" r="1.4" fill="#FBBF24" opacity="0.6" />
              <path d="M22 68 L24 63 L26 68 L31 70 L26 72 L24 77 L22 72 L17 70 Z" fill="#FDE68A" opacity="0.85" />
              <path d="M6 60 L7.5 57 L9 60 L12 61.5 L9 63 L7.5 66 L6 63 L3 61.5 Z" fill="#FEF3C7" opacity="0.7" />
            </g>

            {/* Reindeer 3 (Rudolph - Lead) */}
            <g transform="translate(244, 24)">
              <g className="animate-reindeer-gallop">
              {/* Back & front legs */}
              <path d="M16 32 L10 46" stroke="#78350F" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M20 32 L24 46" stroke="#92400E" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M34 32 L42 44" stroke="#78350F" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M31 32 L34 46" stroke="#92400E" strokeWidth="3.5" strokeLinecap="round" />
              {/* Tail & body */}
              <ellipse cx="10" cy="24" rx="4" ry="2.5" fill="#FDE68A" />
              <ellipse cx="26" cy="26" rx="15" ry="8.5" fill="#A16227" />
              <ellipse cx="26" cy="29" rx="11" ry="4.5" fill="#D6B48A" opacity="0.45" />
              {/* Red harness */}
              <path d="M33 20 Q36 27 33 33" stroke="#DC2626" strokeWidth="3" strokeLinecap="round" />
              <circle cx="34.5" cy="26.5" r="2" fill="#FBBF24" />
              {/* Neck & head */}
              <path d="M35 24 L42 13 L48 16 L40 28 Z" fill="#A16227" />
              <ellipse cx="47" cy="14" rx="7" ry="5.5" fill="#A16227" />
              <circle cx="48" cy="12.5" r="1.3" fill="#1E293B" />
              {/* Glowing Rudolph nose */}
              <circle cx="54.5" cy="14.5" r="6" fill="url(#rudolphGlow)" />
              <circle cx="54.5" cy="14.5" r="2.6" fill="#EF4444" />
              {/* Antlers */}
              <path d="M43 9 L40 1 M42 5 L46 2 M46 9 L49 1 M47 5 L52 3" stroke="#E7C89E" strokeWidth="2" strokeLinecap="round" />
              </g>
            </g>

            {/* Reindeer 2 (Middle) */}
            <g transform="translate(184, 28)">
              <g className="animate-reindeer-gallop-alt">
              <path d="M16 30 L11 43" stroke="#78350F" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M20 30 L24 44" stroke="#92400E" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M33 30 L40 42" stroke="#78350F" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M30 30 L32 44" stroke="#92400E" strokeWidth="3.2" strokeLinecap="round" />
              <ellipse cx="25" cy="25" rx="14" ry="8" fill="#8B5A2B" />
              <path d="M32 19 Q34 26 32 32" stroke="#16A34A" strokeWidth="2.8" strokeLinecap="round" />
              <circle cx="33.5" cy="25.5" r="1.8" fill="#FBBF24" />
              <path d="M33 23 L40 12 L46 15 L38 27 Z" fill="#8B5A2B" />
              <ellipse cx="44" cy="13" rx="6.5" ry="5" fill="#8B5A2B" />
              <circle cx="45.5" cy="11.5" r="1.2" fill="#1E293B" />
              <circle cx="50.5" cy="13.5" r="1.8" fill="#1E293B" />
              <path d="M41 8 L38 1 M44 8 L47 1" stroke="#E7C89E" strokeWidth="1.8" strokeLinecap="round" />
              </g>
            </g>

            {/* Reindeer 1 (Back) */}
            <g transform="translate(128, 30)">
              <g className="animate-reindeer-gallop">
              <path d="M15 28 L10 41" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
              <path d="M19 28 L23 42" stroke="#92400E" strokeWidth="3" strokeLinecap="round" />
              <path d="M31 28 L38 40" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
              <ellipse cx="24" cy="24" rx="13" ry="7.5" fill="#9C6635" />
              <path d="M30 18 Q32 25 30 30" stroke="#DC2626" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M31 22 L38 12 L43 15 L36 25 Z" fill="#9C6635" />
              <ellipse cx="42" cy="13" rx="6" ry="4.5" fill="#9C6635" />
              <circle cx="43.5" cy="11.5" r="1.1" fill="#1E293B" />
              <circle cx="48" cy="13.5" r="1.6" fill="#1E293B" />
              <path d="M39 8 L37 2 M42 8 L45 2" stroke="#E7C89E" strokeWidth="1.7" strokeLinecap="round" />
              </g>
            </g>

            {/* Golden reins */}
            <path d="M104 48 Q185 56 278 46" stroke="url(#goldTrimGrad)" strokeWidth="1.6" strokeDasharray="4 2" />
            <path d="M104 51 Q180 60 220 50" stroke="url(#goldTrimGrad)" strokeWidth="1.4" opacity="0.8" />

            {/* Sleigh & Santa */}
            <g transform="translate(26, 16)">
              {/* Runners */}
              <path d="M6 62 C14 72, 76 72, 92 56 C96 52, 91 48, 86 52" stroke="url(#goldTrimGrad)" strokeWidth="4" strokeLinecap="round" />
              <path d="M24 58 L24 66 M66 58 L66 66" stroke="url(#goldTrimGrad)" strokeWidth="3.5" strokeLinecap="round" />
              {/* Gift sack & colorful presents */}
              <circle cx="28" cy="36" r="14" fill="#92400E" />
              <rect x="18" y="22" width="12" height="12" rx="2" fill="#16A34A" transform="rotate(-12 18 22)" />
              <path d="M24 21 L24 33 M18 27 L30 27" stroke="#FDE68A" strokeWidth="2" transform="rotate(-12 24 27)" />
              <rect x="30" y="20" width="11" height="11" rx="2" fill="#2563EB" transform="rotate(10 30 20)" />
              <path d="M35.5 19 L35.5 31 M30 25 L41 25" stroke="#FCD34D" strokeWidth="2" transform="rotate(10 35.5 25)" />
              {/* Santa Claus */}
              <circle cx="58" cy="34" r="13" fill="#DC2626" />
              <rect x="46" y="34" width="24" height="4" rx="2" fill="#1E293B" />
              <rect x="55" y="33.5" width="6" height="5" rx="1" fill="#FBBF24" />
              {/* Santa waving arm */}
              <path d="M66 30 L76 20" stroke="#DC2626" strokeWidth="6" strokeLinecap="round" />
              <circle cx="77" cy="19" r="3.5" fill="#FFFFFF" />
              {/* Santa head & beard */}
              <circle cx="58" cy="18" r="8" fill="#FDE68A" />
              <circle cx="56" cy="16.5" r="1.2" fill="#1E293B" />
              <circle cx="61.5" cy="16.5" r="1.2" fill="#1E293B" />
              <circle cx="59" cy="19" r="1.8" fill="#F87171" />
              <path d="M50 20 Q58 32 66 20 Z" fill="#FFFFFF" />
              {/* Santa hat */}
              <path d="M50 15 C52 4, 65 4, 67 15 Z" fill="#DC2626" />
              <rect x="49" y="13" width="19" height="3.5" rx="1.75" fill="#FFFFFF" />
              <circle cx="68" cy="13" r="3" fill="#FFFFFF" />
              {/* Sleigh body */}
              <path d="M12 40 L46 40 C54 40, 56 46, 66 46 L82 46 C86 46, 86 58, 72 60 L22 60 C10 60, 8 46, 12 40 Z" fill="url(#sleighBodyGrad)" stroke="url(#goldTrimGrad)" strokeWidth="2.2" />
            </g>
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
        <svg viewBox="0 0 110 120" className="h-24 w-24 drop-shadow-[0_8px_16px_rgba(0,0,0,0.4)] sm:h-28 sm:w-28" fill="none">
          <defs>
            <radialGradient id="snowBodyGrad" cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#E2E8F0" />
            </radialGradient>
          </defs>
          {/* Snow mound */}
          <ellipse cx="55" cy="114" rx="46" ry="9" fill="#F8FAFC" />
          {/* Body */}
          <circle cx="55" cy="84" r="24" fill="url(#snowBodyGrad)" stroke="#CBD5E1" strokeWidth="1.5" />
          <circle cx="55" cy="54" r="17" fill="url(#snowBodyGrad)" stroke="#CBD5E1" strokeWidth="1.5" />
          {/* Twig arms (waving) */}
          <path d="M38 52 L19 41 M24 44 L20 36 M24 44 L16 46" stroke="#78350F" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M72 52 L91 39 M86 43 L90 35 M86 43 L94 45" stroke="#78350F" strokeWidth="2.6" strokeLinecap="round" />
          {/* Buttons */}
          <circle cx="55" cy="50" r="2.2" fill="#1E293B" />
          <circle cx="55" cy="58" r="2.2" fill="#1E293B" />
          <circle cx="55" cy="76" r="2.5" fill="#1E293B" />
          <circle cx="55" cy="86" r="2.5" fill="#1E293B" />
          {/* Festive scarf */}
          <rect x="40" y="39" width="30" height="6.5" rx="3.25" fill="#DC2626" />
          <path d="M62 43 L70 60 L62 61 L57 45 Z" fill="#B91C1C" />
          <path d="M45 39 L45 45.5 M53 39 L53 45.5 M61 39 L61 45.5" stroke="#FDE68A" strokeWidth="2" />
          {/* Head */}
          <circle cx="55" cy="28" r="13" fill="url(#snowBodyGrad)" stroke="#CBD5E1" strokeWidth="1.5" />
          {/* Rosy cheeks, eyes, smile & carrot nose */}
          <circle cx="48" cy="30" r="2.2" fill="#FCA5A5" opacity="0.8" />
          <circle cx="62" cy="30" r="2.2" fill="#FCA5A5" opacity="0.8" />
          <circle cx="50.5" cy="25" r="1.7" fill="#0F172A" />
          <circle cx="59.5" cy="25" r="1.7" fill="#0F172A" />
          <path d="M55 27 L67 29.5 L55 31 Z" fill="#F97316" />
          <path d="M50 34 Q55 37.5 60 34" stroke="#0F172A" strokeWidth="1.5" strokeLinecap="round" />
          {/* Top hat with holly */}
          <rect x="40" y="15" width="30" height="3.8" rx="1.9" fill="#1E293B" />
          <rect x="45" y="4" width="20" height="12" rx="2.5" fill="#1E293B" />
          <rect x="45" y="12" width="20" height="2.8" fill="#DC2626" />
          <circle cx="62" cy="13.5" r="2" fill="#EF4444" />
          <circle cx="65" cy="14" r="1.6" fill="#16A34A" />
        </svg>
      </div>
    </div>
  );
}
