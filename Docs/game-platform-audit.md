# Auditoría de la plataforma de juegos de Curileta

Fecha: 2026-12-19
Alcance: sección `/[locale]/juegos` y piezas globales relacionadas (efectos estacionales, audio, layout e i18n).
Fuente de verdad: repositorio en el momento de la auditoría.

## 1. Resumen ejecutivo

La zona de juegos actual es un cliente único (`GamesHub`) que monta 12 juegos de forma condicional sobre una misma página. Cada juego gestiona por su cuenta nivel, estrellas, puntuación, teclado/táctil y textos. El progreso se guarda en `localStorage` sin versión, sin identidad estable de jugador y sin validación. Las puntuaciones se envían a Supabase mediante `/api/games/scores`, pero:

- **Causa raíz principal del fallo de guardado**: la tabla `public.game_scores` nace con `check (game_key in (...))` limitado a 6 juegos (`labyrinth`, `tracing`, `words`, `colors-numbers`, `geography`, `arcade`). Los 6 juegos añadidos después (`memory`, `music`, `pattern`, `shadows`, `catch`, `math-visual`) no pueden insertar filas.
- La API devuelve `200` con `{ saved: false, storageAvailable: false }` cuando falla el insert, y `GamesHub` muestra "Guardado en tu dispositivo" con el mismo aspecto que un guardado correcto. El botón manual envía `bestScore` y `unlockedLevel` en lugar del nivel y puntuación completados.
- No existe `playerId` ni `clientScoreId`: no hay idempotencia, los reintentos y las partidas repetidas pueden duplicar filas y el apodo es la única identidad.
- No hay modo juego global: los efectos estacionales (nieve, trineo, muñecos, audio ambiental y de Papá Noel) siguen activos durante las partidas.
- No hay capa compartida de sesión, vidas, temporizador, dificultad, avance automático ni sistema de diseño de juegos. Los 12 juegos están importados estáticamente en un único bundle cliente y los textos están escritos con ternarios `isEn ? ... : ...`.
- No hay pruebas de juegos; solo pruebas de contrato de API/seguridad con `node:test`.

## 2. Arquitectura actual

| Pieza | Ubicación | Notas |
|---|---|---|
| Ruta | `apps/web/src/app/[locale]/juegos/page.tsx` | Server Component; `InteriorPageHero` + `GamesHub`. |
| Hub cliente | `apps/web/src/features/games/GamesHub.tsx` (413 líneas) | Estado de juego activo, progreso, mute, ranking y confeti. Importa los 12 juegos de forma estática. |
| Juegos | `apps/web/src/features/games/*Game.tsx` | 12 componentes; 4.500 líneas aproximadas en total. |
| Progreso | `apps/web/src/features/games/gameProgress.ts` | `localStorage` clave `curileta-games-progress-v1`: `{ nickname, games: { key: { unlockedLevel, bestScore, starsByLevel } } }`. |
| Audio de juego | `apps/web/src/features/games/gameAudio.ts` | Web Audio API; flag `globalMuted` en memoria (no se persiste); tonos sintetizados. |
| Guía | `GameGuidePanel.tsx` | Panel de pasos para niños y guía para familias; textos `es`/`en` en props. |
| Celebración final | `ConfettiCelebration.tsx` | Canvas de 140 partículas + fanfarria; solo se muestra al completar el último nivel de un juego. |
| API puntuaciones | `apps/web/src/app/api/games/scores/route.ts` | `GET` top 10 por juego; `POST` inserta en `game_scores` con rate limit 30/min/IP. Cliente Supabase admin. |
| Migración | `supabase/migrations/20261218010000_book_chapters_and_game_scores.sql` | Crea `game_scores` con RLS y `CHECK` de 6 juegos. |
| i18n | `packages/i18n/src/messages/{es,en}.json` | Solo navegación, home y accesibilidad; los juegos no usan el sistema. |
| Tema/efectos | `apps/web/src/providers/SeasonalThemeProvider.tsx`, `components/ChristmasSnowOverlay.tsx`, `components/ChristmasAmbientEvents.tsx` | Overlays y audio globales sin conocimiento del estado de partida. |
| Layout | `apps/web/src/app/[locale]/layout.tsx` | `Header` fijo + `main` + `Footer` + `PreviewModeBanner` siempre presentes. |
| Pruebas | `apps/web/tests/*.test.mjs`, `tooling/tests/**/*.test.mjs` | `node:test`; contratos de rate limit, cabeceras, etc. Playwright no instalado. |
| Referencia técnica | `Docs/BACKEND_TECHNICAL_REFERENCE.md` (secciones 52 y 54) | Describe la zona de juegos y la tabla. |

