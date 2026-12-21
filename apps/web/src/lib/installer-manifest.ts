export interface InstallerEnvField {
  key: string;
  label: string;
  step: 'database' | 'site' | 'integrations' | 'analytics';
  required: boolean;
  secret?: boolean;
  placeholder: string;
  description: string;
  defaultValue?: string;
}

export interface BackupTableSpec {
  table: string;
  label: string;
  onConflict: string;
  incrementalColumn?: 'updated_at' | 'created_at' | 'day';
}

export const SCHEMA_VERSION = '20261221020000';

export const REQUIRED_STORAGE_BUCKETS = [
  { id: 'curileta-site-media', label: 'Biblioteca de medios y audios', public: false },
  { id: 'curileta-backups', label: 'Copias de seguridad del sistema', public: false },
] as const;

export const INSTALLER_ENV_FIELDS: InstallerEnvField[] = [
  {
    key: 'NEXT_PUBLIC_SUPABASE_URL',
    label: 'Supabase Project URL',
    step: 'database',
    required: true,
    placeholder: 'https://tuproyecto.supabase.co',
    description: 'URL pública de tu proyecto en Supabase.',
  },
  {
    key: 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    label: 'Supabase Anon / Publishable Key',
    step: 'database',
    required: true,
    placeholder: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    description: 'Clave pública (anon/publishable) del cliente.',
  },
  {
    key: 'SUPABASE_SERVICE_ROLE_KEY',
    label: 'Supabase Service Role Key',
    step: 'database',
    required: true,
    secret: true,
    placeholder: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    description: 'Clave privada de servicio usada exclusivamente en el servidor.',
  },
  {
    key: 'NEXT_PUBLIC_SUPABASE_IMAGE_HOST',
    label: 'Host de imágenes de Supabase',
    step: 'database',
    required: false,
    placeholder: 'tuproyecto.supabase.co',
    description: 'Dominio de Supabase Storage permitido por Next/Image.',
  },
  {
    key: 'NEXT_PUBLIC_SITE_URL',
    label: 'URL pública del sitio',
    step: 'site',
    required: true,
    placeholder: 'https://www.curileta.com',
    description: 'Dominio canónico de producción (para SEO, sitemap y enlaces).',
  },
  {
    key: 'CRON_SECRET',
    label: 'Secreto para tareas programadas (Cron)',
    step: 'site',
    required: true,
    secret: true,
    placeholder: 'Genera una clave aleatoria segura',
    description: 'Protege /api/cron/youtube-sync, /api/cron/backup y retención.',
  },
  {
    key: 'PREVIEW_SIGNING_SECRET',
    label: 'Secreto de firma de vistas previas',
    step: 'site',
    required: false,
    secret: true,
    placeholder: 'Clave aleatoria para borradores privados',
    description: 'Opcional para firmar enlaces temporales de vista previa editorial.',
  },
  {
    key: 'ADMIN_GATE_SECRET',
    label: 'Secreto de firma de Puerta Secreta (/admin)',
    step: 'site',
    required: false,
    secret: true,
    placeholder: 'Clave aleatoria para firmar la cookie de acceso a /admin',
    description: 'Firma HMAC de la cookie y cifrado AES-256-GCM del código. Recomendado dedicado; si falta, usa SUPABASE_SERVICE_ROLE_KEY o CRON_SECRET y falla cerrado si no hay ninguno.',
  },
  {
    key: 'ADMIN_GATE_CODE',
    label: 'Código de respaldo de Puerta Secreta (emergencia)',
    step: 'site',
    required: false,
    secret: true,
    placeholder: 'mi-codigo-respaldo-seguro',
    description: 'Código opcional de respaldo en entorno para desbloquear /puerta/<codigo>.',
  },
  {
    key: 'INSTALLER_SETUP_TOKEN',
    label: 'Código 2FA de instalación inicial (/install)',
    step: 'site',
    required: false,
    secret: true,
    placeholder: 'codigo-unico-instalacion',
    description: 'Protege /install en servidores vírgenes antes de configurar Supabase.',
  },
  {
    key: 'NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION',
    label: 'Google Site Verification',
    step: 'site',
    required: false,
    placeholder: 'Código de verificación de Search Console',
    description: 'Meta etiqueta de verificación para Google Search Console.',
  },
  {
    key: 'YOUTUBE_API_KEY',
    label: 'YouTube Data API v3 Key',
    step: 'integrations',
    required: false,
    secret: true,
    placeholder: 'AIzaSy...',
    description: 'Sincroniza canal, avatar, cabecera, listas y vídeos desde YouTube.',
  },
  {
    key: 'NEXT_PUBLIC_TURNSTILE_SITE_KEY',
    label: 'Cloudflare Turnstile Site Key',
    step: 'integrations',
    required: false,
    placeholder: '0x4AAAAAAA...',
    description: 'Protección anti-bot en formulario de contacto y votos.',
  },
  {
    key: 'TURNSTILE_SECRET_KEY',
    label: 'Cloudflare Turnstile Secret Key',
    step: 'integrations',
    required: false,
    secret: true,
    placeholder: '0x4AAAAAAA...',
    description: 'Clave privada de verificación en servidor para Turnstile.',
  },
  {
    key: 'RESEND_API_KEY',
    label: 'Resend API Key',
    step: 'integrations',
    required: false,
    secret: true,
    placeholder: 're_...',
    description: 'Envío de notificaciones por correo y newsletter (cuando NEWSLETTER_PROVIDER=resend o auto).',
  },
  {
    key: 'NEWSLETTER_PROVIDER',
    label: 'Proveedor de Newsletter (auto | resend | brevo)',
    step: 'integrations',
    required: false,
    defaultValue: 'auto',
    placeholder: 'auto',
    description: 'Permite cambiar entre Resend y Brevo sin tocar código.',
  },
  {
    key: 'BREVO_API_KEY',
    label: 'Brevo API Key (opcional)',
    step: 'integrations',
    required: false,
    secret: true,
    placeholder: 'xkeysib-...',
    description: 'Alternativa gratuita para newsletter (hasta 300 envíos/día).',
  },
  {
    key: 'BREVO_SENDER_EMAIL',
    label: 'Correo remitente en Brevo (opcional)',
    step: 'integrations',
    required: false,
    placeholder: 'boletin@curileta.com',
    description: 'Remitente verificado en Brevo; si se omite, reutiliza CONTACT_FROM_EMAIL.',
  },
  {
    key: 'BREVO_SENDER_NAME',
    label: 'Nombre remitente en Brevo (opcional)',
    step: 'integrations',
    required: false,
    placeholder: 'Las Aventuras de Curileta',
    description: 'Nombre visible del remitente en Brevo; si se omite, usa el nombre configurado en /admin/newsletter.',
  },
  {
    key: 'CONTACT_FROM_EMAIL',
    label: 'Correo remitente de avisos',
    step: 'integrations',
    required: false,
    placeholder: 'Curileta <hola@tudominio.com>',
    description: 'Remitente verificado en Resend.',
  },
  {
    key: 'CONTACT_TO_EMAIL',
    label: 'Correo receptor de avisos',
    step: 'integrations',
    required: false,
    placeholder: 'contacto@tudominio.com',
    description: 'Buzón donde llegan los mensajes de contacto.',
  },
  {
    key: 'NEXT_PUBLIC_AMAZON_AFFILIATE_TAG',
    label: 'Tag de Afiliados de Amazon',
    step: 'analytics',
    required: false,
    placeholder: 'curileta-21',
    description: 'Identificador opcional para enlaces a tiendas Amazon.',
  },
  {
    key: 'NEXT_PUBLIC_GOOGLE_ANALYTICS_ENABLED',
    label: 'Habilitar Google Analytics',
    step: 'analytics',
    required: false,
    defaultValue: 'false',
    placeholder: 'false',
    description: 'Pon "true" solo tras activar el consentimiento correspondiente.',
  },
  {
    key: 'NEXT_PUBLIC_GA_MEASUREMENT_ID',
    label: 'Google Analytics Measurement ID',
    step: 'analytics',
    required: false,
    placeholder: 'G-XXXXXXXXXX',
    description: 'ID de flujo GA4 si Google Analytics está habilitado.',
  },
  {
    key: 'SANITY_STUDIO_PROJECT_ID',
    label: 'Sanity Studio Project ID (opcional)',
    step: 'analytics',
    required: false,
    placeholder: 'abc123xy',
    description: 'Solo necesario si usas el proyecto opcional de Sanity Studio.',
  },
  {
    key: 'SANITY_STUDIO_DATASET',
    label: 'Sanity Studio Dataset (opcional)',
    step: 'analytics',
    required: false,
    defaultValue: 'production',
    placeholder: 'production',
    description: 'Dataset de Sanity Studio cuando está habilitado.',
  },
];

