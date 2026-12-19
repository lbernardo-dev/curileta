# Arquitectura de la plataforma de juegos de Curileta

## 1. Visión general

La plataforma de juegos de Curileta separa el **centro de entretenimiento** (`/[locale]/juegos`) de la **experiencia inmersiva de partida** (`/[locale]/juegos/[gameId]`):

- El catálogo (`/juegos`) no importa estáticamente ninguno de los 12 juegos, reduciendo el JavaScript inicial.
- Cada partida se carga bajo demanda mediante `next/dynamic` dentro de `ImmersiveGamePlayer`.
- `ExperienceModeProvider` controla el modo global (`browsing` vs `game`) para suspender efectos estacionales, decoraciones y audio ambiental durante las partidas y restaurarlos al salir.

## 2. Módulos principales (`apps/web/src/features/games/`)

| Módulo | Responsabilidad |
|---|---|
| `gameCatalog.ts` | Metadatos compartidos de los 12 juegos (clave estable, categoría, niveles, textos es/en, imagen). |
| `gameProgress.ts` | Persistencia v2 en `localStorage` con `playerId` estable anónimo, migración desde v1, validación estricta, copia de recuperación ante corrupción, favoritos, `lastPlayed`, `autoAdvance`, `seenGuides` y cola `pendingScores`. |
| `useGamesProgress.ts` | Hook reactivo sobre `gameProgress.ts` con sincronización idempotente a `/api/games/scores` y gestión de errores de almacenamiento. |
| `ImmersiveGamePlayer.tsx` | Shell inmersivo de partida: HUD compacto, dificultad, silencio persistente, pantalla completa con fallback CSS, pausa real (`Escape` / cambio de pestaña), `LevelCompleteToast` y celebración final. |
| `LevelCompleteToast.tsx` | Barra inferior fija sin scroll con estrellas, puntos, logro recién desbloqueado y cuenta atrás de avance automático (3 s configurable). |
| `GamesHub.tsx` | Centro de juegos: perfil de apodo local, desafío del día, continuar jugando, banner de colaboración configurable, filtros por categoría/favoritos, tarjetas con progreso, tabla pública, logros y panel para familias. |
| `PartnerBanner.tsx` | Banner de colaboración desactivado por defecto con validación HTTPS y confirmación para padres/tutores. |
| `core/seededRandom.ts` | PRNG determinista Mulberry32, hash FNV-1a y barajado Fisher-Yates sin mutación. |
| `core/difficulty.ts` | Perfiles `explorer`, `adventurer` y `expert` (vidas, temporizador, pistas, multiplicador) y sugerencia adaptativa suave. |
| `core/scoring.ts` | Fórmula unificada de puntuación y cálculo de 1–3 estrellas priorizando precisión y objetivos. |
| `core/timer.ts` | `GameTimer` basado en timestamps (sin deriva de `setInterval`) con pausa, reanudación, reinicio y formato `m:ss`. |
| `core/achievements.ts` | Catálogo de 10 logros reutilizables evaluados sobre `GamesProgressState`. |
| `core/daily.ts` | Desafío diario opcional determinista por fecha local, sin rachas ni presión. |
| `core/partnerBanner.ts` | Configuración y validación (`isSafePartnerUrl`, `shouldShowPartnerBanner`) del banner de colaboración. |
| `core/types.ts` | Contrato común `GameComponentProps`, `GameHudState` y `LevelFailReason` compartido por los 12 juegos. |
| `core/useGameSession.ts` | Hook compartido de sesión: vidas, temporizador por dificultad, errores, puntuación y estrellas. |
| `core/album.ts` | Catálogo de 12 cromos oficiales desbloqueables por estrellas (`CURILETA_ALBUM_CARDS`). |
| `AdventureMapSection.tsx` | Mapa visual de 8 mundos de Curileta con acceso directo por nivel desbloqueado. |
| `CuriletaAlbumSection.tsx` | Álbum de cromos coleccionables de Curileta y sus amigos. |

## 3. Flujo de datos y persistencia

1. El progreso se guarda primero en `localStorage` (`curileta-games-progress-v2`) y se verifica la escritura real.
2. Cada nivel completado añade un `PendingScore` con `clientScoreId` único (`sc_*`) y `playerId` anónimo (`pl_*`).
3. La cola se envía a `POST /api/games/scores` (idempotente mediante `client_score_id` en Supabase). Si falla la red o no hay conexión, permanece en cola y se reintenta al volver en línea o desde el botón manual.
4. La tabla pública (`/api/games/scores?gameKey=...`) nunca se confunde con el récord personal local.

## 4. Privacidad y seguridad infantil

- Sin registro, sin correo, sin datos personales reales.
- Identificación mediante `playerId` anónimo y apodo local opcional (máx. 24 caracteres).
- Sin rastreo publicitario ni popups.
- Enlace externo de colaboración protegido con validación HTTPS y puerta de confirmación para padres/tutores.
