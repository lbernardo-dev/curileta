'use client';

import { useMemo, useState } from 'react';
import { Globe, MapPin } from 'lucide-react';
import { geoGraticule10, geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import worldAtlas from 'world-atlas/countries-110m.json';

export interface GeoCountryStat {
  countryCode: string;
  count: number;
}

export interface GeoLocationStat {
  countryCode: string;
  city: string;
  count: number;
}

interface WorldVisitsMapCardProps {
  countries: GeoCountryStat[];
  locations: GeoLocationStat[];
}

// ISO 3166-1 numeric (used by world-atlas) -> Alpha-2 code
const NUMERIC_TO_ALPHA2: Record<string, string> = {
  '004': 'AF', '008': 'AL', '012': 'DZ', '024': 'AO', '032': 'AR', '036': 'AU',
  '040': 'AT', '050': 'BD', '056': 'BE', '068': 'BO', '076': 'BR', '100': 'BG',
  '116': 'KH', '120': 'CM', '124': 'CA', '152': 'CL', '156': 'CN', '170': 'CO',
  '188': 'CR', '191': 'HR', '192': 'CU', '196': 'CY', '203': 'CZ', '208': 'DK',
  '214': 'DO', '218': 'EC', '222': 'SV', '231': 'ET', '246': 'FI', '250': 'FR',
  '276': 'DE', '288': 'GH', '300': 'GR', '320': 'GT', '332': 'HT', '340': 'HN',
  '348': 'HU', '352': 'IS', '356': 'IN', '360': 'ID', '364': 'IR', '368': 'IQ',
  '372': 'IE', '376': 'IL', '380': 'IT', '388': 'JM', '392': 'JP', '400': 'JO',
  '404': 'KE', '410': 'KR', '414': 'KW', '422': 'LB', '434': 'LY', '440': 'LT',
  '442': 'LU', '450': 'MG', '458': 'MY', '484': 'MX', '504': 'MA', '508': 'MZ',
  '516': 'NA', '524': 'NP', '528': 'NL', '554': 'NZ', '558': 'NI', '566': 'NG',
  '578': 'NO', '586': 'PK', '591': 'PA', '600': 'PY', '604': 'PE', '608': 'PH',
  '616': 'PL', '620': 'PT', '630': 'PR', '634': 'QA', '642': 'RO', '643': 'RU',
  '682': 'SA', '686': 'SN', '688': 'RS', '702': 'SG', '703': 'SK', '704': 'VN',
  '705': 'SI', '710': 'ZA', '716': 'ZW', '724': 'ES', '752': 'SE', '756': 'CH',
  '764': 'TH', '784': 'AE', '788': 'TN', '792': 'TR', '800': 'UG', '804': 'UA',
  '818': 'EG', '826': 'GB', '834': 'TZ', '840': 'US', '858': 'UY', '860': 'UZ',
  '862': 'VE', '887': 'YE', '894': 'ZM', '158': 'TW', '344': 'HK',
};

function countryFlag(code: string): string {
  const upper = code.toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) return '🌍';
  return String.fromCodePoint(...[...upper].map((c) => 127397 + c.charCodeAt(0)));
}

const regionNames = typeof Intl !== 'undefined' && 'DisplayNames' in Intl
  ? new Intl.DisplayNames(['es'], { type: 'region' })
  : null;

function countryName(code: string): string {
  try {
    return regionNames?.of(code.toUpperCase()) || code.toUpperCase();
  } catch {
    return code.toUpperCase();
  }
}

