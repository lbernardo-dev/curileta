# Estrategia y resultados de pruebas — Plataforma de juegos

## 1. Comandos de verificación

```bash
npm test
npm run typecheck --workspace=apps/web
npm run lint --workspace=apps/web
npm run build --workspace=apps/web
```

## 2. Pruebas automatizadas existentes (`node:test`)

- `apps/web/tests/game-progress.test.mjs`: inicialización v2, migración desde v1, recuperación ante datos corruptos, validación de `pendingScores`, verificación de guardado y errores de cuota.
- `apps/web/tests/game-score-payload.test.mjs`: validación de payload legado y v2, aceptación de los 12 juegos, saneado de apodos, idempotencia de la API y migración SQL.
- `apps/web/tests/game-experience-mode.test.mjs`: detección de rutas inmersivas, suspensión/restauración de audio ambiental y aislamiento de buses.
- `apps/web/tests/game-core.test.mjs`: PRNG determinista, perfiles de dificultad y ajuste adaptativo, puntuación y estrellas, `GameTimer` (pausa/reanudación/expiración/reinicio), evaluación de logros, desafío diario determinista, validación de `PartnerBanner` y saneado de favoritos/`lastPlayed`/`seenGuides`/`autoAdvance`.

## 3. Pruebas pendientes / recomendadas

- **E2E con Playwright** (no instalado actualmente en el repositorio): recorrer catálogo → iniciar partida → completar nivel → avance automático → verificar recarga y cambio de idioma.
- **Dispositivos físicos**: validar en Safari iPhone/iPad y Chrome Android (selección táctil, Dynamic Island / safe areas, Fullscreen API y políticas de autoplay).
- **Migración SQL en producción**: confirmar aplicación de `supabase/migrations/20261219010000_game_platform_v2.sql` en Supabase Production.
