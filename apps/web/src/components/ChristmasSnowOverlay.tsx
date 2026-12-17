'use client';

import { useEffect, useRef } from 'react';

interface Flake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftPhase: number;
  driftAmp: number;
  opacity: number;
  layer: number;
}

export function ChristmasSnowOverlay({
  active,
  motionEnabled,
  intensity = 1,
}: {
  active: boolean;
  motionEnabled: boolean;
  intensity?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!active || !motionEnabled) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const isMobile = width < 768;
    const count = Math.round((isMobile ? 34 : 78) * Math.max(0.4, Math.min(1.5, intensity)));
    const flakes: Flake[] = Array.from({ length: count }, (_, i) => {
      const layer = i % 3;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        radius: layer === 0 ? 1.1 + Math.random() * 1.2 : layer === 1 ? 1.8 + Math.random() * 1.6 : 2.8 + Math.random() * 1.8,
        speedY: layer === 0 ? 0.35 + Math.random() * 0.35 : layer === 1 ? 0.65 + Math.random() * 0.5 : 1.05 + Math.random() * 0.65,
        driftPhase: Math.random() * Math.PI * 2,
        driftAmp: 0.25 + Math.random() * 0.55,
        opacity: layer === 0 ? 0.32 + Math.random() * 0.25 : layer === 1 ? 0.5 + Math.random() * 0.28 : 0.72 + Math.random() * 0.24,
        layer,
      };
    });

    let lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(32, now - lastTime) / 16.667;
      lastTime = now;

      // Periodic gentle blizzard gust ("ventisca" every ~14 seconds)
      const gustWave = Math.sin(now * 0.00045) * 0.65 + Math.max(0, Math.sin(now * 0.00019)) * 1.45;
      ctx.clearRect(0, 0, width, height);

      for (const flake of flakes) {
        flake.driftPhase += 0.015 * dt;
        const windX = gustWave * (0.45 + flake.layer * 0.38) + Math.sin(flake.driftPhase) * flake.driftAmp;
        flake.x += windX * dt;
        flake.y += (flake.speedY + Math.abs(gustWave) * 0.14) * dt;

        if (flake.y > height + 10) {
          flake.y = -10;
          flake.x = Math.random() * width;
        }
        if (flake.x > width + 12) flake.x = -12;
        if (flake.x < -12) flake.x = width + 12;

        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(248, 252, 255, ${flake.opacity.toFixed(2)})`;
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    window.addEventListener('resize', resize);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [active, motionEnabled, intensity]);

  if (!active || !motionEnabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[15] h-full w-full motion-reduce:hidden"
    />
  );
}