### Flujo actual de una partida

1. `/[locale]/juegos` renderiza `GamesHub`.
2. `GamesHub` hidrata `progress` desde `localStorage` en un `requestAnimationFrame`.
3. El jugador elige juego en una rejilla de 12 tarjetas; debajo aparece el juego activo y a su lado el ranking.
4. Cada juego mantiene su propio `level`, `stars`, `won`/`status`, listeners de teclado y lógica de puntuación. Al ganar llama a `onLevelComplete(level, stars, score)`.
5. `handleLevelComplete` actualiza `localStorage` y marca `unlockedLevel`. Si es el último nivel, lanza `ConfettiCelebration`.
6. El botón "Guardar mi puntuación" del panel lateral envía `{ gameKey, nickname, score: bestScore, level: unlockedLevel }` a `POST /api/games/scores`.
7. La API inserta en `game_scores` y devuelve el top 10 o `{ saved: false }`.

## 3. Inventario de juegos

| Clave | Archivo | Líneas | Niveles | Mecánica | Reto actual | Observaciones |
|---|---|---|---|---|---|---|
| `labyrinth` | `LabyrinthGame.tsx` | 391 | 18 | Laberinto en rejilla; flechas/WASD, D-pad y toque en pasillo recto; estrellas opcionales | Sin vidas ni tiempo; estrellas 1–3 según estrellas recogidas | Laberinto determinista por nivel (`level*9173+41`); siempre igual. Celdas muy pequeñas en 25×25 en móvil. `aria-label` de celda es `"r,c"`. |
| `tracing` | `TracingGame.tsx` | 337 | 30 | Trazo sobre canvas 440×440 siguiendo puntos guía; 80 % (92 % en finales) para completar | Sin vidas ni tiempo; siempre 3 estrellas | Canvas sin escalado DPR (borroso en retina). Sin `pointercancel` (el trazo puede quedar “pegado” con palma/lápiz). Sin alternativa por teclado al trazo. |
| `words` | `WordSentenceGame.tsx` | 288 | 24 | Ordenar letras (12 palabras) u palabras (12 oraciones); toque o teclado | Errores ilimitados; estrellas 3/2/1 según fallos | Contenido fijo y barajado determinista por nivel; sin variación entre partidas. |
| `colors-numbers` | `ColorsNumbersGame.tsx` | 518 | 24 | Preguntas de mezcla de colores y conteo/operaciones; 3 opciones | Errores ilimitados; estrellas por fallos | Opciones siempre en el mismo orden; depende de emojis; sin shuffle. |
| `geography` | `GeographyGame.tsx` | 542 | 24 | Adivinar país por pista textual; 3 opciones | Errores ilimitados; estrellas por fallos | No hay mapa pese al nombre; opciones fijas; bandera oculta hasta acertar. |
| `arcade` | `ArcadeFlightGame.tsx` | 400 | 18 | Vuelo lateral en canvas; toque/espacio para subir; recoger cartas y esquivar nubes | 3 vidas; velocidad y frecuencia crecientes | Único juego con vidas. Canvas 760×360 fijo. Sin pausa. |
| `memory` | `MemoryGame.tsx` | 258 | 18 | Parejas de personajes; 2–10 parejas; rejilla 3/4/5 columnas | Solo el nivel 18 limita intentos (3×parejas) | Barajado determinista. `setTimeout` de fallo no se limpia al desmontar/reiniciar. Fichas con emoji 🌿. |
| `music` | `MusicSimonGame.tsx` | 245 | 18 | Simón musical con 4 personajes; secuencia de hasta 12 notas | Sin vidas ni tiempo | Secuencia determinista por nivel. Timers de `pressPad` sin registrar (`setTimeout` de 500 ms y 200 ms). El botón "Escuchar melodía" solo aparece en `ready`. |
| `pattern` | `PatternGame.tsx` | 230 | 18 | Elegir el personaje que sigue en la serie | Errores ilimitados; estrellas por fallos | 6 plantillas fijas repetidas; determinista; sin variación. |
| `shadows` | `ShadowsGame.tsx` | 206 | 18 | Identificar personaje por silueta | Errores ilimitados; estrellas por fallos | Determinista; 3/4/6 opciones; sin variación. |
| `catch` | `CatchGame.tsx` | 365 | 18 | Atrapar frutas/estrellas/sellos y esquivar rocas; canvas | 3 vidas; velocidad y frecuencia crecientes | Botones izquierda/derecha sin `pointercancel` ni captura; el movimiento puede quedar “pegado”. Sin pausa. |
| `math-visual` | `MathVisualGame.tsx` | 250 | 18 | Balanza visual: contar iconos, sumar/restar | Errores ilimitados; estrellas por fallos | Determinista; operaciones limitadas a 2–26; sin variación. |

