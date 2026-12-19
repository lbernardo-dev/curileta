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

## 3. Verificación E2E y visual en navegador (`http://localhost:3100`)

- **Escritorio (`1440×900`)**:
  - `/es/juegos`: sin errores de consola ni de página; verificados apodo local (`LeoTester`), Desafío del día, 12 tarjetas de juego, Mapa de Aventuras (8 mundos), Álbum de Cromos (actualización `1/12` → `2/12` al ganar estrellas), `PartnerBanner` (`JuegaLindo.com`), tabla pública y modales de Logros y Familias.
  - `/es/juegos/pattern` y `/en/juegos/pattern`: modo inmersivo sin cabecera/pie globales ni nieve estacional, pausa, completado de nivel 1 con `LevelCompleteToast` (+100 pts, 3 estrellas, logro "Primer paso" y avance automático a nivel 2), persistencia tras recarga y cambio a inglés conservando progreso.
- **Móvil (`390×844` y `320×568`)**:
  - `/es/juegos`, `/es/juegos/labyrinth` y `/es/juegos/arcade`: sin desbordamiento horizontal (`0` elementos fuera de viewport), `.game-surface` con `user-select: none` activo, corazones de vidas y controles del HUD visibles sin recortes ni solapamientos.

## 4. Pruebas pendientes fuera del entorno local

- **Playwright en CI**: Playwright no está instalado en el repositorio; se recomienda añadir suite CI si se autoriza la dependencia.
- **Dispositivos físicos**: validar en Safari iPhone/iPad y Chrome Android (Dynamic Island / safe areas, Fullscreen API y políticas de autoplay).
- **Migración SQL en producción**: confirmar aplicación de `supabase/migrations/20261219010000_game_platform_v2.sql` en Supabase Production.
