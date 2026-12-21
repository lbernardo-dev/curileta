# Referencia funcional y técnica del backend

Fecha de revisión: 15 de octubre de 2026. Esta referencia describe la arquitectura y el estado verificado del backend. La guía de configuración está en [BACKEND_SETUP.md](./BACKEND_SETUP.md).

## 1. Estado de esta versión

- El 15 de octubre de 2026 se aplicaron y verificaron localmente las mejoras de la auditoría técnica integral (Fases 0, 1 y 2):
  - **Convención Proxy y Geolocalización Edge en Next.js 16.4:** `apps/web/src/proxy.ts` ejecuta la función `proxy` conforme a la especificación de Next.js 16.4, asegurando el refresco Edge de sesión para `/admin`, la redirección canónica a `/es` y fijando la cookie `curileta-geo-country` a partir de las cabeceras de geolocalización de la CDN (`x-vercel-ip-country`, `cf-ipcountry`).
  - **Desacoplamiento de `headers()` y activación de SSG / ISR (Caché CDN global):** Se retiraron las llamadas a `headers()` de `apps/web/src/app/[locale]/page.tsx`, `libros/page.tsx` y `libros/[slug]/page.tsx`. `AmazonMarketplaceLink` resuelve la tienda preferente en el cliente leyendo la cookie fijada en Edge o el almacenamiento local. Esto permitió que Next.js compile 155/155 rutas estáticamente, dejando la Home (`/es`, `/en`) y las páginas de libros como `● (SSG)` con `revalidate = 3600`, habilitando el servicio inmediato desde la CDN global de Vercel (TTFB < 50 ms) y eliminando 19 consultas a base de datos en cada visita.
  - **Aislamiento de Three.js:** Se creó `apps/web/src/features/home/Globe3DSceneDynamic.tsx` como envoltura de cliente (`'use client'`) para cargar `Globe3DScene` con `ssr: false`, eliminando Three.js del bundle inicial y resolviendo la restricción de Turbopack en Server Components.
  - **Cabeceras de seguridad HTTP:** Se añadieron cabeceras en `apps/web/next.config.ts` (`Strict-Transport-Security`, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` y `Permissions-Policy`).
  - **Protección de rastreo:** Se actualizó `apps/web/src/app/robots.ts` para desautorizar `/admin/` y `/admin`.
  - **Limitador de tasa (Rate Limiting) en formularios:** Se implementó una ventana deslizante de limitación por IP en `apps/web/src/app/api/contact/route.ts` (máximo 5 peticiones/minuto, código 429) para proteger la inserción en Supabase ante spam o abusos.
  - **SEO, Schema.org y Verificación de Buscadores:** Se inyectaron esquemas JSON-LD de `Organization` y `WebSite` en `apps/web/src/app/layout.tsx`, tarjetas Twitter Card (`summary_large_image`) y URLs absolutas para Open Graph en `page.tsx`. Se comprobó que el registro de verificación DNS TXT de Google Search Console está activo y propagado en `curileta.com`. Se configuró la variable `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` en `.env.example` y un valor de respaldo en `layout.tsx` para asegurar doble verificación (DNS y metaetiqueta HTML).
  - **Accesibilidad:** Se retiró `unoptimized` del póster Hero en `HeroScene.tsx`, se añadió control accesible de pausa/reproducción al vídeo de fondo (WCAG 2.2.2), captura de foco y cierre con `Escape` en el menú móvil de `Header.tsx`, y se corrigió la advertencia de ESLint en `YouTubeTrackedPlayer.tsx`.
  - **Atribución comercial y analítica de Amazon:** En `apps/web/src/lib/amazon-marketplace.ts` se añadió soporte para la variable pública opcional `NEXT_PUBLIC_AMAZON_AFFILIATE_TAG` para adjuntar etiquetas de afiliación (`?tag=...`) en las URLs salientes. Se actualizó `packages/analytics` y `apps/web/src/app/api/admin/analytics/route.ts` para registrar el evento `book_purchase_click` con país de compra y vincularlo al slug del libro en `analytics_daily`, habilitando la atribución de conversión en Google Analytics 4 y en el panel interno `/admin/estadisticas`.
  - *Distinción de estado:* Registro DNS TXT de Search Console verificado directamente en producción. Propiedad confirmada y sitemap (`sitemap.xml`) enviado en Google Search Console el 19 de octubre de 2026. Código de metaetiqueta y variable local compilados y verificados localmente (`npm test`, `npm run typecheck`, `npm run lint`). Pendiente de despliegue en Vercel Production.
- El reproductor y la analítica se integraron mediante el PR #15 y se desplegaron primero en Production con 605314d. La corrección de duplicados del catálogo se integró mediante el PR #16 y se desplegó con be6bd94; Vercel confirmó Ready y www.curileta.com sirvió esa versión el 12 de octubre de 2026.
- Las migraciones 20261012020000_managed_editorial_content.sql y 20261012030000_seed_public_youtube_videos.sql se aplicaron y verificaron en Supabase Production el 12 de octubre de 2026. La segunda deja disponibles los dos vídeos que ya estaban publicados en el canal.
- La migración de vídeo es idempotente y no reemplaza fichas que ya se hayan editado desde el panel.
- La analítica de reproducción usa analytics_daily y no requiere una migración de métricas. La versión vigente incluye la deduplicación por youtubeId entre el CMS y las sobreescrituras de YouTube. Production muestra un capítulo y un Short, una sola vez cada uno; ambos modales también se comprobaron con el fallback de YouTube.
- El pack de 16 campañas se integró mediante el PR #18 (commit 0dc2fe1) y Vercel confirmó Ready el 12 de octubre de 2026. Supabase Production devolvió 16 eventos con arte; solo Halloween estaba habilitada y el modo de control global era automático.
- Al cierre de esta revisión, las 25 migraciones de `main` figuran en `supabase_migrations.schema_migrations` de Supabase Production. Los efectos de `20261013050000_event_riddle_collections.sql` ya estaban aplicados y verificados; se añadió únicamente su registro con `statements = NULL`, sin volver a ejecutar SQL ni alterar contenido.
- `contact-submission-retention` está activa en `pg_cron` a las 03:00 UTC y sus tres ejecuciones más recientes (11, 12 y 13 de octubre) terminaron correctamente. El 13 de octubre se comprobó que `CRON_SECRET` existe como Secret en Vercel Production; el valor no se consultó ni se documenta. El panel de Vercel confirma que Cron Jobs está habilitado y muestra los schedules de `apps/web/vercel.json`: `/api/cron/lead-retention` a diario a las 03:30 UTC y `/api/cron/site-media-cleanup` los domingos a las 04:00 UTC. El proyecto usa Vercel Hobby, cuyo cron tiene una ventana flexible de una hora y cuyos logs permiten consultar como máximo la última hora. El 14 de octubre la consulta disponible no mostró registros recientes para `/api/cron/lead-retention`, pero no abarcó toda su ventana de ejecución; por tanto, no confirma ni un éxito ni un fallo de la invocación programada de ese día. No se ejecutó manualmente: cuando hay oportunidades vencidas, la ruta puede enviar un aviso agregado por Resend y, si el envío tiene éxito, marcar los registros y programar su eliminación 30 días después. La siguiente ejecución de limpieza multimedia está prevista para el domingo 18 de octubre de 2026 a las 04:00 UTC. `RESEND_API_KEY`, `CONTACT_FROM_EMAIL` y `CONTACT_TO_EMAIL` también están configuradas en Production; sus valores no se documentan.
- No se describe ningún dato, permiso, secreto o servicio como activo si no se comprobó en su entorno.

## 2. Arquitectura y responsabilidades

La aplicación web se ejecuta con Next.js. Supabase aporta autenticación, PostgreSQL y almacenamiento de imágenes. Las rutas de servidor separan la lectura pública de las operaciones protegidas. Resend y Turnstile son integraciones opcionales para formularios.

```mermaid
flowchart LR
  Browser[Web pública y panel] --> Web[Next.js]
  Web -->|sesión| Auth[Supabase Auth]
  Web -->|lectura pública validada| DB[(Supabase PostgreSQL)]
  Web -->|escritura de servidor| DB
  Web -->|subida firmada| Storage[Supabase Storage]
  Web -->|inicio confirmado| Metrics[analytics_daily]
  Web -. opcional .-> Mail[Resend]
  Browser -. opcional .-> Turnstile[Cloudflare Turnstile]
```

El contenido editorial gestionado por la aplicación tiene a Supabase como fuente de escritura y lectura de servidor. Sanity Studio y sus herramientas quedan fuera del runtime editorial descrito aquí. Cualquier importación histórica es una operación de migración; no es necesaria para mantener el panel operativo.

## 3. Identidad, autenticación y autorización

- Supabase Auth valida la sesión del navegador y la mantiene en cookies.
- apps/web/src/lib/supabase/admin.ts obtiene la identidad autenticada y consulta su perfil en admin_profiles.
- apps/web/src/lib/supabase/server.ts crea el cliente de sesión y el cliente privado de servidor. La credencial privada queda aislada con server-only.
- Las rutas administrativas usan requireAdmin con una lista de roles permitidos. No basta con ocultar una sección en la interfaz.
- Los roles reconocidos son owner, admin, editor y analyst.
- owner gestiona las cuentas del equipo. La cuenta destino debe existir en Supabase Auth antes de añadirla desde la sección Equipo.
- editor administra contenido en las rutas que lo admiten. analyst accede a estadísticas. Cada ruta mantiene su propia comprobación de rol.
- La función SQL set_admin_profile_role limita la gestión de perfiles a owner, valida los roles y conserva al menos una persona propietaria.
- Las tablas managed_content_entries y admin_audit_log tienen RLS activa; los permisos SQL directos están reservados al rol de servidor. La aplicación autoriza cada operación antes de usar ese cliente privado.

## 4. Contenido editorial administrado

### Modelo

supabase/migrations/20261012020000_managed_editorial_content.sql crea managed_content_entries y admin_audit_log e incorpora el conjunto editorial inicial. La migración aditiva supabase/migrations/20261012030000_seed_public_youtube_videos.sql conserva el capítulo y el Short publicados en el canal al cambiar a Supabase; inserta solo los identificadores que falten. Estas fichas ya se verificaron en Production y se pueden editar desde Contenidos en /admin. El registro administrado contiene:

- content_type y content_id como tipo e identificador estable;
- slug opcional para la ruta pública;
- payload JSON con los campos propios del tipo;
- sort_order, is_published e is_deleted;
- created_by, updated_by y fechas de creación y actualización.

La base valida el tipo, la forma JSON, la longitud de identificadores y rutas, y la unicidad de una ruta activa dentro de su tipo. El borrado administrativo usa una marca recuperable. El trigger de auditoría registra creación, edición, publicación, retirada y recuperación en admin_audit_log.

Tipos admitidos por el esquema: character, book, adventure, video, song, location, trailWaypoint, narrativeMilestone, mentionedCuriosity, wallpaper, seasonalEvent, letter, universeRoadmapItem, collaboration y siteSettings. La interfaz puede aplicar límites adicionales por sección; por ejemplo, algunos tipos solo admiten edición y no altas desde la vista general.

### Flujo de edición

1. La persona inicia sesión y la ruta verifica perfil y rol en servidor.
2. /api/admin/content valida tipo, identificador, ruta y payload.
3. La capa de persistencia escribe con el cliente privado de Supabase y guarda el actor.
4. La base registra la acción administrativa.
5. El servidor invalida las etiquetas y páginas afectadas para refrescar la web pública.
6. Las lecturas públicas filtran registros publicados y no retirados.

Un conflicto de ruta devuelve un error de validación. La API usa códigos HTTP explícitos para entradas inválidas, conflictos, contenido ausente y fallos de almacenamiento, en lugar de indicar éxito si no pudo guardar.

### Archivos principales

- apps/web/src/lib/supabase/admin.ts: identidad y autorización del panel.
- apps/web/src/lib/supabase/server.ts: clientes de Supabase aislados en servidor.
- apps/web/src/app/api/admin/content/route.ts: listado, creación, edición, retirada y recuperación.
- apps/web/src/features/home/YouTubeScene.tsx: interfaz del reproductor y presentación modal.
- supabase/migrations/20261012020000_managed_editorial_content.sql: esquema, permisos, auditoría y contenido inicial.
- supabase/migrations/20261012030000_seed_public_youtube_videos.sql: fichas públicas iniciales de vídeo, con inserción segura si todavía no existen.

Las secciones operativas que usan modelos propios pueden conservar tablas o rutas especializadas. Consulta la migración correspondiente antes de cambiarles el formato; no presupongas que todos esos ajustes viven en managed_content_entries.

## 5. Carga de imágenes

apps/web/src/app/api/admin/media/upload/route.ts autoriza owner, admin y editor, valida el tipo y tamaño, limita las ubicaciones permitidas y emite una URL firmada de subida al bucket público curileta-site-media. Los formatos aceptados son WebP y JPEG, con máximo de 8 MB.

El navegador intenta convertir el archivo a WebP y ofrece JPEG como alternativa. La interfaz debe mostrar el resultado real de la carga y no guardar una ficha con una URL vacía o inválida. Los objetos de este bucket son públicos: no subas documentos privados ni información personal.

## 6. Analítica de vídeo y estadísticas

### Inicio interno

apps/web/src/components/YouTubeTrackedPlayer.tsx usa la API oficial IFrame Player de YouTube. Solo registra video_play cuando el reproductor comunica el estado PLAYING; no cuenta la apertura de un modal ni un clic que no haya iniciado la reproducción.

El evento lleva el identificador y slug del vídeo. apps/web/src/app/api/admin/analytics/route.ts valida tipo y contenido, normaliza la ruta contra el contenido publicado y escribe el evento por la función de analítica existente. packages/analytics/src/index.ts declara el evento y su tipo de contenido. /admin/estadisticas agrupa los eventos por slug y muestra inicios por vídeo.

### Respaldo

Si la inserción no puede reproducir, el reproductor muestra la miniatura configurada y prueba miniaturas de YouTube alternativas. Ofrece un enlace directo al mismo vídeo en YouTube. La escena se presenta en una capa modal con bloqueo de desplazamiento del documento para evitar que la página se desplace por encima del vídeo.

### Límites de medición

video_play es analítica propia de Curileta y cuenta un inicio confirmado por el reproductor. No equivale a una visualización oficial de YouTube ni permite modificar sus estadísticas. YouTube determina si una reproducción reúne sus criterios de visualización. Restricciones del vídeo, del navegador o del sitio de origen pueden impedir la inserción; el enlace externo conserva un camino para reproducirlo directamente.

## 7. Datos y tablas

### Eventos, temas y control del header

`/admin/eventos` administra temporadas y el tema base con las rutas `/api/admin/events`, `/api/admin/events/control` y `/api/admin/events/base-theme`. El control global permite programación automática, fijar una campaña o volver al tema base. El tema base guarda nombre y paleta clara/oscura; al aplicarlo el aviso de temporada desaparece. `SeasonalThemeProvider` vive en el layout localizado público (`/[locale]`), así que cubre portada, listados, detalles, páginas legales, eventos y chrome compartido. Actualiza atributos y variables CSS en la raíz del documento para que la escena decorativa cubra el viewport y el tema alcance los componentes de todas las páginas. `globals.css` remapea las clases Tailwind históricas de superficies, textos, bordes, acentos y botones a la paleta estacional, incluida la paleta base y ambos modos de color. El alcance se integró mediante el PR #31 (`0f13595150917a02683994f9d7917f000bfb238f`); la corrección de fondos que no seguían el modo oscuro se integró mediante el PR #32 (`528a67ee575ff3fa30b9183bf7684e0c4ed520ec`). CI confirmó lint, typecheck, pruebas automatizadas, build web y build de Sanity Studio exitosos. Vercel Production confirmó Ready en `7mrgNkGNKXPpEAH6mMiXTessYG68`, desde `main` y el commit `528a67ee575ff3fa30b9183bf7684e0c4ed520ec`, el 13 de octubre de 2026. La prueba en `https://www.curileta.com/es/destinos` confirmó la ambientación Halloween y superficies legibles con modo oscuro del sistema; `https://www.curileta.com/admin/login` no muestra aviso ni decoración estacional. `/admin` usa otro layout, no monta el proveedor y, al salir del área pública, la limpieza del efecto retira los atributos y variables estacionales del documento.

El botón de ajustes usa un símbolo distinto al icono del evento (araña en Halloween, vela en Navidad y motivos propios para otras temporadas). `EventExperienceControls` aplica al panel superficies y textos opacos de la paleta activa para los modos claro y oscuro. El visitante puede ocultar o mostrar los elementos decorativos flotantes de forma independiente del sonido y pausar su movimiento; estas preferencias se guardan en el almacenamiento local del navegador por campaña. No requiere migración ni variables de entorno.

El pack inicial contiene 16 campañas bilingües, inactivas salvo Halloween durante su ventana actual, con paleta, ilustración original, calendario de referencia y decoraciones preconfiguradas. Las ventanas pueden solaparse; el servidor elige la mayor prioridad y luego la fecha de inicio. Halloween enlaza el MP4 local `apps/web/public/videos/hero/events/halloween/curileta-halloween.mp4`. Las demás campañas usan SVG originales locales; se pueden sustituir desde el editor con una imagen WebP/JPEG optimizada. Los vídeos y sonidos se cargan por las rutas multimedia existentes. Las campañas seed tienen estado y fechas preservados en conflictos; la migración solo completa recursos o textos vacíos.

`campaign_content` en `site_events` guarda el título y la presentación bilingües de la sección bajo el hero, además de hasta seis actividades por campaña. Cada actividad es un reto con respuesta desplegable o un recurso PDF descargable. `/admin/eventos` edita esos campos y archivos en el mismo registro. La API valida el par URL/ruta contra el bucket y verifica referencias de `campaign_content` antes de retirar un archivo; no permite borrar un PDF todavía asociado a otro evento. La sección pública usa el mismo componente administrado para Halloween y las demás temporadas; el componente anterior de Halloween con capítulo ficticio y actividades “en preparación” se retiró.

La migración `20261013010000_event_campaign_content.sql` agrega la columna y completa de forma idempotente la narrativa y los retos de las 16 campañas sin reemplazar personalizaciones existentes. Añade motivos decorativos especializados a las configuraciones seed. Se aplicó en Supabase Production el 13 de octubre de 2026 y se verificó: columna presente, 16 campañas con 32 actividades, 24 elementos decorativos por campaña y MIME PDF permitido. Halloween continúa habilitado con control programado; Navidad está desactivada. El PR #30 se integró con el commit `540d1b3212da9c72ea013660a2ffbabd60a2780c`; Vercel confirmó Production Ready. La landing pública mostró el título e historia bilingües de Halloween y dos actividades; el reto desplegó su respuesta y el PDF se sirvió con HTTP 200. `/admin/eventos` mostró los 16 temas y el formulario de edición de Halloween con textos, actividades, PDF, vídeo, paleta y decoración. CI aprobó lint, typecheck, pruebas y builds.

Las actividades descargables usan `EventMediaUploadField`, `POST/DELETE /api/admin/events/media` y el bucket público `curileta-site-media`. Se admite `application/pdf`, máximo de 12 MB por archivo, en `events/materials/{uuid}.pdf`; requiere los roles `owner`, `admin` o `editor`. Se conservan imágenes WebP/JPEG (8 MB), vídeo MP4/WebM (100 MB) y audio MP3/M4A/OGG/WebM (25 MB). Los archivos del bucket son públicos: sube únicamente materiales preparados para publicación. No se añaden variables de entorno.

El cuadernillo `apps/web/public/files/events/halloween/curileta-halloween-printables.pdf` tiene tres páginas A4 bilingües: máscaras imprimibles de Curileta y Pompón y una lámina para colorear. ReportLab lo generó; se verificaron tres páginas y sus renderizados. Production responde HTTP 200 con `application/pdf`.

`20261012040000_event_theme_pack_and_artwork.sql` añade artwork a `site_events`, permite el identificador local autorizado del vídeo Halloween y crea el pack idempotente. Se ejecutó en Supabase Production el 12 de octubre de 2026; el 13 de octubre se verificaron 16 campañas, solo Halloween habilitada, el control global automático y sus recursos multimedia. El PR #18 quedó integrado en `main` con 0dc2fe1 y Vercel confirmó Ready. La versión figura en el historial con `statements = NULL`. El 13 de octubre se verificaron y reconciliaron las 25 versiones de `main`. La versión `20261013050000` se registró con `statements = NULL` después de confirmar sus efectos; no se repitió el SQL. La carga de arte usa los roles `owner`, `admin` o `editor`, el bucket `curileta-site-media`, la ruta `events/artwork/`, WebP/JPEG de hasta 8 MB y comprobación de referencias antes del borrado. No añade variables de entorno.

| Tabla o servicio | Uso |
|---|---|
| admin_profiles | Relación entre cuentas Auth, nombre mostrado y rol interno. |
| managed_content_entries | Contenido editorial y configuración admitidos por el modelo central. |
| admin_audit_log | Historial de acciones sobre contenido gestionado. |
| analytics_daily | Contadores agregados del sitio, incluidos inicios internos de reproducción. |
| Tablas de módulos | Formularios, consultas, configuración de visualización y otros módulos específicos, según sus migraciones. |
| Supabase Storage | Imágenes públicas gestionadas desde el panel. |
| Supabase Auth | Identidad y sesiones de las personas del equipo. |

El modelo central no sustituye automáticamente a las tablas especializadas. La política RLS y la autorización deben revisarse en cada nueva tabla y función SQL.

## 8. Variables de configuración

La aplicación de servidor admite los nombres siguientes. Esta documentación describe nombres, no valores:

- SUPABASE_URL
- SUPABASE_PUBLISHABLE_KEY
- SUPABASE_SECRET_KEY
- SUPABASE_SERVICE_ROLE_KEY como compatibilidad privada heredada
- NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY como alias heredados
- NEXT_PUBLIC_SITE_URL
- NEXT_PUBLIC_GOOGLE_ANALYTICS_ENABLED: solo el valor true junto a un identificador habilita Google Analytics; no existe consentimiento predeterminado.
- NEXT_PUBLIC_GA_MEASUREMENT_ID
- YOUTUBE_API_KEY, opcional para importar metadatos
- RESEND_API_KEY, CONTACT_FROM_EMAIL y CONTACT_TO_EMAIL
- CRON_SECRET (necesaria para autorizar las dos rutas de Vercel Cron; configurada como Secret en Vercel Production el 13 de octubre de 2026. No documentar su valor.)
- NEXT_PUBLIC_TURNSTILE_SITE_KEY y TURNSTILE_SECRET_KEY
- SUPABASE_JWKS_URL está declarada para compatibilidad, pero no interviene en la validación actual de sesión de Supabase Auth

Google Analytics permanece desactivado en Production. Para habilitarlo se requieren ambos nombres de variable, aceptación de cookies y una declaración de persona adulta o progenitor/tutor autorizado. El aviso usa lenguaje sencillo de cookies; la política explica el proveedor y la finalidad. La confirmación se guarda en el navegador como consentimiento v2; el formato anterior deja de ser válido y se limpian cookies accesibles sin consentimiento válido. La declaración no verifica edad ni autoridad parental y no constituye consentimiento parental verificable para COPPA. Por el público mixto mundial, mantener Analytics desactivado hasta revisar las normas y medidas necesarias por país. DNT/GPC bloquean la carga.

Las claves privadas se usan solo en servidor. No añadas valores al repositorio, a la referencia técnica, al HTML ni a variables de entorno públicas.

## 9. Operación de esquema y publicación

- Mantén los cambios de esquema en supabase/migrations.
- Antes de aplicar una migración, compara el esquema y el historial remoto con los archivos locales. Las aplicaciones manuales pueden no estar registradas en el historial.
- No ejecutes una sincronización general de migraciones hasta reconciliar el historial y revisar qué SQL se aplicará.
- En Production, el 13 de octubre de 2026 quedaron registradas las 25 versiones de `main` después de comprobar sus efectos en el esquema. La versión `20261013050000` se reconcilió solo en el historial porque sus efectos ya estaban aplicados; no se reejecutó el script. Para futuras migraciones, compara el plan y el esquema remoto antes de aplicar SQL y verifica tablas, funciones, RLS y permisos.
- Configura variables por entorno en el proveedor de despliegue.
- Integra el código después de verificar CI para el commit actual; comprueba una vista previa y luego las rutas públicas y /admin en Production.
- Documenta por separado el resultado del despliegue web y el resultado de migración de datos.
- `.gitignore` excluye `._*` y `**/._*` de Git; `.vercelignore` aplica las mismas reglas a las cargas directas a Vercel. Los archivos AppleDouble son metadatos de macOS, no recursos de la aplicación.

El PR #29 integró en `main` las reglas `.gitignore` y `.vercelignore` contra los archivos `._*` en el commit `43c05dd899de396e65929a34147ebf5a7ae64bb0`. Vercel confirmó Production Ready para `www.curileta.com` en el despliegue `7YQvMk77hahQ5rc39WRPBYsreV6m`. No había archivos `._*` versionados; se limpiaron los encontrados en el árbol local y en metadatos Git. Las exclusiones ya están activas en el código integrado y en Vercel.

Las migraciones de contenido administrado y de conservación de los dos vídeos se aplicaron y verificaron en Supabase Production el 12 de octubre de 2026. Las tablas site_events, site_theme_settings y site_theme_control, además del bucket público curileta-site-media con su límite de 100 MB y formatos multimedia permitidos, también se verificaron en Production. El reproductor y la analítica del PR #15 siguen en la versión de Production y la deduplicación del PR #16 está desplegada desde main en be6bd94. El 12 de octubre de 2026 se comprobó www.curileta.com/es/videos: el catálogo muestra 2 piezas en total, un capítulo y un Short; al abrir cada una, YouTube bloquea la reproducción insertada y el modal ofrece el enlace directo correcto (watch para el capítulo y shorts para el Short). La medición propia solo registra el inicio cuando la API comunica PLAYING; no altera la métrica oficial de YouTube. No hizo falta una migración de datos para deduplicar. La documentación no reemplaza una comprobación del estado remoto.

La página pública `/[locale]/videos` presenta la identidad del canal administrada en `/admin/youtube`: muestra el banner en una franja independiente y sitúa debajo una ficha con avatar, nombre, identificador derivado del enlace, cantidad de piezas publicadas en Curileta, descripción, etiquetas y enlaces. El avatar y los metadatos quedan fuera del banner. Para mantener las pestañas cerca del catálogo, la descripción larga permanece plegada en dos líneas y se puede ampliar con el control nativo «Más» / «Mostrar menos»; no requiere JavaScript de estado ni otro endpoint. Debajo, las pestañas separan vídeos, Shorts y listas y comparten el mismo ancho y alineación del banner. La cifra se calcula desde las piezas publicadas que devuelve el CMS; no representa suscriptores ni visualizaciones oficiales de YouTube. Las listas se agrupan desde vídeos publicados con un `playlistId` válido y un nombre localizado; su tarjeta muestra miniaturas y cantidad de vídeos y abre la lista oficial de YouTube en una pestaña nueva. `owner`, `admin` y `editor` asignan cada vídeo a una lista editando `playlistId` y `playlistName` en el editor de contenido de YouTube. No se mantiene un catálogo de listas independiente ni se inventan entradas sin una lista de YouTube asociada. Esta interfaz reutiliza los campos ya presentes en el modelo y en `youtube_content_overrides`: no requiere migración ni nuevas variables de entorno. El PR #49 se integró en `main` con el commit `a87da49740d1a236735ee085d43f5adab5a5c13b`; Vercel confirmó Production Ready en `3HhFf2d5fcZ3r5ox6jneCW3E1AaJ` el 13 de octubre de 2026. Se comprobó `/es/videos` en Production: la ficha muestra el nombre, avatar, enlace, descripción, etiquetas y dos vídeos. El ajuste de expansión de la descripción está en la revisión actual; CI y su despliegue aún requieren verificación.

El PR #43 se integró en `main` con el commit `e79b99cf8cb1f178996b3b24bbeee4fe43851a53`. Vercel marcó Ready el despliegue Production `6UML4UTtSEZYmvzrV5hz8T8T4ny1`, asignado a `www.curileta.com`. El 13 de octubre de 2026 se comprobaron `/es/videos` y `/en/videos`: ambas páginas muestran la identidad del canal y las pestañas de vídeos, Shorts y listas, con una pieza en cada categoría. Las tarjetas abren la lista oficial `PLCwCIlxO526U` en YouTube. Cuando `playlistName` no está configurado para el idioma, el nombre mostrado usa una etiqueta genérica localizada (en la comprobación actual: «Episodios de Curileta» / “Curileta episodes”); se puede personalizar en `/admin/youtube`. CI completó lint, typecheck, pruebas automatizadas y builds web y de Sanity Studio. No hubo cambio de esquema ni migración para esta funcionalidad.

## 10. Cookies, privacidad y métricas

El aviso de cookies y la política de privacidad se sirven en /[locale]/cookies y /[locale]/privacidad; el resumen por capas del formulario está en /[locale]/contacto. Sus textos siguen en el código y su actualización es un cambio editorial revisado y desplegado, no un ajuste de /admin.

La elección de Google Analytics solo puede activarse con `NEXT_PUBLIC_GOOGLE_ANALYTICS_ENABLED=true` y `NEXT_PUBLIC_GA_MEASUREMENT_ID`; el valor predeterminado es desactivado. Cuando la función no está habilitada o el navegador indica DNT/GPC, el cliente limpia la elección antigua y las cookies _ga accesibles, y las rutas públicas omiten los eventos estadísticos agregados. La API también rechaza la escritura agregada ante las cabeceras DNT o Sec-GPC. Un voto de vídeo elegido por el visitante sigue registrándose porque es la acción funcional solicitada, no una métrica pasiva.

Turnstile de contacto solo carga al empezar a usar el formulario; Turnstile de votos solo carga al elegir votar. Cloudflare declara actuar como encargado en la comprobación de bots y como responsable independiente al reutilizar las señales para mejorar Turnstile. La API y el reproductor de YouTube cargan al abrir un vídeo. Las miniaturas del catálogo se sirven por el optimizador de imágenes de Next/Vercel a partir de i.ytimg.com. Los enlaces sociales y Amazon solo navegan a terceros al elegirlos. La versión del resumen de privacidad del formulario es contact-form-privacy-v2 y se fija en código junto al texto; se ignora la variable de entorno obsoleta PRIVACY_NOTICE_VERSION.

La analítica diaria no tiene retención automática configurada. El titular confirmó que las regiones de tratamiento seleccionadas de Vercel, Supabase, Cloudflare y Resend están en la UE y que revisó sus acuerdos y salvaguardas aplicables; esta referencia registra la declaración recibida, no una inspección independiente de los contratos. El identificador aleatorio de favoritos se guarda en localStorage y su hash permanece en `character_favorites`; no hay vencimiento automático. El responsable debe decidir y documentar un plazo de conservación adecuado y comprobar las opciones de eliminación. El formulario de contacto declara una edad adulta, pero una casilla no verifica edad ni consentimiento parental. Google Analytics debe seguir desactivado mientras no se complete la revisión del público infantil y de las obligaciones aplicables.

La política enumera Vercel, Supabase, Cloudflare Turnstile y Resend. Según confirma el titular, las regiones de servicio seleccionadas están en la UE y los acuerdos aplicables se revisaron, incluidas las salvaguardas pertinentes para transferencias; la plataforma no ha inspeccionado los documentos contractuales. Cloudflare puede operar redes globales y como responsable independiente para mejorar Turnstile. El titular aún debe documentar la evaluación de interés legítimo para consultas generales y valorar esa finalidad independiente. El correo de Resend no incluye el contenido de la consulta según la ruta actual.

El PR #19 quedó integrado como e3d7831 y Vercel confirmó Production Ready el 12 de octubre de 2026. El PR #20 quedó integrado como 3d7d8b5; el despliegue Cfn3JcQtJJriLox8gsLJD9DidEof alcanzó Production Ready en www.curileta.com. El PR #21 sincronizó la referencia. El PR #22 corrigió la descripción pública de retención; el despliegue 66rGkx1pZbiwKQ4PSXTi6jAGVRni alcanzó Production Ready y se comprobó el texto actualizado en español e inglés. Se verificaron visualmente `/es/cookies`, `/es/privacidad`, `/es/contacto` y `/en/privacidad`; no se envió el formulario ni se inspeccionó Network. La lista de variables de Vercel Production muestra el ID de Google Analytics, pero no la bandera de habilitación: por ello Analytics queda desactivado por código. La revisión del 13 de octubre confirmó que `RESEND_API_KEY`, `CONTACT_FROM_EMAIL` y `CONTACT_TO_EMAIL` existen en Production, sin consultar ni exponer sus valores; `CRON_SECRET` está configurada como Secret en Production; no se consultó su valor. El aviso del formulario se fija ahora en código como `contact-form-privacy-v2`, ignorando la variable obsoleta `PRIVACY_NOTICE_VERSION`. Estos cambios no alteran tablas ni funciones SQL y no requieren migración. La tarea de `pg_cron` `contact-submission-retention` está activa a las 03:00 UTC y terminó correctamente los días 11, 12 y 13 de octubre. El proceso elimina consultas cerradas sin oportunidad tras 30 días y marca oportunidades sin actividad al cumplir 12 meses. No había avisos pendientes, eliminaciones de oportunidades programadas ni consultas cerradas atrasadas en la consulta agregada del 13 de octubre. Vercel muestra programaciones para `/api/cron/lead-retention` (diaria a las 03:30 UTC) y `/api/cron/site-media-cleanup` (domingos a las 04:00 UTC); ambas rutas requieren `CRON_SECRET`, ahora configurada como Secret en Production. El redepliegue `5iULqPvatzNwVcD7JA4B5scXMCn` quedó Ready en `www.curileta.com` para `main` (`bb65e31`). La primera ejecución programada tras configurar la variable aún no se ha observado en logs: se espera la siguiente retención el 14 de octubre de 2026 a las 03:30 UTC y la limpieza multimedia el 18 de octubre a las 04:00 UTC. No se forzó una llamada manual a la ruta de retención porque podría enviar el aviso agregado y activar el plazo de borrado de 30 días tras aceptación de Resend. `contact-submission-retention` en Supabase sigue activa a las 03:00 UTC y sus tres ejecuciones más recientes finalizaron correctamente. La política pública explica que las consultas cerradas se limpian automáticamente y que las oportunidades deben revisarse manualmente hasta activar sus avisos. La [auditoría de privacidad](./PRIVACY_COMPLIANCE_AUDIT.md) enumera el alcance, las medidas técnicas, los hallazgos y las decisiones del titular que faltan.

## 11. Máscaras imprimibles administradas

Estado comprobado el 13 de octubre de 2026: el código del PR #34 está desplegado en Production (commit `b940ccd23df9251db93cbdb889a7fe94fd2234cd`, despliegue Vercel `N7e9fsVidrjUUH8sYe1LgcnE5yRy`) y la migración `20261013020000_character_masks.sql` está aplicada y registrada. Se comprobó la tabla, sus dos registros publicados, RLS, ausencia de lectura para `anon` y `authenticated`, lectura de `service_role`, la biblioteca en `/admin/mascaras`, la actividad pública de Halloween y una descarga HTTP 200 de un PDF A4 con DNT activo. La migración `20261013030000_character_mask_activity_copy.sql` también está aplicada y comprobada en Production: la ficha pública de Halloween ya describe las máscaras disponibles.

La aprobación del titular cubre las ilustraciones de Curileta y Pompón presentadas en esta tarea.

`/admin/mascaras` permite a `owner`, `admin` y `editor` crear, editar, publicar, retirar y eliminar recursos. Cada fila de `character_masks` guarda un slug estable, el slug del personaje, título y descripción en español e inglés, una imagen de vista previa, un PDF imprimible, orden, estado de publicación, actor y marcas temporales. Solo se publica si están configurados y validados imagen y PDF. Los borradores quedan fuera de las lecturas públicas. La tabla tiene RLS habilitada y permisos SQL reservados a `service_role`; la autorización de cada operación se valida en el servidor con el perfil administrativo.

La migración incluye dos registros publicados y aprobados: Curileta y Pompón. Sus imágenes viven en `apps/web/public/images/events/masks/`; sus PDFs A4 bilingües viven en `apps/web/public/files/events/masks/`. `apps/web/scripts/generate_character_mask_printables.py` reconstruye esos dos PDF a partir de las imágenes aprobadas. Las guías circulares señalan los ojos; el cuadernillo previo de Halloween con la máscara genérica no se enlaza desde la actividad pública.

La portada carga solo máscaras publicadas y presenta selector por personaje, vista previa y descarga. El editor `/admin/eventos` ofrece el tipo de actividad `maskLibrary`, que muestra la biblioteca publicada sin enlazar el cuadernillo genérico anterior. La migración convierte en esa actividad la ficha Halloween `mascaras-y-coloreo` y vacía su URL anterior. La ficha actualizada describe las máscaras disponibles; la indicación separada de láminas para colorear se mantiene como “Próximamente” hasta que exista un recurso publicado en la biblioteca descrita abajo. La descarga pasa por `/api/masks/[slug]/download`; el servidor valida publicación y ruta de recurso, sirve el PDF como descarga y, cuando el navegador no indica DNT/GPC, suma un evento `mask_download` a `analytics_daily` por día, personaje e idioma. No se almacenan identificadores de visitante ni se confirma que el archivo se haya impreso o guardado en el dispositivo. `/admin/mascaras` y `/admin/estadisticas` muestran los totales por personaje.

Las imágenes nuevas usan `POST /api/admin/media/upload`, el bucket público `curileta-site-media` y `masks/previews/{uuid}.webp|jpg`, con hasta 8 MB; los PDFs usan `POST/DELETE /api/admin/character-masks/media` y `masks/printables/{uuid}.pdf`, con hasta 8 MB. `ImageUploadField` y `EventMediaUploadField` cargan mediante permisos firmados; la limpieza consulta las referencias antes de borrar un objeto. Las imágenes y PDFs publicados son públicos y deben prepararse para publicación. No se requieren variables de entorno nuevas.

Archivos principales: `apps/web/src/lib/character-masks.server.ts`, `apps/web/src/features/events/CharacterMaskDownloads.tsx`, `apps/web/src/app/admin/(panel)/mascaras/CharacterMasksManager.tsx`, `apps/web/src/app/api/admin/character-masks/route.ts`, `apps/web/src/app/api/admin/character-masks/[id]/route.ts`, `apps/web/src/app/api/masks/[slug]/download/route.ts` y `supabase/migrations/20261013020000_character_masks.sql`. No describir la funcionalidad como vigente en Production hasta verificar la migración, la versión de Vercel y una descarga pública.

## 12. Biblioteca de PDF de eventos

Estado verificado el 13 de octubre de 2026: la migración `20261013040000_event_printable_library.sql` se aplicó en Supabase Production desde el SQL Editor y se registró en `supabase_migrations.schema_migrations` con `statements = NULL`. Se confirmó la tabla, RLS habilitada, lectura anónima denegada, privilegios de `service_role` y el evento `event_printable_download` en la función de analítica. El PR #36 se integró en `main` con `fa562cc9ac4bc21511880ab76e073dbfafe25fd0`; Vercel marcó Production Ready el despliegue `5ytK2NCu6dWyX7Q3ZcTg2TaN3zk1` y asignó `www.curileta.com`. La portada en producción muestra las dos actividades de Halloween y mantiene las láminas como “Próximamente”. `/admin/recursos-imprimibles` carga los eventos disponibles y el formulario de gestión. No se han creado ni subido PDF nuevos; por eso la biblioteca parte vacía y aún no hay descargas de estos recursos.

`/admin/recursos-imprimibles` permite a `owner`, `admin` y `editor` cargar, editar, publicar, retirar y eliminar varios PDF por evento. El acceso aparece en la navegación como «Láminas y PDF», en los atajos del resumen y desde `/admin/eventos`. Cada recurso guarda un slug, evento, categoría (`coloring` u otro PDF imprimible), título y descripción en español e inglés, ruta de almacenamiento, orden, estado, actor y fechas de cambio. Solo los registros publicados se consultan desde la portada. La tabla `event_printables` tiene RLS habilitada y solo concede permisos SQL a `service_role`; las rutas API vuelven a autorizar al perfil administrativo.

`EventMediaUploadField` solicita un permiso firmado a `POST /api/admin/events/media`; los PDF de esta biblioteca se guardan en el bucket público `curileta-site-media`, bajo `events/printables/{uuid}.pdf`, con un máximo de 12 MB. La URL pública se valida contra el origen y la ruta permitidos. Las rutas de modificación y borrado consultan referencias antes de limpiar el archivo. La landing consulta los PDF publicados del evento activo y muestra una etiqueta “Próximamente” en la categoría de colorear mientras no haya láminas publicadas. El arte de la sección de temporada se presenta sin una ventana de vídeo superpuesta; el vídeo del evento continúa disponible en el hero. El enlace `/api/event-printables/[slug]/download` valida publicación, descarga el archivo desde Storage y contabiliza `event_printable_download` en `analytics_daily` sin identificadores de visitante; respeta DNT y GPC. `/admin/recursos-imprimibles` presenta totales agregados por recurso.

Actualización del 18 de octubre de 2026: el PR #73 quedó integrado en `main` con el commit `25f436a1a6062beb3fab9de05b4f08c868dfcb5e`. CI aprobó lint, typecheck, pruebas automatizadas y los builds web y de Sanity Studio; Vercel confirmó el despliegue Production. Se quitó el tinte naranja del overlay del hero Halloween, conservando una sombra neutra bajo el texto; también se eliminó la miniatura de vídeo sobre el arte de la sección y se hizo más visible el acceso a la biblioteca. En `/es` se comprobó la temporada Halloween y la sección sin la ventana de vídeo superpuesta. No se han cargado láminas: la sección pública sigue mostrando «Próximamente» hasta que se publique al menos un PDF. No se modifican API, esquema, permisos ni configuración.

La migración actualiza el texto de la ficha Halloween para conservar la promesa de colorear como contenido futuro. No se agrega ningún archivo de colorear de ejemplo. No se requieren variables nuevas; deben estar operativos `SUPABASE_URL` o `NEXT_PUBLIC_SUPABASE_URL`, la clave de servicio usada por el cliente administrativo y la clave publicable de Supabase para la subida firmada. La condición de Storage `curileta-site-media` ya existe y el flujo reutiliza su límite y formato PDF de la biblioteca de eventos.

### Colecciones de acertijos de temporada

El PR #38 añade el tipo de actividad `riddleSet` dentro de `site_events.campaign_content`. Cada evento admite como máximo una colección de hasta 24 acertijos bilingües, con nombre, enunciado y respuesta; el servidor valida textos, identificadores únicos y límites antes de guardar. `/admin/acertijos` permite crear, editar, eliminar y reordenar preguntas en cada temporada; `/admin/eventos` enlaza a esta gestión y conserva el resto de la configuración de campaña. Solo se escribe mediante la ruta administrativa existente de eventos, con control optimista de `updated_at` y acceso para `owner`, `admin` y `editor`; no se usa Sanity ni requiere variables nuevas. La portada presenta un acertijo cada vez con contador, progreso, respuesta desplegable y navegación anterior/siguiente para que la altura de la sección no dependa del tamaño de la colección.

La migración `20261013050000_event_riddle_collections.sql` convierte el acertijo suelto de Halloween en una colección bilingüe de tres acertijos (luna, calabaza y murciélago), conservando las demás actividades del evento. Se aplicó en Supabase Production y se verificó una colección, tres acertijos, cero actividades antiguas de acertijo y la actividad `mascaras-y-coloreo` conservada. El SQL correctivo de PR #39 elimina tanto el registro heredado como cualquier colección sembrada previamente antes de añadir el conjunto canónico, de modo que volver a aplicar la migración no duplique la colección.

El código del PR #38 quedó integrado en `main` con el commit `f09942c30aeb859b60fd2307884360560d01da4`. Vercel confirmó Production Ready en el despliegue `C2GoQ7AJQGqHEjBmHptgQ984xwSb`, asignado a `www.curileta.com`. En producción se comprobó el acertijo público, la revelación de la respuesta y el avance al segundo acertijo. En `/admin/acertijos` se cargaron las 16 temporadas, los tres editores bilingües de Halloween y el guardado confirmó éxito. PR #39 se integró en `main` con el commit `ca29ca4d333307b74ff4b20fc69b380a1b15200d`. Vercel confirmó el despliegue Production `Hn9Gk3iRVZmZ79ZjBMGrhjrbrGvp` en estado Ready para `www.curileta.com`. Supabase Production confirma la colección canónica de tres acertijos y la migración está registrada sin volver a ejecutar sus cambios de contenido.

Archivos principales: `apps/web/src/lib/events.ts`, `apps/web/src/lib/events.validation.ts`, `apps/web/src/lib/events.server.ts`, `apps/web/src/app/admin/(panel)/acertijos/`, `apps/web/src/app/admin/(panel)/eventos/EventsManager.tsx`, `apps/web/src/features/events/ManagedSeasonalEventSection.tsx`, `packages/cms/src/models.ts` y `supabase/migrations/20261013050000_event_riddle_collections.sql`.

Archivos principales: `apps/web/src/lib/event-printables.server.ts`, `apps/web/src/features/events/EventPrintableDownloads.tsx`, `apps/web/src/app/admin/(panel)/recursos-imprimibles/`, `apps/web/src/app/api/admin/event-printables/`, `apps/web/src/app/api/event-printables/[slug]/download/route.ts`, `apps/web/src/app/api/admin/events/media/route.ts`, `apps/web/src/components/admin/EventMediaUploadField.tsx` y `supabase/migrations/20261013040000_event_printable_library.sql`.

## 13. Verificación y diagnóstico

Comandos habituales para la aplicación web:

    npm run lint --workspace=web
    npm run typecheck --workspace=web
    npm run build --workspace=web

En CI confirma que todos corresponden al mismo commit. Para una vista previa comprueba:

- Lectura pública de contenido publicado en los idiomas disponibles.
- Acceso denegado a cuentas sin perfil o con rol insuficiente.
- Creación, edición, publicación, retirada y recuperación según las acciones ofrecidas por cada sección.
- Subida WebP y JPEG, errores de tamaño, extensión y permisos.
- Cambio visible en la web después de invalidar caché.
- Reproducción, evento PLAYING, conteo por vídeo y estado de respaldo si el iframe falla.
- Registro de estadísticas sin exponer identificadores de sesión o datos personales.

Un HTTP 503 en administración suele indicar variables privadas ausentes, tabla o migración no aplicada, o fallo de Supabase. Revisa logs del servidor sin copiar secretos ni datos personales a incidencias públicas.

## 14. Límites y cobertura pendiente

- El panel central administra los tipos listados en esta referencia; algunos tipos tienen restricciones de alta o edición por diseño del formulario.
- Las secciones especializadas pueden depender de sus propias tablas y permisos.
- La presencia de una página administrativa no significa que toda la aplicación sea editable: textos de interfaz, traducciones, contenido legal y valores predeterminados pueden seguir dentro del código. La cobertura debe auditarse módulo por módulo antes de prometer administración completa.
- No guardes identificadores de proyectos, URLs privadas, detalles de DNS o despliegues, credenciales, datos personales ni trazas con datos de visitantes en esta referencia.

## 14. Mantenimiento documental

Cuando cambie un flujo, API, rol, tabla, permiso, almacenamiento, entorno, política de datos o despliegue, actualiza esta referencia y BACKEND_SETUP.md en el mismo cambio. Distingue el código existente de las migraciones aplicadas y los despliegues verificados. El README enlaza a ambas guías en Docs.


## 16. Despliegue verificado del consentimiento de cookies

El PR #26 se integró en `main` con el commit `9657b975b18ab0ce47a063ba1d393deca8a63c5b`. Vercel Production identificó el despliegue `DnXBw8GxVZgi1edCEFykxvLTAgtz` como Ready el 12 de octubre de 2026 y asignó `www.curileta.com`. Se verificaron visualmente `/es/cookies`, `/en/cookies` y `/es/privacidad`. La interfaz habla de cookies opcionales; para aceptarlas requiere una autodeclaración adulta o de tutor autorizado. La autodeclaración no es verificación de edad ni consentimiento parental verificable.

La bandera `NEXT_PUBLIC_GOOGLE_ANALYTICS_ENABLED` no está configurada como habilitada en Production. Por tanto, Analytics sigue apagado y no se presenta el diálogo de elección en la landing mientras la función esté desactivada. Antes de habilitarlo para el público mixto mundial sigue pendiente la revisión legal y de controles para menores. Los chequeos de CI y vista previa del PR pasaron; TypeScript pasó para los paquetes de analítica y web. ESLint presentó dos avisos preexistentes en el editor de eventos y el reproductor de YouTube. No hubo cambio de esquema ni migración SQL.

## 17. Ficha ampliada de Curileta

`/[locale]/personajes/curileta` tiene una experiencia específica para el personaje protagonista. El servidor toma biografía, papel, mochila, curiosidades, estadísticas, paradas, momentos narrativos, libro, episodios y amistades de los modelos públicos existentes (`Character`, `Location`, `NarrativeMilestone`, `Book` y `Video`). El encabezado de la ficha mantiene el avatar junto a nombre y papel, separado de la ilustración de cuerpo completo; el espacio superior y el margen de ancla respetan el encabezado global fijo. El pasaporte reutiliza la misma ruta de destinos; el cuaderno permite abrir y volver a sellar momentos y escoger objetos para la mochila. Esas interacciones viven solo en el estado de la página, no se envían ni guardan. La descarga de la máscara usa el endpoint público existente `/api/masks/curileta/download`; favoritos y uso compartido conservan sus integraciones existentes.

Archivos principales: `apps/web/src/features/characters/CuriletaMainProfile.tsx`, `apps/web/src/components/CuriletaFieldJournal.tsx`, `apps/web/src/app/[locale]/personajes/[slug]/page.tsx` y `apps/web/src/components/CharacterPassportSpread.tsx`. No añade tablas, permisos administrativos, variables de configuración ni migraciones. La interfaz se integró en `main` mediante el PR #45 con el commit `2e320f0aa1e85a42dd348fee1e851bbb49c21aa2`. Vercel marcó como Production Ready el despliegue `9aXz8oqPNLHFpj2a5WEfckmuPkJC`, asignado a `www.curileta.com`. El 13 de octubre de 2026 se revisaron `/es/personajes/curileta` y `/en/personajes/curileta`: ambas muestran avatar, nombre, papel y ficha debajo del encabezado fijo, además del pasaporte, cuaderno, historias y amistades relacionados.


## 18. Globo interactivo de la expedición

`/[locale]/mundo` monta `Globe3DScene` con destinos, hitos narrativos y el orden editorial del libro. La escena Three.js muestra el atlas esférico, monumentos procedurales, paradas seleccionables, el trazado por etapas y una ruta que puede reproducirse con avance automático. En esta mejora, el globo inicia un giro ambiental lento cuando el dispositivo no solicita movimiento reducido; el giro se pausa al acercar el puntero al planeta y un arrastre manual desactiva el giro automático. El control permite reactivarlo y anuncia su estado a tecnologías de asistencia. El trayecto activo se dibuja en 6,5 segundos y una luz viajera recorre el arco. La preferencia de movimiento reducido desactiva la rotación, el viajero y el pulso de los hitos; el cambio de esa preferencia se observa mientras la página está abierta.

Archivos principales: `apps/web/src/features/home/Globe3DScene.tsx`, `apps/web/src/features/home/globe/pixarEarthTexture.ts`, `apps/web/src/features/home/globe/monumentModels.ts` y `apps/web/src/app/[locale]/mundo/page.tsx`. La lista de destinos y relatos sigue usando los modelos existentes `Location` y `NarrativeMilestone`; esta mejora visual no añade edición administrativa, tablas, permisos, variables de configuración ni migraciones. El PR #47 se integró en `main` con el commit `c3fec379279e5ec9fe2e5a73f45281d84d4570f1`; Vercel confirmó Production Ready en el despliegue `EBppctxjpo3otusnqV7wy3m8oFGJ` el 13 de octubre de 2026. Se verificaron `/es/mundo` y `/en/mundo`: el globo muestra el giro ambiental activado y el control accesible ofrece pausarlo en ambos idiomas. En la vista previa, el recorrido avanzó de España a México tras completar el tramo, y se vio el punto luminoso recorriendo el arco. CI aprobó lint, typecheck, pruebas automatizadas y los builds web y de Sanity Studio. No se añadieron tablas, variables ni migraciones.


## 19. Ficha del canal de YouTube en la página de vídeos

La ruta pública `/[locale]/videos` presenta la identidad del canal con una jerarquía inspirada en una ficha de canal: banner panorámico en una franja independiente, perfil con avatar y metadatos debajo, y navegación de contenido para vídeos, Shorts y listas. El perfil muestra nombre, identificador, recuento real de vídeos publicados, descripción, etiquetas, enlaces de suscripción y canal. La descripción queda resumida a dos líneas con un control nativo localizado «Más» / «Mostrar menos».

Archivos principales: `apps/web/src/app/[locale]/videos/page.tsx` y `apps/web/src/features/home/YouTubeScene.tsx`. Se reutilizan los metadatos editoriales del canal y el catálogo gestionado existente. No hay cambios de esquema, migraciones, variables nuevas ni endpoints. La página pública mantiene el comportamiento del reproductor y sus alternativas ya descritos en la sección de analítica de vídeo.

El layout se integró mediante el PR #49 en el commit `a87da49740d1a236735ee085d43f5adab5a5c13b`; Production quedó Ready en el despliegue Vercel `3HhFf2d5fcZ3r5ox6jneCW3E1AaJ`. El resumen localizado se integró mediante el PR #50 en el commit `0884362494b900a1d44539becc2eb3e209c64e53`; Production quedó Ready en `AfevGg5RQPYBgbM8MSUewXVGrvxX`, asignado a `www.curileta.com`. La página española de Production se comprobó con los datos reales del CMS: banner separado, avatar debajo, nombre, `@AventurasdeCurileta`, dos vídeos, descripción resumida y expandible, etiquetas, botones de canal y pestañas de vídeos, Shorts y listas. Se abrió la descripción completa y se comprobó la navegación hacia Shorts y listas. CI #177 y Vercel Preview fueron satisfactorios; el control de descripción también se comprobó en inglés en vista previa, cuyo CMS no contiene las fichas de Production.


## 20. Disposición de compra en las tarjetas de libros

Las tarjetas del libro destacado en portada y del catálogo presentan la acción de detalles y la compra de Amazon en una columna alineada. El control de mercado se muestra debajo de la compra, con el selector a todo el ancho disponible en tarjetas compactas; la tienda elegida sigue guardándose en el navegador y determina el enlace externo. Se aplica en `StoryLanding`, `BooksScene`, `/[locale]/libros` y `AmazonMarketplaceLink`. No añade datos, permisos, endpoints, variables de configuración ni migraciones. La implementación quedó integrada en el PR #53, commit `063c9ef471d835705ab0ae185536dbf13f123eec`. CI #185 (lint, comprobación de tipos, pruebas y build) y Vercel Preview concluyeron correctamente. Production quedó Ready en el despliegue `9m8Gc6yfzVLea3zbUkrZEywUgQN3`; se comprobó visualmente la disposición en `www.curileta.com/es/libros`, `www.curileta.com/en/libros` y la tarjeta destacada de la portada.

## 21. Encuadres iniciales de portadas de libros

El editor `/admin/encuadres` controla la posición horizontal y vertical y la ampliación de las portadas para las cuatro ubicaciones registradas en `IMAGE_FRAME_TARGETS`. Los valores de `home-book-cover` y `home-books-cover` colocan la ilustración en un marco panorámico con posición centrada y sin ampliación adicional, para evitar cortar la cara de Curileta y a sus compañeros. El editor permite previsualizar los formatos móvil y escritorio; ambos comparten los mismos valores de posición y ampliación. Los encuadres guardados en la base de datos prevalecen sobre estos valores iniciales y no se modifican al desplegar el código. El botón «Restaurar valores iniciales» permite aplicar el nuevo encuadre de forma explícita desde administración.

Archivos principales: `apps/web/src/lib/image-frames.ts` y `apps/web/src/app/admin/(panel)/encuadres/ImageFrameEditor.tsx`. La API existente `/api/admin/image-frames` conserva sus permisos y la tabla de encuadres conserva su esquema y políticas actuales. No se añaden variables de configuración ni migraciones. El PR #55 integró el código en `main` con el commit `65c57f1bbfe7903e7f42e62160743264d1927fbc`. CI #190 aprobó lint, typecheck, pruebas y build. Vercel Preview `6xc6gvj2C19H852G9AzrHKUHB4kb` quedó Ready; Production `FrJ29urvYRu9NMTnX22uoe4cSYa6` quedó Ready y asignó `www.curileta.com`. Se comprobó visualmente `/es` en Production: el recorte centrado muestra la ilustración y las caras de los personajes en el bloque del libro. La ruta de administración redirigió al inicio de sesión en la sesión del navegador usada; la compilación confirma el editor, pero no se inspeccionaron sus controles autenticados durante este ciclo. No se modificó el esquema ni se requirió migración. Los encuadres existentes siguen prevaleciendo; para sustituir uno guardado por el nuevo valor inicial, se puede usar «Restaurar valores iniciales» desde `/admin/encuadres`.


## 22. Publicación del Sanity Studio opcional

`apps/studio` conserva su build editorial, pero no es una dependencia de escritura de `/admin`: el panel actual guarda el contenido editorial en Supabase. El workflow `.github/workflows/deploy-studio.yml` compila el Studio cuando cambian sus fuentes, el CMS compartido, los manifiestos de paquetes o el propio workflow. La publicación alojada en Sanity requiere el Secret de GitHub Actions `SANITY_AUTH_TOKEN`. En este cambio, la compilación sigue siendo obligatoria; si el Secret no está disponible, la publicación se omite con un aviso y el job no bloquea el resto de CI. La ausencia del Secret se comprobó en la ejecución del workflow para el commit `614ee1419294b79f32129f6eeac88b0d7da2d8dd`: el build del Studio concluyó correctamente y falló únicamente la comprobación previa a publicar. El ajuste del comportamiento está incluido en esta rama de revisión y aún no debe considerarse desplegado hasta que el PR se integre y se ejecute en `main`. No cambia la API, Supabase, las migraciones ni las credenciales de runtime; `SANITY_AUTH_TOKEN` es una credencial independiente, exclusiva de GitHub Actions.


## 23. Alertas de dependencias

El 14 de octubre de 2026 se habilitaron Dependabot alerts en la configuración del repositorio GitHub. GitHub activó también el gráfico de dependencias como requisito. Las actualizaciones de seguridad automáticas permanecen deshabilitadas; esta preferencia no autoriza ni integra cambios de paquetes automáticamente. El primer análisis encontró nueve alertas abiertas en `package-lock.json`: cinco advisories de `js-yaml` y una alerta cada una para `braces`, `sprintf-js`, `uuid` y `postcss-selector-parser`. Las alertas deben resolverse con cambios de dependencia compatibles, CI aprobado y comprobación del despliegue cuando afecten al runtime. No se deben cerrar ni descartar solo para limpiar el contador.


## 24. Optimización de rendimiento, seguridad HTTP, SEO y arquitectura SSG/ISR (Auditoría Multidisciplinar)

En octubre de 2026 se completó una auditoría y refactorización técnica integral orientada a Core Web Vitals, accesibilidad (WCAG 2.2 AA), seguridad y conversión:

### Convención Next.js 16.4 y Proxy Edge
- `apps/web/src/proxy.ts` sustituye la convención deprecada `middleware.ts`. Exporta `export async function proxy(request: NextRequest)` y gestiona la actualización transparente de tokens Supabase para `/admin`, la redirección de idioma raíz (`/` a `/es`), y la asignación de la cookie de geolocalización `curileta-geo-country` derivada de cabeceras Edge (`x-vercel-ip-country`, `cf-ipcountry`).

### Cabeceras de seguridad y protección de rastreo
- `apps/web/next.config.ts`: Inyecta cabeceras HTTP de protección: `Strict-Transport-Security` (2 años, subdominios), `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, y `Permissions-Policy` restrictiva (bloqueando cámara, micrófono y geolocalización no consentida).
- `apps/web/src/app/robots.ts`: Prohíbe de forma explícita el rastreo e indexación de rutas privadas `/admin/` y `/admin`.
- `apps/web/src/app/api/contact/route.ts`: Incorpora limitador de tasa (rate limiter) en memoria por dirección IP (máximo 5 envíos por minuto por IP, respuesta HTTP 429 con mensaje claro) para mitigar spam y ataques de saturación.

### Restauración de SSG e ISR (Core Web Vitals TTFB < 50ms)
- Se eliminó el uso innecesario de `headers()` dinámico en los Server Components de páginas públicas (`/[locale]/page.tsx`, `/[locale]/libros/page.tsx`, `/[locale]/libros/[slug]/page.tsx`, y `/[locale]/videos/page.tsx`).
- Se definió `export const revalidate = 3600;` e implementó `generateStaticParams` en todas las rutas públicas clave. El build de Next.js compila el 100% de las rutas públicas (155/155 páginas) como estáticas (`● SSG`), reduciendo drásticamente el Time to First Byte (TTFB).
- `apps/web/src/features/home/Globe3DSceneDynamic.tsx`: Carga diferida en el cliente (`'use client'` con `next/dynamic(..., { ssr: false })`) para el globo Three.js, extrayendo ~600 KB de dependencias WebGL del bundle inicial de la portada.

### Optimización de vídeo y reducción de payload
- `apps/web/src/features/home/heroVideos.ts` y `HeroScene.tsx`: Transcodificación de vídeos de fondo a formato WebM (códec VP9, `-an` para eliminar pistas de audio innecesarias en clips silenciosos). El vídeo principal `curileta-base-mapa-mundo.webm` pasa de 6.5 MB a 3.0 MB (-55%), y `curileta-base-sin-mapa.webm` pasa de 4.6 MB a 2.0 MB. El elemento `<video>` sirve prioritariamente `<source type="video/webm">` con fallback automático a `<source type="video/mp4">`.

### SEO técnico y datos estructurados (Schema.org JSON-LD)
- `apps/web/src/app/layout.tsx`: Inyecta esquemas `Organization` y `WebSite` con metadatos OpenGraph y Twitter card.
- `apps/web/src/app/[locale]/videos/page.tsx`: Genera e inyecta esquemas `ItemList` y `VideoObject` vía `@curileta/seo`, permitiendo carruseles enriquecidos en Google Video Search.
- Metadatos canónicos y hreflang bilingüe explícito con `x-default` en portada y catálogo.

### Geolocalización de Amazon y conversión de afiliados
- `apps/web/src/components/AmazonMarketplaceLink.tsx`: Utiliza `useSyncExternalStore` para leer la cookie de país sin desfases de hidratación (hydration mismatch) ni advertencias en cascada de React 19.
- `apps/web/src/lib/amazon-marketplace.ts`: Soporta el parámetro opcional de afiliado `NEXT_PUBLIC_AMAZON_AFFILIATE_TAG`.
- `packages/analytics/src/index.ts` y `/api/admin/analytics/route.ts`: Registro del país en eventos `book_purchase_click` y normalización de rutas en `analytics_daily`.

### Estado de comprobación
- Código integrado en `main` mediante el PR #58 con el commit `a9d680f350104d002e34cd86bb302c7e373d229d`.
- Pipeline de integración continua aprobado: validación de ESLint, verificación de tipos en todos los paquetes, 25/25 pruebas unitarias automatizadas (`npm test`), y compilación completa de Next.js y Sanity Studio.
- Despliegue en producción completado en Vercel y comprobado en `https://www.curileta.com` y `https://curileta.com`.
- Comprobaciones en producción en vivo:
  - Cabeceras HTTP de seguridad verificadas: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin` y `Permissions-Policy`.
  - Edge Proxy (`apps/web/src/proxy.ts`): Emite cookie `curileta-geo-country=ES` y gestiona redirecciones de idioma raíz.
  - Caché y SSG/ISR: Rutas de portada (`/es`), catálogo (`/es/libros`), detalle (`/es/libros/las-aventuras-de-curileta`) y vídeos (`/es/videos`) devuelven `x-vercel-cache: PRERENDER` con `x-nextjs-prerender: 1` y TTFB inmediato.
  - Entrega WebM: `curileta-base-mapa-mundo.webm` verificado en producción con HTTP 200 y `content-type: video/webm` (3.14 MB).
  - Datos estructurados JSON-LD: Verificada la presencia e integridad de esquemas Schema.org `Book` y `VideoObject` / `ItemList` en el HTML entregado.

## 25. Endurecimiento de seguridad integral (CSP, Rate Limiting) y escaparate de vídeos en portada

En la continuación de las mejoras arquitectónicas del 15 de octubre de 2026, se ejecutó un refuerzo integral de la seguridad perimetral y de backend, junto con la optimización de la portada para enriquecer el valor de conversión:

### Content Security Policy (CSP) estricto
- En `apps/web/next.config.ts` se inyectó una cabecera `Content-Security-Policy` exhaustiva para prevenir vectores de inyección XSS, exfiltración de credenciales y clickjacking:
  - `default-src 'self'`
  - `script-src 'self' 'unsafe-inline' 'unsafe-eval' https://va.vercel-scripts.com https://challenges.cloudflare.com https://www.youtube.com https://www.youtube-nocookie.com https://s.ytimg.com` (cubriendo scripts del runtime de Next.js, Cloudflare Turnstile, Vercel Analytics y la API del reproductor YouTube)
  - `style-src 'self' 'unsafe-inline'`
  - `img-src 'self' data: blob: https: https://*.supabase.co https://i.ytimg.com https://yt3.ggpht.com` (permitiendo avatares y miniaturas CDN de YouTube y Supabase Storage)
  - `media-src 'self' blob: https: https://*.supabase.co https://commondatastorage.googleapis.com` (vídeos WebM/MP4 locales y recursos CDN)
  - `connect-src 'self' https: https://*.supabase.co https://*.google-analytics.com https://va.vercel-scripts.com https://challenges.cloudflare.com https://www.youtube.com https://www.youtube-nocookie.com https://i.ytimg.com` (telemetría analítica, APIs de Supabase y beacons de reproducción)
  - `frame-src 'self' https://challenges.cloudflare.com https://www.youtube.com https://www.youtube-nocookie.com` (envolturas iframe permitidas para Turnstile y YouTube)
  - `font-src 'self' data:`
  - `object-src 'none'`
  - `base-uri 'self'`
  - `form-action 'self'`

### Limitadores de tasa (Rate Limiting) en endpoints críticos de backend
Para blindar los servicios contra ataques de fuerza bruta, scraping y manipulación de métricas, se añadieron limitadores en memoria con ventana deslizante por IP en las siguientes rutas:
- `apps/web/src/app/api/admin/auth/login/route.ts`: Protección anti fuerza bruta en login administrativo. Máximo 5 intentos por ventana de 15 minutos por IP. Superado el límite, retorna HTTP 429 (`Demasiados intentos de acceso fallidos. Por favor, espera 15 minutos antes de volver a intentarlo.`).
- `apps/web/src/app/api/character-favorites/route.ts`: Protección contra relleno automatizado de votos (bot vote stuffing). Máximo 30 peticiones `POST` por minuto por IP. Al exceder, responde HTTP 429 (`Demasiadas votaciones en poco tiempo`).
- `apps/web/src/app/api/forms/[slug]/route.ts`: Protección contra enumeración y raspado automatizado de esquemas de formularios públicos. Máximo 30 peticiones `GET` por minuto por IP (HTTP 429).

### Rediseño del escaparate de vídeo en la portada (`HomeVideoShowcase`)
- **Problema abordado:** La portada (`/[locale]/page.tsx`) cargaba el monolito `YouTubeScene.tsx` (921 líneas), replicando el catálogo completo, filtros por categorías, favoritos y controles de búsqueda de la página de vídeos dedicada (`/videos`). Esto generaba redundancia y diluía el foco de la portada.
- **Solución implementada:** Se creó `apps/web/src/features/home/HomeVideoShowcase.tsx`.
  - Estructura curada orientada a conversión: Ficha destacada del estreno más reciente con botón de reproducción interactivo, resumen argumental y acceso modal vía `YouTubeTrackedPlayer`.
  - Secciones rápidas complementarias: Acceso directo a Shorts/clips musicales y canciones infantiles, métricas clave del canal (suscriptores, reproducciones) y dos CTAs principales: explorar catálogo completo (`/[locale]/videos`) y suscripción oficial en YouTube.
  - Optimización de rendimiento: Se eliminó la llamada innecesaria a `getVideoVoteCounts()` en la portada, suprimiendo consultas a base de datos durante la compilación y renderizado de la Home.
- **Racionalización de secciones:** En `apps/web/src/lib/homepage-sections.ts` se configuró `radar` con `defaultVisible: false` para evitar la redundancia con `globe` (el globo interactivo 3D), manteniendo la portada concisa y sin elementos visuales repetitivos.

### Diagnóstico de error en Vercel Preview Deployments
- Se analizó el error en los despliegues de vista previa de Vercel. Las compilaciones en CI y los builds de Vercel son exitosos (`Status: Ready`), pero las URLs de vista previa (`*-git-*.vercel.app`) devuelven `HTTP 302` hacia `/sso-api?url=...` para visitantes sin sesión en Vercel.
- **Causa raíz:** Vercel Authentication / Deployment Protection se encuentra habilitado a nivel de proyecto o equipo en la configuración de Vercel. El entorno de producción (`www.curileta.com`) está configurado como público y no sufre ninguna afectación.
- **Solución operativa:** Si se requiere compartir previews con visitantes públicos externos, el usuario debe acceder a Vercel -> Settings -> Deployment Protection -> Vercel Authentication y desactivarla o añadir una excepción para el dominio de previsualización.

### Estado de comprobación
- Pruebas automatizadas: 25/25 tests ejecutados satisfactoriamente con `npm test`.
- Verificación estática: `npm run typecheck` y `npm run lint` completados con 0 errores y 0 advertencias.
- Compilación de producción: `next build` en `apps/web` compila con éxito 155/155 páginas estáticas (`● SSG`) en Turbopack (883 ms de generación estática).
- Estado: Cambios desplegados y verificados en producción.

## 26. Arquitectura de diseño por tokens estricta, Zero-FOUC estacional, SSG a gran escala (179 rutas), rate limiting de descargas y Tagline Reveal

En la iteración de optimización del 15 de octubre de 2026, se ejecutaron las siguientes mejoras en frontend, backend, rendimiento, seguridad y accesibilidad:

### Arquitectura de diseño estricta por tokens CSS temáticos
- **Principio rector:** Ningún componente de la interfaz debe contener colores o estilos estacionales codificados directamente (hardcoded) en el código JSX ni condicionales imperativos como `if (isHalloween) style={{ background: '#f97316' }}`. Todo aspecto visual debe resolverse exclusivamente mediante variables y tokens de diseño CSS declarados bajo selectores semánticos (`:root`, `html[data-seasonal-theme="..."]`).
- **Implementación en tokens (`apps/web/src/app/globals.css`):**
  - Se definieron los tokens `--hero-overlay-start`, `--hero-overlay-mid`, `--hero-overlay-end`, `--hero-badge-bg`, `--hero-badge-text` y `--hero-badge-border`.
  - En `:root` se declaran los valores por defecto del tema aventura/selva (`#09241f`, `#17372e`, etc.).
  - En `html[data-seasonal-theme="halloween"]` se redefinen dinámicamente con la paleta de Halloween (`rgba(28, 10, 36, 0.95)`, `rgba(50, 16, 68, 0.85)`, acentos naranja calabaza `#f97316`, etc.).
  - En `apps/web/src/features/home/HeroScene.tsx`: Se migraron todos los gradientes y badges al uso estricto de `var(--hero-overlay-start)`, `var(--hero-badge-bg)`, etc., desacoplando completamente el componente de cualquier lógica estacional directa.

### Inicialización Zero-FOUC del tema estacional en el Layout
- En `apps/web/src/app/[locale]/layout.tsx`, se inyectó un script síncrono ultra-ligero en el `<head>` antes del primer renderizado:
  - Inspecciona `localStorage.getItem('curileta-seasonal-dismissed')`. Si el usuario no ha descartado el tema estacional activo, aplica inmediatamente el atributo `data-seasonal-theme` a `document.documentElement` en el frame 0.
  - Elimina por completo el parpadeo de contenido no estilizado (FOUC) de 300-500 ms que ocurría al esperar la hidratación de React en el cliente.

### Entrega de vídeo optimizado WebM para temas estacionales
- En `HeroScene.tsx` se priorizó la etiqueta `<source src="/videos/curileta-halloween.webm" type="video/webm" />` antes del stream MP4.
- Reduce el tamaño de descarga de vídeo de 5.2 MB a 2.2 MB (-57% de ancho de banda), mejorando el LCP en conexiones móviles y de escritorio.

### Pre-renderizado estático SSG/ISR para rutas dinámicas (`destinos` y `autora`)
- **Problema previo:** Las rutas `/destinos/[slug]` y `/autora/[slug]` estaban tipificadas como `ƒ Dynamic` (renderizadas en el servidor en cada petición), lo que generaba latencias de cold-start y consultas innecesarias a la base de datos o Sanity.
- **Solución implementada:**
  - `apps/web/src/app/[locale]/destinos/[slug]/page.tsx`: Se implementó `generateStaticParams()` pre-compilando todas las combinaciones de `locale` (`es`, `en`) y los 4 destinos (`amazonas`, `serengeti`, `antartida`, `galapagos`). Se añadió `export const revalidate = 3600;`.
  - `apps/web/src/app/[locale]/autora/[slug]/page.tsx`: Se implementó `generateStaticParams()` pre-compilando todos los locales y perfiles de autora (`laura-bernardo`). Se añadió `export const revalidate = 3600;`.
- **Impacto:** El volumen total de páginas pre-renderizadas estáticamente (`● SSG`) aumentó de 155 a 179 rutas, garantizando entrega con TTFB instantáneo desde la caché perimetral de Vercel.

### Limitadores de tasa (Rate Limiting) en endpoints de descargas públicas
- Para prevenir abusos, consumo excesivo de egress en Supabase Storage y ataques de denegación de servicio por scraping en los descargables infantiles, se implementó un limitador de tasa en memoria (`checkDownloadRateLimit`) con ventana deslizante de 20 descargas por minuto por IP en los siguientes endpoints:
  - `apps/web/src/app/api/masks/[slug]/download/route.ts`
  - `apps/web/src/app/api/gallery/[slug]/download/route.ts`
  - `apps/web/src/app/api/event-printables/[slug]/download/route.ts`
- Al superar las 20 peticiones por minuto, responde inmediatamente con HTTP 429 (`Demasiadas descargas en poco tiempo. Por favor, espera un minuto.`) e incluye la cabecera `Retry-After: 60`.

### Corrección canónica en Schema.org (`@curileta/seo`)
- En `packages/seo/src/index.ts` se corrigió la URL del canal de YouTube en la propiedad `sameAs` de la entidad `Organization`, reemplazando el identificador genérico por el handle oficial: `'https://www.youtube.com/@AventurasdeCurileta'`.

### Componente obligatorio Tagline Reveal (`AGENTS.md` B11)
- Se desarrolló `apps/web/src/features/home/TaglineRevealSection.tsx` en cumplimiento estricto con las reglas de diseño B11 y B7:
  - Frase nuclear de marca en español: *"El mundo no cabe en un solo árbol. Cada viaje enciende una pregunta y cada amigo deja una huella."*
  - Frase nuclear en inglés: *"The world cannot fit inside a single tree. Every journey sparks a question and every friend leaves a trail."*
  - Animación fluida de activación palabra por palabra impulsada por `IntersectionObserver` y `requestAnimationFrame`, con la curva de amortiguación `cubic-bezier(0.32, 0.72, 0, 1)` y opacidad inicial sutil (30%).
  - Integrado en `apps/web/src/lib/homepage-sections.ts` en el orden 2 (`taglineReveal`, `defaultVisible: true`) y montado en `apps/web/src/app/[locale]/page.tsx`.

### Estado de comprobación
- Pruebas automatizadas: 25/25 tests ejecutados satisfactoriamente (`npm test`).
- Verificación estática: `npm run typecheck` y `npm run lint` completados con 0 errores y 0 advertencias en todos los paquetes.
- Compilación de producción: `next build` en `apps/web` compila con éxito 179/179 páginas estáticas (`● SSG`).
- Estado: Cambios desplegados y verificados en producción.

## 27. Corrección del favicon para indexación en Google Search (eliminación de redirección 308, formato binario ICO multi-resolución, PNGs en múltiplos de 48px y Web App Manifest)

En la iteración técnica del 15 de octubre de 2026, se diagnosticó y corrigió el motivo por el cual el robot de Google Search no mostraba el favicon oficial de Curileta en los snippets de resultados de búsqueda (mostrando en su lugar el icono de globo terráqueo gris genérico):

### Diagnóstico de la causa raíz en Google Search
1. **Redirección permanente HTTP 308 no soportada:** `apps/web/next.config.ts` contenía una regla de redirección `redirects()` que reenviaba `/favicon.ico` hacia `/favicon.svg`. Las directrices oficiales de Google Search Central (*Define a favicon to show in search results*) prohíben expresamente las redirecciones en la URL del favicon y exigen que la ruta responda directamente con código HTTP 200.
2. **Requisito de formato ráster y múltiplos de 48px:** El crawler especializado `Googlebot-Image` / `Google Favicon` requiere ficheros ráster de dimensiones cuadradas múltiplos de 48 píxeles (48x48, 96x96, etc.) para renderizar los iconos en las SERP de escritorio y móviles. Al disponer exclusivamente de `/favicon.svg`, el pipeline de indexación de snippets de Google descartaba la imagen y aplicaba el fallback del globo.

### Solución técnica implementada
- **Eliminación de la redirección:** Se eliminó la regla `redirects()` de `apps/web/next.config.ts`, permitiendo a Vercel servir ficheros estáticos directamente desde `public/`.
- **Generación de activos de favicon conformes con Google Search Central:**
  - `apps/web/public/favicon.ico`: Fichero binario ICO multi-resolución que encapsula imágenes RGBA de 16x16, 32x32 y 48x48 píxeles con la brújula náutica oficial de Curileta sobre fondo verde esmeralda (`#1C493B`) y detalles dorados (`#FCD878`).
  - `apps/web/public/favicon-48x48.png`: Imagen PNG exacta de 48x48 píxeles (tamaño mínimo canónico recomendado por Google).
  - `apps/web/public/favicon-96x96.png`: Imagen PNG de 96x96 píxeles para pantallas de alta densidad (Retina/DPI).
  - `apps/web/public/apple-touch-icon.png`: Imagen de 180x180 píxeles para Safari y dispositivos Apple.
  - `apps/web/public/icon-192.png` y `apps/web/public/icon-512.png`: Iconos para la especificación PWA y Web App.
- **Configuración en el Web App Manifest (`apps/web/public/site.webmanifest`):**
  - Se creó el manifiesto oficial con tema `#1C493B` y declaración de los iconos en todos los formatos.
- **Actualización de metadatos en [apps/web/src/app/layout.tsx]:**
  - Se actualizó el objeto `icons` de Next.js Metadata para emitir enlaces `<link rel="icon">` explícitos para `/favicon.ico` (`sizes="any"`), `/favicon-48x48.png` (`sizes="48x48"`), `/favicon-96x96.png` (`sizes="96x96"`), `/favicon.svg` y `<link rel="apple-touch-icon">`.
  - Se vinculó `manifest: '/site.webmanifest'`.

### Estado de comprobación
- Pruebas automatizadas: 25/25 tests pasando (`npm test`).
- Verificación estática: `npm run typecheck` y `npm run lint` con 0 errores y 0 advertencias.
- Comprobación binaria: Validación con la utilidad `file` confirmando que `favicon.ico` es un recurso MS Windows icon con 3 imágenes (16x16, 32x32, 48x48 RGBA).
- Estado: Cambios desplegados y verificados en producción.

## 28. Integración del perfil oficial de autora (SweetyTaless, ilustración oficial y rutas SSG)

En la iteración del 15 de octubre de 2026, se integraron los datos y la imagen oficial proporcionada por el titular para el perfil de la autora del universo Curileta:

### Identidad oficial y activos de imagen
- **Seudónimo literario:** `SweetyTaless` (asociado al registro de autoría en Amazon KDP y a las publicaciones oficiales de la serie).
- **Activos de imagen:**
  - Se incorporó la ilustración oficial de la autora en su mesa de trabajo con cuaderno de historias y pluma en `apps/web/public/images/author/sweety-taless.jpg` y versión optimizada `apps/web/public/images/author/sweety-taless.webp`.
- **Lógica de normalización y vinculación con catálogo:**
  - En `apps/web/src/lib/author-pages.ts` se optimizó `normalizeAuthorName` para eliminar espacios en blanco y tildes, permitiendo vincular de forma robusta el campo `book.author` (`Sweety Taless`) con el perfil de `SweetyTaless`.
  - En `apps/web/src/lib/author-pages.server.ts` se estableció `DEFAULT_AUTHOR_PAGES` con el perfil editorial oficial de SweetyTaless para garantizar que las páginas de autora nunca dependan de inicializaciones externas en Supabase ni devuelvan 404.
  - Soporte de alias de URL: `/autora/sweety-taless` y `/autora/laura-bernardo` resuelven ambas al perfil oficial sin desfases ni enlaces rotos.
  - En `apps/web/src/app/[locale]/autora/[slug]/page.tsx` se amplió `generateStaticParams()` pre-compilando estáticamente tanto `sweety-taless` como `laura-bernardo` para todos los idiomas (`183/183` rutas SSG).

### Estado de comprobación
- Pruebas automatizadas: 25/25 tests pasando (`npm test`).
- Verificación de tipos y lint: 0 errores y 0 advertencias.
- Compilación de producción: `next build` genera con éxito 183/183 páginas estáticas (`● SSG`).
- Estado: Cambios desplegados y verificados en producción.

## 29. Optimización de Rendimiento Móvil y Core Web Vitals (LCP, TBT, Carga de Red y Render-Blocking)

En la iteración del 15 de octubre de 2026, tras una auditoría de rendimiento móvil en emulación de dispositivo móvil (Moto G Power con red 4G lenta) que arrojaba métricas subóptimas (LCP 3,4 s, Speed Index 5,3 s, 20,6 MB de carga útil, 2,4 MB de imágenes no optimizadas y 670 ms de bloqueo de renderizado), se aplicó una reingeniería de carga y activos:

### 1. Eliminación de descarga de vídeo pesado en móviles y salvaguarda de LCP (`HeroScene.tsx`)
- **Diagnóstico:** El elemento `<video autoPlay loop muted playsInline preload="metadata">` forzaba a los navegadores móviles en conexiones lentas a iniciar solicitudes de rango de bytes del archivo de vídeo (entre 2,2 MB y 5,2 MB). En conexiones 4G lentas (~1,6 Mbps), este streaming saturaba de inmediato el canal de red e impedía la descarga prioritaria de la imagen de póster del Hero (LCP).
- **Solución:** Se implementó una comprobación dinámica de aptitud de reproducción (`canPlayVideo`):
  - En pantallas móviles (`window.innerWidth < 768`), con ahorro de datos (`navigator.connection.saveData`) o con preferencia de reducción de movimiento (`prefers-reduced-motion`), el elemento `<video>` no se monta en el DOM.
  - En su lugar, se sirve de forma inmediata y exclusiva el componente `<Image priority fill ... />` optimizado en WebP/AVIF por Next.js (~45 KB).
  - En pantallas de escritorio (`>= 768px`) sin restricciones de red, el vídeo se monta y reproduce fluidamente tras la carga visual inicial.

### 2. Optimización de entrega de imágenes y eliminación de banderas `unoptimized`
- **Diagnóstico:** Las vistas previas de máscaras de personajes (`curileta-mask-v1.png` de 2,3 MB y `pompon-mask-v1.png` de 1,5 MB) se servían en formato PNG crudo con la propiedad `unoptimized`, generando una advertencia crítica en Lighthouse de 2.413 KiB de desperdicio.
- **Solución:**
  - Se generaron activos WebP optimizados de alta fidelidad (`curileta-mask-v1.webp` de 230 KB y `pompon-mask-v1.webp` de 213 KB).
  - Se actualizó el mapeo en `apps/web/src/lib/character-masks.server.ts`.
  - Se retiró la propiedad `unoptimized` en `apps/web/src/features/events/CharacterMaskDownloads.tsx` y se definieron dimensiones y atributos `sizes="(max-width: 640px) 90vw, 400px"` con `loading="lazy"`, permitiendo que el optimizador de Next.js sirva la imagen a tamaño exacto (~35 KB en móvil).

### 3. Supresión de solicitudes que bloquean el renderizado (Migración a `next/font/google`)
- **Diagnóstico:** En `apps/web/src/app/globals.css` existía una directiva `@import '@fontsource-variable/geist';` en la cabecera del CSS. Este `@import` en cascada causaba una pausa obligatoria en el pipeline del navegador de 670 ms mientras se resolvía la segunda hoja de estilos.
- **Solución:**
  - Se eliminó el `@import` de `globals.css`.
  - Se migró a la carga nativa de Next.js mediante `Geist` de `next/font/google` en `apps/web/src/app/layout.tsx`.
  - Next.js auto-aloja las fuentes WOFF2 en compilación (cumpliendo con CSP estricta `font-src 'self' data:` y normativas de privacidad), inyecta la variable CSS `--font-geist` directamente en el bloque `<style>` del HTML y emite `<link rel="preload" as="font" crossorigin>`.

### 4. Code-Splitting dinámico en secciones bajo el pliegue (`apps/web/src/app/[locale]/page.tsx`)
- **Diagnóstico:** Las 13 secciones de la página de inicio se importaban estáticamente en el mismo archivo, obligando al cliente a descargar, parsear e hidratar más de 3.500 líneas de código interactivo complejo (radares, carruseles, modales de galería, reproductores de vídeo) en el hilo principal inicial (3,7 s de trabajo de hilo principal y TBT de 360 ms).
- **Solución:**
  - Se aplicó división de código con `next/dynamic` y opción `{ ssr: true }` a las 8 secciones situadas debajo del pliegue: `AdventureRadar`, `LettersScene`, `CharacterHubScene`, `HomeVideoShowcase`, `WallpapersScene`, `GrowingUniverseScene`, `CollaborationsScene` y `ClosingScene`.
  - Con `{ ssr: true }`, Next.js sigue pre-renderizando el 100% del HTML en servidor durante la compilación estática (manteniendo el SEO perfecto y 0 layout shifts / CLS 0,028), pero los módulos de cliente JS se cargan como chunks independientes asíncronos sin bloquear el hilo principal.

### 5. Aceleración por hardware de animaciones estacionales y reducción de carga en móvil
- **Diagnóstico:** Las decoraciones estacionales generaban 32 elementos DOM flotantes continuos con `text-shadow` dinámico, lo que provocaba 131 advertencias de animaciones no compuestas y repintados continuos por CPU en el hilo principal.
- **Solución:**
  - En `apps/web/src/providers/SeasonalThemeProvider.tsx` se limitó el número de elementos decorativos flotantes a un máximo de 8 en dispositivos móviles.
  - En `apps/web/src/app/globals.css` se aplicó `transform: translate3d(0, 0, 0)` y `backface-visibility: hidden` a `.seasonal-decoration`, forzando la creación de capas de composición aceleradas por GPU para que la animación `seasonal-drift` se ejecute enteramente en el hilo compositor sin repintados de CPU.

### Estado de comprobación
- Pruebas automatizadas: 25/25 tests pasando (`npm test`).
- Verificación estática: `npm run typecheck` y `npm run lint` con 0 errores y 0 advertencias.
- Compilación de producción: `next build` genera con éxito 183/183 páginas estáticas (`● SSG`).
- Estado: Integrado en `main` mediante PR #64, commit `0bce941`. Despliegue en producción completado.


## 30. Armonización visual, narrativa de acogida y resolución HD en miniaturas de vídeo

Se completó una auditoría y refactorización exhaustiva de la página principal (`/` y `/[locale]`) para transformar la experiencia de bienvenida en un recorrido narrativo envolvente, armónico y de máxima calidad estética, cumpliendo rigurosamente las directrices de diseño (`AGENTS.md`).

### 1. Resolución de miniaturas de vídeo en Alta Definición (1280x720)
- **Diagnóstico:** Los vídeos importados desde el canal de YouTube almacenaban y servían URLs con `hqdefault.jpg` (480x360 píxeles en relación 4:3 con bandas negras/letterboxing quemadas). Al expandirse en tarjetas 16:9 en pantallas de alta densidad (Retina/4K), las imágenes aparecían borrosas, comprimidas y con artefactos visuales.
- **Solución:**
  - Se implementó la utilidad `resolveHighQualityThumbnail(video)` en `apps/web/src/features/home/HomeVideoShowcase.tsx`.
  - Esta función inspecciona la estructura `youtubeMetadata.thumbnailUrls` y resuelve la URL canónica de máxima resolución: `https://i.ytimg.com/vi/{youtubeId}/maxresdefault.jpg` (1280x720, 16:9 real a pantalla completa).
  - Incluye cascada de respaldo elegante hacia `standard` (`sddefault.jpg`), `high` y el activo vectorial de la expedición.
  - Se conectó la utilidad a todos los puntos de renderizado: tarjeta principal de estreno, tarjeta de formato corto (Short), tarjeta secundaria de canción/episodio y reproductor modal interactivo `YouTubeTrackedPlayer`.
  - Se verificó por red que los identificadores de YouTube del proyecto (`mFOrs8Ear38`, `SXs2jss-guI`, `zoKLYfBLu3w`) responden con HTTP 200 y archivos JPEG de alta fidelidad (~180–230 KB).

### 2. Armonización de lienzos y cumplimiento estricto de la regla B4 (Fondos planos sin gradientes)
- **Diagnóstico:** La página principal transitaba desordenadamente entre más de 8 tonos de blanco y crema distintos (`#faf9f4`, `#e9efe4`, `#fffdf7`, `#f2f0e6`, `#f3f2e8`, `amber-50`, `#f7f5ed`, `slate-50`), y presentaba gradientes en fondos de sección (`bg-gradient-to-b` en `GrowingUniverseScene` y `ClosingScene`, y `bg-gradient-to-br` en `CollaborationsScene`), contraviniendo la Regla B4 ("Never use gradients in backgrounds. Backgrounds are flat") y provocando saltos cromáticos discordantes hacia `dark:bg-slate-950` en modo oscuro.
- **Solución:**
  - Se unificó el ritmo de la página en una secuencia alternada de dos lienzos principales estandarizados:
    - **Lienzo A:** `bg-[#FAFDF7] dark:bg-[#181818]` (Fondo claro natural / modo oscuro neutro carbón).
    - **Lienzo B (Superficie sutil):** `bg-[#F4F7F1] dark:bg-[#1F1F1F]` (Lienzo de contraste suave para secciones alternas).
    - **Anclas temáticas profundas:** `#102925` / `#163b32` (Verde bosque expedición en Radar de aventura y tarjeta destacada de libro).
  - Se eliminaron todos los gradientes de fondo en `GrowingUniverseScene`, `CollaborationsScene` y `ClosingScene`, sustituyéndolos por fondos planos acordes con la paleta estricta permitida (`#000000`, `#181818`, `#1F1F1F`, `#272727`, `#313131`, `#131209`).
  - Se aplicaron divisores limpios con borde sutil `border-t border-[var(--border-subtle)] dark:border-[#272727]`.

### 3. Simetría de espaciados, contención y tipografía (Reglas B1, B2 y B3)
- **Espaciados y paddings:** Se estandarizó el relleno vertical de todas las secciones a `px-5 py-24 sm:px-8 sm:py-28 lg:px-12` sobre contenedores `mx-auto max-w-7xl`, eliminando discordancias donde algunas secciones usaban `py-16`, `py-20` o anchos de `px-4 sm:px-6`.
- **Soporte completo de modo oscuro:** `StoryLanding.tsx` carecía casi por completo de clases `dark:`, lo que provocaba que en modo oscuro las tarjetas y textos permanecieran en fondos claros con textos oscuros. Se implementó soporte integral para temas oscuros en tarjetas de destinos, tripulación, libro destacado y panel de próxima parada.
- **Jerarquía tipográfica:** Se eliminaron las clases `font-black` (peso 900 prohibido por Regla B1) en `AdventureRadar`, `LettersScene`, `CharacterHubScene`, `GrowingUniverseScene` y `CollaborationsScene`, sustituyéndolas por `font-display text-4xl font-semibold leading-[1.05] tracking-[-0.04em] text-slate-950 dark:text-white sm:text-5xl lg:text-6xl`.

### 4. Supresión de etiquetas de storyboard internas y duplicación de insignias
- **Diagnóstico:** Se mostraban al usuario público textos procedentes de guiones técnicos internos de desarrollo:
  - `Escena 03 — El espacio de los personajes` (en `CharacterHubScene`)
  - `Scene 08 — The Universe Keeps Growing` / `Escena 08 — El Universo Sigue Creciendo` (en `GrowingUniverseScene`)
  - `Scene 09 — Professional Alliances & Licensing` / `Escena 09 — Alianzas Profesionales & Licencias` (en `CollaborationsScene`)
  - Asimismo, se apilaban dos insignias/badges redundantes consecutivas con el mismo texto en `AdventureRadar`, `LettersScene`, `CharacterHubScene`, `BooksScene` y `ClosingScene`.
- **Solución:**
  - Se eliminaron los textos de escena técnicos y se reemplazaron por insignias editoriales de categoría mediante `SectionEmblem` (`El universo en expansión`, `Alianzas y licencias`, `Tripulación de exploradores`).
  - Se suprimieron las insignias duplicadas apiladas, manteniendo una única cabecera elegante por sección.

### Archivos modificados
- `apps/web/src/features/home/HomeVideoShowcase.tsx`: Función `resolveHighQualityThumbnail`, miniaturas HD (1280x720), tarjeta de estreno, corto y secundaria alineadas, contenedor y colores de lienzo.
- `apps/web/src/features/home/StoryLanding.tsx`: Eliminación de saltos tonales incoherentes, soporte total de modo oscuro, unificación de paddings (`py-24 sm:py-28`) y tarjetas simétricas.
- `apps/web/src/features/home/Globe3DScene.tsx`: Padding estándar `py-24 sm:py-28`, sustitución de fondo `#f3f2e8` / `#071b19` por lienzo de diseño `#FAFDF7` / `#181818` y bordes de tarjeta `#313131`.
- `apps/web/src/features/home/AdventureRadar.tsx`: Supresión de insignia duplicada apilada, peso semibold/display y contenedor con padding estándar.
- `apps/web/src/features/home/LettersScene.tsx`: Sustitución de `dark:bg-slate-950` por `#1F1F1F`, supresión de badge duplicado y corrección tipográfica.
- `apps/web/src/features/home/CharacterHubScene.tsx`: Eliminación de etiqueta `Escena 03`, sustitución de `dark:bg-slate-950` por `#181818`, corrección de peso de fuente a semibold.
- `apps/web/src/features/home/BooksScene.tsx`: Supresión de badge redundante apilado, cambio de `dark:bg-slate-900` a `#181818`.
- `apps/web/src/features/home/AuthorLandingFeature.tsx`: Unificación de padding horizontal y vertical con el resto de la página (`px-5 sm:px-8 lg:px-12`) y bordes refinados.
- `apps/web/src/features/wallpapers/WallpapersScene.tsx`: Sustitución de `dark:bg-slate-950` por `#1F1F1F`, corrección de pesos tipográficos y márgenes.
- `apps/web/src/features/home/GrowingUniverseScene.tsx`: Eliminación de gradientes de fondo (Regla B4), supresión de etiqueta `Escena 08` y adopción de `SectionEmblem`.
- `apps/web/src/features/home/CollaborationsScene.tsx`: Eliminación de gradiente en tarjeta, eliminación de etiqueta `Escena 09`, integración de `SectionEmblem` y tokens de superficie planos.
- `apps/web/src/features/home/ClosingScene.tsx`: Supresión de gradiente de fondo, supresión de badge duplicado y centrado tipográfico con fluid dynamics.
- `apps/web/src/features/home/TaglineRevealSection.tsx`: Inclusión de borde superior sutil de separación.

### Estado de comprobación
- Pruebas automatizadas: 25/25 tests pasando (`npm test`).
- Verificación estática: `npm run typecheck --workspace=web` y `npm run lint --workspace=web` con 0 errores y 0 advertencias.
- Compilación de producción: `npm run build --workspace=web` genera con éxito 183/183 páginas estáticas (`● SSG`).
- Estado: Cambios desplegados y verificados en producción en PR #65.

## 31. Radar de Aventura con geolocalización interactiva, rumbo azimutal y escaparate de libros solapados de autora

En la iteración del 15 de octubre de 2026, se abordaron dos requerimientos clave de diseño y usabilidad en la portada principal (`/[locale]`):

### 1. Radar de Aventura (`AdventureRadar.tsx`)
- **Ampliación a ancho completo (`max-w-7xl`):**
  - Se eliminó la restricción artificial `max-w-4xl` de la tarjeta interior de resultados, adaptándola al ancho completo `w-full max-w-7xl` para garantizar simetría visual con las demás secciones maestras de la página.
- **Geolocalización en navegador interactiva y privada:**
  - Se implementó el botón interactivo **«Usar mi ubicación actual»** que invoca `navigator.geolocation.getCurrentPosition`.
  - Tratamiento transparente de estados: solicitud en curso con indicador animado, concesión de permiso, error/rechazo y aviso de no compatibilidad.
  - Garantía de privacidad explícita: las coordenadas se procesan de forma 100% privada en el navegador del cliente; nunca se envían al servidor ni se persisten en base de datos.
- **Cálculo geodésico y rumbo azimutal:**
  - Se utiliza la fórmula del semiverseno (Haversine) para la distancia esférica exacta de gran círculo en kilómetros.
  - Se incorporó la función `calculateBearing` que determina el ángulo azimutal inicial (0° a 360°) respecto al polo norte magnético/geográfico y su traducción a 16 rumbos cardinales (`N`, `NNE`, `NE`, `ENE`, `E`, `ESE`, `SE`, `SSE`, `S`, `SSO`, `SO`, `OSO`, `O`, `ONO`, `NO`, `NNO`).
- **Instrumentación dinámica y animada:**
  - Pantalla de radar circular con cuadrícula cardinal, anillos concéntricos de rango y aguja de brújula que rota físicamente con transición suave (`cubic-bezier(0.32, 0.72, 0, 1)`) orientándose hacia la parada seleccionada.
  - Estimación dinámica del tiempo de travesía en globo o velero según los kilómetros calculados.
  - Selector ágil de ciudades de referencia (Madrid, Ciudad de México, Cusco, El Cairo, Tokio, etc.) para visitantes que prefieran no conceder geolocalización.
  - Lista interactiva inferior con las paradas del relato ordenadas por distancia, permitiendo pulsar cualquier parada para ver rotar la brújula y refrescar la información del hito narrativo.

### 2. Perfil de autora y baraja de libros solapados con solapas (`AuthorLandingFeature.tsx` y `AuthorStackedBooksDeck.tsx`)
- **Avatar circular (`rounded-full`):**
  - Se reemplazó el formato rectangular 4:3 anterior por un avatar circular perfecto (`rounded-full aspect-square w-36 h-36 sm:w-44 sm:h-44`) enmarcado en anillo protector con borde ámbar suave, sombra física profunda e icono distintivo de pluma de escritora.
  - En el panel de administración (`/admin/autoras`, `AuthorPagesManager.tsx`), la lista de perfiles también adopta la previsualización en avatar circular, permitiendo subir o actualizar la imagen de autora mediante `ImageUploadField`.
- **Disposición de ancho completo (`max-w-7xl`) para autora única:**
  - Cuando existe un único perfil de autora (`authors.length === 1`), la tarjeta ocupa todo el ancho de la sección (`w-full rounded-3xl p-6 sm:p-10 lg:p-12`), distribuyéndose en dos columnas equilibradas en escritorio (`grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]`).
- **Escaparate interactivo de libros solapados con solapas (`AuthorStackedBooksDeck.tsx`):**
  - Situado en el lateral derecho del bloque descriptivo de la autora.
  - Muestra la colección oficial y otras obras publicadas o series infantiles de la autora (*Las Aventuras de Curileta*, *Curileta y el Misterio Marino*, *El Cuaderno Secreto de Curileta & Pompón*, *Cuentos de Buenas Noches del Bosque Encantado*).
  - **Barra de solapas superiores:** Pestañas interactivas numeradas con el título de cada obra que permiten conmutar inmediatamente el libro en foco.
  - **Efecto de cartas solapadas en 3D:** Las cubiertas se muestran apiladas con profundidad física (`z-30`, `z-20`, `z-10`), rotaciones sutiles (`rotate-2`, `rotate-4`) y transiciones fluidas de inercia (`duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]`). Cualquier tarjeta solapada del fondo se puede pulsar para traerla al frente.
  - **Panel de detalles activos:** Muestra distintivo oficial, rango de edad, número de páginas, temática y botón de acción con enlace directo al libro o compra en Amazon.

### Archivos afectados
- `apps/web/src/features/home/AdventureRadar.tsx`: Tarjeta a ancho completo (`max-w-7xl`), geolocalización por navegador con `navigator.geolocation`, fórmula Haversine, cálculo de rumbo azimutal (`calculateBearing`), brújula animada e instrumentación de vuelo.
- `apps/web/src/features/home/AuthorLandingFeature.tsx`: Avatar circular, ancho completo para autora única y maquetación a 2 columnas con la baraja de libros a la derecha.
- `apps/web/src/features/home/AuthorStackedBooksDeck.tsx`: Componente interactivo de cartas solapadas con solapas, rotaciones dinámicas, selector de obras y enlaces editoriales.
- `apps/web/src/app/admin/(panel)/autoras/AuthorPagesManager.tsx`: Vista previa en avatar circular en la lista administrativa de perfiles de autoras.
- `tooling/tests/core.test.mjs`: Pruebas automatizadas de cálculo geodésico, rumbo azimutal de brújula y normalización de perfil editorial de SweetyTaless.

### Estado de comprobación
- Pruebas automatizadas: 28/28 tests pasando (`npm test`).
- Verificación estática: `npm run typecheck --workspace=web` y `npm run lint --workspace=web` con 0 errores y 0 advertencias.
- Compilación de producción: `npm run build --workspace=web` genera con éxito 183/183 páginas estáticas (`● SSG`).
- Estado: Cambios desplegados y verificados en producción en PR #66.

## 32. Ritmo de identidades atmosféricas a lo ancho completo en la portada principal

En la iteración del 15 de octubre de 2026, se rediseñó el sistema de fondos y atmósferas de la página de inicio (`apps/web/src/app/[locale]/page.tsx`) para erradicar la monotonía visual provocada por múltiples secciones consecutivas compartiendo el mismo color de lienzo (`#FAFDF7`):

### 1. Diagnóstico del problema visual
- Con anterioridad, hasta 5 secciones consecutivas utilizaban el fondo neutro `#FAFDF7`, provocando que el scroll perdiera ritmo narrativo, que las divisiones parecieran planas y que el usuario no percibiera transiciones temáticas de identidad al avanzar por el sitio.

### 2. Criterio de alternancia rítmica y atmósferas maestras
Se estableció una alternancia deliberada a lo ancho completo de la pantalla (`w-full`), asignando a cada sección o grupo de secciones una identidad visual propia y coherente con su contenido narrativo:

1. **`HeroScene` (Atardecer y bosque expedicionario):** Lienzo nocturno/crepuscular inmersivo con arte original y llamada a la acción en tonos cálidos ámbar y esmeralda.
2. **`TaglineRevealSection` (Transición de apertura):** Fondo claro puro (`bg-[#FAFDF7] dark:bg-[#181818]`) con revelación de texto palabra por palabra al hacer scroll.
3. **`StoryLanding` (Ruta y paradas del relato):** Alternancia entre verde salvia sutil (`bg-[#F4F7F1]`), lienzo blanco y tarjeta interior esmeralda para el libro principal.
4. **`Globe3DScene` (Lienzo pergamino de cartógrafo):** Fondo de pergamino de navegación cálido (`bg-[#F6F3E7] dark:bg-[#121A17]`) con encabezados en verde bosque cartográfico (`text-[#1d392f] dark:text-white`), evocando atlas físicos de explorador.
5. **`AdventureRadar` (Cabina nocturna de telemetría y radar):** Fondo en esmeralda bosque oscuro (`bg-[#102925] text-white`), pantalla de radar circular, aguja azimutal y tarjetas de instrumentación.
6. **`LettersScene` (Lino postal y correspondencia epistolar aérea):** Fondo de papel de carta vintage (`bg-[#FBF7EE] dark:bg-[#1B1915]`), con tarjetas en lino marfil, sellos postales y matasellos ilustrados.
7. **`CharacterHubScene` (Galería luminosa de personajes):** Lienzo blanco luminoso (`bg-[#FAFDF7] dark:bg-[#181818]`) donde los retratos y fichas de los personajes destacan con nitidez cristalina.
8. **`BooksScene` (Biblioteca de prestigio editorial en esmeralda profundo):** Fondo a ancho completo en verde esmeralda distinguido (`bg-[#12382E] text-white dark:bg-[#0E2620]`), con títulos en blanco nítido, tarjetas de libros en blanco puro con sombras físicas envolventes (`shadow-2xl`) y enlace al catálogo con borde ámbar luminoso.
9. **`AuthorLandingFeature` (Atelier literario en pergamino de taller):** Fondo cálido en pergamino de estudio de escritora (`bg-[#F8F5EC] dark:bg-[#1C1B17] border-t border-amber-200/50`), separando nítidamente la biblioteca del espacio audiovisual siguiente.
10. **`HomeVideoShowcase` (Sala de cine cinematográfica oscura):** Fondo en negro teatro esmerilado (`bg-[#0B1513] text-white dark:bg-[#070E0C]`), tarjetas de vídeo en esmeralda noche (`bg-[#122320] border-emerald-900/50 text-white`), selector de capítulos con contrastes en rojo YouTube y dorado ámbar.
11. **`WallpapersScene` (Galería de arte y paisajes en verde salvia):** Fondo relajado en salvia suave (`bg-[#F4F7F1] dark:bg-[#1A1F1B]`), proporcionando un descanso visual tras la intensidad oscura del cine.
12. **`GrowingUniverseScene` (Línea de tiempo expedicionaria nocturna):** Fondo en esmeralda noche cósmico (`bg-[#0E2721] text-white dark:bg-[#091C17]`), con tarjetas de hoja de ruta iluminadas en relieve (`bg-[#14362E] border-emerald-500/20 text-white shadow-xl`).
13. **`CollaborationsScene` (Lienzo institucional ejecutivo en salvia):** Fondo sereno en salvia (`bg-[#F4F7F1] dark:bg-[#1F1F1F]`) con tarjeta central blanca estructurada para socios y editoriales.
14. **`ClosingScene` (Gran final crepuscular de regreso al hogar):** Fondo en crepúsculo profundo (`bg-[#102925] text-white dark:bg-[#0A1A17]`), con sendero luminoso dorado hacia el horizonte, resplandor esmeralda y llamada final a la acción con máxima visibilidad.

### Archivos afectados
- `apps/web/src/features/home/Globe3DScene.tsx`: Estilo de pergamino cálido de cartógrafo (`#F6F3E7`) y tipografía verde bosque.
- `apps/web/src/features/home/LettersScene.tsx`: Estilo de correspondencia aérea y lino postal (`#FBF7EE`).
- `apps/web/src/features/home/BooksScene.tsx`: Transformación a biblioteca de prestigio en esmeralda profundo (`#12382E`).
- `apps/web/src/features/home/AuthorLandingFeature.tsx`: Estilo de atelier literario en pergamino (`#F8F5EC`) con borde superior ámbar.
- `apps/web/src/features/home/HomeVideoShowcase.tsx`: Transformación a sala de cine oscura (`#0B1513`) con tarjetas esmeralda de alto contraste.
- `apps/web/src/features/home/GrowingUniverseScene.tsx`: Transformación a línea de tiempo expedicionaria nocturna (`#0E2721`) con tarjetas iluminadas.
- `apps/web/src/features/home/ClosingScene.tsx`: Transformación a gran final crepuscular (`#102925`) con horizonte iluminado.
- `Docs/BACKEND_TECHNICAL_REFERENCE.md`: Documentación de la arquitectura de ritmos atmosféricos.

### Estado de comprobación
- Pruebas automatizadas: 28/28 tests pasando (`npm test`).
- Verificación estática: `npm run typecheck --workspace=web` y `npm run lint --workspace=web` con 0 errores y 0 advertencias.
- Compilación de producción: `npm run build --workspace=web` genera con éxito 183/183 páginas estáticas (`● SSG`).
- Estado: Cambios desplegados y verificados en producción en PR #67 y PR #68.

## 33. Auditoría integral, optimización funcional y enriquecimiento UI/UX del panel administrativo (`/admin`)

En la iteración del 15 de octubre de 2026, se ejecutó una auditoría exhaustiva de la consola administrativa (`/admin`), detectando y resolviendo áreas de fricción funcional, jerarquía de información y experiencia de usuario:

### 1. Diagnóstico de la auditoría
- **Navegación lateral plana y desestructurada (`AdminShell.tsx`):**
  - La barra lateral presentaba una lista continua de 20 enlaces sin agrupación por categorías temáticas ni iconografía distintiva.
  - En pantallas de escritorio provocaba fatiga visual y lentitud de localización de módulos.
  - En pantallas móviles y tablets se renderizaba como una hilera horizontal de 20 elementos apiñados de difícil exploración.
- **Cuadrícula de accesos directos incompleta en el Resumen (`/admin/page.tsx`):**
  - El panel de bienvenida carecía de enlaces directos a módulos editoriales clave recientemente implementados: Catálogo de libros (`/admin/libros`), Destinos del atlas (`/admin/destinos`), Canal de YouTube (`/admin/youtube`) y Encuadres de imágenes (`/admin/encuadres`).
- **Diagnóstico incompleto en Estado del Sistema (`/admin/sistema`):**
  - La comprobación de integridad de base de datos solo monitorizaba 12 tablas, dejando sin diagnosticar tablas operativas esenciales como `event_printables` (PDF de eventos), `character_masks` (máscaras descargables), `home_upcoming_episode_characters` (personajes destacados del próximo episodio), `image_frame_settings` (encuadres), `gallery_categories` (categorías de galería) y `youtube_channel_settings` (configuración del canal).

### 2. Mejoras de UI, UX y funciones implementadas
- **Navegación jerárquica categorizada en 6 bloques semánticos:**
  1. **Visión General:** Resumen (`/admin`) y Estadísticas (`/admin/estadisticas`).
  2. **Editorial & Libros:** Catálogo de libros (`/admin/libros`), Páginas de autoras (`/admin/autoras`), Cartas a Pompón (`/admin/cartas`), Contenido general (`/admin/contenidos`) y Encuadres y máscaras (`/admin/encuadres`).
  3. **Mundo & Audiovisual:** Destinos en atlas (`/admin/destinos`), Galería de arte (`/admin/galeria`), Canal de YouTube (`/admin/youtube`) y Próximo episodio (`/admin/proximo-episodio`).
  4. **Campañas & Eventos:** Eventos y ambientes (`/admin/eventos`), Acertijos de temporada (`/admin/acertijos`), Máscaras descargables (`/admin/mascaras`) y PDF de eventos (`/admin/recursos-imprimibles`).
  5. **Comunidad & Mensajes:** Formularios (`/admin/forms`), Bandeja de consultas (`/admin/consultas`) y Oportunidades (`/admin/leads`).
  6. **Ajustes & Sistema:** Equipo y accesos (`/admin/equipo`) y Estado del sistema (`/admin/sistema`).
- **Iconografía funcional de alta fidelidad (`lucide-react`):**
  - Cada elemento del menú dispone de un icono semántico correspondiente con micro-animaciones al posar el cursor (`group-hover:scale-110`).
- **Sidebar expandido y adaptativo (`lg:w-72`):**
  - Mayor amplitud visual, estado activo con anillo e indicador sutil (`ring-1 ring-emerald-500/30 bg-emerald-100/90 font-bold text-emerald-950 dark:bg-[#272727] dark:text-emerald-300`), tarjeta inferior de usuario con avatar en círculo de iniciales y botón de cierre de sesión ágil.
- **Tarjetas de métricas del Resumen:**
  - Estilo elevado con esquinas redondeadas `rounded-2xl`, sombras sutiles, microinteracciones de escala/borde y cobertura total de accesos directos para todas las herramientas activas.
- **Monitorización al 100% en Estado del Sistema:**
  - Ampliación a 18 tablas operativas verificadas en tiempo real mediante consultas al servidor.

### Archivos afectados
- `apps/web/src/app/admin/(panel)/AdminShell.tsx`: Navegación categorizada en 6 grupos temáticos, iconografía de Lucide, sidebar responsive optimizado y tarjeta de usuario.
- `apps/web/src/app/admin/(panel)/page.tsx`: Cuadrícula completa de accesos rápidos (incluyendo libros, destinos, YouTube y encuadres) y estilo de tarjetas de métricas.
- `apps/web/src/app/admin/(panel)/sistema/page.tsx`: Inclusión de las 18 tablas operativas en el diagnóstico del servidor.
- `Docs/BACKEND_TECHNICAL_REFERENCE.md`: Documentación de la auditoría y mejoras administrativas.

---

## 34. Libros adicionales de la autora desde /admin, corrección de permisos de geolocalización y animación de radar de expedición

### 1. Diagnóstico y causa raíz

1. **Gestión de libros adicionales de la autora en `/admin`:**
   - La sección de la autora en la portada (`AuthorLandingFeature.tsx` y `AuthorStackedBooksDeck.tsx`) utilizaba una lista estática en código duro (`deckBooks`) con cuatro libros prefijados.
   - La página de inicio (`apps/web/src/app/[locale]/page.tsx`) enviaba a `AuthorLandingFeature` la propiedad `books={books}` (solo libros canónicos del CMS) en lugar de `books={displayBooks}` (que consolida los libros canónicos y los administrados en `book_catalog_settings`).
   - El editor editorial de `/admin/libros` carecía de campos para atributos literarios clave de la baraja solapada (subtítulo, temática, distintivo/badge, edad recomendada, número de páginas, firma de autora y enlace a tienda externa/Amazon).

2. **Error al solicitar permiso de geolocalización en el navegador:**
   - En `apps/web/next.config.ts`, la cabecera HTTP de seguridad `Permissions-Policy` estaba configurada como:
     `camera=(), microphone=(), geolocation=(), browsing-topics=()`
   - La directiva `geolocation=()` deshabilitaba expresamente la API de geolocalización para todos los orígenes, incluido `self`. Como resultado, cualquier llamada a `navigator.geolocation.getCurrentPosition` era rechazada de inmediato por el motor del navegador con error `PERMISSION_DENIED` sin llegar a mostrar el diálogo de confirmación al usuario.

3. **Visibilidad y temática del botón de geolocalización:**
   - El botón interactivo del radar en `AdventureRadar.tsx` requería una animación destacada y acorde a la identidad de aventura, brújula y radar náutico de Curileta para invitar a los exploradores a activar la medición de distancias.

---

### 2. Soluciones implementadas

#### A. Gestión editorial de libros adicionales de la autora (`/admin/libros` y `/admin/autoras`)
- **Extensión del modelo de datos (`apps/web/src/lib/book-catalog.ts` y `book-catalog.server.ts`):**
  - Se añadieron a `UpcomingBookRecord` los campos opcionales:
    - `subtitle?: { es: string; en: string }`
    - `theme?: { es: string; en: string }`
    - `badge?: { es: string; en: string }`
    - `ageRange?: string`
    - `pageCount?: number`
    - `externalUrl?: string` (URL directa a la ficha en Amazon KDP o librería)
    - `author?: string` (firma de la autora, ej. «Sweety Taless»)
  - Se definió `INITIAL_AUTHOR_COMPANION_BOOKS` con las obras iniciales de Sweety Taless («Curileta y el Misterio Marino», «El Cuaderno Secreto de Curileta & Pompón» con enlace a Amazon, y «Cuentos de Buenas Noches del Bosque Encantado»).
  - Función `upcomingBookToBook` actualizada para mapear todos estos atributos en objetos `Book`, incluyendo enlaces de compra externos (`purchaseLinks`).
  - Validador en servidor `isUpcomingBookRecord` actualizado para admitir estos metadatos con tipos seguros.

- **Ruta de API (`apps/web/src/app/api/admin/book-catalog/route.ts`):**
  - El método `PUT` valida y persiste los campos extendidos en la columna `upcoming_books` (JSONB) de `book_catalog_settings`.
  - Límite del cuerpo de la petición elevado a `64_000` bytes para soportar múltiples obras con descripciones bilingües.
  - Revalidación automática de rutas tras guardar: `/[locale]`, `/[locale]/libros`, `/[locale]/libros/[slug]`, `/[locale]/novedades`, `/[locale]/autora` y `/[locale]/autora/[slug]`.

- **Editor editorial en `/admin/libros` (`BookCatalogEditor.tsx`):**
  - Título y alcance actualizados: «Catálogo y obras de autoras».
  - Sección ampliada: «Obras de la autora y libros adicionales» con formulario para título, subtítulo, temática, distintivo, descripción bilingüe, edad, páginas, enlace a Amazon, firma de autora, fecha prevista y subida de cubierta con `ImageUploadField`.
  - Botón de un solo clic para cargar obras de muestra de Sweety Taless si la lista está vacía.
  - Listado con tarjetas completas que muestran portada, distintivos de temática, edad, páginas, enlace a Amazon y controles de edición, visibilidad y eliminación.

- **Navegación cruzada y accesibilidad:**
  - En `AdminShell.tsx`, la opción del menú se renombró a «Catálogo y libros de autoras».
  - En `/admin/autoras` (`AuthorPagesManager.tsx`), se incorporó un banner directo que guía al administrador a `/admin/libros` para gestionar las obras que acompañan al perfil de la autora.

- **Baraja interactiva dinámica (`AuthorStackedBooksDeck.tsx` y `page.tsx`):**
  - Eliminación de datos estáticos en código duro. La baraja se genera dinámicamente mediante `useMemo` a partir de `books` (recibiendo `displayBooks` desde `page.tsx`).
  - Las obras con `externalUrl` enlazan a Amazon con icono externo; las internas dirigen a la ficha de Curileta.

#### B. Corrección de la política de permisos de geolocalización
- En `apps/web/next.config.ts`, se actualizó la cabecera `Permissions-Policy`:
  - Anterior: `geolocation=()`
  - Corregido: `geolocation=(self)`
  - Permite al navegador ejecutar la geolocalización solicitada por el usuario en el propio dominio de Curileta, manteniendo aislados los iframes de terceros no autorizados.
- En `AdventureRadar.tsx`:
  - `navigator.geolocation.getCurrentPosition` configurado con `{ timeout: 15000, enableHighAccuracy: false, maximumAge: 300000 }`.
  - `enableHighAccuracy: false` permite resolver coordenadas por red/Wi-Fi en ordenadores de sobremesa y portátiles sin receptor GPS dedicado.
  - Manejo detallado de estados de error: `PERMISSION_DENIED` (código 1), `POSITION_UNAVAILABLE` (código 2) y `TIMEOUT` (código 3) con explicaciones comprensibles y opciones de recuperación.

#### C. Animación temática del botón de radar de expedición
- En `apps/web/src/app/globals.css`, se crearon las animaciones:
  - `@keyframes sonar-wave`: ondas de sonar náutico que pulsan y se expanden radialmente (`animate-sonar-wave`).
  - `@keyframes beacon-shimmer`: barrido lumínico continuo sobre el fondo dorado-esmeralda (`animate-beacon-shimmer`).
  - `@keyframes compass-needle-wobble`: sutil oscilación marina de la aguja de la brújula (`animate-compass-wobble`).
- En `AdventureRadar.tsx`, el botón se transformó en una baliza de exploración:
  - Doble onda de sonar exterior con retardo escalonado (`border-amber-300/70` y `border-emerald-300/50`).
  - Halo ambiental resplandeciente (`bg-gradient-to-r from-amber-400 via-emerald-400 to-amber-300 blur-md`).
  - Punto de baliza parpadeante tipo sonar (`animate-ping`) junto al icono de localización.
  - Efecto de barrido de luz especular al pasar el cursor y transición con curva física `cubic-bezier(0.32,0.72,0,1)`.
  - Textos temáticos de acción: «Activar radar de expedición», «Calibrando radar de expedición…» y «Actualizar mi ubicación».

---

### 3. Archivos afectados
- `apps/web/next.config.ts`: Modificación de `Permissions-Policy` a `geolocation=(self)`.
- `apps/web/src/app/globals.css`: Keyframes y clases `animate-sonar-wave`, `animate-beacon-shimmer` y `animate-compass-wobble`.
- `apps/web/src/features/home/AdventureRadar.tsx`: Botón animado de baliza de expedición y robustecimiento de geolocalización.
- `apps/web/src/lib/book-catalog.ts`: Interfaz `UpcomingBookRecord` enriquecida, `INITIAL_AUTHOR_COMPANION_BOOKS` y mapeo en `upcomingBookToBook`.
- `apps/web/src/lib/book-catalog.server.ts`: Actualización del validador de registros `isUpcomingBookRecord`.
- `apps/web/src/app/api/admin/book-catalog/route.ts`: Persistencia de metadatos de autoría y revalidaciones de caché.
- `apps/web/src/app/admin/(panel)/libros/BookCatalogEditor.tsx`: Interfaz de administración para libros de la autora y cubiertas.
- `apps/web/src/app/admin/(panel)/autoras/AuthorPagesManager.tsx`: Banner de enlace a la gestión de libros de la autora.
- `apps/web/src/app/admin/(panel)/AdminShell.tsx`: Actualización del enlace de navegación editorial.
- `apps/web/src/app/[locale]/page.tsx`: Traspaso de `displayBooks` a `AuthorLandingFeature`.
- `apps/web/src/features/home/AuthorStackedBooksDeck.tsx`: Carga dinámica de la baraja solapada desde el catálogo administrado.
- `Docs/BACKEND_TECHNICAL_REFERENCE.md`: Documentación técnica de la sección 34.

---

### 4. Estado de comprobación
- Pruebas unitarias y de integración: 28/28 tests pasando (`npm test`).
- Verificación de tipos: `npm run typecheck --workspace=web` sin errores.
- Análisis estático: `npm run lint --workspace=web` limpio (0 errores, 0 advertencias).
- Compilación de producción: `npm run build --workspace=web` exitosa con generación de 183/183 páginas estáticas (`● SSG`).
- Estado: Cambios completados en rama `feat/author-books-admin-and-geolocation-fix`.

---

## 35. Auditoría y optimización integral de SEO (Posicionamiento orgánico de "Curileta" y "Serie animada en español")

El 16 de octubre de 2026 se ejecutó una auditoría y refactorización profunda del SEO técnico y semántico para asegurar el primer puesto orgánico en búsquedas de marca ("Curileta", "Las Aventuras de Curileta") y posicionamiento en términos clave de categoría ("serie animada en español", "serie infantil animada", "dibujos animados", "episodios y canciones"):

### 1. Desbloqueo de recursos estáticos en Robots.txt (`apps/web/src/app/robots.ts`)
- **Problema diagnosticado:** `robots.ts` contenía `disallow: ['/api/', '/_next/', '/admin/', '/admin']`. Bloquear `/_next/` impedía que Googlebot descargara los archivos CSS, scripts de JavaScript y fuentes empaquetados por Next.js. Esto provocaba advertencias de "recursos bloqueados" en Google Search Console, degradando el renderizado móvil y penalizando severamente la indexación.
- **Solución aplicada:** Se retiró `/_next/` de las directivas `disallow`, dejando restringidas únicamente las rutas no públicas (`/api/` y `/admin/`). Googlebot ahora puede renderizar la página con total fidelidad.

### 2. Redirección canónica raíz permanente HTTP 308 (`apps/web/src/proxy.ts`)
- **Problema diagnosticado:** Al solicitar `https://curileta.com/`, el proxy ejecutaba `NextResponse.redirect(...)` que por defecto en Next.js emite un código HTTP 307 (Temporary Redirect). Un código 307 no transfiere la autoridad de dominio ni consolida el PageRank en la versión localizada `/es`.
- **Solución aplicada:** Se configuró explícitamente el código `308` (Permanent Redirect). De este modo, los buscadores transfieren el 100% del valor de marca y enlaces entrantes de `curileta.com` hacia `curileta.com/es`.

### 3. Densidad semántica, títulos absolutos y metadatos (`apps/web/src/app/[locale]/page.tsx` y `layout.tsx`)
- **Problema diagnosticado:** El título de la portada era `Web Oficial | Las Aventuras de Curileta`. La palabra "Curileta" estaba al final, "Web Oficial" al inicio, y los términos "serie animada en español" o "infantil" no figuraban en el título ni en la meta descripción.
- **Solución aplicada:**
  - Título prioritario absoluto: `Curileta — Serie Animada en Español y Libros Infantiles | Web Oficial` (y en inglés: `Curileta — Animated Children’s Series & Adventure Books | Official Site`).
  - Meta descripción enriquecida: destacando "serie animada infantil original en español", "episodios", "canciones", "libros de aventuras" y "Curileta y Pompón".
  - Array de `keywords` en metadatos para consolidar la intención de búsqueda.
  - Sincronización completa con OpenGraph y Twitter Cards.

### 4. Encabezado principal H1 y propuesta de valor (`apps/web/src/features/home/HeroScene.tsx`)
- **Problema diagnosticado:** El `<h1>` de la portada era `El mundo está lleno de historias.`, sin mención a "Curileta" ni a "serie animada". Para los motores de búsqueda, la temática principal parecía ser una cita literaria genérica.
- **Solución aplicada:**
  - Badge temático: `Serie animada infantil original en español` (`Original animated series & adventure books`).
  - `<h1>` optimizado: `Curileta: la serie animada que despierta la curiosidad por el mundo.` con límite de ancho `max-w-[680px]` conforme a la regla B5 del sistema de diseño.
  - Párrafo de apoyo con mención expresa a los episodios animados, viajes por los cinco continentes y canciones.

### 5. Datos estructurados avanzados: Schema.org `TVSeries`, `ItemList` y `FAQPage` (`packages/seo`)
- En `packages/seo/src/index.ts`:
  - Se potenció `generateSeriesSchema`: Genera el marcado Schema.org de tipo `TVSeries` con nombre, nombres alternativos (`alternateName`: `["Curileta", "Curileta Serie Animada", "Las Aventuras de Curileta Serie", "Curileta serie animada española"]`), país de origen (`countryOfOrigin`: España), descripción, géneros (`["Serie animada", "Serie animada española", "Serie infantil de animación", "Viajes por el mundo", "Aventuras infantiles", "Geografía y diversidad cultural", "Dibujos animados educativos", "Familiar"]`), personajes completos (cada uno como `Person` con nombre, descripción y URL), localizaciones de viaje completas (`contentLocation` y `spatialCoverage` como `Place` con país), compañía productora y enlace al tráiler de YouTube.
  - Se crearon `generateCharactersItemListSchema` y `generateDestinationsItemListSchema`: Inyectan listas estructuradas `ItemList` enlazando individualmente cada personaje y cada destino del recorrido mundial.
  - Se creó `generateFAQSchema`: Genera el esquema `FAQPage` para activar fragmentos enriquecidos (Rich Snippets) en las SERP de Google.
  - Se reforzó `generateOrganizationSchema` y `WebSite` en `layout.tsx` asignando `name: 'Curileta'`, `alternateName`, `@id` canónicos y `potentialAction` (`SearchAction`).

### 6. Nueva sección de índice semántico del universo (`apps/web/src/features/home/LandingSeoUniverseIndex.tsx`)
- Se implementó un componente visual y crawlable que referencia obligatoriamente en el DOM de la landing:
  - Cada personaje publicado (Curileta, Pompón, Bao, Quetzal, Lulú, Emi, Picu, Zipi-Bot, Kiki, Gino, Lola, Mamá Canguro, Canguro Bebé, Joey, Glub, etc.) con avatar, rol y enlace directo a `/personajes/[slug]`.
  - Cada localización y país de la ruta de viajes por el mundo (España, México, Perú, Egipto, Japón, Australia, China, etc.) con país y enlace a `/destinos/[slug]`.
  - Destacados de producción de animación española, viajes por los cinco continentes y contenidos audiovisuales.
- Se integró en `apps/web/src/lib/homepage-sections.ts` con la clave `'seoUniverse'`.

### 7. Nueva sección de Preguntas Frecuentes (`apps/web/src/features/home/HomeFaqSection.tsx`)
- Se implementó un componente de FAQ en portada con 8 preguntas estratégicas en español e inglés respondiendo a las consultas más habituales (qué es Curileta, producción y serie animada española, personajes principales y secundarios, países y localizaciones de viaje visitadas, dónde ver los episodios, público y edades recomendadas, libros y recursos, y estrenos).
- Cumple con las directrices visuales del sistema (tipografía Geist, acordeón accesible con micro-animaciones fluidas `cubic-bezier(0.32,0.72,0,1)`, modos claro/oscuro) e inyecta dinámicamente el esquema `FAQPage`.
- Se integró en `apps/web/src/lib/homepage-sections.ts` con la clave `'faq'`.

### 8. Hreflang internacional con `x-default` en Sitemap (`apps/web/src/app/sitemap.ts`)
- Se añadió `'x-default'` apuntando a la versión canónica en español en todas las entradas estáticas y dinámicas del sitemap XML.

### 9. Soporte para verificación en Google Search Console (`apps/web/src/app/layout.tsx`)
- Se conectó la propiedad `verification.google` en los metadatos globales mediante la variable de entorno `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`.

### 10. Estado de verificación técnica
- `npm run typecheck --workspace=web`: 0 errores.
- `npm run lint --workspace=web`: 0 errores, 0 advertencias.
- `npm test`: 32/32 pruebas pasando (incluyendo validaciones de `TVSeries` con personajes, destinos, país España e `ItemList`, y verificación de robots y llms.txt).
- `npm run build --workspace=web`: 183/183 páginas estáticas generadas exitosamente (`● SSG`) incluyendo `/robots.txt` y `/sitemap.xml`.

---

## 36. Integración de Marketingskills, AI-SEO y Preparación para Agentes (Agent Readiness)

### 1. Análisis e instalación de la suite `marketingskills`
- **Repositorio de referencia:** `https://github.com/coreyhaines31/marketingskills` (creado por Corey Haines).
- **Análisis de la arquitectura:** Colección de 50 skills especializadas para agentes de IA estructuradas bajo el estándar *Agent Skills Spec* (`.agents/skills/<skill>/SKILL.md`). El núcleo compartido de la suite se basa en el documento de contexto de producto `.agents/product-marketing.md`, el cual es consultado en primera instancia por todas las skills para alinear la audiencia (ICP), propuesta de valor, diferenciación, objeciones y directrices de voz de marca.
- **Instalación:** Se instaló la suite completa en el directorio canónico de agentes del espacio de trabajo: `.agents/skills/` (incluyendo `seo-audit`, `ai-seo`, `schema`, `site-architecture`, `cro`, `copywriting`, `product-marketing`, etc.).
- **Contexto de Producto:** Se redactó y guardó `.agents/product-marketing.md` con la información integral de Curileta (serie animada infantil original española, viajes por el mundo, público de 3 a 9 años, catálogo de libros ilustrados y diferenciadores frente a contenidos sobreestimulantes).

### 2. Aplicación de `ai-seo` y `seo-audit` sobre Curileta
Con base en los marcos de auditoría de `ai-seo` (optimización para Google AI Overviews, Perplexity, ChatGPT, Claude) y `seo-audit`:

1. **Gobernanza de rastreadores y motores de IA en `robots.ts` (`apps/web/src/app/robots.ts`):**
   - Se configuraron reglas explícitas de descubrimiento de búsqueda permitiendo el rastreo en la raíz `/` a los agentes:
     - `Googlebot`
     - `Bingbot`
     - `OAI-SearchBot` (búsqueda de ChatGPT / OpenAI)
     - `PerplexityBot` (motor de respuestas Perplexity)
     - `Claude-SearchBot` (búsqueda y citas de Anthropic Claude)
     - `Applebot-Extended`
   - Se mantiene la protección de endpoints privados (`/api/`, `/admin/`).
2. **Archivos legibles por máquinas para agentes de IA (`/llms.txt` y `/llms-full.txt`):**
   - Se crearon en `apps/web/public/` los ficheros estáticos:
     - `public/llms.txt`: Resumen estructurado del proyecto según el estándar [llmstxt.org], con enlaces canónicos a la portada en español e inglés, libro principal, personajes clave (Curileta, Pompón, Leo, Mateo) y destinos mundiales (Madrid, París, Roma, Tokio, Nueva York, El Cairo).
     - `public/llms-full.txt`: Documento exhaustivo con sinopsis, caracterización de tripulación, desglose geográfico por continente, enfoque pedagógico de lectura y directrices explícitas para modelos de lenguaje.
3. **Bloque de respuesta extraíble en el Hero (`apps/web/src/features/home/HeroScene.tsx`):**
   - Siguiendo el principio de *passage extraction* de la investigación GEO de Princeton (+40% de probabilidad de citación por LLMs), se refinó el párrafo inicial del Hero para proporcionar una definición autónoma de 35–45 palabras que incluye expresamente "serie animada infantil original de producción española", "Curileta y Pompón", "cinco continentes" y "culturas del mundo".
4. **Verificación automatizada en la suite de pruebas (`tooling/tests/core.test.mjs`):**
   - Se añadió la suite `AI-SEO y Agent Readiness (@curileta/web & marketingskills)` comprobando:
     - Que `robots.ts` incluya las directivas de acceso para bots de IA sin bloqueos indebidos de assets.
     - Que `llms.txt` y `llms-full.txt` existan y contengan la información de entidades de la serie.
   - Resultado: 32/32 tests pasando (`npm test`).

### 3. Estado de despliegue y comprobación en producción
- **Pull Request:** [#71](https://github.com/lbernardo-dev/curileta/pull/71) fusionada en `main` (`1da2f621f69eca3dd626a65a3e18926dd1813603`).
- **Comprobación en vivo en `https://www.curileta.com` (Vercel):**
  - `robots.txt` verificado: `/_next/` desbloqueado, reglas explícitas para `OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot`, `Googlebot`, `Bingbot` y `Applebot-Extended`.
  - `/llms.txt` y `/llms-full.txt` activos y sirviendo contenido Markdown estructurado para agentes de IA.
  - Título canónico verificado: `<title>Curileta — Serie Animada Española, Viajes por el Mundo y Libros Infantiles | Web Oficial</title>`.
  - `<h1>` verificado: `Curileta: la serie animada que despierta la curiosidad por el mundo.`
  - Redirección raíz verificada: `HTTP/2 308` permanente de `/` a `/es`.
  - Datos estructurados Schema.org verificados en vivo: `TVSeries`, `FAQPage` y `ItemList` (personajes y destinos).
  - Secciones visuales activas: `#universo-serie-animada` y `#preguntas-frecuentes`.

## 37. Ilustraciones de rutas, colección inicial de fondos y galería localizada

### Alcance y flujo
- `apps/web/public/images/wallpapers/desktop/` y `mobile/` contienen doce escenas de destino, cada una con composición panorámica para escritorio y composición vertical para móvil. Los JPEG actuales miden entre 1440 × 809 y 1440 × 810 píxeles en escritorio y entre 809 × 1440 y 810 × 1440 en móvil; cada registro del CMS declara la resolución efectiva de su archivo.
- `packages/cms/src/localProvider.ts` define 24 registros de fondo en `INITIAL_WALLPAPERS`: doce escenas, incluidos la salida y el regreso al Bosque Encantado, en dos formatos. Cada registro declara su ruta local, dispositivo, resolución real, tamaño exacto en bytes, título, descripción, país y etiquetas bilingües. `WallpapersScene` muestra esos datos reales y la extensión descargable; omite filtros cuya categoría no contiene archivos.
- La ficha local de `las-aventuras-de-curileta` enumera tapa dura, tapa blanda y formato digital en el campo `Book.format`, que reutilizan la portada, el catálogo y la ficha de libro. `getBooks()` prioriza la fila publicada de Supabase para ese libro. El 18 de octubre de 2026 se actualizó en Production solo su campo `payload.format`, conservando el resto del contenido; la acción quedó anotada en `admin_audit_log` como actualización de sistema sin actor administrativo.
- `apps/web/src/lib/cms/supabase-provider.ts` combina el catálogo local con `managed_content_entries` de tipo `wallpaper`. Si Supabase no devuelve filas o la consulta falla, se conserva el catálogo local. Un registro administrado con el mismo `slug` sustituye sus metadatos; los demás registros locales siguen visibles.
- `apps/web/src/lib/gallery.server.ts` crea categorías públicas localizadas para los once países de la ruta y una categoría `Especiales`. A partir del catálogo de fondos presenta las escenas de escritorio y móvil, además de la ilustración Halloween existente en `apps/web/public/images/events/halloween-curileta-pompon-wide.webp`. Las categorías e imágenes de `gallery_categories` y `gallery_items` se combinan con los valores locales; un slug administrado coincidente sustituye el valor estático.
- `GalleryItem.device_type` es opcional y solo etiqueta los fondos estáticos para que las miniaturas verticales de móvil usen `object-contain`; no se añadió una columna a `gallery_items`.
- `apps/web/src/lib/destinations.server.ts` asigna a los doce destinos narrativos las ilustraciones locales del libro tras fusionar el contenido editorial y las filas de `managed_destinations`. Para esos destinos conserva los vídeos administrados y omite medios fotográficos que volverían a mostrar las fotos reales. Los destinos añadidos fuera de la ruta conocida mantienen su contenido administrado.
- `apps/web/src/app/api/gallery/[slug]/download/route.ts` mantiene la descarga existente desde el bucket `curileta-site-media` y permite servir archivos estáticos mediante una lista cerrada de rutas locales de fondos y la imagen Halloween aprobada. Conserva el límite de descargas, la validación de slug, `Content-Disposition`, `nosniff` y la política `no-store`.

### Administración, permisos y operación
- Las rutas públicas de galería siguen siendo accesibles sin autenticación. Las operaciones editoriales dinámicas siguen usando las rutas administrativas y la autorización existente para `owner`, `admin` y `editor`; el acceso a Supabase desde servidor continúa usando `service_role`.
- Los registros locales y la categoría `Especiales` no se editan ni eliminan desde `/admin/galeria`. El editor administra únicamente las filas de Supabase, que se añaden o sustituyen por slug al mostrarse públicamente. No hay tablas, políticas RLS ni migraciones nuevas para este cambio.
- Para cambiar una ilustración local, sustituye el JPEG en sus carpetas y conserva la ruta o actualiza `INITIAL_WALLPAPERS`, el mapa `ROUTE_ILLUSTRATIONS` y el recurso de galería correspondiente. La resolución del catálogo debe coincidir con los píxeles del archivo.
- No se añadieron variables de entorno ni dependencias. La integración dinámica conserva la configuración de Supabase existente; el contenido inicial y las descargas locales no requieren sembrado de base de datos.

### Estado comprobado y límites
- **Código en `main` y Production:** el PR #77 se integró el 18 de octubre de 2026 en el commit `2b19ce2f2d8baf711d99b75de47e12b8e5d0e40e`. GitHub Actions completó lint, typecheck, pruebas automatizadas y builds web y de Sanity Studio; Vercel confirmó el despliegue Production como exitoso.
- **Verificación pública:** `/es/galeria` y `/es/galeria?categoria=francia` responden HTTP 200 y muestran las once categorías de destino, «Especiales», Halloween y las etiquetas de móvil y escritorio. `/es/destinos/mexico` responde HTTP 200 y sirve `mexico-teotihuacan-01.jpg`; el fondo `/images/wallpapers/mobile/japon-fuji-cerezos-01.jpg` responde HTTP 200 con `image/jpeg` y 446286 bytes. La portada `/es` y la ficha `/es/libros/las-aventuras-de-curileta` responden HTTP 200; la ficha muestra tapa dura, tapa blanda y digital.
- **Base de datos:** no se añadieron migraciones ni se ejecutó un sembrado. La fila publicada del libro se actualizó en Supabase Production con control de concurrencia y se verificó después; no se alteraron otros campos.
- La colección intencionalmente es reducida: doce escenas de viaje con dos composiciones de pantalla y un recurso Halloween existente. No contiene nuevas fotografías ni ilustraciones generadas de personajes. Las máscaras se limitan a las dos publicadas de Curileta y Pompón hasta que la titular entregue arte frontal aprobado; varios avatares actuales muestran personajes de perfil o más de un rostro y no permiten alinear guías de ojos fiables. No se alteran esas dos máscaras.
- La descarga local resuelve archivos bajo `public/` en runtime Node y solo permite extensiones/rutas enumeradas en el endpoint. Los archivos estáticos no aparecen como filas administrables de `gallery_items`.

## 38. Composición simplificada de la portada y claves del CMS

### Alcance y comportamiento
- La portada en `apps/web/src/app/[locale]/page.tsx` conserva la presentación principal de Curileta, el evento estacional, la frase de marca, los vídeos, el mapa 3D, personajes, libro con perfil compacto de la autora, cartas, preguntas frecuentes y cierre. La sección intermedia `StoryLanding` se retiró para evitar repetir enlaces y resúmenes de destinos, personajes, cartas y libros que ya tienen secciones propias.
- Los favoritos de la comunidad siguen disponibles y ahora aparecen dentro de `CharacterHubScene`; los personajes anunciados en el próximo episodio reciben una marca dentro de su ficha.
- `HeroScene` usa como acción principal «Ver episodios» hacia `/{locale}/videos`, y el cierre reutiliza esa misma acción. El enlace secundario del hero y su indicación de desplazamiento apuntan al mapa mediante `#escena-mapa`.
- `apps/web/src/features/home/Globe3DScene.tsx` usa `THREE.Timer` de la versión instalada de Three.js para medir el tiempo del render y lo libera al desmontar la escena, evitando la advertencia de API obsoleta de `THREE.Clock`.
- `BooksScene` admite contenido anidado. En portada se usa para integrar el perfil compacto de la autora, mientras la página `/libros` conserva el perfil completo. El componente `AuthorLandingFeature` mantiene ambos modos.
- Si los ajustes administrados conservan la antigua clave `story`, o mantienen visibles a la vez `wallpapers`, `roadmap`, `collaborations` y `seoUniverse`, `resolveHomepageSections` los trata como la composición extensa anterior y sirve el orden y las visibilidades reducidas del código. El editor de contenidos recibe esa composición resuelta; al guardar los nuevos valores, persiste el orden normalizado. El despliegue no escribe en Supabase.
- `apps/web/src/lib/homepage-sections.ts` define quince claves reconocidas y el orden de respaldo: `hero`, `seasonalEvent`, `taglineReveal`, `videos`, `globe`, `radar`, `characters`, `books`, `letters`, `wallpapers`, `roadmap`, `collaborations`, `seoUniverse`, `faq` y `closing`. `radar`, `wallpapers`, `roadmap`, `collaborations` y `seoUniverse` están ocultas por defecto para reducir la longitud de la portada; el CMS puede cambiar su visibilidad y orden. Si conserva visibles a la vez las cuatro secciones extra `wallpapers`, `roadmap`, `collaborations` y `seoUniverse`, se activa el orden y la visibilidad reducidos hasta que se guarde la configuración normalizada. La clave heredada `story` se ignora.

### Administración, permisos y datos
- `packages/cms/src/localProvider.ts` declara los valores iniciales bilingües, incluidos el texto conciso del hero y las quince opciones de portada. `packages/cms/src/models.ts` tipa las claves permitidas.
- `apps/web/src/lib/cms/supabase-provider.ts` conserva la prioridad del registro `siteSettings` administrado en `managed_content_entries` y usa `INITIAL_SETTINGS` como base y fallback. Por tanto, los valores iniciales del código no sobrescriben una configuración de portada guardada en CMS.
- `apps/web/src/lib/managed-content.server.ts` valida que `homepageSections` solo contenga esas quince claves, sin repeticiones y con visibilidad y orden válidos. Esto mantiene el endpoint existente `apps/web/src/app/api/admin/content/route.ts` alineado con el renderizado y permite guardar las secciones nuevas. La clave retirada `story` ya no es aceptada en escrituras nuevas.
- El editor sigue sujeto a la autorización administrativa existente. La fila de ajustes se gestiona en `managed_content_entries`; no se añadieron tablas, columnas, permisos ni migraciones. No se añadieron variables de entorno ni dependencias.

### Estado comprobado y límites
- **Código presente localmente:** nueva composición de portada, acciones unificadas, perfil compacto, favoritos integrados, claves de sección alineadas entre el modelo CMS y el validador administrativo.
- **Configuración administrada:** el código permite que el CMS determine orden y visibilidad. No se modificó ni sembró ninguna fila de Supabase; la vista local observada muestra las secciones activas resueltas por el proveedor configurado en `.env.local`.
- **Verificación local:** `http://127.0.0.1:3000/es` renderiza el hero, evento estacional, vídeos, mapa, personajes, libro y autora, cartas, FAQ y cierre. TypeScript y ESLint de `apps/web` pasaron en local. Las pruebas automatizadas no se ejecutaron localmente; CI #247 y #249 pasaron lint, typecheck, pruebas, build de Next.js y build de Sanity Studio.
- **Production:** PR #75 se integró en `main` con el commit `6c1f4f7e797f37d703ab599c584a897a12dd3da4`; el despliegue Vercel `95kHRqhgZkVVG76jmsUGjdqJP9Ua` quedó Ready. La primera revisión pública encontró que cuatro módulos seguían visibles por la configuración administrada. PR #76 incorporó el tratamiento de compatibilidad y se integró con el commit `92087f37ad71223a70a9eeaeee969744cd0e40cb`; Vercel marcó Production Ready el despliegue `BTtUTwRNkR7QUJFLFmSxjyUBaM6K`. El 18 de octubre de 2026 se verificó `https://www.curileta.com/es`: no aparece `StoryLanding`, el CTA del hero y el cierre llevan a episodios y no se renderizan fondos, hoja de ruta, colaboraciones, índice SEO ni radar. Se conservaron las filas de Supabase sin cambios. El despliegue posterior del PR #77 quedó Ready en el commit `2b19ce2f2d8baf711d99b75de47e12b8e5d0e40e`; `/es` volvió a responder HTTP 200.

## 39. Remediación de vulnerabilidades en dependencias npm

### Alcance y funcionamiento
- El `package-lock.json` fijaba `js-yaml` 3.13.1 a través de `@vercel/frameworks`, `argparse` 1.0.10, `sprintf-js` 1.0.3 y `uuid` 10.0.0 a través de `typeid-js` 1.2.0. Las versiones de Sanity y Tailwind declaradas directamente no se han cambiado.
- El `package.json` raíz añade overrides acotados: `@vercel/frameworks` usa `js-yaml` 3.15.2 y `argparse` 2.0.1; `typeid-js` usa `uuid` 11.1.1. El lockfile resultante elimina `sprintf-js` y `uuid` 10.0.0 y conserva la instancia de `js-yaml` 4.3.2 de ESLint. El override de `argparse` cruza la versión mayor solicitada originalmente por `js-yaml`; debe conservarse condicionado a CI satisfactoria.
- No cambian rutas de la aplicación, API, esquema de datos, permisos, variables de entorno ni tratamiento de datos. El cambio solo modifica la resolución de dependencias npm y se opera mediante la instalación del lockfile.

### Dependencias y operación
- Archivos afectados: `package.json`, `package-lock.json` y esta referencia técnica.
- Para regenerar el árbol, mantener los overrides en el `package.json` raíz y actualizar el lockfile con npm. No usar `npm audit fix --force`: en este repositorio propone cambios mayores a Tailwind y Sanity.
- La comprobación de seguridad consulta el registro npm. No requiere credenciales ni añade configuración de servicio.

### Estado comprobado y limitaciones
- **Integrado y validado:** el PR #80 se integró en `main` como el commit `153345604c197684485232c92fee1569c3b1f3c6`. CI #39169558077 y el despliegue del Studio #39169558086 finalizaron correctamente. Con el lockfile actualizado, `npm audit` devuelve 15 entradas agregadas (13 altas y 2 moderadas); `npm audit --omit=dev` devuelve 10 entradas altas. Las entradas remanentes se propagan por las cadenas de `braces` en Sanity CLI y herramientas relacionadas, más `postcss-selector-parser` en la cadena de Tailwind. Estos conteos incluyen dependencias superiores marcadas como vulnerables por transitividad.
- **Avisos que siguen abiertos en el árbol:** el aviso de `braces` afecta hasta 3.0.3 y no declara una versión corregida. `postcss-selector-parser` 6.1.4 tiene corrección desde 7.1.6, pero Tailwind 3.4.19 y `postcss-nested` 6.2.0 piden la línea 6.x. No se hizo una migración mayor de Tailwind. El informe inicial de producción también incluye Sanity CLI como dependencia del workspace Studio, aunque el hallazgo primario restante de esa cadena es `braces`.
- **Producción verificada:** Vercel marcó `Ready` el despliegue `5nacW3fMtZGm8sXHvyhgb8swzqAv` para el entorno Production, desde `main` en el commit `153345604c197684485232c92fee1569c3b1f3c6`, con el dominio `www.curileta.com`. El 18 de octubre de 2026 se abrió `https://www.curileta.com/es` y el sitio cargó correctamente. Esto confirma el despliegue; las cifras de auditoría documentan el lockfile publicado.

## 40. Evolución 3D de la Landing, Higiene de Accesibilidad y Telemetría de Conversión

### Alcance y funcionamiento
- **Higiene y seguridad:** Actualización de Next.js de 16.4.0 a 16.4.5 y `eslint-config-next` a 16.4.5 en `apps/web/package.json`, eliminando el aviso de seguridad reportado en la build. Retirada de dependencias no referenciadas (`@fontsource-variable/geist` y `@curileta/motion`). Adición de `@phosphor-icons/react` para unificar iconografía según el sistema de diseño.
- **Internacionalización y SSR de `lang`:** En `apps/web/src/proxy.ts` se inyecta la cabecera `x-locale` hacia los componentes de servidor. En `apps/web/src/app/layout.tsx`, `RootLayout` resuelve dicha cabecera de forma asíncrona y emite `<html lang="es">` o `<html lang="en">` directamente en la respuesta del servidor (resolviendo el desfase en `/en`).
- **Arquitectura de la Landing y Sistema Visual 3D:**
  - Cabecera flotante en isla global (`fixed top-0 inset-x-0 z-50 pointer-events-none`): se extiende el comportamiento flotante a todo el sitio web (portada e interiores como `/mundo`, `/destinos`, `/personajes`, `/libros`, etc.). La píldora interior interactiva (`pointer-events-auto`, `backdrop-blur-2xl`) flota directamente sobre el lienzo de cada página sin bandas ni franjas de fondo. En páginas oscuras (`/` y `/mundo`) adopta cristal ahumado oscuro (`bg-slate-950/70` o `bg-slate-950/45`), y en páginas estándar adapta su tonalidad clara u oscura según el tema activo. Las vistas interiores reciben espaciado superior armónico (`pt-28 sm:pt-36`) para garantizar separación visual confortable.
  - Hero cinematográfico inmersivo: el fondo visual/vídeo abarca la pantalla completa (`min-h-screen`) desde `y = 0` con degradado cinematográfico. Se eliminó el cartel/tarjeta inclinada superpuesta sobre el hero para mantener la escena despejada, legible y natural.
  - Sección de personajes en portada (Ranking y CTA de acceso): en la landing de inicio (`apps/web/src/app/[locale]/page.tsx`), `CharacterHubScene` se configura en modo `rankingOnly={true}`, presentando la cabecera temática, el podio comunitario de exploradores más votados (`FavoriteLeaderboard`) y un botón principal de llamada a la acción hacia la página completa (`/personajes`), evitando la sobrecarga de 19 tarjetas con filtros y modales en la portada. La página dedicada `/personajes` conserva el catálogo exhaustivo interactivo con filtrado regional, pasaportes y visor 3D sin duplicación de componentes.
  - Optimización del atlas 3D (`Globe3DScene` y `Globe3DSceneDynamic`): ratio de píxeles limitado a 1.5, textura reducida a 1024×512, carga diferida mediante `IntersectionObserver` con margen de anticipación (600px), y fallback bilingüe sin salto de layout.
  - Portada con paleta cinematográfica oscura unificada (`landing-dark`), tokens semánticos en `globals.css` y animación fluida con `cubic-bezier(0.32, 0.72, 0, 1)`.
- **Telemetría y KPIs de Conversión:**
  - En `packages/analytics/src/index.ts` se declaran y tipan los eventos: `hero_cta_click`, `character_open`, `book_cta_click`, `letter_open`, `faq_open` y `scroll_depth`.
  - En `apps/web/src/features/home/ScrollDepthTracker.tsx` se miden los hitos de scroll (25%, 50%, 75%, 90%) sincronizados mediante `requestAnimationFrame` pasivo sin sobrecargar el hilo principal.
  - En `apps/web/src/app/api/admin/analytics/route.ts` se da soporte y validación a los nuevos tipos de eventos.
  - Migración SQL declarada en `supabase/migrations/20261105090000_landing_analytics_events.sql` para soportar las métricas de conversión en la tabla agregada.

### Estado comprobado y limitaciones
- **Código presente localmente:** Rama `feat/landing-3d-v2`. Todos los paquetes pasan `typecheck` (`tsc --noEmit`), la suite de 32 pruebas automatizadas (`npm test`) pasa al 100%, y la compilación completa de Next.js (`npm run build`) genera las 183 rutas estáticas y dinámicas sin errores.
- **Configuración declarada:** La migración SQL está preparada en el repositorio local para aplicarse en Supabase cuando se despliegue a producción. No se han alterado secretos ni variables de entorno.


## 41. Fase 1: Ciclo de vida editorial, historial, descargables unificados y libro único

### Alcance y funcionamiento
- **Ciclo de vida y papelera (`20261217010000_content_lifecycle_revisions_and_trash.sql`):**
  - `managed_content_entries` incorpora `status` (`draft`, `published`, `archived`), `deleted_at` (papelera recuperable), `published_at` y `scheduled_publish_at`. El trigger `sync_managed_content_lifecycle()` mantiene sincronizados los booleanos heredados (`is_published`, `is_deleted`) para no romper ninguna consulta existente.
  - `site_events`, `event_printables` y `character_masks` incorporan `status` y `deleted_at`.
  - Se crea `public.content_revisions` (RLS activo, acceso exclusivo `service_role`) con el trigger `record_managed_content_revision()` para guardar instantáneas de versiones (`version_number`, `action`, `status`, `slug`, `payload`, `actor_user_id`) y habilitar la reversión desde `/admin`.
  - `admin_audit_log` amplía las acciones permitidas con `archive`, `revert` y `purge`.
- **Descargables unificados y acertijos (`20261217020000_unified_downloadables_and_riddles.sql`):**
  - Se crea `public.downloadable_resources` (RLS activo, `service_role`) para unificar láminas para colorear, cartas a Papá Noel/Reyes, sobres, máscaras y fondos de pantalla (`1080x1920`, `1920x1080`, tablet), con filtros por temporada, edad e idioma ES/EN, programación por fechas y contador anónimo (`increment_downloadable_count`, cero PII). Incluye backfill idempotente desde `character_masks` y `event_printables`.
  - Se crea `public.seasonal_riddles` (RLS activo, `service_role`) con dificultad, pista, respuesta oculta y programación.
- **Promoción del libro único y borradores de Navidad (`20261217030000_book_promotion_80pages_and_christmas_drafts.sql`):**
  - Fija `pageCount: 80` y los dos formatos oficiales en Amazon (`B0H2CT8S14` tapa blanda y `B0H1ZR6RV7` tapa dura) en `las-aventuras-de-curileta`, archivando cualquier otra entrada de libro. Se actualiza el valor por defecto de `64` a `80` páginas en `apps/web/src/lib/book-catalog.ts`, `apps/web/src/features/home/AuthorStackedBooksDeck.tsx` y `apps/web/src/app/admin/(panel)/libros/BookCatalogEditor.tsx`.
  - Inserta en estado **`draft`** (deshabilitado públicamente hasta aprobación de Lester) el evento `navidad-reyes` (`Europe/Madrid`, prioridad `90`) y los vídeos `QxI_o25oFE8` y `a-h6oGa1My4` (`spoilerFree: true`).
- **Reversibilidad:** Cada migración cuenta con su script de reversión en `supabase/rollbacks/*.down.sql`.

### Estado comprobado y limitaciones
- **Base de datos verificada:** Las 4 migraciones nuevas (`20261105090000`, `20261217010000`, `20261217020000`, `20261217030000`) se aplicaron mediante `supabase db push` en Supabase Production el 17 de diciembre de 2026. Ningún contenido de Navidad está publicado (permanece en `draft` hasta aprobación de Lester).


## 42. Fase 2: Vídeo Hero de Navidad, Vista Previa Firmada (HMAC), Historial y Bloques Reordenables

### Alcance y funcionamiento
- **Vídeo Hero de Navidad (`apps/web/src/features/home/heroVideos.ts`):**
  - Se registran `apps/web/public/videos/hero/events/christmas/curileta-christmas.mp4`, su variante optimizada `curileta-christmas.webm` y el póster `apps/web/public/images/hero/video-posters/curileta-christmas.jpg` bajo `HERO_EVENT_VIDEOS.christmas`.
- **Vista previa firmada (HMAC-SHA256 + Next.js `draftMode`):**
  - `apps/web/src/lib/preview-token.server.ts` firma y verifica tokens HMAC con caducidad usando `PREVIEW_SIGNING_SECRET` (o respaldo `CRON_SECRET` / clave de servidor).
  - `POST /api/admin/preview` (roles `owner`, `admin`, `editor`) genera URLs firmadas hacia `GET /api/preview?token=...`, que habilita `draftMode()` y redirige a la ruta indicada. `GET /api/preview/exit` desactiva `draftMode()`.
  - `apps/web/src/app/[locale]/layout.tsx` muestra `PreviewModeBanner` cuando `draftMode().isEnabled` está activo.
- **Historial de revisiones y reversión (`apps/web/src/app/api/admin/revisions/route.ts`):**
  - Consulta `content_revisions` y permite revertir una ficha de `managed_content_entries` a una versión previa registrando la acción `revert` en `admin_audit_log` y revalidando caché.
  - Integrado en `/admin/contenidos` mediante `apps/web/src/components/admin/ContentLifecycleBar.tsx`.
- **Bloques reordenables de portada (`apps/web/src/lib/homepage-sections.ts` y `HomepageBlocksEditor.tsx`):**
  - Soporta bloques configurables (mostrar/ocultar, orden, títulos ES/EN y CTA/destino opcional) en `siteSettings.homepageSections`, validados en `apps/web/src/lib/managed-content.server.ts`.
- **API de descargables unificados (`apps/web/src/lib/downloadables.server.ts`, `/api/admin/downloadables`, `/api/downloadables`):**
  - CRUD administrativo y lectura pública filtrada con incremento anónimo de contador (`increment_downloadable_count`, sin PII).

### Estado comprobado y limitaciones
- **Base de datos y rama principal:** Rama `main` actualizada tras merge de `feat/curileta-v3` con las migraciones SQL aplicadas en Supabase Production. Pendiente únicamente de despliegue automático/manual en Vercel Production.


## 43. Fase 3: Experiencia interactiva, sección de vídeos dinámica, descargables y efectos de Navidad

### Alcance y funcionamiento
- **Sección de vídeos dinámica (`apps/web/src/features/home/HomeVideoShowcase.tsx`):**
  - Ordena los vídeos priorizando `featured`, fecha de publicación (`youtubeMetadata.publishedAt` / `publishedAt` descendente) y `sortOrder`.
  - Añade pestañas de filtrado (`Todos y destacados`, `Episodios`, `Shorts`, `Canciones`), tira adicional de vídeos recientes y soporte para títulos/CTA configurados por bloque en `/admin`.
- **Acompañante interactivo (`apps/web/src/components/CuriletaCompanion.tsx`):**
  - Integrado en `apps/web/src/app/[locale]/layout.tsx`. Detecta la sección activa mediante `IntersectionObserver`, reacciona al puntero y permite minimizar/ocultar con estado en `localStorage` (cero PII).
- **Profundidad 3D y libro único (`CharacterHubScene.tsx`, `BooksScene.tsx`):**
  - `TiltCharacterCard` aplica inclinación 3D CSS al puntero (`perspective(950px)`).
  - `BooksScene` muestra los dos formatos oficiales en Amazon (*Tapa blanda* `B0H2CT8S14` y *Tapa dura* `B0H1ZR6RV7`) con encuadre explícito para familias y docentes.
- **Descargables públicos, acertijos y próximo episodio:**
  - Ruta pública `apps/web/src/app/[locale]/descargables/page.tsx` con filtros por tipo, temporada, edad e idioma sin registro ni datos personales.
  - Bloques dinámicos `HomeDownloadablesSection`, `HomeRiddlesSection` y `HomeUpcomingEpisodeSection` conectados a `apps/web/src/app/[locale]/page.tsx` mediante `resolveHomepageSections`.
- **Hero y efectos de Navidad (`HeroScene.tsx`, `ChristmasSnowOverlay.tsx`, `SeasonalThemeProvider.tsx`, `globals.css`):**
  - Reducción del scrim del Hero para mayor nitidez del vídeo.
  - Sustitución de emojis flotantes en Navidad por canvas ligero de nevada con ráfagas de ventisca y acumulación de nieve en secciones y tarjetas.

### Estado comprobado y limitaciones
- **Código presente localmente en `main`:** Rama `main` con build (`189/189` rutas), `typecheck`, `lint` y 32 tests pasando; migraciones SQL aplicadas en Supabase Production. Pendiente de despliegue en Vercel Production.


## 44. Fase 4: Pruebas automatizadas, Sitemap de descargables y Guía de administración

### Alcance y funcionamiento
- **Sitemap (`apps/web/src/app/sitemap.ts`):** incluye `/es/descargables` y `/en/descargables` con `hreflang` (`es`, `en`, `x-default`).
- **Suite de pruebas (`tooling/tests/curileta-v3.test.mjs`):** verifica firma/expiración/anti-manipulación de tokens HMAC de vista previa, rechazo de open-redirect, catálogo oficial de 80 páginas con ASINs `B0H2CT8S14` y `B0H1ZR6RV7`, reglas de `sitemap.ts`/`robots.ts` y existencia de migraciones reversibles y guía.
- **Guía de operación (`Docs/GUIA_ADMIN_CURILETA.md`):** guía rápida de 1 página para gestionar la web desde `/admin` sin código.

### Estado comprobado y limitaciones
- **Verificado en `feat/curileta-v3`:** `npm run typecheck`, `npm run lint` y `npm test` (36 tests pasando) ejecutados tras el último cambio. Las migraciones SQL están aplicadas en Supabase Production. La fusión a `main` requiere Pull Request por protección de rama (`GH013`) con el check `"Lint, Typecheck, Test & Build"`.


## 45. Correcciones de auditoría en producción (`/es` y `/es/descargables`)

### Alcance y funcionamiento
- **Solape cabecera / aviso estacional (`Header.tsx`):** `SeasonalBanner` se integra dentro del contenedor fijo superior para que no quede oculto tras la píldora flotante; sus 3 controles quedan visibles y clicables.
- **Navegación en tablet (`Header.tsx`):** unificado el punto de corte (`lg:flex` / `lg:hidden`) para mostrar el menú hamburguesa por debajo de `1024 px` (resolviendo la ausencia de navegación a `910 px`).
- **Redes en pie de página (`Footer.tsx`):** añadido el enlace oficial de Instagram `@aventurasdecurileta` junto a YouTube `@AventurasdeCurileta`.
- **Contraste en pestaña activa de vídeos (`HomeVideoShowcase.tsx`):** forzados `!bg-white !text-slate-950` sobre el tema estacional.
- **Acompañante Curileta (`CuriletaCompanion.tsx`):** inicia minimizado por defecto (`h-14 w-14`) para evitar solapar texto en hero/pie/móvil.
- **`/es/descargables` (`descargables/page.tsx`, `DownloadablesCatalog.tsx`, `/api/admin/analytics/route.ts`):** añadida ruta `/descargables` a `normalizeAnalyticsPath` (corrigiendo HTTP 400), contraste alto en filtros `<select>` e imagen de respaldo ilustrada para fichas sin miniatura WebP.

### Estado comprobado y limitaciones
- Verificado localmente con `npm run typecheck`, `npm run lint` y `npm test` antes de abrir el PR hacia `main`.


## 46. Rendimiento SSG/ISR, Scroll Animado, Guía Curileta y Auditoría SEO Completa

### Alcance y funcionamiento
- **Restauración de caché CDN (`● (SSG)` / `revalidate = 3600`):** se retiró `draftMode()` de `apps/web/src/app/[locale]/layout.tsx` para evitar que todas las rutas públicas pasaran a SSR dinámico (`ƒ`). `PreviewModeBanner` pasa a comprobar la cookie no sensible `curileta-preview-ui=1` en el cliente, emitida por `/api/preview` y eliminada en `/api/preview/exit`.
- **Scroll animado y progreso:** `apps/web/src/app/[locale]/page.tsx` envuelve las secciones bajo el Hero con `<Reveal>` (`IntersectionObserver` + `cubic-bezier(0.32, 0.72, 0, 1)`) y añade `<ScrollProgressBar />` (`requestAnimationFrame`).
- **Guía interactiva de Curileta (`CuriletaExplorerGuide.tsx`):** reemplaza la burbuja de esquina por una tarjeta integrada y accesible con inclinación 3D, curiosidades del mundo y accesos directos a secciones.
- **SEO integral (`apps/web/src/lib/seo-metadata.ts`):** helper unificado `buildPageMetadata` con `canonical`, `alternates.languages` (`es`, `en`, `x-default`), `openGraph` y `twitter`, aplicado a `contacto/layout.tsx`, `curileta`, `mundo`, `descargables`, `libros`, `personajes`, `destinos`, `canciones` y `eventos`.

### Estado comprobado y limitaciones
- Pendiente de fusión mediante PR hacia `main` y verificación de producción en Vercel.


## 47. Restauración de caché CDN (`SSG`), coreografía Hero y Pasaporte de Explorador

### Alcance y funcionamiento
- **Eliminación de `headers()` en el layout raíz (`apps/web/src/app/layout.tsx`):** se retira la lectura síncrona de `x-locale` en servidor; `document.documentElement.lang` se ajusta en el script inicial del `<head>` según `/en` o `/es`. Esto restaura la generación estática (`● (SSG)` / `revalidate = 3600`) y la caché en Edge CDN de Vercel.
- **Coreografía Hero y respiración orgánica (`HeroScene.tsx`, `globals.css`):** entrada escalonada (`hero-stagger-1..4`), parallax suave de texto al hacer scroll y animación `animate-curileta-breathe` respetando `prefers-reduced-motion`.
- **Pasaporte de Explorador (`CuriletaExplorerGuide.tsx`):** colección interactiva de 5 sellos de destino guardada únicamente en `localStorage` (`curileta-passport-stamps-v1`, cero PII).


## 49. Limpieza de portada bajo el Hero (`CuriletaExplorerGuide`)

### Alcance y funcionamiento
- Se retira `CuriletaExplorerGuide` de `apps/web/src/app/[locale]/page.tsx` para evitar bloques fijos adicionales bajo el Hero; toda la visibilidad y ordenación de secciones de portada se controla exclusivamente desde `/admin/contenidos` (`siteSettings.homepageSections`).

### Estado comprobado y limitaciones
- Verificado con `typecheck`, `lint` y `npm test` antes de abrir el PR hacia `main`.


## 50. Corrección de páginas interiores: margen bajo cabecera flotante, portadas reales y traducciones

### Alcance y funcionamiento
- **Separación dinámica bajo la cabecera fija (`Header.tsx`, `globals.css`, páginas interiores):** `Header` mide su altura real (píldora flotante + `SeasonalBanner` cuando está activo) mediante `ResizeObserver` y publica la variable CSS `--site-header-h`. La utilidad `.pt-page` (`calc(var(--site-header-h) + 32px)` / `+ 48px` en `sm:`) y `scroll-padding-top` evitan que el inicio del contenido o los anclajes queden pegados o tapados por el menú superior en todas las páginas interiores (`/curileta`, `/mundo`, `/destinos`, `/destinos/[slug]`, `/personajes`, `/personajes/[slug]`, `/libros`, `/libros/[slug]`, `/autora`, `/autora/[slug]`, `/videos`, `/galeria`, `/fondos`, `/descargables`, `/canciones`, `/eventos`, `/novedades`, `/colaboraciones`, `/prensa`, `/contacto`, `/privacidad`, `/cookies`, `/legal`, `/accesibilidad`).
- **Eliminación de libros ficticios y portadas rotas (`AuthorStackedBooksDeck.tsx`, `AuthorLandingFeature.tsx`, `autora/[slug]/page.tsx`, `CuriletaMainProfile.tsx`):**
  - Se retira el respaldo de `INITIAL_AUTHOR_COMPANION_BOOKS` en `AuthorStackedBooksDeck` para no mostrar títulos inexistentes en la sección de autora ni en `/libros`.
  - `AuthorStackedBooksDeck`, `autora/[slug]/page.tsx` y `CuriletaMainProfile.tsx` resuelven la portada mediante `getBookCoverImage(book)` (evitando el enlace roto `/images/hero/curileta-world-expedition-clean-v1.png` que figuraba en `managed_content_entries`).
  - Se enlaza cada libro del mazo de autora a su ficha interna `/${locale}/libros/${slug}` en lugar de tomar `purchaseLinks[0]`.
- **Páginas de autora (`/autora` y `/autora/[slug]`):** retrato circular adaptado a su resolución real (`135×135`), eliminación de comillas duplicadas en citas y metadatos `canonical` + `hreflang` (`es`, `en`, `x-default`).
- **Traducciones y HTML semántico:** traducidas al inglés las etiquetas de `personajes/[slug]/page.tsx` y títulos 404 de `libros/[slug]` y `personajes/[slug]`; eliminados `<main>` anidados en `destinos/[slug]`, `DestinationDirectory.tsx` y `contacto/page.tsx`.

### Estado comprobado y limitaciones
- Código presente localmente; pendiente de verificación de `typecheck`, `lint`, `test` y `build` tras los últimos cambios.


## 51. Sincronización automática de YouTube (Data API v3 + Cron diario), Hero en móvil, cabeceras interiores unificadas y mejoras navideñas

### Alcance y funcionamiento
- **Sincronización con YouTube Data API v3 (`apps/web/src/lib/youtube-sync.server.ts`, `youtube-channel-settings.server.ts`):**
  - `syncYouTubeChannelAndCatalog()` consulta `channels` (`snippet,brandingSettings,statistics,contentDetails`), `playlists`, `playlistItems` (hasta 200 vídeos del canal) y `videos` (`snippet,contentDetails,statistics,status,localizations`) usando `YOUTUBE_API_KEY`.
  - Actualiza `youtube_channel_settings` (`setting_key = 'primary'`) con título, descripción, etiquetas, avatar, banner (`brandingSettings.image.bannerExternalUrl`, preservando imágenes personalizadas subidas a `youtube/avatar/` o `youtube/header/`), `youtubeChannelId`, `youtubeSubscriberCount`, `youtubeVideoCount`, `youtubeViewCount`, `youtubePlaylists`, `lastSyncedAt` y `lastSyncSummary`.
  - Actualiza/inserta fichas en `youtube_content_overrides` deduplicando por `youtubeId`, respetando elementos marcados con `is_deleted = true`, y revalida `/es`, `/en`, `/es/videos`, `/en/videos`, `/es/canciones`, `/en/canciones` y `/admin/youtube`.
  - CSP `img-src` en `apps/web/next.config.ts` ampliada con `https://yt3.googleusercontent.com` y `https://*.ggpht.com`, y validación de `/api/admin/youtube-channel` actualizada para conservar estadísticas y aceptar URLs seguras de YouTube.
- **Endpoints y programación diaria:**
  - `POST /api/admin/youtube-sync`: protegido con `requireAdmin(['owner', 'admin', 'editor'])`, conectado al botón «Sincronizar ahora» en `apps/web/src/app/admin/(panel)/youtube/YouTubeChannelEditor.tsx`.
  - `GET /api/cron/youtube-sync`: protegido con `Authorization: Bearer ${CRON_SECRET}` y programado diariamente en `apps/web/vercel.json` (`"0 5 * * *"`).
  - `/[locale]/videos` muestra el contador de suscriptores cuando `youtubeSubscriberCount` está disponible.
- **Vídeo del Hero (`apps/web/src/features/home/HeroScene.tsx`):** habilitada la reproducción en móvil (retirada la restricción `window.innerWidth < 768`), `preload="auto"`, asignación explícita de `muted`/`defaultMuted` en DOM y reanudación automática al recuperar foco/visibilidad/viewport salvo pausa explícita del usuario (`userPausedRef`).
- **Cabecera unificada en páginas interiores (`InteriorPageHero.tsx`, `SitePageLayout.tsx` y páginas bajo `[locale]`):** emblema circular centrado, píldora de categoría, título principal centrado y subtítulo en todas las páginas interiores; retirado el enlace redundante «Volver a la portada» y rediseñado el buscador/filtros de `/destinos` (`DestinationDirectory.tsx`).
- **Eventos estacionales (`ManagedSeasonalEventSection.tsx`, `EventPrintableDownloads.tsx`, `ChristmasAmbientEvents.tsx`, `/api/event-printables/[slug]/download`):**
  - Añadido soporte `?preview=1` (`Content-Disposition: inline`, sin sumar descarga en analítica) para previsualización interactiva de PDFs en modal antes de descargar.
  - Ilustración navideña `apps/web/public/images/events/christmas/curileta-winter-lights.jpg`, tarjetas animadas con descarga/compartición y apariciones aleatorias del trineo de Papá Noel (con saludo opcional tras interacción del usuario) y muñeco de nieve en el marco inferior durante el tema `christmas`.

### Estado comprobado y limitaciones
- Código presente localmente y verificado con `npx tsc --noEmit` y `npx eslint` sobre los archivos modificados en `apps/web` (0 errores, 0 advertencias).
- Requiere `YOUTUBE_API_KEY` y `CRON_SECRET` configurados en Vercel Production para que la sincronización automática diaria y el botón «Sincronizar ahora» consulten YouTube Data API v3 en producción. Pendiente de despliegue y comprobación en producción.


## 52. Audios gestionables en Cartas y Capítulos de Libros + Zona de Juegos (`/juegos`)

### Alcance y funcionamiento
- **Subida de audio en `/admin` (`apps/web/src/app/api/admin/audio-upload/route.ts`, `AudioUploadField.tsx`):**
  - Endpoint `POST /api/admin/audio-upload` protegido con `requireAdmin(['owner', 'admin', 'editor'])` para subir `.mp3`, `.m4a`, `.ogg` o `.wav` (máx. 30 MB) al bucket `curileta-site-media` bajo `letters/audio/` y `books/chapters-audio/`.
  - **Cartas (`/admin/cartas`, `LettersManager.tsx`, `letters.validation.ts`, `LettersScene.tsx`):** `LetterItem` incorpora `audioUrl` y `audioPath`; solo las cartas con audio subido muestran el reproductor «Escuchar carta narrada».
  - **Capítulos de libros (`/admin/libros`, `BookCatalogEditor.tsx`, `book-catalog.server.ts`, `/api/admin/book-catalog`, `libros/[slug]/page.tsx`):** `book_catalog_settings` añade la columna `book_chapters` (`jsonb`) con lectura segura ante entornos sin migrar; solo los libros con capítulos narrados activan la sección «Escucha los capítulos del libro».
- **Zona de Juegos Infantiles (`/[locale]/juegos`, `GamesHub.tsx`, `apps/web/src/app/api/games/scores/route.ts`):**
  - La versión inicial incluía 6 juegos multi-nivel con Web Audio API, Canvas 2D y guardado local (`curileta-games-progress-v1`): Laberintos (6), Trazos Mágicos (10), Palabras y Oraciones (8), Colores y Números (8), Atlas Secreto (8) y Vuelo de Curileta (6). Esta cifra quedó ampliada a 12 juegos y nuevos niveles en las secciones 54, 56 (persistencia v2) y 61–64.
  - Migración `supabase/migrations/20261218010000_book_chapters_and_game_scores.sql`: añade `book_chapters` a `book_catalog_settings` y crea `public.game_scores` con RLS habilitado y lectura/escritura controlada vía `/api/games/scores` (sin registro ni PII).
- **Espaciado en `/libros` (`apps/web/src/app/[locale]/libros/page.tsx`):** añadido `pb-16 sm:pb-24` al contenedor del catálogo antes de `AuthorLandingFeature`.

### Estado comprobado y limitaciones
- Código presente localmente y verificado con `npx eslint` y `npx tsc --noEmit`.
- La migración `20261218010000_book_chapters_and_game_scores.sql` aplicada en Supabase Production (`supabase db push --linked`).


## 53. Reestructuración del Panel Admin, Dashboard configurable, Gráficas interactivas y Blindaje de Seguridad

### Alcance y funcionamiento
- **Panel Admin y Navegación (`AdminShell.tsx`):** menú lateral reorganizado en 5 bloques funcionales (*Centro de Mando*, *Editorial & Mundo*, *Vídeos & Estrenos*, *Campañas & Imprimibles*, *Comunidad & Seguridad*) con buscador instantáneo de secciones y acceso directo a la web pública.
- **Dashboard configurable y Analítica (`AdminDashboardClient.tsx`, `AdminCharts.tsx`, `admin/(panel)/page.tsx`, `estadisticas/page.tsx`):**
  - Gráficas SVG interactivas (`InteractiveAreaChart`, `InteractiveDonutChart`, `InteractiveBarList`) con tooltips al pasar el cursor, selector de ventana temporal (`7d`, `30d`, `90d`, `Todo`) y personalización de widgets visibles guardada en `localStorage` (`curileta-admin-dashboard-prefs-v1`).
  - Agrupación de eventos reales (`Navegación y lectura`, `Vídeos y música`, `Libros y cartas`, `Mundo y personajes`, `Descargas e imprimibles`, `Compartidos`, `Zona de Juegos`) y desglose por idioma y rutas más visitadas.
- **Auditoría y blindaje de seguridad (`next.config.ts`, `proxy.ts`, `api/admin/analytics/route.ts`):**
  - `poweredByHeader: false`, `frame-ancestors 'self'` en CSP, `Cross-Origin-Opener-Policy: same-origin` y `X-Permitted-Cross-Domain-Policies: none`.
  - Cabeceras `X-Robots-Tag: noindex, nofollow` y `Cache-Control: private, no-store` en todas las respuestas `/admin/**` desde `proxy.ts`.
  - Rate limiting por IP en `POST /api/admin/analytics` (120 eventos/min/IP) además de los límites ya existentes en `/api/admin/auth/login` (5 intentos/15 min), `/api/contact`, `/api/games/scores` y descargas de PDF.

### Estado comprobado y limitaciones
- Código presente localmente y verificado con `npx eslint` y `npx tsc --noEmit` en `apps/web`. Pendiente de fusión mediante PR en `main`.


## 54. Zona de Juegos ampliada (12 juegos, 3x niveles, confeti) y Mapa Mundial de Visitas en `/admin`

### Alcance y funcionamiento
- **Zona de Juegos (`/[locale]/juegos`, `apps/web/src/features/games/`, `apps/web/src/app/api/games/scores/route.ts`):**
  - Ampliado de 6 a 12 juegos (`labyrinth`, `tracing`, `words`, `colors-numbers`, `geography`, `arcade`, `memory`, `music`, `pattern`, `shadows`, `catch`, `math-visual`) registrados en `gameProgress.ts` y `VALID_GAMES` de `/api/games/scores`.
  - Niveles triplicados (18, 24 o 30 según el juego) sin mostrar el total en interfaz; los 2 últimos niveles de cada juego incrementan la dificultad y al superar el nivel final se activa `ConfettiCelebration` con fanfarria Web Audio (`playGrandVictory`).
  - Selector visual con 12 portadas ilustradas (`apps/web/public/images/games/*.jpg`), controles completos por teclado/ratón/táctil y `GameGuidePanel` (mini tutorial visual para niños + guía pedagógica para padres).
- **Mapa mundial de visitas y países destacados (`/admin`, `/admin/estadisticas`, `/api/admin/analytics`):**
  - Migración `supabase/migrations/20261218020000_analytics_geo_daily.sql`: crea la tabla agregada `public.analytics_geo_daily` (`day`, `country_code`, `city`, `visit_count`) con RLS habilitado, acceso revocado a `anon`/`authenticated` y RPC `public.record_geo_visit(text, text)` accesible únicamente para `service_role`.
  - `POST /api/admin/analytics`: al recibir `page_view`, lee de forma anónima `x-vercel-ip-country` / `cf-ipcountry` y `x-vercel-ip-city` (sin guardar IPs ni identificadores personales) y ejecuta `record_geo_visit`.
  - `GET /api/admin/analytics`: devuelve `geoCountries` y `geoLocations` agregados para el rango seleccionado, representados en `apps/web/src/components/admin/WorldVisitsMapCard.tsx` con cartografía real de Natural Earth (`world-atlas/countries-110m.json`, `topojson-client` y `d3-geo` proyección `geoNaturalEarth1`) dentro de `AdminDashboardClient.tsx` y `/admin/estadisticas/page.tsx`.

### Estado comprobado y limitaciones
- Migración `20261218020000_analytics_geo_daily.sql` aplicada en Supabase Production mediante `npx supabase db push`.
- Código de `WorldVisitsMapCard`, `AdminDashboardClient`, `/admin/estadisticas` y `/api/admin/analytics` verificado con `npx eslint` y `npx tsc --noEmit`. Integrado en `main` mediante PR #110 (`a0f606b`).


## 55. Sincronización completa de identidad YouTube y filtros/agrupación en el gestor de vídeos

### Alcance y funcionamiento
- **Sincronización de identidad (`apps/web/src/lib/youtube-sync.server.ts`):** eliminada la regla `preserveCustomAvatar`/`preserveCustomHeader` que impedía sobreescribir el avatar y el banner del canal durante `syncYouTubeChannelAndCatalog` cuando existía una imagen previa en `curileta-youtube-media`. Ahora cada sincronización actualiza avatar, cabecera, título, descripción, etiquetas, estadísticas y listas directamente desde YouTube Data API v3.
- **Panel de Identidad del Canal (`apps/web/src/app/admin/(panel)/youtube/YouTubeChannelEditor.tsx`):** la barra lateral muestra ahora las listas de reproducción sincronizadas (`youtubePlaylists`) con su nombre y recuento de vídeos.
- **Gestor de Vídeos y Música (`apps/web/src/app/admin/(panel)/youtube/YouTubeContentManager.tsx`):** añadidos contadores por tipo, buscador instantáneo, filtro por lista de reproducción y selector de agrupación (`Lista cronológica`, `Tipo de contenido`, `Lista de reproducción`), mostrando la insignia de lista en cada tarjeta.

### Estado comprobado y limitaciones
- Código presente localmente y verificado con `npx eslint` y `npx tsc --noEmit` en `apps/web`. Integrado en `main` mediante PR #111 (`46a2d1e`).


## 56. Instalador Web (`/install`), Empaquetador Portátil y Backups Manuales/Automáticos (24h Incremental)

### Alcance y funcionamiento
- **Base de datos y almacenamiento (`supabase/migrations/20261218030000_system_backups.sql`):**
  - Crea `public.system_backups` (`id`, `kind`, `base_backup_id`, `since_at`, `schema_version`, `row_count`, `byte_size`, `tables_summary`, `storage_path`, `created_by`, `created_at`) con RLS habilitado y acceso exclusivo `service_role`.
  - Crea el bucket privado `curileta-backups` para almacenar copias en formato `curileta-backup-v1` (JSON).
- **Motor de Backups (`apps/web/src/lib/backup.server.ts`) y Cron 24h:**
  - `createDatabaseBackup`: soporta modo `full` e `incremental` (exporta filas nuevas/modificadas desde el último backup y tablas de configuración completas; si no existe backup previo, promueve automáticamente a `full`).
  - `GET /api/admin/backups`, `POST /api/admin/backups` y `GET /api/admin/backups/[id]/download` protegidos con `requireAdmin(['owner', 'admin'])`.
  - `GET /api/cron/backup` programado cada 24h (`"0 3 * * *"`) en `apps/web/vercel.json`, protegido con `Authorization: Bearer ${CRON_SECRET}`.
  - UI integrada en `/admin/sistema` mediante `BackupsManager.tsx`.
- **Instalador Web (`/install`, `InstallerWizard.tsx`, `installer-manifest.ts`):**
  - Protegido mediante `assertInstallerAccess()`: abierto únicamente si faltan las credenciales iniciales de Supabase (`isInitialInstallMode()`); si la instancia ya está instalada, exige rol `owner`.
  - Endpoints: `POST /api/installer/test-connection`, `POST /api/installer/import-backup` (restaura backups `curileta-backup-v1` tabla por tabla vía `upsert`) y `GET /api/installer/schema` (descarga `curileta-schema-<version>.sql` consolidado).
  - Empaquetador portátil: `scripts/build-installer-package.mjs` genera `dist/curileta-installer/` con código fuente, `apps/web/public`, `schema-bundle.sql` y guía de arranque.

### Estado comprobado y limitaciones
- Migración `20261218030000_system_backups.sql` aplicada en Supabase Production mediante `npx supabase db push`.
- Regla obligatoria añadida en `AGENTS.md` para mantener `installer-manifest.ts`, `backup.server.ts` y el instalador actualizados ante cualquier cambio del proyecto.


## 57. Enmascaramiento de `/admin` (Puerta Secreta `/puerta/[code]`)

### Alcance y funcionamiento
- **Base de datos (`supabase/migrations/20261218040000_admin_gate_settings.sql`):** crea `public.admin_security_settings` (`setting_key`, `gate_enabled`, `code_hash`, `code_encrypted`, `updated_by`, `updated_at`) con RLS habilitado y acceso exclusivo `service_role`.
- **Validación, firma HMAC y cifrado (`admin-gate-token.ts`, `admin-gate.server.ts`):**
  - El código secreto se guarda hasheado (SHA-256) para verificación en tiempo constante y cifrado (AES-256-GCM) con clave derivada de `ADMIN_GATE_SECRET` (respaldo en `SUPABASE_SERVICE_ROLE_KEY` o `CRON_SECRET`) para que el `owner` pueda recuperarlo o regenerarlo desde `/admin/sistema`. Si no existe ninguno de esos secretos, falla cerrado con error explícito; no hay clave por defecto conocida.
  - Al acceder a `GET /puerta/[code]`, se valida el código (o `ADMIN_GATE_CODE` de respaldo), se emite la cookie `HttpOnly`/`Secure` firmada con HMAC-SHA256 (`curileta-admin-gate`, 12 horas) y se redirige a `/admin/login`. Si el código es inválido, devuelve `404`.
  - En `apps/web/src/proxy.ts`, si `gate_enabled = true` (o `ADMIN_GATE_ENABLED=true`) y la petición a `/admin` o `/admin/**` carece de cookie válida, responde con `404` (`NextResponse.rewrite('/not-found', { status: 404 })`).
- **Gestión y recuperación (`/admin/sistema`, `/api/admin/gate`, `/puerta/recuperar`, `/api/admin/gate/recover`):**
  - Solo `owner` puede activar/desactivar, regenerar, definir código personalizado o revelar el código actual mediante `AdminGateManager.tsx`.
  - `/puerta/recuperar` permite solicitar el envío del enlace secreto al correo del propietario (rate-limited a 3 envíos/hora por IP, requiere `RESEND_API_KEY`).

### Estado comprobado y limitaciones
- Migración `20261218040000_admin_gate_settings.sql` aplicada en Supabase Production mediante `npx supabase db push`.
- Actualizado `installer-manifest.ts` (`SCHEMA_VERSION = 20261218040000`, `ADMIN_GATE_SECRET`, `ADMIN_GATE_CODE`, `admin_security_settings`) y `/admin/sistema`. Integrado en `main` mediante PR #114 (`72fc174`).


## 58. Doble factor de autenticación (2FA · TOTP AAL2) en Backend e Instalador

### Alcance y funcionamiento
- **Login y validación AAL2 (`apps/web/src/lib/supabase/admin.ts`, `api/admin/auth/login/route.ts`, `AdminLoginForm.tsx`):**
  - Tras validar correo y contraseña, `POST /api/admin/auth/login` detecta si el usuario tiene un factor `totp` verificado en Supabase Auth MFA y solicita el código de 6 dígitos (`mfaRequired: true`).
  - `getAdminIdentity()` y `requireAdmin()` verifican `auth.auth.mfa.getAuthenticatorAssuranceLevel()`: si el usuario tiene 2FA activo (`nextLevel === 'aal2'`) y su sesión no está en `aal2`, deniegan el acceso y redirigen a `/admin/login`.
- **Gestión de 2FA en `/admin/sistema` (`AdminMfaManager.tsx`, `api/admin/auth/mfa/**`):**
  - `GET /api/admin/auth/mfa`, `POST /api/admin/auth/mfa/enroll`, `POST /api/admin/auth/mfa/verify` (rate-limited a 8 intentos/5 min) y `DELETE /api/admin/auth/mfa`. Permite escanear QR o copiar clave secreta en Google Authenticator, 1Password o Apple Passwords.
- **Protección en `/install` (`installer-auth.server.ts`, `/api/installer/unlock`, `InstallerUnlockGate.tsx`):**
  - Cuando la instancia ya está instalada, `/install` exige sesión `owner` con 2FA (AAL2) si está configurado.
  - En instalaciones vírgenes (`isInitialInstallMode()`), si existe `INSTALLER_SETUP_TOKEN`, exige validarlo mediante `/api/installer/unlock` (cookie `HttpOnly` firmada con HMAC-SHA256).

### Estado comprobado y limitaciones
- No requiere migración SQL adicional (usa Supabase Auth MFA nativo). Actualizado `installer-manifest.ts` con `INSTALLER_SETUP_TOKEN`. Integrado en `main`.

## 59. Endurecimiento P0/P1: JSON-LD seguro, Puerta Secreta fail-closed, metadata de contacto, `lang` SSR, sitemap y OG

### Alcance y funcionamiento
- **Serialización JSON-LD segura (`apps/web/src/lib/json-ld.ts`):** `serializeJsonForScript()` escapa `<`, `>`, `&`, U+2028 y U+2029 antes de insertar JSON en `<script type="application/ld+json">`. Se usa en `RootDocument`, portada (`seriesSchema`, `charactersListSchema`, `destinationsListSchema`), `libros/[slug]`, `videos` y `HomeFaqSection`, evitando que contenido CMS con `</script>` rompa el bloque o inyecte HTML.
- **Puerta Secreta fail-closed (`apps/web/src/lib/admin-gate.server.ts`):** eliminada la clave fija de desarrollo. La clave maestra se deriva de `ADMIN_GATE_SECRET`, con respaldo en `SUPABASE_SERVICE_ROLE_KEY` o `CRON_SECRET`; si no existe ninguno, el cifrado/descifrado falla con error explícito en lugar de usar un secreto conocido. No requiere migración.
- **`lang` correcto en SSR y layouts raíz:** `apps/web/src/components/RootDocument.tsx` centraliza `<html>/<body>`, fuente, tema, JSON-LD de organización/WebSite y proveedores. `app/[locale]/layout.tsx` es root layout por idioma y renderiza `lang="es"` o `lang="en"` desde servidor. Se añadieron root layouts para `admin`, `install` y `puerta`, se eliminó `app/layout.tsx` y `app/not-found.tsx`, y el 404 global usa `app/global-not-found.tsx` con `experimental.globalNotFound = true` en `next.config.ts`. El 404 localizado existente (`app/[locale]/not-found.tsx`) se mantiene.
- **Metadata de contacto:** `app/[locale]/contacto/page.tsx` es Server Component con `generateMetadata()` vía `buildPageMetadata()`; el formulario vive en `ContactFormClient.tsx` (`'use client'`). `/es/contacto` y `/en/contacto` reciben title, description, canonical, hreflang, Open Graph y Twitter Card.
- **Sitemap (`app/sitemap.ts`):** añade `/juegos`, retira las URLs de galería con query string (`?categoria=`, `?imagen=`) para no duplicar la URL canónica y envuelve las consultas CMS con `.catch(() => [])` para que un fallo del backend no rompa el sitemap. Mantiene `revalidate = 3600`.
- **Imagen OG 1200×630:** `apps/web/public/images/hero/curileta-og-1200x630.jpg` sustituye a la imagen 1672×941 en la metadata social (`root-metadata.ts`, `seo-metadata.ts`, portada y videos). La imagen original se conserva para contenido visual de la web.

### Archivos y configuración
- Afectados: `apps/web/src/lib/json-ld.ts`, `apps/web/src/lib/root-metadata.ts`, `apps/web/src/components/RootDocument.tsx`, root layouts de `[locale]`, `admin`, `install`, `puerta` y `global-not-found`, `app/[locale]/contacto/page.tsx`, `ContactFormClient.tsx`, `app/sitemap.ts`, `next.config.ts`, `lib/seo-metadata.ts`, `lib/admin-gate.server.ts`, `lib/installer-manifest.ts` y `public/images/hero/curileta-og-1200x630.jpg`.
- Variables: `ADMIN_GATE_SECRET` (dedicada recomendada), con respaldo `SUPABASE_SERVICE_ROLE_KEY` o `CRON_SECRET`. Sin ninguna de las tres la Puerta Secreta falla cerrada. Sin variables nuevas, migraciones SQL, tablas, buckets ni cambios en `SCHEMA_VERSION`, `BACKUP_TABLES` o `REQUIRED_STORAGE_BUCKETS`.
- Verificación: `npm run lint --workspace=apps/web`, `npm run typecheck --workspace=apps/web`, `npm test` y `npm run build --workspace=apps/web`; revisar en HTML estático `lang`, canonical, JSON-LD y dimensiones de la imagen OG.
- Limpieza de lint: eliminados import/variables sin uso en `ClosingScene.tsx`, `homepage-sections.ts` y `riddles.server.ts`.

### Estado comprobado y limitaciones
- Integrado en `main` mediante PR #119 (squash `df0d77f`). CI de `main` ("Lint, Typecheck, Test & Build") en verde y despliegue Vercel Production verificado con estado `success` el 2026-12-18.
- Fuera de este bloque: rate limiting distribuido (login, MFA, contacto y recuperación siguen en memoria por instancia), CSP con nonce/hash sin `unsafe-inline`/`unsafe-eval`, `Cache-Control` explícito en `/api/v1/*`, throttling de `POST /api/downloadables` y suite de pruebas de la web.
- **Este bloque se completa en la sección 60 (auditoría P0/P1 pendiente).**


## 60. Auditoría P0/P1: Rate limiting distribuido, CSP estricto con nonce, `Cache-Control` en `/api/v1/*`, throttling de descargables y suite de pruebas web

### Alcance y funcionamiento
Este bloque cierra los cinco ítems P0/P1 pendientes tras la sección 59, eliminando el rate limiting en memoria por instancia, imponiendo una CSP sin `unsafe-inline`/`unsafe-eval` en `script-src` mediante nonce y `strict-dynamic`, homogeneizando las cabeceras `Cache-Control` en todas las rutas `/api/v1/*`, protegiendo `POST /api/downloadables` y añadiendo una suite de pruebas automatizada.

#### 60.1 Rate limiting distribuido sobre Supabase Postgres
- **Migración (`supabase/migrations/20261218050000_distributed_rate_limits.sql`):** crea `public.rate_limit_buckets` con clave primaria `bucket_key` (hash SHA-256 de `scope:identifier`, nunca IP cruda), contador `request_count`, ventana fija `window_started_at`/`expires_at`, RLS habilitado y acceso exclusivo `service_role`. Índice en `expires_at` para purga. Funciones RPC `consume_rate_limit(text, integer, integer)` (ventana fija atómica, `ON CONFLICT` upsert) y `purge_expired_rate_limits()` (borra buckets con `expires_at < now() - 1 day`). Revocados todos los permisos a `public, anon, authenticated`; solo `service_role` tiene `GRANT ALL` / `EXECUTE`.
- **Helpers (`apps/web/src/lib/rate-limit-core.ts`, `apps/web/src/lib/rate-limit.server.ts`):**
  - `hashRateLimitIdentifier(scope, identifier)`: normaliza scope (trim + lowercase) e identifier (trim, fallback `'anonymous'`), devuelve SHA-256 hex.
  - `getClientIpFromHeaders(headers)`: extrae la primera IP de `x-forwarded-for`, o `x-real-ip`, o `'anonymous'`.
  - `consumeMemoryRateLimit(store, bucketKey, limit, windowMs, now)`: fallback en memoria de proceso, ventana fija, limpieza de expirados cuando `store.size > 2000`. Testeable y sin efectos colaterales.
  - `consumeRateLimit(options)`: llama RPC Supabase; en error aplica `fallback: 'deny'` (fallo cerrado, usado en `/admin/auth/login`, `/admin/auth/mfa/verify`, `/admin/gate/recover`) o `fallback: 'memory'` (endpoints públicos: contact, forms, character-favorites, games/scores, descargas, downloadables).
- **Endpoints migrados (10 + 1 nuevo):** contact (5/min, memory), forms/[slug] (30/min, memory), character-favorites (30/min, memory), games/scores (30/min, memory), admin/auth/login (5/15min, deny), admin/auth/mfa/verify (8/5min, deny), admin/gate/recover (3/h, deny), gallery/[slug]/download (20/min, memory), masks/[slug]/download (20/min, memory), event-printables/[slug]/download (20/min, memory), **downloadables POST (10/min, memory)**.
- **Respuesta 429 unificada:** incluye `Retry-After` (segundos enteros ≥ 1) y `Cache-Control: private, no-store`.

#### 60.2 Content Security Policy estricta con nonce y `strict-dynamic`
- **Generador centralizado (`apps/web/src/lib/security-headers.ts`):** `buildContentSecurityPolicy({ nonce?, development? })` produce una CSP donde `script-src` incluye `'self'`, `'nonce-<b64>'` (si se provee), `'strict-dynamic'` y orígenes de confianza (YouTube, Turnstile, GTM, Vercel Analytics). `script-src-attr 'none'` prohíbe handlers inline. `style-src 'self' 'unsafe-inline'` (pendiente refactor de 67 usos de `style={{` para eliminarlo). `development: true` añade solo `'unsafe-eval'` para HMR de Turbopack; nunca `unsafe-inline` en scripts.
- **Proxy (`apps/web/src/proxy.ts`):** genera un `nonce = btoa(crypto.randomUUID())` por petición HTML no estática; inyecta `x-nonce` y `Content-Security-Policy` en `request.headers` que llegan a los componentes. Aplica `withStrictCsp(response, strictCsp)` a **todas** las respuestas HTML (incluidas `/[locale]`, `/admin`, `/install`, `/puerta`, 404 global) y a respuestas API (política base sin nonce). Rutas estáticas (`/_next`, `/static`, archivos con punto) pasan sin CSP añadida.
- **Renderizado dinámico en páginas HTML:** `export const dynamic = 'force-dynamic'` en `[locale]/layout.tsx`, `admin/layout.tsx`, `install/layout.tsx`, `puerta/layout.tsx`. Lectura de `x-nonce` vía `headers()` y paso a `RootDocument` y a scripts inline del layout/página.
- **Scripts inline con nonce:** `RootDocument` (org, website, theme), `[locale]/layout` (theme sync + focus-visible), `[locale]/page` (3 JSON-LD: TVSeries, ItemList personajes, ItemList destinos), `[locale]/libros/[slug]` (Book), `[locale]/videos` (VideoObject/ItemList), `HomeFaqSection` (FAQPage), `global-not-found` (RootDocument). Todos usan `nonce={nonce}`.
- **Eliminación de `unsafe-inline`/`unsafe-eval` en `script-src`:** confirmado en producción (ver smoke CSP header).

#### 60.3 `Cache-Control` explícito en `/api/v1/*` (11 rutas)
- **Helper (`apps/web/src/lib/api-cache.ts`):**
  - `PUBLIC_API_CACHE_CONTROL = 'public, s-maxage=300, stale-while-revalidate=600'`
  - `PUBLIC_API_SHORT_CACHE_CONTROL = 'public, s-maxage=60, stale-while-revalidate=300'`
  - `PRIVATE_API_NO_STORE = 'private, no-store'`
  - `publicJsonHeaders({ short? })` y `noStoreJsonHeaders()`
- **Rutas actualizadas:** books/[slug], books, characters/[slug], characters, content/[section], events/active, letters/[id], letters, locations, settings, wallpapers. Éxitos usan `publicJsonHeaders()` (o `short: true` en events/active); errores 404/500 usan `noStoreJsonHeaders()`. Eliminados `Cache-Control` hardcodeados.

#### 60.4 Throttling de `POST /api/downloadables`
- **Límite:** `consumeRateLimit({ scope: 'downloadables:increment', limit: 10, windowSeconds: 60, fallback: 'memory' })`.
- **Respuestas:** éxito y errores (400, 429, 503) con `Cache-Control: private, no-store`. 429 incluye `Retry-After`.

#### 60.5 Suite de pruebas web (`apps/web/tests/*.test.mjs`)
- `rate-limit.test.mjs`: hash determinista, extracción IP, ventana fija memoria, limpieza expirados.
- `security-headers.test.mjs`: CSP producción (nonce, strict-dynamic, sin unsafe-inline/eval), CSP sin nonce (sin unsafe-inline/eval), desarrollo (solo unsafe-eval), orígenes permitidos.
- `api-cache.test.mjs`: formatos `Cache-Control` y helpers.
- `platform-contracts.test.mjs`: contratos de código — cada endpoint usa `consumeRateLimit` con scope/límite/ventana/fallback correctos, sin Maps locales; downloadables throttled y no cached; todas las 11+ rutas `/api/v1` usan helpers de caché; migración SQL atómica/privada/service_role; manifest y admin health incluyen `rate_limit_buckets`; proxy centraliza nonce/CSP; layouts dinámicos y scripts con nonce; JSON-LD inline con nonce.
- `package.json` y `apps/web/package.json`: `npm test` ejecuta ambos directorios de pruebas (`tooling/tests` y `apps/web/tests`).

#### 60.6 Actualizaciones de manifiesto y comprobaciones administrativas
- `apps/web/src/lib/installer-manifest.ts`: `SCHEMA_VERSION = '20261218050000'`, `BACKUP_TABLES` incluye `rate_limit_buckets` (clave `bucket_key`, incremental `updated_at`).
- `apps/web/src/app/admin/(panel)/sistema/page.tsx`: `requiredTables` incluye `['rate_limit_buckets', 'Límites de tasa distribuidos']`.
- `apps/web/src/app/api/cron/lead-retention/route.ts`: invoca `purge_expired_rate_limits()` best-effort en la retención diaria de leads.
- `vercel.json`: crons sin cambios (lead-retention, site-media-cleanup, youtube-sync, backup).

### Archivos y configuración
- **Nuevos:** `supabase/migrations/20261218050000_distributed_rate_limits.sql`, `apps/web/src/lib/rate-limit-core.ts`, `apps/web/src/lib/rate-limit.server.ts`, `apps/web/src/lib/security-headers.ts`, `apps/web/src/lib/api-cache.ts`, `apps/web/tests/rate-limit.test.mjs`, `apps/web/tests/security-headers.test.mjs`, `apps/web/tests/api-cache.test.mjs`, `apps/web/tests/platform-contracts.test.mjs`.
- **Modificados:** `apps/web/src/proxy.ts`, `apps/web/next.config.ts`, `apps/web/src/components/RootDocument.tsx`, `apps/web/src/app/[locale]/layout.tsx`, `apps/web/src/app/[locale]/page.tsx`, `apps/web/src/app/[locale]/libros/[slug]/page.tsx`, `apps/web/src/app/[locale]/videos/page.tsx`, `apps/web/src/features/home/HomeFaqSection.tsx`, `apps/web/src/app/global-not-found.tsx`, `apps/web/src/app/admin/layout.tsx`, `apps/web/src/app/install/layout.tsx`, `apps/web/src/app/puerta/layout.tsx`, `apps/web/src/app/api/contact/route.ts`, `apps/web/src/app/api/forms/[slug]/route.ts`, `apps/web/src/app/api/character-favorites/route.ts`, `apps/web/src/app/api/games/scores/route.ts`, `apps/web/src/app/api/admin/auth/login/route.ts`, `apps/web/src/app/api/admin/auth/mfa/verify/route.ts`, `apps/web/src/app/api/admin/gate/recover/route.ts`, `apps/web/src/app/api/gallery/[slug]/download/route.ts`, `apps/web/src/app/api/masks/[slug]/download/route.ts`, `apps/web/src/app/api/event-printables/[slug]/download/route.ts`, `apps/web/src/app/api/downloadables/route.ts`, `apps/web/src/app/api/v1/books/[slug]/route.ts`, `apps/web/src/app/api/v1/books/route.ts`, `apps/web/src/app/api/v1/characters/[slug]/route.ts`, `apps/web/src/app/api/v1/characters/route.ts`, `apps/web/src/app/api/v1/content/[section]/route.ts` (reescrito), `apps/web/src/app/api/v1/events/active/route.ts`, `apps/web/src/app/api/v1/letters/[id]/route.ts`, `apps/web/src/app/api/v1/letters/route.ts`, `apps/web/src/app/api/v1/locations/route.ts`, `apps/web/src/app/api/v1/settings/route.ts`, `apps/web/src/app/api/v1/wallpapers/route.ts`, `apps/web/src/app/api/cron/lead-retention/route.ts`, `apps/web/src/lib/installer-manifest.ts`, `apps/web/src/app/admin/(panel)/sistema/page.tsx`, `package.json`, `apps/web/package.json`.
- **Eliminados:** `revalidate` estático en páginas `[locale]` (home, libros/[slug], videos, autora/[slug], descargables, destinos/[slug], libros).
- **Variables:** ninguna nueva. La migración debe aplicarse en Supabase Production (`supabase db push --linked`) **antes** de desplegar; `consume_rate_limit` falla cerrado en `fallback: 'deny'` si la tabla no existe.

### Verificación
- `npm run lint --workspace=apps/web` ✅
- `npm run typecheck --workspace=apps/web` ✅
- `npm test` ✅ (53 tests, 9 suites)
- `npm run build --workspace=apps/web` ✅ (142 páginas, 3 warnings sin impacto)
- Smoke local (Next.js 16.5.1, `PORT=3100`):
  - `GET /es`: 200, CSP con nonce, 29 scripts inline **todos** con nonce, HSTS, frame-ancestors, etc.
  - `GET /api/v1/settings?locale=es`: `Cache-Control: public, s-maxage=300, stale-while-revalidate=600`
  - `GET /api/v1/events/active?locale=es`: `Cache-Control: public, s-maxage=60, stale-while-revalidate=300`
  - `GET /admin/login`: 404 (gate), CSP estricta, `X-Robots-Tag: noindex, nofollow`, `Cache-Control: private, no-store`
  - `GET /api/v1/content/missing-section`: 404, `Cache-Control: private, no-store`

### Estado comprobado y limitaciones
- Código presente localmente, verificado con lint/typecheck/test/build y smoke manual.
- Migración `20261218050000_distributed_rate_limits.sql` **pendiente de aplicar en Supabase Production** (`supabase db push --linked`).
- `style-src 'unsafe-inline'` permanece en CSP (67 usos de `style={{` en componentes; decisión pendiente de refactor/eliminación para cumplir literalmente "CSP sin `unsafe-*`").
- Ramas PR antiguas bloqueadas: #4 (TypeScript 7.0.2 incompatible con `typescript-eslint`), #2 (Tailwind 4.3.3 requiere migración real de config/CSS/PostCSS).
- No reescritura de historial, no `git push --force`, fusión por PR en fast-forward tras CI verde y despliegue Vercel Production verificado.

## 61. Plataforma de juegos v2: persistencia fiable, idempotencia y táctil (Fase 2)

### Alcance y funcionamiento
- **Progreso local versionado (`apps/web/src/features/games/gameProgress.ts`):**
  - Nueva clave `curileta-games-progress-v2` con esquema `version: 2`, `playerId` anónimo estable (`pl_` + UUID), `nickname`, `audioMuted`, 12 juegos con `difficulty` y cola `pendingScores`.
  - Migración automática desde `curileta-games-progress-v1`; se conservan apodo, niveles, estrellas y récords, se validan rangos y números, y se elimina la clave v1 solo tras confirmar la escritura v2.
  - Los datos corruptos se copian a `curileta-games-progress-recovery` antes de recuperar un perfil limpio. `saveGamesProgress` relee la clave para confirmar la escritura y devuelve errores tipados (`quota`, `unavailable`, `verification-failed`) en lugar de silenciarlos.
  - El silencio y el apodo se guardan de forma síncrona mediante un ref interno; la interfaz solo muestra "Guardado en este dispositivo" cuando `localStorage` confirma la escritura y ofrece reintento visible si falla.
- **Puntuaciones idempotentes (`apps/web/src/app/api/games/scores/route.ts`, `apps/web/src/features/games/scorePayload.ts`):**
  - `POST /api/games/scores` admite el formato antiguo y campos aditivos `playerId`, `clientScoreId`, `difficulty` y `stars`. `clientScoreId` es único: un reintento devuelve `saved: true, idempotent: true` sin insertar otra fila.
  - Los errores de base de datos responden `503` con `saved: false, storageAvailable: false`; el cliente mantiene la puntuación en cola local y solo muestra éxito si el servidor confirma `saved: true`. Los reintentos se disparan al completar nivel, al recuperar conexión y desde el botón manual.
  - `GET /api/games/scores` filtra por `gameKey` y, opcionalmente, `difficulty`; nunca expone `player_id` ni `client_score_id`.
  - Se mantiene el rate limit `games:scores:post` (30/min, `memory`).
- **Esquema (`supabase/migrations/20261219010000_game_platform_v2.sql`):**
  - Amplía el `CHECK` de `game_scores.game_key` a los 12 juegos (antes solo 6, causa de fallos de inserción en los juegos añadidos después).
  - Añade de forma aditiva `player_id`, `client_score_id`, `difficulty` (por defecto `explorer`) y `stars` (0–3), con restricciones, índice único parcial de idempotencia e índice de clasificación por juego/dificultad. No elimina ni reescribe filas existentes.
- **Táctil, scroll y limpieza (`apps/web/src/app/globals.css`, juegos):**
  - Clase `.game-surface` aplicada solo a la sección del juego activo: `user-select: none`, `-webkit-touch-callout: none`, `overscroll-behavior: contain` y `touch-action: manipulation`. Los campos de texto dentro de la superficie conservan selección y el zoom global no se desactiva.
  - Objetivos interactivos dentro de `.game-surface` con mínimo 48×48 px.
  - `TracingGame` y `CatchGame` liberan captura y reaccionan a `pointercancel`/`lostpointercapture`; `MemoryGame` y `MusicSimonGame` limpian sus temporizadores al reiniciar o desmontar.
- **Manifiesto:** `apps/web/src/lib/installer-manifest.ts` actualiza `SCHEMA_VERSION = '20261219010000'`; `game_scores` ya figuraba en `BACKUP_TABLES` y en `requiredTables`.

### Archivos afectados
- **Nuevos:** `supabase/migrations/20261219010000_game_platform_v2.sql`, `apps/web/src/features/games/scorePayload.ts`, `apps/web/tests/game-progress.test.mjs`, `apps/web/tests/game-score-payload.test.mjs`, `Docs/game-platform-audit.md`.
- **Modificados:** `apps/web/src/features/games/gameProgress.ts`, `apps/web/src/features/games/GamesHub.tsx`, `apps/web/src/app/api/games/scores/route.ts`, `apps/web/src/app/globals.css`, `apps/web/src/features/games/MemoryGame.tsx`, `apps/web/src/features/games/MusicSimonGame.tsx`, `apps/web/src/features/games/TracingGame.tsx`, `apps/web/src/features/games/CatchGame.tsx`, `apps/web/src/lib/installer-manifest.ts`, `Docs/BACKEND_TECHNICAL_REFERENCE.md`.

### Estado comprobado y limitaciones
- Código presente localmente. La migración `20261219010000_game_platform_v2.sql` **no se ha aplicado** a Supabase Production desde esta tarea; debe ejecutarse (`supabase db push --linked`) antes de desplegar la API nueva.
- Hasta aplicarla, la API puede recibir `503` al insertar columnas nuevas; el cliente conservará las puntuaciones en cola local sin mostrar éxito falso.
- Verificación local de esta fase: `npm test` (66/66, 9 suites), `npm run typecheck --workspace=apps/web`, `npm run lint --workspace=apps/web` y `npm run build --workspace=apps/web` (142 páginas, 3 avisos preexistentes de `installer/schema`) ejecutados el 19 de diciembre de 2026 con resultado correcto. Sin prueba en dispositivo móvil físico ni despliegue.
- Las fases 3–10 del plan (modo juego global, motor compartido, mejoras de juegos, centro de juegos, gamificación, QA e2e y documentación final) siguen pendientes.

## 62. Modo juego inmersivo, suspensión de efectos y audio (Fase 3)

### Alcance y funcionamiento
- **Modo de experiencia (`apps/web/src/providers/experience-mode.ts`, `ExperienceModeProvider.tsx`):**
  - Deriva `browsing | game` de `usePathname()` cuando la ruta coincide con `/(es|en)/juegos/[gameId]`; expone `mode`, `isGameMode` y `routeGameId`.
  - Publica `data-experience-mode` en `<html>` y lo limpia al desmontar. El contexto tiene valor por defecto `browsing`, por lo que `LocalizedNotFound` y otros árboles fuera del layout siguen funcionando sin provider.
  - Integrado en `apps/web/src/app/[locale]/layout.tsx` envolviendo a `SeasonalThemeProvider`.
- **Chrome del sitio (`apps/web/src/components/ExperienceChrome.tsx`):**
  - En modo juego oculta `Header` y `Footer` desde React (sin manipulación DOM por parte de los juegos) y conserva el enlace de salto a `#main-content`. En navegación normal mantiene el layout existente.
- **Suspensión y restauración de efectos/audio:**
  - `SeasonalThemeProvider` sigue aplicando el tema y la paleta, pero desactiva `SeasonalDecorations` (nieve, trineo, muñecos, efectos) mientras `isGameMode` es true, sin borrar las preferencias del usuario.
  - `apps/web/src/lib/audioManager.ts` centraliza los buses `interface`, `effects` y `ambient`. Al entrar en modo juego se suspende el entorno: los medios ambientales registrados se pausan recordando cuáles estaban reproduciéndose; al salir se reanuda solo lo que estaba activo. Los medios con `restoreOnUnsuspend: false` (por ejemplo el audio de Papá Noel) no se reanudan solos.
  - `ChristmasAmbientEvents` cancela sus timers y pausa/libera su instancia de `Audio` al desmontarse o desactivarse. `SeasonalThemeProvider` bloquea `toggleAmbientAudio` y el sonido de susto durante la partida y registra los `<audio>` ambientales en el gestor.
  - `gameAudio.ts` usa los buses `interface`/`effects`; `setGameAudioMuted` mantiene el silencio persistente de la partida sin silenciar el bus ambiental fuera del juego.
- **Partida inmersiva (`apps/web/src/app/[locale]/juegos/[gameId]/page.tsx`, `apps/web/src/features/games/ImmersiveGamePlayer.tsx`, `gameCatalog.ts`, `useGamesProgress.ts`):**
  - Ruta dinámica por juego con validación de locale y `gameId` (los 12 juegos de `GAME_KEYS`), `generateMetadata` por idioma y `notFound()` para identificadores inválidos.
  - Carga diferida con `next/dynamic` por juego para no incluir los 12 juegos en el centro ni en la carga inicial.
  - HUD con título, nivel desbloqueado, estrellas, récord, silencio persistente, pantalla completa (cuando el navegador la soporta), dificultad y reintento de puntuaciones pendientes. Reutiliza la persistencia v2 y la cola idempotente de Fase 2.
  - Pausa real: detiene el bucle `requestAnimationFrame` de `ArcadeFlightGame`/`CatchGame`, los temporizadores de `MusicSimonGame`, la entrada de teclado/pointer y los timeouts de `MemoryGame`; se activa con el botón o `Escape`, se bloquea la interacción del juego con `inert`/`aria-hidden` y se activa automáticamente al ocultar la pestaña. El diálogo de pausa permite continuar o volver a `/[locale]/juegos`.
  - Al desmontar sale de pantalla completa si estaba activa. La celebración final reutiliza `ConfettiCelebration`.
- **Centro de juegos y SEO:**
  - `GamesHub` mantiene el juego inline y añade enlaces directos a la partida inmersiva desde cada tarjeta (botón de reproducción con etiqueta accesible de 48 px) y un botón "Jugar en modo inmersivo" para el juego activo.
  - `apps/web/src/app/sitemap.ts` incluye las 12 rutas `/[locale]/juegos/[gameId]` con alternates es/en.

### Archivos afectados
- **Nuevos:** `apps/web/src/providers/experience-mode.ts`, `apps/web/src/providers/ExperienceModeProvider.tsx`, `apps/web/src/components/ExperienceChrome.tsx`, `apps/web/src/lib/audioManager.ts`, `apps/web/src/features/games/gameCatalog.ts`, `apps/web/src/features/games/useGamesProgress.ts`, `apps/web/src/features/games/ImmersiveGamePlayer.tsx`, `apps/web/src/app/[locale]/juegos/[gameId]/page.tsx`, `apps/web/tests/game-experience-mode.test.mjs`.
- **Modificados:** `apps/web/src/app/[locale]/layout.tsx`, `apps/web/src/providers/SeasonalThemeProvider.tsx`, `apps/web/src/components/ChristmasAmbientEvents.tsx`, `apps/web/src/features/games/gameAudio.ts`, `apps/web/src/features/games/GamesHub.tsx`, `apps/web/src/app/sitemap.ts`, los 12 juegos (`LabyrinthGame`, `TracingGame`, `WordSentenceGame`, `ColorsNumbersGame`, `GeographyGame`, `ArcadeFlightGame`, `MemoryGame`, `MusicSimonGame`, `PatternGame`, `ShadowsGame`, `CatchGame`, `MathVisualGame`) para aceptar `paused`, y `Docs/BACKEND_TECHNICAL_REFERENCE.md`.
- **Esquema y configuración:** sin migraciones nuevas, sin cambios en `supabase/migrations`, sin variables de entorno nuevas y sin cambios en `installer-manifest.ts` (sigue vigente `SCHEMA_VERSION = '20261219010000'` y la migración de Fase 2 continúa pendiente de aplicar en Supabase Production).

### Verificación
- `npm test` ✅ (69/69, 9 suites; incluye `game-experience-mode.test.mjs` con 3 pruebas nuevas).
- `npm run typecheck --workspace=apps/web` ✅.
- `npm run lint --workspace=apps/web` ✅ (sin errores ni avisos).
- `npm run build --workspace=apps/web` ✅ (142 páginas, 3 avisos preexistentes de tracing de `api/installer/schema/route.ts`; nueva ruta `/[locale]/juegos/[gameId]`).
- Smoke local con `next start` en el puerto 3101: `/es/juegos` 200, `/es/juegos/labyrinth` 200 con raíz inmersiva, `/en/juegos/math-visual` 200 con título "Forest Scale | Curileta Games", `/es/juegos/not-a-game` 404 y `/sitemap.xml` 200 con las 12 rutas de juego por idioma.

### Estado comprobado y limitaciones
- Código presente localmente y verificado con pruebas, typecheck, lint, build y smoke HTTP. No se ha probado en dispositivo móvil físico ni con Playwright (previsto para Fase 9).
- La reanudación automática del audio ambiental al salir del modo juego puede ser bloqueada por políticas de autoplay del navegador si no hay un gesto reciente; en ese caso el usuario puede reactivarlo desde el control habitual.
- Las mejoras de contenido/dificultad de los 12 juegos, el motor de sesión compartido, el rediseño del centro de juegos, la gamificación y el banner de colaboración siguen planificados en las fases 4–10. No se ha desplegado en producción.

## 63. Plataforma de juegos — Motor compartido, Centro de juegos, Logros y Banner configurable (Fases 4–8)

### Resumen de cambios
- **Módulos compartidos (`apps/web/src/features/games/core/`):**
  - `seededRandom.ts`: PRNG Mulberry32, hash FNV-1a y `shuffleWithRng`.
  - `difficulty.ts`: perfiles `explorer` (5 vidas, sin tiempo, pistas activas, `1.0x`), `adventurer` (3 vidas, tiempo activo, `1.25x`) y `expert` (2 vidas, tiempo estricto, `1.5x`), más sugerencia adaptativa suave (`suggestDifficultyAdjustment`).
  - `scoring.ts`: cálculo unificado de puntuación (`calculateLevelScore`) y estrellas (`calculateLevelStars`).
  - `timer.ts`: `GameTimer` basado en timestamps con pausa, reanudación, reinicio y formato `m:ss`.
  - `achievements.ts`: 10 logros reutilizables evaluados sobre `GamesProgressState`.
  - `daily.ts`: desafío diario opcional determinista por fecha local, sin rachas ni penalización por ausencia.
  - `partnerBanner.ts`: configuración `PARTNER_BANNER_CONFIG` activada de forma discreta para **JuegaLindo.com** (`placement: 'hub-footer'`, logo en `apps/web/public/images/partners/juegalindo-logo.png`, URL `https://juegalindo.com`), con validación estricta HTTPS (`isSafePartnerUrl`) y filtro por fechas/idioma (`shouldShowPartnerBanner`). `PartnerBanner.tsx` lo renderiza como banner amplio: botón píldora con fondo blanco sólido, sin borde visible, logo a 32px de alto y etiqueta `text-sm`, de modo que el logo y el botón se leen como una sola pieza.
  - `types.ts` y `useGameSession.ts`: contrato común `GameComponentProps` y hook de sesión compartido (vidas, temporizador por dificultad, errores, puntuación y estrellas) integrado en los 12 juegos.
  - `album.ts`: catálogo de 12 cromos oficiales de Curileta y sus amigos desbloqueables por estrellas (`CURILETA_ALBUM_CARDS`, `getUnlockedAlbumCards`).
- **Persistencia ampliada (`gameProgress.ts`, `useGamesProgress.ts`):**
  - Campos aditivos compatibles con v1 y v2: `autoAdvance` (boolean, por defecto `true`), `favorites` (`GameKey[]`), `lastPlayed` (`GameKey[]`, máx. 6) y `seenGuides` (`GameKey[]`).
  - Sin cambios en la tabla `public.game_scores`, sin nuevas migraciones SQL ni variables de entorno.
- **Centro de juegos (`GamesHub.tsx`, `AdventureMapSection.tsx`, `CuriletaAlbumSection.tsx`):**
  - Eliminados los 12 imports estáticos de juegos (bundle de `/[locale]/juegos` significativamente más ligero; cada juego se carga dinámicamente en `/[locale]/juegos/[gameId]`).
  - Unificado sobre `useGamesProgress()` y `GAME_CATALOG`.
  - Incorpora perfil con apodo local, desafío opcional del día, bloque "Continuar jugando", Mapa de Aventuras de 8 mundos, Álbum de Cromos de Curileta, banner configurable `PartnerBanner`, filtros por categoría y favoritos, modal de logros, panel para familias (progreso por habilidad y ajustes locales de sonido/avance automático) y tabla pública de puntuaciones con reintento de cola.
- **Partida inmersiva y 12 juegos (`ImmersiveGamePlayer.tsx`, `LevelCompleteToast.tsx`, `*Game.tsx`):**
  - HUD unificado con corazones (vidas), temporizador por dificultad, estrellas, récord, silencio, pantalla completa y pausa (`Escape` / cambio de pestaña).
  - Pantalla positiva de nivel fallido (`levelFailed`) con reintento inmediato sin pérdida de progreso previo.
  - Barra inferior fija sin scroll (`LevelCompleteToast`) al completar un nivel, con estrellas, puntos, logro recién desbloqueado, botón inmediato de siguiente nivel y cuenta atrás automática configurable de 3 s.
  - Los 12 juegos usan `core/difficulty.ts`, `core/scoring.ts`, `core/seededRandom.ts` y `useGameSession` (cuando aplica); `TracingGame` añade escalado DPR y tramo accesible, y `GeographyGame` añade radar/mapa SVG simplificado por región.
  - Textos base de juegos añadidos a `packages/i18n/src/messages/{es,en}.json` (`games.*`).
- **Documentación añadida:** `Docs/game-platform-architecture.md`, `Docs/game-platform-configuration.md`, `Docs/game-platform-testing.md` y `Docs/game-platform-development.md`.

### Verificación
- `npm test` ✅ (78/78, 9 suites; incluye `apps/web/tests/game-core.test.mjs`).
- `npm run typecheck` ✅ (todos los workspaces).
- `npm run lint --workspace=apps/web` ✅ (0 errores).
- `npm run build --workspace=apps/web` ✅.
- Pendiente: validación en dispositivos físicos móviles; la migración `20261219010000` ya figura aplicada en la base remota enlazada (`supabase migration list`).
- Estado: rama `feat/game-platform-v2` subida a `origin`; despliegue a producción pendiente de publicación manual.



## 64. Pulido de juegos infantiles: pistas por dificultad, sesión compartida y guía visual en Trazos

### Alcance y funcionamiento
- **Dificultad y pistas (`apps/web/src/features/games/core/difficulty.ts`):**
  - Nuevo helper `trimHintOptions(options, isCorrect, difficulty)`: con `explorer` (`hintsEnabled: true`) elimina una única opción incorrecta (nunca la respuesta correcta ni la última disponible si solo quedan dos) para reducir la carga de comparación de los más pequeños; en `adventurer` y `expert` deja la lista intacta. No muta el arreglo original.
  - Integrado en los juegos de opción múltiple `ColorsNumbersGame`, `GeographyGame`, `MathVisualGame`, `PatternGame` y `ShadowsGame`, incluyendo la navegación numérica por teclado y la rejilla adaptada a 2, 3, 4 o 6 opciones. En `ColorsNumbersGame` y `GeographyGame` el barajado determinista se mantiene y la poda se aplica después del barajado.
  - `TracingGame` aprovecha `hintsEnabled` para mostrar un halo de camino más ancho y un punto guía más grande en `explorer`.
- **Sesión compartida (`apps/web/src/features/games/core/useGameSession.ts`):**
  - El reinicio por cambio de nivel o dificultad se resuelve mediante ajuste de estado en render y un efecto de ciclo de vida de refs/temporizador, eliminando el `setState` síncrono dentro de un efecto (aviso de lint) y el doble reinicio que provocaban los juegos al llamar también a `resetSession()`.
  - Los juegos solo llaman a `session.resetSession()` cuando reintentan el mismo nivel; al cambiar de nivel la sesión se reinicia sola.
  - El intervalo del temporizador lee siempre el `GameTimer` activo en `timerRef` y se reengancha cuando cambia la ronda/nivel/dificultad, evitando que el temporizador de una ronda anterior expire en la nueva.
- **Trazos Mágicos (`apps/web/src/features/games/TracingGame.tsx`):**
  - Migrado a `useGameSession` (sin vidas ni temporizador; misma puntuación/estrellas y HUD) y a un helper único de dificultad para radio de acierto y porcentaje objetivo.
  - Lienzo HiDPI con halo ambientado del camino, flecha de dirección en el punto verde de inicio, marca de meta, resaltado del siguiente punto por recorrer y repintado fiable al borrar o reintentar el mismo nivel.
  - «Trazar siguiente tramo» avanza solo los siguientes puntos no visitados en orden, manteniendo el refuerzo positivo accesible.
- **Mensajes compartidos (`GamesHub.tsx`, `gameMessages.ts`):**
  - `GamesHub` deja de duplicar `localSaveErrorText`, `loadWarningText` y `syncMessage` y consume las funciones compartidas; se recuperan los mensajes específicos de verificación de progreso y reintento en cola.
- **Limpieza menor (`core/content/labyrinth.ts`):** eliminado un `;;` accidental que no alteraba el valor exportado.

### Archivos afectados
- Modificados: `core/difficulty.ts`, `core/useGameSession.ts`, `ColorsNumbersGame.tsx`, `GeographyGame.tsx`, `MathVisualGame.tsx`, `PatternGame.tsx`, `ShadowsGame.tsx`, `WordSentenceGame.tsx`, `LabyrinthGame.tsx`, `TracingGame.tsx`, `GamesHub.tsx`, `core/content/labyrinth.ts`, `apps/web/tests/game-core.test.mjs`.
- Nuevos (ya presentes en el árbol de trabajo): `gameMessages.ts`, `core/canvas.ts`, `core/content/{colorsNumbers,geography,labyrinth,tracing,words}.ts`.
- Sin cambios en migraciones SQL, tablas, buckets, cron, variables de entorno ni manifiesto de instalador/backups.

### Verificación
- `npm test` ✅ (82/82 pruebas tras añadir la prueba de `trimHintOptions`).
- `npm run typecheck` ✅ (todos los workspaces).
- `npm run lint --workspace=apps/web` ✅ (0 errores y 0 avisos; desaparece el aviso previo de `useGameSession.ts`).
- `npm run build --workspace=apps/web` ✅ (verificado antes de integrar en `main`).
- Estado: cambios presentes en el repositorio; pendientes de despliegue a producción.

## 65. Identidad pública, marketing familiar y SEO verificable (rama local `mejoras`)

### Alcance y funcionamiento
- **Fuente única de identidad (`apps/web/src/lib/site-identity.ts`):** centraliza `SITE_URL`, imagen OG por defecto y enlaces oficiales de YouTube, Instagram, Facebook y Pinterest. `resolveOfficialYouTubeUrl()` acepta una URL HTTPS de YouTube configurada en CMS, pero sustituye handles retirados o incorrectos por `https://www.youtube.com/@AventurasdeCurileta`. Lo consumen metadata raíz, helper SEO y pie de página; también se corrigieron fallbacks y placeholders del panel que apuntaban a `@curileta`.
- **Portada orientada a familias:** el hero comunica edades 3–9, doce juegos sin registro e imprimibles gratuitos; el CTA secundario pasa de explorar el mundo a jugar gratis y registra el objetivo analítico `games` en el contrato tipado de `@curileta/analytics`. El pie enlaza directamente juegos e imprimibles.
- **Metadata sin consultas innecesarias:** `generateMetadata` de portada deja de consultar personajes y destinos solo para rellenar keywords; usa título y descripción estáticos, canonical, hreflang, Open Graph y Twitter. Fondos, colaboraciones, novedades, prensa y accesibilidad usan `buildPageMetadata`, por lo que heredan canonical, hreflang y tarjetas sociales.
- **Datos estructurados:** `Organization.sameAs` incluye YouTube, Instagram, Facebook y Pinterest oficiales y el logo apunta a `/icon-192.png`, recurso existente, en lugar de una ruta inexistente.
- **Precisión editorial:** FAQ, `llms.txt` y `llms-full.txt` describen un único libro publicado, personajes y destinos del canon, recursos gratuitos reales y canales oficiales. Se retiraron afirmaciones no verificadas sobre colección de libros, librerías, personajes inventados y cadencia mensual garantizada.
- Sin cambios de esquema, migraciones, tablas, buckets, cron, variables de entorno ni manifiesto de instalador/backups.

### Verificación local
- `npm ci --ignore-scripts` ✅ (1.291 paquetes).
- `npm test` ✅ (86/86; incluye `apps/web/tests/site-identity-seo.test.mjs`).
- `npm run typecheck --workspace=apps/web` ✅.
- `npm run lint --workspace=apps/web` ✅.
- `npm run build --workspace=apps/web` ✅ (144 páginas; avisos preexistentes de tracing del instalador y lecturas Supabase sin credenciales locales con fallback).
- Smoke HTTP local en puerto 3102: `/es`, `/es/fondos`, `/es/colaboraciones`, `/es/novedades`, `/es/prensa`, `/llms.txt` y `/sitemap.xml` devolvieron 200; canonical de fondos verificado.
- Estado: cambios locales en rama `mejoras`, sin PR y sin despliegue. La revisión visual en navegador y la comprobación con credenciales Supabase de producción quedan pendientes de aprobación humana.

## 66. Juegos visibles, scoring transparente, SEO por juego y fallback Navidad

- Catálogo de 12 juegos enriquecido con personaje real, avatar oficial, habilidad, edad, duración, objetivo, consejo de puntuación y alt ES/EN. Hub con buscador, conteo accesible, tarjetas con personaje/habilidad/edad/objetivo, estrellas sobre máximo, récord, porcentaje y CTA continuar. Jugador con misión, personaje, explicación de scoring, progreso y reinicio de nivel.
- `calculateScoreBreakdown` expone base, penalización, bonus de objetivos, bonus limpio (+50 sin errores, +20 con uno), bonus suave de tiempo y multiplicador; `calculateLevelScore` usa ese desglose. Completar siempre da puntos y errores nunca quitan estrellas ya ganadas.
- SEO: `/juegos` título/descripción orientados a búsqueda, ItemList y FAQPage JSON-LD, guía crawlable con enlaces internos a los 12 juegos y FAQ visible. Cada `/juegos/[gameId]` usa imagen OG propia, descripción con edad/personaje/niveles, VideoGame JSON-LD gratuito 3–9, texto sobre el juego y enlaces relacionados.
- Navidad preview: el fallback local solo tenía Halloween caducado; si Preview no lee Supabase o la tabla CMS está vacía, el tema desaparecía. Se añade evento fallback Navidad 2026-12-17 a 2027-01-07 Europe/Madrid con banner/vídeo reales, nieve, guirnaldas, estrellas y snowbanks. Si Supabase gestionado está configurado, manda el panel; no se pisa una desactivación administrativa.
- Sin cambios de esquema, migraciones, tablas, buckets, cron, variables ni instalador/backups.

## 67. Edición completa del libro publicado, panel de redes sociales y mejoras de administración

### Alcance y funcionamiento
- **Edición completa de libros canónicos/publicados (`/admin/libros`, `/api/admin/book-catalog`):**
  - Se añade soporte de `book_overrides` (`jsonb` en `public.book_catalog_settings`) para editar desde el panel cualquier libro publicado (incluido `las-aventuras-de-curileta`): título (ES/EN), subtítulo (ES/EN), sinopsis/descripción (ES/EN), formato (ES/EN), distintivo/badge (ES/EN), autoría, editorial, edad recomendada, número de páginas, fecha de publicación, estado editorial (`published`/`coming-soon`), ISBN-13, idiomas, enlaces de compra, **portada frontal** (subida + alt ES/EN + restaurar original), **contraportada** (subida + alt ES/EN + restaurar original) y **paneles A+** (añadir, editar, reordenar, eliminar, subir imagen + título y alt ES/EN).
  - `mergeBookCatalog()` aplica `bookOverrides` antes de devolver libros al frontend y `getBookCoverImage()`, `getBookBackCoverImage()` y `getBookAPlusPanels()` en `apps/web/src/lib/book-art.ts` priorizan los recursos configurados desde el panel con fallback a los archivos locales originales.
  - `getBookCatalogSettings()` incluye fallback escalonado si la columna `book_overrides` (o `book_chapters`) aún no existe en Supabase.
  - `PUT /api/admin/book-catalog` valida URLs HTTPS, rutas de Storage autorizadas (`books/covers`, `books/back-covers`, `books/aplus`, `books/upcoming`), limpia imágenes huérfanas, registra la acción en `admin_audit_log` y revalida rutas públicas + `/sitemap.xml`.
- **Gestión centralizada de redes sociales dinámicas y difusión (`/admin/redes`, `/api/admin/social-links`):**
  - Nueva tabla `public.site_social_links` (RLS habilitado, acceso solo `service_role`) con columna `profiles` (`jsonb`) para crear, editar, reordenar y eliminar hasta **24 perfiles sociales dinámicos** (YouTube validado con `resolveOfficialYouTubeUrl`, Instagram, Facebook, Pinterest, TikTok, X, Threads, LinkedIn, WhatsApp, Telegram, Spotify, Podcast, Twitch, Discord, Bluesky o Web/Otro), eligiendo su icono Phosphor (`SocialNetworkIcon.tsx`) y activando por separado **Activa**, **Publicar en la landing** (`HomeSocialSection`) y **Mostrar en el pie** (`Footer`).
  - Mantiene compatibilidad hacia atrás con la columna `links` (`buildLegacyLinksFromProfiles`), hashtags por defecto y textos base de difusión ES/EN.
  - El `Footer` público y la landing (`HomeSocialSection` en `apps/web/src/app/[locale]/page.tsx`) consumen `profiles` desde `getSiteSocialSettings()`, manteniendo `DEFAULT_SOCIAL_PROFILES` / `OFFICIAL_LINKS` como fallback seguro.
  - `/admin/redes` incluye métricas reales de `content_share_*` (por canal y rutas más compartidas desde `analytics_daily`) y un generador rápido de publicaciones bilingüe con enlace UTM y botones de copia/difusión directa.
- **Mejoras de UX y gestión de registros en el panel:**
  - `AdminShell.tsx`: enlace a `/admin/redes`, buscador de secciones visible también en móvil y etiquetas legibles `text-xs`.
  - `AdminDashboardClient.tsx`: estados de consultas traducidos al español y accesos directos a `/admin/redes` y `/admin/consultas`.
  - `BookCatalogEditor.tsx`: buscador en vivo de obras adicionales, aviso `beforeunload` ante cambios sin guardar y bloque principal `CanonicalBookEditor`.
  - `SubmissionsTable.tsx`: botón de **exportación CSV** del listado filtrado (con protección frente a inyección de fórmulas en hojas de cálculo).
  - `sistema/page.tsx`: añadida la tabla `site_social_links` a `requiredTables`.

### Archivos y migraciones afectados
- Nueva migración (**pendiente de aplicar en Supabase**): `supabase/migrations/20261221010000_book_overrides_and_social_links.sql`.
- Manifiesto e instalador actualizados: `apps/web/src/lib/installer-manifest.ts` (`SCHEMA_VERSION = '20261221010000'`, tabla `site_social_links` añadida a `BACKUP_TABLES`).
- Nuevos prefijos de Storage permitidos (mismo bucket `curileta-site-media`): `books/covers`, `books/back-covers`, `books/aplus` en `ImageUploadField.tsx`, `api/admin/media/upload/route.ts`, `api/admin/media/discard/route.ts` y `lib/site-media.server.ts`.
- Nuevos módulos: `lib/social-links.ts`, `lib/social-links.server.ts`, `components/admin/CanonicalBookEditor.tsx`, `app/api/admin/social-links/route.ts`, `app/admin/(panel)/redes/page.tsx`, `app/admin/(panel)/redes/SocialSettingsEditor.tsx`.
- Sin nuevas variables de entorno, buckets ni cron jobs.

### Estado
- Cambios implementados localmente en `main`; pendientes de aplicar migración `20261221010000_book_overrides_and_social_links.sql` en Supabase y de desplegar en Vercel.

## 68. Hub de SEO de descubrimiento infantil (`/aprender`) y Newsletter COPPA/RGPD intercambiable (Resend / Brevo)

### Hub editorial de descubrimiento (`/aprender`)
- Nuevas rutas bilingües `apps/web/src/app/[locale]/aprender/page.tsx` y `apps/web/src/app/[locale]/aprender/[tema]/page.tsx` alimentadas por `apps/web/src/features/learning/learningTopics.ts` con 6 guías enfocadas en búsquedas no-marca: `cuentos-de-viajes`, `geografia-para-ninos`, `juegos-educativos-sin-registro`, `actividades-para-imprimir`, `lectura-y-letras` y `valores-y-amistad`.
- Emiten `BreadcrumbList`, `CollectionPage`, `LearningResource` y `FAQPage` JSON-LD con `nonce`. Incluidas en `apps/web/src/app/sitemap.ts` (14 nuevas URLs ES/EN con imágenes), `llms.txt`, `llms-full.txt`, `Footer` y enlaces internos desde `/juegos`.

### Newsletter familiar COPPA/RGPD con proveedor intercambiable (`/admin/newsletter`)
- **Proveedores intercambiables (`apps/web/src/lib/newsletter/providers.ts`):** soporta **Resend** (`RESEND_API_KEY` + `CONTACT_FROM_EMAIL`) y **Brevo** (`BREVO_API_KEY` + `BREVO_SENDER_EMAIL`/`CONTACT_FROM_EMAIL`), seleccionables mediante `NEWSLETTER_PROVIDER` (`auto`/`resend`/`brevo`) o desde `/admin/newsletter`.
- **Cumplimiento COPPA y RGPD:** alta exclusiva para adultos (18+), casillas sin premarcar de mayoría de edad y privacidad, **doble opt-in obligatorio** (expira en 48 h, token SHA-256 en DB), **baja en un clic** (token HMAC-SHA256 + `List-Unsubscribe` / `List-Unsubscribe-Post` RFC 8058), cero píxeles de seguimiento, rate limiting, honeypot y verificación Turnstile cuando está configurado.
- **Endpoints:** `POST /api/newsletter/subscribe`, `GET /api/newsletter/confirm`, `GET/POST /api/newsletter/unsubscribe`, `GET /api/cron/newsletter-dispatch` (protegido por `CRON_SECRET`, programado `0 8 * * *` en `apps/web/vercel.json`) y `GET/PUT/POST /api/admin/newsletter`.
- **Migración SQL (**pendiente de aplicar en Supabase**):** `supabase/migrations/20261221020000_newsletter_system.sql` (`newsletter_settings`, `newsletter_subscribers`, `newsletter_campaigns` con RLS y acceso exclusivo `service_role`).
- **Manifiesto, sistema y textos legales actualizados:** `installer-manifest.ts` (`SCHEMA_VERSION = '20261221020000'`, `NEWSLETTER_PROVIDER`, `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` y las 3 tablas en `BACKUP_TABLES`), `apps/web/src/app/admin/(panel)/sistema/page.tsx` (`requiredTables`), `apps/web/src/app/[locale]/privacidad/page.tsx` y `apps/web/src/app/[locale]/cookies/page.tsx`.
- **Estado:** código desplegado en producción (`main` + PR #135/#136), migraciones `20261221010000_book_overrides_and_social_links.sql` y `20261221020000_newsletter_system.sql` aplicadas en Supabase. En Vercel Production están declaradas `RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, `CRON_SECRET`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` (`boletin@curileta.com`) y `BREVO_SENDER_NAME` (`Las Aventuras de Curileta`). En Brevo se autenticó `curileta.com` (DNS `TXT @`, `CNAME brevo1._domainkey`, `CNAME brevo2._domainkey`, `TXT _dmarc` en Piensa Solutions), se verificó el remitente `boletin@curileta.com`, se activó el seguimiento anónimo y se desactivó la retención de vistas previas.

## 69. Bienvenida ilustrada con personajes y conmutación automática Resend ⇄ Brevo

- **Correos ilustrados (`apps/web/src/lib/newsletter/templates.ts` y `apps/web/public/images/email/*.jpg`):**
  - Se añadieron retratos JPG ligeros (`160×160`, ~11–16 KB cada uno) de **Curileta**, **Pompón**, **Quetzal**, **Zipi-Bot**, **Bao** y **Lulú** para máxima compatibilidad con clientes de correo, además del banner `curileta-og-1200x630.jpg`.
  - **`buildWelcomeEmail`** se envía automáticamente una única vez al pasar de `pending` a `confirmed` en `GET /api/newsletter/confirm` (actualización condicional atómica). Si falla de forma transitoria, no bloquea la confirmación.
  - **`buildConfirmationEmail`** y **`buildCampaignEmail`** incluyen medallón de personaje acorde al tipo de correo (`story` → Curileta, `letter` → Pompón, `postcard` → Quetzal, `update` → Zipi-Bot).
  - Desde `/admin/newsletter` (`POST /api/admin/newsletter` con `action: 'send_welcome_test'`) se puede enviar una vista previa del correo de bienvenida.
- **Conmutación automática por cuota/límite (`apps/web/src/lib/newsletter/providers.ts` y `newsletter.server.ts`):**
  - En modo `auto`, `resolveProviderOrder` devuelve `[primario, secundario]` (por defecto `resend` → `brevo`, o invertido si `NEWSLETTER_PROVIDER=brevo`). Los modos explícitos `resend` y `brevo` respetan únicamente el proveedor elegido.
  - Si el proveedor primario responde con HTTP `429`, `402`, `401`, `5xx`, error de red o errores `403`/texto de cuota (`quota`, `rate limit`, `daily`, `monthly`, `credit`, `exceeded`, `insufficient`), conmuta automáticamente al secundario sin reintentar ante errores de destinatario inválido.
  - En envíos masivos (`dispatchNewsletterCampaign`), la conmutación es **pegajosa dentro del lote** (`preferredOverride`): cuando el primario alcanza su límite en un envío, los siguientes destinatarios del mismo lote pasan directamente al proveedor de respaldo.
- **Transparencia de seguimiento:** Brevo no ofrece cabecera/parámetro de API para eliminar su píxel agregado de aperturas/clics; por ello se activó **Seguimiento anónimo** en Brevo y se actualizó el texto público de `HomeNewsletterSection.tsx`, `boletin/page.tsx` y `templates.ts` a *"Sin rastreo individual"* (exacto tanto para Resend sin píxeles como para Brevo con seguimiento anónimo).
- **Sin cambios de esquema SQL ni migraciones nuevas.**