Totales: 12 juegos, 4.500 líneas aproximadas solo en componentes de juego. Ninguno comparte temporizador, vidas, dificultad, sesión ni HUD.

## 4. Problemas encontrados y causas raíz

### P0 — Críticos

1. **Puntuaciones que no llegan a la clasificación (6 de 12 juegos).**
   - Causa raíz: `CHECK` de `game_scores.game_key` limitado a los 6 juegos originales en `20261218010000_book_chapters_and_game_scores.sql`. Los inserts de `memory`, `music`, `pattern`, `shadows`, `catch` y `math-visual` fallan con violación de restricción.
   - Agravante: `POST /api/games/scores` devuelve `200` con `{ saved: false }`; `GamesHub` interpreta cualquier respuesta no guardada como "Guardado en tu dispositivo", mensaje que el usuario percibe como éxito.
   - Agravante: el guardado manual envía `bestScore` y `unlockedLevel`, no el nivel y la puntuación recién conseguidos; si `bestScore` es 0, el botón queda deshabilitado sin explicación.

2. **Sin identidad estable del jugador.**
   - Causa raíz: no hay `playerId`; el apodo se usa como identidad visible y única clave. Cambiar de apodo no rompe datos locales, pero en el ranking dos niños con el mismo apodo son indistinguibles y no se puede asociar una puntuación a un jugador.

3. **Sin idempotencia ni prevención de duplicados.**
   - Causa raíz: `game_scores` no tiene `client_score_id` único ni `player_id`/`session_id`/`difficulty`. Reintentos, doble pulsación o guardados manuales repetidos insertan filas nuevas.

4. **Persistencia local frágil.**
   - Causa raíz: `gameProgress.ts` no tiene versión de esquema, migración ni validación profunda. `saveGamesProgress` captura y silencia cualquier error (`catch {}`), por lo que nunca se informa de que no se guardó.
   - Riesgo: `loadGamesProgress` hace spread directo de datos parseados (`{ ...defaultEntry(), ...parsed.games?.labyrinth }`); un JSON manipulado o corrupto puede inyectar valores no numéricos (`starsByLevel` con cadenas negativas, tamaños enormes) y romper totales o la UI.
   - Efecto secundario: `saveGamesProgress` se llama dentro del updater de `setState` (efecto secundario en updater; en StrictMode puede ejecutarse dos veces).

