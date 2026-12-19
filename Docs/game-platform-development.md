# Guía de desarrollo — Añadir o mejorar juegos

## 1. Registrar un nuevo juego

1. Añade la clave estable en `GAME_KEYS` y `GAME_MAX_LEVELS` dentro de `apps/web/src/features/games/gameProgress.ts`.
2. Añade su ficha de catálogo en `GAME_CATALOG` (`apps/web/src/features/games/gameCatalog.ts`).
3. Crea el componente en `apps/web/src/features/games/<Nombre>Game.tsx` aceptando:
   - `locale: Locale`
   - `initialLevel: number`
   - `unlockedLevel: number`
   - `difficulty?: Difficulty`
   - `onLevelComplete: (level: number, stars: number, scoreEarned: number) => void`
   - `paused?: boolean`
4. Registra el import dinámico en `GAME_COMPONENTS` dentro de `ImmersiveGamePlayer.tsx`.
5. Añade la clave en una nueva migración SQL aditiva para `public.game_scores` y actualiza `apps/web/src/lib/installer-manifest.ts` y `Docs/BACKEND_TECHNICAL_REFERENCE.md`.

## 2. Reglas de calidad para cada juego

- Respetar `paused` deteniendo `requestAnimationFrame`, timers y listeners.
- Usar `pointercancel` y `lostpointercapture` en controles táctiles sostenidos o de arrastre.
- Usar `core/seededRandom.ts` para ofrecer variedad reproducible entre partidas.
- Usar `core/difficulty.ts`, `core/scoring.ts` y `core/timer.ts` para mantener reglas consistentes entre los 12 juegos.
- Mantener áreas táctiles mínimas de `48 × 48 px` (`min-h-12 min-w-12`) y estilos dentro de `.game-surface`.
