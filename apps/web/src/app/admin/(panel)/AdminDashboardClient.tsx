'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Compass,
  Download,
  Inbox,
  Settings2,
  Share2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { YoutubeLogo } from '@phosphor-icons/react';
import { InteractiveAreaChart, InteractiveBarList, InteractiveDonutChart, type BreakdownItem } from '@/components/admin/AdminCharts';
import { WorldVisitsMapCard, type GeoCountryStat, type GeoLocationStat } from '@/components/admin/WorldVisitsMapCard';

interface AnalyticsRow {
  event_name: string;
  path: string;
  locale: string;
  event_count: number;
}

interface RecentSubmission {
  id: string;
  name: string;
  email: string;
  category: string;
  status: string;
  created_at: string;
}

interface DashboardPrefs {
  range: '7' | '30' | '90' | 'all';
  widgets: {
    trendChart: boolean;
    interactionDonut: boolean;
    topPages: boolean;
    topEvents: boolean;
    inboxAndEditorial: boolean;
    quickActions: boolean;
  };
}

const DEFAULT_PREFS: DashboardPrefs = {
  range: '30',
  widgets: {
    trendChart: true,
    interactionDonut: true,
    topPages: true,
    topEvents: true,
    inboxAndEditorial: true,
    quickActions: true,
  },
};

const PREFS_KEY = 'curileta-admin-dashboard-prefs-v1';

const EVENT_LABELS: Record<string, string> = {
  page_view: 'Vistas de página',
  video_play: 'Reproducciones de vídeo',
  video_vote: 'Votos en vídeos',
  song_play: 'Reproducciones de canciones',
  book_view: 'Fichas de libros abiertas',
  book_purchase_click: 'Clics hacia Amazon / compra',
  book_cta_click: 'Clics en CTA de libros',
  character_view: 'Vistas de personajes',
  character_open: 'Aperturas de perfil de personaje',
  map_destination_open: 'Destinos abiertos en el mapa',
  letter_open: 'Cartas a Pompón abiertas',
  wallpaper_download: 'Descargas de fondos',
  gallery_download: 'Descargas de galería',
  mask_download: 'Descargas de máscaras',
  event_printable_download: 'Descargas de láminas/PDF',
  juegos_play: 'Partidas iniciadas en /juegos',
  juegos_level_complete: 'Niveles superados en /juegos',
  hero_cta_click: 'Clics en botones del Hero',
  faq_open: 'Preguntas frecuentes abiertas',
  scroll_depth: 'Hitos de lectura (scroll)',
  contact_submit: 'Envíos de contacto',
};

function getEventLabel(name: string) {
  if (EVENT_LABELS[name]) return EVENT_LABELS[name];
  if (name.startsWith('content_share_')) {
    return `Compartido por ${name.replace('content_share_', '').toUpperCase()}`;
  }
  return name.replaceAll('_', ' ');
}

function classifyEvent(name: string): string {
  if (name === 'page_view' || name === 'scroll_depth' || name === 'hero_cta_click' || name === 'faq_open') return 'Navegación y lectura';
  if (name.startsWith('video_') || name === 'song_play') return 'Vídeos y música';
  if (name.startsWith('book_') || name === 'letter_open') return 'Libros y cartas';
  if (name.startsWith('character_') || name === 'map_destination_open') return 'Mundo y personajes';
  if (name.endsWith('_download')) return 'Descargas e imprimibles';
  if (name.startsWith('content_share_')) return 'Compartidos';
  if (name.startsWith('juegos_')) return 'Zona de Juegos';
  return 'Otros';
}