5. **Los efectos globales interfieren con las partidas.**
   - Causa raíz: `SeasonalThemeProvider` monta `ChristmasSnowOverlay`, `ChristmasAmbientEvents` (trineo, muñecos, audio de Papá Noel) y audio ambiental sin ningún estado de “modo juego”. El trineo usa `z-[16]` y audio con `volume = 0.9`.

6. **Selección de texto accidental en móvil.**
   - Causa raíz: solo los dos canvas tienen `select-none`/`touch-none`. Los botones, textos e imágenes de los juegos son seleccionables; no hay `user-select: none`, `-webkit-touch-callout: none` ni `touch-action: manipulation` en una superficie de juego común. No hay superficie compartida donde aplicar estas reglas de forma segura.

### P1 — Altos

7. **Espacio de juego insuficiente y desplazamientos.**
   - Causa raíz: el juego vive dentro de `max-w-7xl` tras `Header` fijo + `InteriorPageHero` + barra de apodo + rejilla de 12 tarjetas. En móvil hay que bajar para jugar y subir/bajar para cambiar de nivel o ver la tabla. No hay ruta dedicada por juego ni vista inmersiva.

8. **Ausencia de sistema común de sesión, vidas, temporizador, dificultad y avance.**
   - Causa raíz: cada juego reimplementa su estado y sus reglas; no existe `GameSessionManager`, `GameTimer`, `GameDifficultyManager`, HUD ni pantalla de resultado. No hay avance automático: tras ganar hay que pulsar “Siguiente nivel” (cada juego con su propio botón y posición). No hay pausa, salida, pantalla completa ni temporizador.

9. **Repetición excesiva y dificultad plana.**
   - Causa raíz: contenido y semillas fijas por nivel en todos los juegos; no hay selección aleatoria controlada, historial de desafíos ni variantes. La dificultad solo cambia de nivel a nivel y de forma desigual (memoria solo reta en el nivel 18).

10. **Timers y listeners con fugas o sin limpieza.**
    - `MemoryGame`: `window.setTimeout` de 800/520 ms en `flipCard` no se cancela al desmontar ni al reiniciar; puede desbloquear el tablero de una ronda nueva antes de tiempo.
    - `MusicSimonGame`: timers de `pressPad` (200 ms y 500 ms) fuera de `timersRef`; pueden disparar reproducción tras cambiar de nivel o desmontar.
    - `GameGuidePanel`, teclado global de cada juego: los listeners de `keydown` se registran en `window` y filtran INPUT/TEXTAREA, pero no comprueban si el juego está en pausa o si hay un modal abierto.

11. **Internacionalización fuera del sistema.**
    - Causa raíz: `packages/i18n` solo contiene navegación/home/accesibilidad; los juegos tienen ~90 ternarios `isEn ? ... : ...` y contenido educativo duplicado a mano. El idioma no afecta al guardado (correcto), pero los textos nuevos no se pueden traducir sin tocar componentes.

12. **Carga inicial innecesaria.**
    - Causa raíz: `GamesHub` importa estáticamente los 12 juegos; el bundle de `/juegos` incluye todo el código de todos los juegos aunque el niño juegue a uno.

### P2 — Medios

13. **Accesibilidad.**
    - Realimentación de acierto/error basada principalmente en color (bordes rosa/verde) sin icono o forma adicional en varios juegos.
    - `aria-label` de casillas del laberinto es `"r,c"`, poco significativo.
    - Sin `focus-visible` consistente en botones de juego; el input de apodo usa `outline-none`.
    - `prefers-reduced-motion` no se respeta en confeti, animaciones de juego ni nieve desde el propio juego (la nieve sí lo mira en su overlay).
    - El trazado no tiene alternativa accesible por teclado/switch.
    - Canvas de trazos/arcade/catch sin descripción textual de estado dinámico para lector de pantalla.

14. **Controles táctiles.**
    - Canvas de trazos no maneja `pointercancel` ni `lostpointercapture`.
    - Botones de dirección de `CatchGame` dependen de `pointerdown/up/leave` sin captura ni `pointercancel`.
    - En laberinto las casillas de niveles 15–18 pueden quedar por debajo de 24 px en pantallas de 320 px.
    - Algunos textos de teclado mencionan teclas que no aplican en móvil.