// Ordered respecting dependencies for safe export & upsert restore
export const BACKUP_TABLES: BackupTableSpec[] = [
  { table: 'admin_profiles', label: 'Perfiles administrativos', onConflict: 'user_id' },
  { table: 'admin_security_settings', label: 'Puerta secreta de administración', onConflict: 'setting_key' },
  { table: 'youtube_channel_settings', label: 'Configuración canal YouTube', onConflict: 'setting_key' },
  { table: 'site_social_links', label: 'Redes sociales oficiales', onConflict: 'setting_key' },
  { table: 'book_catalog_settings', label: 'Catálogo, fichas y capítulos de libros', onConflict: 'setting_key' },
  { table: 'image_frame_settings', label: 'Encuadres de imagen', onConflict: 'target_key' },
  { table: 'managed_content_entries', label: 'Contenido editorial', onConflict: 'id', incrementalColumn: 'updated_at' },
  { table: 'managed_destinations', label: 'Destinos del atlas', onConflict: 'id', incrementalColumn: 'updated_at' },
  { table: 'author_pages', label: 'Perfiles de autoras', onConflict: 'id', incrementalColumn: 'updated_at' },
  { table: 'gallery_categories', label: 'Categorías de galería', onConflict: 'id', incrementalColumn: 'updated_at' },
  { table: 'gallery_items', label: 'Galería de imágenes', onConflict: 'id', incrementalColumn: 'updated_at' },
  { table: 'youtube_content_overrides', label: 'Vídeos y música de YouTube', onConflict: 'item_key', incrementalColumn: 'updated_at' },
  { table: 'site_events', label: 'Eventos estacionales', onConflict: 'id', incrementalColumn: 'updated_at' },
  { table: 'event_printables', label: 'Imprimibles de eventos', onConflict: 'id', incrementalColumn: 'updated_at' },
  { table: 'character_masks', label: 'Máscaras imprimibles', onConflict: 'id', incrementalColumn: 'updated_at' },
  { table: 'home_upcoming_episode_characters', label: 'Personajes próximo episodio', onConflict: 'id', incrementalColumn: 'updated_at' },
  { table: 'contact_forms', label: 'Formularios de contacto', onConflict: 'id', incrementalColumn: 'updated_at' },
  { table: 'contact_submissions', label: 'Consultas de contacto', onConflict: 'id', incrementalColumn: 'created_at' },
  { table: 'newsletter_settings', label: 'Configuración de newsletter', onConflict: 'setting_key' },
  { table: 'newsletter_subscribers', label: 'Suscriptores de newsletter', onConflict: 'id', incrementalColumn: 'updated_at' },
  { table: 'newsletter_campaigns', label: 'Campañas de newsletter', onConflict: 'id', incrementalColumn: 'updated_at' },
  { table: 'analytics_daily', label: 'Analítica diaria', onConflict: 'day,event_name,path,locale', incrementalColumn: 'day' },
  { table: 'analytics_geo_daily', label: 'Analítica geográfica diaria', onConflict: 'day,country_code,city', incrementalColumn: 'day' },
  { table: 'game_scores', label: 'Puntuaciones de juegos', onConflict: 'id', incrementalColumn: 'created_at' },
  { table: 'rate_limit_buckets', label: 'Límites de tasa distribuidos', onConflict: 'bucket_key', incrementalColumn: 'updated_at' },
];