export function AdminDashboardClient({
  canReadInbox,
  roleLabel,
  stats,
  recentSubmissions,
  youtubeLastSyncedAt,
  youtubeSummary,
}: {
  canReadInbox: boolean;
  roleLabel: string;
  stats: {
    newSubmissions: number;
    weeklySubmissions: number;
    activeLeads: number;
    activeForms: number;
    publishedContent: number;
    draftContent: number;
    weeklyAdminChanges: number;
    pageViewsToday: number;
  };
  recentSubmissions: RecentSubmission[];
  youtubeLastSyncedAt: string;
  youtubeSummary: string;
}) {
  const [prefs, setPrefs] = useState<DashboardPrefs>(DEFAULT_PREFS);
  const [customizing, setCustomizing] = useState(false);
  const [rows, setRows] = useState<AnalyticsRow[]>([]);
  const [visitsByDay, setVisitsByDay] = useState<Array<{ day: string; event_count: number }>>([]);
  const [geoCountries, setGeoCountries] = useState<GeoCountryStat[]>([]);
  const [geoLocations, setGeoLocations] = useState<GeoLocationStat[]>([]);
  const [totalHistoricalVisits, setTotalHistoricalVisits] = useState(0);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      try {
        const raw = window.localStorage.getItem(PREFS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<DashboardPrefs>;
          setPrefs({
            range: parsed.range || '30',
            widgets: { ...DEFAULT_PREFS.widgets, ...parsed.widgets },
          });
        }
      } catch {
        // Ignore invalid local preferences
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/analytics?range=${prefs.range}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setRows(Array.isArray(data.data) ? data.data : []);
        setVisitsByDay(Array.isArray(data.pageViewsByDay) ? data.pageViewsByDay : []);
        setGeoCountries(Array.isArray(data.geoCountries) ? data.geoCountries : []);
        setGeoLocations(Array.isArray(data.geoLocations) ? data.geoLocations : []);
        setTotalHistoricalVisits(Number(data.totalVisits) || 0);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoadingAnalytics(false);
      });
    return () => {
      cancelled = true;
    };
  }, [prefs.range]);

  function updatePrefs(next: DashboardPrefs) {
    setPrefs(next);
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }

  const periodVisits = useMemo(
    () => rows.filter((r) => r.event_name === 'page_view').reduce((s, r) => s + Number(r.event_count || 0), 0),
    [rows],
  );

  const periodInteractions = useMemo(
    () => rows.filter((r) => r.event_name !== 'page_view').reduce((s, r) => s + Number(r.event_count || 0), 0),
    [rows],
  );

  const periodDownloads = useMemo(
    () => rows.filter((r) => r.event_name.endsWith('_download')).reduce((s, r) => s + Number(r.event_count || 0), 0),
    [rows],
  );

  const periodShares = useMemo(
    () => rows.filter((r) => r.event_name.startsWith('content_share_')).reduce((s, r) => s + Number(r.event_count || 0), 0),
    [rows],
  );

  const areaSeries = useMemo(
    () => visitsByDay.map((d) => ({ label: d.day.slice(5), value: Number(d.event_count || 0) })),
    [visitsByDay],
  );

  const categoryBreakdown: BreakdownItem[] = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of rows) {
      const cat = classifyEvent(row.event_name);
      map.set(cat, (map.get(cat) || 0) + Number(row.event_count || 0));
    }
    return [...map.entries()]
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value);
  }, [rows]);

  const topPages: BreakdownItem[] = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of rows) {
      if (row.event_name !== 'page_view') continue;
      map.set(row.path, (map.get(row.path) || 0) + Number(row.event_count || 0));
    }
    return [...map.entries()]
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
  }, [rows]);

  const topEvents: BreakdownItem[] = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of rows) {
      if (row.event_name === 'page_view') continue;
      const label = getEventLabel(row.event_name);
      map.set(label, (map.get(label) || 0) + Number(row.event_count || 0));
    }
    return [...map.entries()]
      .map(([label, value]) => ({ label, value, color: '#f59e0b' }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
  }, [rows]);

  const localeBreakdown: BreakdownItem[] = useMemo(() => {
    let esCount = 0;
    let enCount = 0;
    for (const row of rows) {
      if (row.event_name !== 'page_view') continue;
      if (row.locale === 'en') enCount += Number(row.event_count || 0);
      else esCount += Number(row.event_count || 0);
    }
    return [
      { label: 'Español (ES)', value: esCount, color: '#10b981' },
      { label: 'English (EN)', value: enCount, color: '#3b82f6' },
    ].filter((i) => i.value > 0);
  }, [rows]);

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* Header + Controls */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{roleLabel} · Seguridad activa</span>
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">Centro de Mando de Curileta</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
            Actividad en tiempo real, comportamiento de las familias, salud del contenido y accesos rápidos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-[#313131] dark:bg-[#1f1f1f]">
            {(['7', '30', '90', 'all'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => updatePrefs({ ...prefs, range: r })}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  prefs.range === r
                    ? 'bg-emerald-800 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {r === 'all' ? 'Todo' : `${r}d`}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setCustomizing((c) => !c)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-[#313131] dark:bg-[#1f1f1f] dark:text-slate-200 dark:hover:bg-[#272727]"
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span>Personalizar</span>
          </button>
        </div>
      </header>

      {/* Customization drawer */}
      {customizing && (
        <section className="rounded-2xl border border-emerald-300 bg-emerald-50/70 p-4 dark:border-emerald-800/50 dark:bg-[#1f1f1f]">
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
            Widgets visibles en tu dashboard
          </p>
          <div className="flex flex-wrap gap-3 text-xs">
            {(
              [
                ['trendChart', 'Gráfica de tendencia diaria'],
                ['interactionDonut', 'Distribución de actividad e idioma'],
                ['topPages', 'Páginas más visitadas'],
                ['topEvents', 'Acciones de los usuarios'],
                ['inboxAndEditorial', 'Consultas, YouTube y seguridad'],
                ['quickActions', 'Accesos directos por categoría'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 font-semibold text-slate-800 dark:border-[#313131] dark:bg-[#181818] dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={prefs.widgets[key]}
                  onChange={(e) =>
                    updatePrefs({
                      ...prefs,
                      widgets: { ...prefs.widgets, [key]: e.target.checked },
                    })
                  }
                  className="accent-emerald-700"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </section>
      )}

      {/* Primary KPI Grid */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-[#313131] dark:bg-[#1f1f1f]">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>Visitas ({prefs.range === 'all' ? 'Histórico' : `${prefs.range}d`})</span>
            <Activity className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums">{loadingAnalytics ? '…' : periodVisits.toLocaleString('es-ES')}</p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            Hoy: <strong className="text-slate-800 dark:text-white">{stats.pageViewsToday.toLocaleString('es-ES')}</strong> · Total histórico: {totalHistoricalVisits.toLocaleString('es-ES')}
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-[#313131] dark:bg-[#1f1f1f]">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>Interacciones reales</span>
            <Sparkles className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums">{loadingAnalytics ? '…' : periodInteractions.toLocaleString('es-ES')}</p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">Vídeos, cartas, libros, mapa, juegos y votos</p>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-[#313131] dark:bg-[#1f1f1f]">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>Descargas & Compartidos</span>
            <Download className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums">{loadingAnalytics ? '…' : (periodDownloads + periodShares).toLocaleString('es-ES')}</p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {periodDownloads.toLocaleString('es-ES')} descargas · {periodShares.toLocaleString('es-ES')} compartidos
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-[#313131] dark:bg-[#1f1f1f]">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>{canReadInbox ? 'Consultas y Leads' : 'Contenido publicado'}</span>
            {canReadInbox ? <Inbox className="h-4 w-4 text-rose-500" /> : <BookOpen className="h-4 w-4 text-emerald-500" />}
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums">
            {canReadInbox ? stats.newSubmissions.toLocaleString('es-ES') : stats.publishedContent.toLocaleString('es-ES')}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {canReadInbox
              ? `${stats.weeklySubmissions} esta semana · ${stats.activeLeads} oportunidades activas`
              : `${stats.draftContent} borradores · ${stats.weeklyAdminChanges} cambios esta semana`}
          </p>
        </article>
      </section>

      {/* Interactive Trend Chart */}
      {prefs.widgets.trendChart && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#313131] dark:bg-[#1f1f1f]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold">Tendencia de visitas diarias</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Pasa el ratón por la gráfica para ver el detalle exacto por día.</p>
            </div>
            <Link href="/admin/estadisticas" className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-300">
              <span>Abrir analítica completa</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <InteractiveAreaChart data={areaSeries} primaryLabel="Visitas" />
        </section>
      )}

      {/* World Visits Map & Highlighted Countries */}
      <WorldVisitsMapCard countries={geoCountries} locations={geoLocations} />

      {/* Distribution & Languages */}
      {prefs.widgets.interactionDonut && (
        <section className="grid gap-6 lg:grid-cols-2">
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#313131] dark:bg-[#1f1f1f]">
            <h2 className="mb-4 text-lg font-bold">¿Qué hacen los usuarios en la web?</h2>
            <InteractiveDonutChart items={categoryBreakdown} centerLabel="Eventos" />
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#313131] dark:bg-[#1f1f1f]">
            <h2 className="mb-4 text-lg font-bold">Idioma de los visitantes</h2>
            <InteractiveDonutChart items={localeBreakdown} centerLabel="Visitas" />
          </article>
        </section>
      )}

      {/* Top Pages & Top Events */}
      {(prefs.widgets.topPages || prefs.widgets.topEvents) && (
        <section className="grid gap-6 lg:grid-cols-2">
          {prefs.widgets.topPages && (
            <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#313131] dark:bg-[#1f1f1f]">
              <h2 className="mb-4 text-lg font-bold">Rutas más visitadas</h2>
              <InteractiveBarList items={topPages} emptyText="Aún no hay visitas registradas en este periodo." />
            </article>
          )}
          {prefs.widgets.topEvents && (
            <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#313131] dark:bg-[#1f1f1f]">
              <h2 className="mb-4 text-lg font-bold">Acciones más frecuentes</h2>
              <InteractiveBarList items={topEvents} emptyText="Aún no hay interacciones registradas en este periodo." />
            </article>
          )}
        </section>
      )}

      {/* Inbox, YouTube Sync & Security Health */}
      {prefs.widgets.inboxAndEditorial && (
        <section className="grid gap-6 lg:grid-cols-3">
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#313131] dark:bg-[#1f1f1f]">
            <div className="flex items-center justify-between">
              <h2 className="inline-flex items-center gap-2 text-base font-bold">
                <YoutubeLogo className="h-5 w-5 text-red-600" />
                <span>Canal de YouTube</span>
              </h2>
              <Link href="/admin/youtube" className="text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-300">Gestionar</Link>
            </div>
            <p className="mt-3 text-xs leading-5 text-slate-600 dark:text-slate-300">
              {youtubeSummary || 'Sincronización diaria automática activa (05:00 UTC).'}
            </p>
            {youtubeLastSyncedAt && (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Última sincronización: {new Date(youtubeLastSyncedAt).toLocaleString('es-ES')}
              </p>
            )}
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#313131] dark:bg-[#1f1f1f]">
            <div className="flex items-center justify-between">
              <h2 className="inline-flex items-center gap-2 text-base font-bold">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                <span>Blindaje de seguridad</span>
              </h2>
              <Link href="/admin/sistema" className="text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-300">Auditar</Link>
            </div>
            <ul className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
              <li>✓ CSP, HSTS, COOP y anti-clickjacking activos</li>
              <li>✓ Rate limiting en login, analítica, contacto y juegos</li>
              <li>✓ Rutas `/admin` con `noindex` y `no-store`</li>
              <li>✓ Supabase RLS habilitado en todas las tablas</li>
            </ul>
          </article>

          {canReadInbox ? (
            <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#313131] dark:bg-[#1f1f1f]">
              <div className="flex items-center justify-between">
                <h2 className="inline-flex items-center gap-2 text-base font-bold">
                  <Inbox className="h-5 w-5 text-amber-500" />
                  <span>Últimas consultas</span>
                </h2>
                <Link href="/admin/consultas" className="text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-300">Bandeja</Link>
              </div>
              {recentSubmissions.length ? (
                <ul className="mt-3 space-y-2 text-xs">
                  {recentSubmissions.slice(0, 4).map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 dark:bg-[#181818]">
                      <span className="truncate font-semibold">{item.name}</span>
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
                        {item.status === 'new' ? 'Nueva' : item.status === 'in_progress' ? 'En curso' : item.status === 'resolved' ? 'Resuelta' : 'Archivada'}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">No hay consultas pendientes.</p>
              )}
            </article>
          ) : (
            <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#313131] dark:bg-[#1f1f1f]">
              <h2 className="inline-flex items-center gap-2 text-base font-bold">
                <BarChart3 className="h-5 w-5 text-emerald-600" />
                <span>Actividad editorial</span>
              </h2>
              <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">
                {stats.publishedContent} piezas publicadas, {stats.draftContent} en borrador y {stats.weeklyAdminChanges} cambios esta semana.
              </p>
            </article>
          )}
        </section>
      )}

      {/* Quick Actions */}
      {prefs.widgets.quickActions && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#313131] dark:bg-[#1f1f1f]">
          <h2 className="mb-4 text-lg font-bold">Accesos directos principales</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { href: '/admin/estadisticas', label: 'Analítica avanzada', icon: BarChart3 },
              { href: '/admin/youtube', label: 'Sincronizar YouTube', icon: YoutubeLogo },
              { href: '/admin/redes', label: 'Redes y difusión', icon: Share2 },
              { href: '/admin/libros', label: 'Libro y capítulos audio', icon: BookOpen },
              { href: '/admin/consultas', label: 'Bandeja de consultas', icon: Inbox },
              { href: '/admin/destinos', label: 'Destinos del atlas', icon: Compass },
              { href: '/admin/eventos', label: 'Eventos y Navidad', icon: Sparkles },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 transition hover:border-emerald-400 hover:bg-emerald-50/60 dark:border-[#313131] dark:bg-[#181818] dark:text-slate-200 dark:hover:border-emerald-500/40 dark:hover:bg-[#272727]"
                >
                  <Icon className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