15. **Rendimiento y calidad visual.**
    - Canvas sin escalado por `devicePixelRatio` en `TracingGame`.
    - Sombras y gradientes decorativos abundantes en varios juegos; inconsistencia de paleta y radios entre juegos; uso de emojis como iconografía principal (🌿, 🪨, ⛔, etc.) en lugar de recursos/iconos consistentes.
    - `ChristmasSnowOverlay` mantiene un `requestAnimationFrame` permanente mientras haya evento activo.

16. **Privacidad y moderación.**
    - El apodo se publica en el ranking global sin filtro de contenido (solo se eliminan caracteres no permitidos). Sin PII adicional; no hay seguimiento publicitario.
    - No hay forma de borrar el apodo del ranking ni de distinguir “récord local” de “ranking global”.

17. **Colaboraciones.**
    - No existe banner ni configuración de colaboración. No debe inventarse ningún socio ni enlace.

## 5. Archivos afectados

- Directos: `apps/web/src/features/games/*`, `apps/web/src/app/[locale]/juegos/page.tsx`, `apps/web/src/app/api/games/scores/route.ts`, `supabase/migrations/20261218010000_book_chapters_and_game_scores.sql` (referencia; los cambios van en migración nueva), `apps/web/src/lib/installer-manifest.ts`, `Docs/BACKEND_TECHNICAL_REFERENCE.md`.
- Globales: `apps/web/src/providers/SeasonalThemeProvider.tsx`, `apps/web/src/components/ChristmasAmbientEvents.tsx`, `apps/web/src/components/ChristmasSnowOverlay.tsx`, `apps/web/src/components/Header.tsx`, `apps/web/src/app/[locale]/layout.tsx`, `apps/web/src/app/globals.css`, `packages/i18n/src/messages/{es,en}.json`.
- Pruebas: `apps/web/tests/*.test.mjs`.

## 6. Riesgos de regresión

- La reordenación del layout de `[locale]/juegos` puede afectar a SEO si se cambian rutas; hay que mantener `/[locale]/juegos` y añadir rutas nuevas sin romper enlaces.
- Ocultar `Header`/`Footer` durante el juego no debe afectar al resto de páginas; el modo juego debe limitarse a la ruta de juego.
- El cambio de `SeasonalThemeProvider` debe restaurar exactamente el tema previo y las preferencias del usuario al salir; no debe desactivar el evento estacional de forma permanente.
- La migración SQL es aditiva; no debe eliminar ni reescribir filas existentes.
- El cambio de formato de `localStorage` debe leer y migrar `curileta-games-progress-v1` sin pérdida de progreso.
- El nuevo `POST /api/games/scores` debe seguir aceptando peticiones antiguas (sin `clientScoreId`, `playerId` ni `difficulty`) para no romper clientes abiertos.
- El rate limit `games:scores:post` (30/min, `memory`) está verificado por `platform-contracts.test.mjs`; debe mantenerse.
- Cambiar los componentes de juego puede alterar mecánicas existentes; se hará por lotes con pruebas y verificación visual.
- `GameGuidePanel` y `ConfettiCelebration` se comparten entre juegos; sus cambios afectan a los 12.

## 7. Arquitectura propuesta

### 7.1 Rutas

- `/[locale]/juegos`: centro de juegos (catálogo, continuar jugando, categorías, favoritos, progreso, banner de colaboración).
- `/[locale]/juegos/[gameId]`: vista de juego inmersiva con dispatch dinámico del componente (sin cargar los 12 juegos en el catálogo).

### 7.2 Módulos (`apps/web/src/features/games/core/`)

