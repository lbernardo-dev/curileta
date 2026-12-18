# Manual de Uso del Instalador Web de Curileta (`/install`)

Esta guía explica paso a paso cómo empaquetar, instalar, configurar, migrar datos mediante backup y desplegar **Las Aventuras de Curileta** en un nuevo hosting o servidor usando el **Instalador Web (`/install`)**.

---

## 1. Requisitos previos en el nuevo hosting

- **Node.js 20+** y **npm 10+** (para compilar y ejecutar el monorepo Next.js).
- **Proyecto en Supabase** (nuevo o existente) con Postgres y Storage habilitados.
- **Opcional según integraciones que uses:**
  - Clave de **YouTube Data API v3** (`YOUTUBE_API_KEY`) para sincronización automática de canal, vídeos y listas.
  - Claves de **Cloudflare Turnstile** para protección anti-bot en formularios y votaciones.
  - Clave de **Resend** (`RESEND_API_KEY`) para envíos de contacto y recuperación por correo de la Puerta Secreta.

---

## 2. Cómo generar el paquete portátil del proyecto

Antes de subir el proyecto a otro servidor o guardarlo como respaldo completo, ejecuta en la raíz del repositorio:

```bash
node scripts/build-installer-package.mjs
```

Esto crea la carpeta **`dist/curileta-installer/`** con todo lo necesario listo para copiar:
- `apps/` y `packages/`: código fuente completo de la web y paquetes compartidos.
- `apps/web/public/`: todas las imágenes, ilustraciones de juegos, avatares de personajes, vídeos, audios y recursos estáticos.
- `supabase/migrations/` y `schema-bundle.sql`: todas las migraciones individuales y un único archivo SQL consolidado.
- `package.json`, `package-lock.json` y `README-INSTALL.txt`.

---

## 3. Cómo preparar la base de datos en un Supabase nuevo

