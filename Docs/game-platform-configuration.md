# Configuración de la plataforma de juegos

## 1. Dificultad (`apps/web/src/features/games/core/difficulty.ts`)

| Modo | Vidas | Temporizador por defecto | Pistas | Multiplicador de puntos | Tolerancia de errores |
|---|---|---|---|---|---|
| `explorer` | 5 | No | Sí | `1.0x` | 2 |
| `adventurer` | 3 | Sí | No | `1.25x` | 1 |
| `expert` | 2 | Sí | No | `1.5x` | 0 |

Cada juego recibe `difficulty` como prop opcional desde `ImmersiveGamePlayer` y puede usar `getDifficultyProfile(difficulty)` para ajustar vidas, tiempos, velocidad y pistas.

## 2. Avance automático de niveles

- Controlado por `state.autoAdvance` en `GamesProgressState` (activo por defecto: `true`).
- Cuenta atrás por defecto: 3 segundos en `LevelCompleteToast`.
- Puede activarse/desactivarse desde el propio aviso de nivel completado o desde el **Panel para familias** en `/[locale]/juegos`.

## 3. Colaboración (`apps/web/src/features/games/core/partnerBanner.ts`)

Actualmente está configurada de forma **discreta** para **JuegaLindo.com** (`enabled: true`, `placement: 'hub-footer'`), situada al final del centro de juegos (`/juegos`) con un logo compacto (`h-5`) y enlace externo `https://juegalindo.com` que se abre en una nueva pestaña (`target="_blank" rel="noopener noreferrer"`).

Para modificarla o desactivarla:

1. Ajusta `enabled` (`true` / `false`).
2. Actualiza `partnerName`, `titleEs`, `titleEn`, `image` (`apps/web/public/images/partners/juegalindo-logo.png`) y `destinationUrl` (**solo HTTPS**).
3. Opcionalmente configura `startDate`, `endDate` (ISO 8601) y `locales` (`['es', 'en']`).

Nunca se muestra dentro de las partidas activas y exige confirmación en un diálogo para padres/tutores antes de abrir la pestaña externa.

## 4. Sonido y preferencias

- El silencio de juegos (`audioMuted`) se persiste en `curileta-games-progress-v2` y no altera el silencio ambiental global fuera del modo juego.
- `ExperienceModeProvider` suspende y restaura automáticamente los medios ambientales registrados en `audioManager.ts`.