- `types.ts`: `GameKey`, `Difficulty`, `GameCategory`, `GameDefinition`, `LevelConfig`, estados de sesión y modelos de datos.
- `registry.ts`: definiciones de los 12 juegos (id estable, categoría, claves i18n, portada, dificultades, vidas/temporizador/avance, edad recomendada, loader dinámico).
- `progress.ts`: modelo versionado v2, validación, saneado y migración desde v1.
- `store.ts`: store reactivo con `useSyncExternalStore` sobre `progress.ts`, con estado de guardado y errores.
- `scores.ts`: cola de envío idempotente con `clientScoreId`, reintentos y clasificación por juego y dificultad.
- `session.ts`: `GameSessionManager` (máquina de estados, sesión única, limpieza).
- `timer.ts`: temporizador basado en timestamps con pausa/reanudación y sincronía con visibilidad.
- `difficulty.ts`: Explorador / Aventurero / Experto y ajuste adaptativo suave.
- `scoring.ts`: fórmula común de puntuación y estrellas.
- `audio.ts`: `GameAudioManager` con buses (UI, efectos, ambiente) y mute persistente, integrado con `gameAudio.ts` existente.
- `achievements.ts`: logros reutilizables.
- `daily.ts`: desafío diario con semilla por fecha.

### 7.3 Proveedores y componentes

- `ExperienceModeProvider` en `[locale]/layout.tsx` con modo `browsing | game`; `SeasonalThemeProvider` consume el modo para suspender y restaurar efecto y audio; `Header`/`Footer` se ocultan en modo juego.
- `GameShell`, `GameHud`, `GameViewport`, `GameResultScreen`, `GamePauseOverlay`, `GameInstructions`, `LivesIndicator`, `TimerBadge`, `FullscreenToggle`, `PartnerBanner`.
- Superficie común `.game-surface` con `user-select: none`, `-webkit-touch-callout: none`, `touch-action: manipulation` y sin arrastre de imágenes; los inputs conservan selección.

### 7.4 Integración con el universo Curileta

- Personajes y portadas existentes en `/images/characters/avatars/*` y `/images/games/*`.
- Ilustraciones del álbum solo desde recursos oficiales ya presentes en `apps/web/public`.
- Textos en `packages/i18n` (namespace `games`), sin texto visible hardcodeado.

## 8. Plan de implementación

1. **Fase 1 — Auditoría** (este documento).
2. **Fase 2 — Correcciones críticas**
   - Migración aditiva: 12 juegos permitidos, `player_id`, `client_score_id` único, `difficulty`, `stars`.
   - API de puntuaciones: validación estricta, idempotencia, ranking por juego y dificultad, respuesta `saved` fiable.
   - Progreso v2: `playerId` local estable, validación, migración desde v1, errores de guardado visibles y reintento.
   - Cola de envío de puntuaciones con reintento e idempotencia.
   - Superficie táctil `.game-surface` y corrección de `pointercancel` y timers con fugas.
   - Pruebas unitarias y de contrato; actualizar `installer-manifest` y `BACKEND_TECHNICAL_REFERENCE`.
3. **Fase 3 — Modo juego**: `ExperienceModeProvider`, ruta `/[locale]/juegos/[gameId]`, viewport inmersivo, pantalla completa, suspensión y restauración de efectos/audio, pausa y salida.
4. **Fase 4 — Motor compartido**: sesiones, niveles, vidas, temporizador, dificultad, puntuación, estrellas, transiciones y resultado de nivel con avance automático a 3 s.
5. **Fase 5 — Mejora de los 12 juegos** por lotes, con generación variada y validada, controles táctiles y contenido por idioma.
6. **Fase 6 — Design system y accesibilidad** de juegos.
7. **Fase 7 — Centro de juegos**: catálogo, continuar jugando, categorías, favoritos y banner de colaboración (desactivado por defecto).
8. **Fase 8 — Gamificación**: logros, álbum, mapa de aventuras, desafío diario y panel para familias.
9. **Fase 9 — QA**: unitarias, integración, e2e con Playwright, viewports móviles y capturas visuales.
10. **Fase 10 — Documentación**: arquitectura, configuración, pruebas y desarrollo.