1. Crea un nuevo proyecto en [Supabase](https://supabase.com/).
2. Abre el **SQL Editor** de tu nuevo proyecto.
3. Copia y ejecuta el contenido completo de **`schema-bundle.sql`** (generado por el script o descargable desde el Paso 1 / Paso 2 de `/install` como `curileta-schema-<version>.sql`).
   - Esto crea todas las tablas, políticas RLS, funciones RPC y buckets de Storage (`curileta-site-media` y `curileta-backups`).
4. En **Authentication → Users**, crea tu usuario administrador y asígnale rol `owner` en `public.admin_profiles` (si no estás restaurando un backup que ya lo incluya).

---

## 4. Arrancar la web y acceder al Instalador (`/install`)

### Caso A: Instalación nueva en un servidor virgen
1. Instala dependencias y compila la web:
   ```bash
   npm ci
   npm run build --workspace=web
   ```
2. *(Recomendado por seguridad)* Define una clave temporal de doble factor en el entorno del nuevo servidor antes de abrir `/install`:
   ```bash
   export INSTALLER_SETUP_TOKEN="tu-codigo-unico-de-instalacion"
   ```
3. Arranca el servidor:
   ```bash
   npm run start --workspace=web
   ```
4. Abre **`http://tu-dominio:3000/install`** en el navegador.
   - Si definiste `INSTALLER_SETUP_TOKEN`, verás primero una pantalla de verificación donde introducir ese código para desbloquear el asistente durante 6 horas.

### Caso B: Acceso en una instancia ya instalada (como producción)
- Por seguridad, cuando la web ya tiene configuradas `NEXT_PUBLIC_SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`, **`/install` bloquea cualquier acceso anónimo** y exige:
  1. Pasar por la **Puerta Secreta** (`/puerta/<codigo>`) si el enmascaramiento de `/admin` está activo.
  2. Haber iniciado sesión como **`owner`** con **Doble Factor (2FA · TOTP)** superado (`aal2`).
- También puedes abrirlo directamente desde **`/admin/sistema` → «Abrir Instalador Web»**.

---

## 5. Recorrido paso a paso por el Asistente (`/install`)

### Paso 1 · Entorno
- Muestra la **versión actual del esquema** (`SCHEMA_VERSION`), el número de tablas gestionadas y cuántas variables ya están activas en el servidor actual.
- Permite descargar en un clic el archivo **SQL consolidado** (`curileta-schema-<version>.sql`).

### Paso 2 · Base de Datos (Supabase)
- Introduce los datos de tu proyecto Supabase destino:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY`
  - `NEXT_PUBLIC_SUPABASE_IMAGE_HOST` (el dominio `*.supabase.co` sin `https://`)
- Pulsa **«Probar conexión y comprobar tablas»**: el instalador se conecta en tiempo real y verifica cada una de las tablas y buckets requeridos.

### Paso 3 · Dominio y Claves
- Configura `NEXT_PUBLIC_SITE_URL` (ej. `https://www.curileta.com`).
- Usa el botón **«Generar»** para crear automáticamente claves criptográficas seguras para:
  - `CRON_SECRET` (imprescindible para los cron jobs de YouTube y backups cada 24h).
  - `PREVIEW_SIGNING_SECRET` (vistas previas editoriales).
- Configura opcionalmente las variables de seguridad extra:
  - `ADMIN_GATE_SECRET` y `ADMIN_GATE_CODE` (firma y código de respaldo de la Puerta Secreta `/puerta/<codigo>`).
  - `INSTALLER_SETUP_TOKEN` (código 2FA para instalaciones vírgenes).

### Paso 4 · Integraciones y Analítica
- Completa solo las integraciones que vayas a usar:
  - **YouTube Data API v3:** `YOUTUBE_API_KEY`.
  - **Cloudflare Turnstile:** `NEXT_PUBLIC_TURNSTILE_SITE_KEY` y `TURNSTILE_SECRET_KEY`.
  - **Correo (Resend):** `RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, `CONTACT_TO_EMAIL`.
  - **Amazon Afiliados:** `NEXT_PUBLIC_AMAZON_AFFILIATE_TAG`.
  - **Google Analytics:** `NEXT_PUBLIC_GOOGLE_ANALYTICS_ENABLED` (`false` por defecto) y `NEXT_PUBLIC_GA_MEASUREMENT_ID`.
  - **Sanity Studio (opcional):** `SANITY_STUDIO_PROJECT_ID` y `SANITY_STUDIO_DATASET`.

### Paso 5 · Importar Backup de Base de Datos (`.json`)
1. En tu instalación anterior, entra en **`/admin/sistema` → «Copias de seguridad e Instalador Web»** y descarga el archivo `.json` de tu último backup (completo o incremental de 24h).
2. En el Paso 5 de `/install`, arrastra o selecciona ese archivo **`curileta-backup-*.json`**.
3. El asistente mostrará una vista previa con el tipo de copia, la versión del esquema y el recuento de registros por tabla.
4. Pulsa **«Restaurar backup en la base de datos»** para volcar todos los datos en el Supabase configurado en el Paso 2 mediante `upsert` seguro (sin duplicar registros).

> **Nota sobre archivos multimedia (Storage):** Los archivos subidos al bucket `curileta-site-media` (imágenes editoriales, audios de cartas, capítulos de libros y máscaras PDF) deben copiarse al bucket `curileta-site-media` del nuevo proyecto si cambias de proyecto Supabase.

### Paso 6 · Exportar `.env.production` y Desplegar
1. Pulsa **«Copiar .env»** o **«Descargar .env.production»**.
2. Coloca esas variables en tu nuevo hosting:
   - **Vercel:** en *Project Settings → Environment Variables* (los cron jobs de `apps/web/vercel.json` se activan automáticamente).
   - **VPS / Docker / Node.js:** guarda el archivo como `apps/web/.env.production`, ejecuta `npm run build --workspace=web` y reinicia el proceso. Si no usas Vercel, programa un cron del sistema diario que llame con `Authorization: Bearer <CRON_SECRET>` a:
     - `GET /api/cron/backup` (03:00 UTC — backup incremental 24h)
     - `GET /api/cron/lead-retention` (03:30 UTC — limpieza RGPD)
     - `GET /api/cron/youtube-sync` (05:00 UTC — sincronización YouTube)

---

## 6. Checklist final tras migrar

- [ ] Accede a `/admin/sistema` en el nuevo servidor y comprueba que todas las tablas muestran **«Disponible»**.
- [ ] Pulsa **«Backup incremental ahora»** para verificar que el almacenamiento en `curileta-backups` funciona correctamente.
- [ ] Activa tu **Doble Factor (2FA · TOTP)** en `/admin/sistema` escaneando el código QR.
- [ ] Activa la **Puerta Secreta** en `/admin/sistema` y guarda tu enlace `/puerta/<codigo>` en favoritos.
- [ ] Elimina `INSTALLER_SETUP_TOKEN` si era temporal para la instalación inicial.