export function WorldVisitsMapCard({ countries, locations }: WorldVisitsMapCardProps) {
  const [hoveredInfo, setHoveredInfo] = useState<{ code?: string; name: string; count: number } | null>(null);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);

  const totalGeoVisits = useMemo(() => countries.reduce((sum, c) => sum + c.count, 0), [countries]);
  const maxCountryCount = countries[0]?.count || 1;
  const countByAlpha2 = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of countries) {
      map.set(c.countryCode.toUpperCase(), c.count);
    }
    return map;
  }, [countries]);

  const { countryShapes, graticulePath, markers } = useMemo(() => {
    const topology = worldAtlas as unknown as Topology<{
      countries: GeometryCollection<{ name?: string }>;
    }>;
    const geojson = feature(topology, topology.objects.countries);

    const projection = geoNaturalEarth1()
      .scale(178)
      .translate([490, 258]);

    const pathGen = geoPath(projection);
    const graticule = pathGen(geoGraticule10()) || '';

    const shapes: Array<{
      id: string;
      alpha2: string;
      name: string;
      d: string;
      count: number;
      centroid: [number, number] | null;
    }> = [];

    const markerList: Array<{
      alpha2: string;
      x: number;
      y: number;
      radius: number;
      count: number;
    }> = [];

    for (const feat of geojson.features) {
      const rawId = String(feat.id ?? '').padStart(3, '0');
      // Skip Antarctica (010) for cleaner dashboard view
      if (rawId === '010') continue;
      const d = pathGen(feat);
      if (!d) continue;
      const alpha2 = NUMERIC_TO_ALPHA2[rawId] || '';
      const count = alpha2 ? (countByAlpha2.get(alpha2) || 0) : 0;
      const rawName = feat.properties?.name || '';
      const displayName = alpha2 ? countryName(alpha2) : rawName || 'Territorio';
      const c = pathGen.centroid(feat);
      const centroid = Number.isFinite(c[0]) && Number.isFinite(c[1]) ? ([c[0], c[1]] as [number, number]) : null;

      shapes.push({
        id: rawId || displayName,
        alpha2,
        name: displayName,
        d,
        count,
        centroid,
      });

      if (count > 0 && centroid) {
        markerList.push({
          alpha2,
          x: centroid[0],
          y: centroid[1],
          radius: 5 + (count / maxCountryCount) * 9,
          count,
        });
      }
    }

    return { countryShapes: shapes, graticulePath: graticule, markers: markerList };
  }, [countByAlpha2, maxCountryCount]);

  const activeInfo = hoveredInfo || (() => {
    const code = selectedCode || countries[0]?.countryCode;
    if (!code) return null;
    return {
      code,
      name: countryName(code),
      count: countByAlpha2.get(code.toUpperCase()) || 0,
    };
  })();

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#313131] dark:bg-[#1F1F1F]">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="inline-flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <Globe className="h-5 w-5 text-emerald-500" />
            <span>Mapa mundial de visitas y países destacados</span>
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Distribución geográfica anónima por país y ciudad sin almacenar direcciones IP.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            {countries.length} {countries.length === 1 ? 'país' : 'países'}
          </span>
          <span className="rounded-full bg-amber-50 px-3 py-1 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
            {totalGeoVisits.toLocaleString('es-ES')} visitas geolocalizadas
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        {/* Real Natural Earth World Map */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-[#0b1b14] p-3 dark:border-[#313131]">
          <svg viewBox="0 0 980 480" className="h-auto w-full" role="img" aria-label="Mapa mundial real de visitas">
            <path d={graticulePath} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="0.7" />

            <g>
              {countryShapes.map((shape) => {
                const isSelected = Boolean(shape.alpha2 && (selectedCode === shape.alpha2 || (!selectedCode && countries[0]?.countryCode === shape.alpha2)));
                const hasVisits = shape.count > 0;
                const fill = isSelected && hasVisits
                  ? '#F59E0B'
                  : hasVisits
                    ? '#10B981'
                    : '#183326';
                return (
                  <path
                    key={shape.id}
                    d={shape.d}
                    fill={fill}
                    stroke="#0b1b14"
                    strokeWidth="0.6"
                    className="cursor-pointer transition-colors duration-200 hover:fill-emerald-400"
                    onMouseEnter={() => setHoveredInfo({ code: shape.alpha2 || undefined, name: shape.name, count: shape.count })}
                    onMouseLeave={() => setHoveredInfo(null)}
                    onClick={() => {
                      if (shape.alpha2) setSelectedCode(shape.alpha2);
                    }}
                  />
                );
              })}
            </g>

            {/* Pulse markers for countries with visits */}
            {markers.map((m) => (
              <g
                key={m.alpha2}
                className="pointer-events-none"
              >
                <circle
                  cx={m.x}
                  cy={m.y}
                  r={m.radius + 4}
                  fill="rgba(251, 191, 36, 0.25)"
                />
                <circle
                  cx={m.x}
                  cy={m.y}
                  r={Math.min(7, m.radius * 0.55)}
                  fill="#FDE047"
                  stroke="#0b1b14"
                  strokeWidth="1.2"
                />
              </g>
            ))}
          </svg>

          <div className="mt-2 flex items-center justify-between rounded-xl bg-black/50 px-3.5 py-2 text-xs text-white">
            {activeInfo ? (
              <>
                <span className="font-semibold">
                  {activeInfo.code ? `${countryFlag(activeInfo.code)} ` : '🌍 '}
                  {activeInfo.name}
                  {activeInfo.code ? ` (${activeInfo.code})` : ''}
                </span>
                <span className="font-bold text-amber-300 tabular-nums">
                  {activeInfo.count.toLocaleString('es-ES')} {activeInfo.count === 1 ? 'visita' : 'visitas'}
                </span>
              </>
            ) : (
              <span className="text-slate-300">Pasa el ratón por cualquier país para ver el detalle de visitas.</span>
            )}
          </div>
        </div>

        {/* Highlighted Countries Ranking + Top Cities */}
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-[#313131] dark:bg-[#181818]">
            <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">
              Países destacados
            </h3>
            {countries.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Aún no hay visitas geolocalizadas en este periodo. Se acumularán automáticamente con cada visita real.
              </p>
            ) : (
              <ol className="max-h-60 space-y-2.5 overflow-y-auto pr-1">
                {countries.slice(0, 12).map((item, idx) => {
                  const pct = Math.max(4, Math.round((item.count / maxCountryCount) * 100));
                  const isActive = (selectedCode || countries[0]?.countryCode) === item.countryCode;
                  return (
                    <li key={item.countryCode}>
                      <button
                        type="button"
                        onClick={() => setSelectedCode(item.countryCode)}
                        className={`w-full rounded-xl p-2 text-left transition ${
                          isActive
                            ? 'bg-emerald-500/15 ring-1 ring-emerald-500/40'
                            : 'hover:bg-slate-200/60 dark:hover:bg-white/5'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                          <span className="flex items-center gap-2 truncate text-slate-800 dark:text-slate-100">
                            <span className="text-[11px] font-bold text-slate-400">#{idx + 1}</span>
                            <span>{countryFlag(item.countryCode)}</span>
                            <span className="truncate">{countryName(item.countryCode)}</span>
                          </span>
                          <span className="shrink-0 font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                            {item.count.toLocaleString('es-ES')}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>

          {locations.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-[#313131] dark:bg-[#181818]">
              <h3 className="mb-2.5 inline-flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                <MapPin className="h-4 w-4 text-amber-500" />
                <span>Ciudades y lugares destacados</span>
              </h3>
              <ul className="max-h-40 space-y-1.5 overflow-y-auto pr-1 text-xs">
                {locations.slice(0, 10).map((loc) => (
                  <li key={`${loc.countryCode}-${loc.city}`} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-slate-700 dark:text-slate-200">
                    <span className="truncate">
                      {countryFlag(loc.countryCode)} {loc.city}
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums text-slate-500 dark:text-slate-300">
                      {loc.count.toLocaleString('es-ES')}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
