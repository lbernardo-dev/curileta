'use client';

import { useMemo, useState } from 'react';
import { Globe, MapPin } from 'lucide-react';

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

// Approximate country centroids (lat, lng) for equirectangular projection on 1000x500 SVG
const COUNTRY_COORDS: Record<string, [number, number]> = {
  ES: [40.4, -3.7],
  PT: [39.5, -8.0],
  FR: [46.2, 2.2],
  GB: [54.0, -2.0],
  IE: [53.4, -8.2],
  DE: [51.1, 10.4],
  IT: [41.9, 12.6],
  NL: [52.1, 5.3],
  BE: [50.5, 4.4],
  CH: [46.8, 8.2],
  AT: [47.5, 14.5],
  PL: [51.9, 19.1],
  SE: [60.1, 18.6],
  NO: [60.5, 8.5],
  DK: [56.2, 9.5],
  FI: [61.9, 25.7],
  IS: [64.9, -19.0],
  GR: [39.0, 21.8],
  TR: [38.9, 35.2],
  UA: [48.4, 31.2],
  RU: [61.5, 90.0],
  US: [39.8, -98.5],
  CA: [56.1, -106.3],
  MX: [23.6, -102.5],
  GT: [15.8, -90.2],
  SV: [13.8, -88.9],
  HN: [15.2, -86.2],
  NI: [12.9, -85.2],
  CR: [9.7, -83.8],
  PA: [8.5, -80.8],
  CU: [21.5, -77.8],
  DO: [18.7, -70.2],
  PR: [18.2, -66.6],
  CO: [4.6, -74.1],
  VE: [6.4, -66.6],
  EC: [-1.8, -78.2],
  PE: [-9.2, -75.0],
  BO: [-16.3, -63.6],
  BR: [-14.2, -51.9],
  PY: [-23.4, -58.4],
  UY: [-32.5, -55.8],
  AR: [-38.4, -63.6],
  CL: [-35.7, -71.5],
  MA: [31.8, -7.1],
  DZ: [28.0, 1.7],
  EG: [26.8, 30.8],
  KE: [-0.0, 37.9],
  NG: [9.1, 8.7],
  ZA: [-30.6, 22.9],
  IL: [31.0, 34.8],
  AE: [23.4, 53.8],
  SA: [23.9, 45.1],
  IN: [20.6, 78.9],
  CN: [35.9, 104.2],
  JP: [36.2, 138.3],
  KR: [35.9, 127.8],
  TW: [23.7, 121.0],
  TH: [15.9, 100.9],
  VN: [14.1, 108.3],
  MY: [4.2, 101.9],
  SG: [1.3, 103.8],
  ID: [-0.8, 113.9],
  PH: [12.9, 121.8],
  AU: [-25.3, 133.8],
  NZ: [-40.9, 174.9],
};

function projectToSvg(lat: number, lng: number): [number, number] {
  const x = ((lng + 180) / 360) * 1000;
  const y = ((90 - lat) / 180) * 500;
  return [x, y];
}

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
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const totalGeoVisits = useMemo(() => countries.reduce((sum, c) => sum + c.count, 0), [countries]);
  const maxCountryCount = countries[0]?.count || 1;

  const markers = useMemo(() => {
    return countries
      .map((item) => {
        const coords = COUNTRY_COORDS[item.countryCode.toUpperCase()];
        if (!coords) return null;
        const [x, y] = projectToSvg(coords[0], coords[1]);
        const ratio = item.count / maxCountryCount;
        const radius = 5 + ratio * 13;
        return { ...item, x, y, radius };
      })
      .filter((m): m is NonNullable<typeof m> => Boolean(m));
  }, [countries, maxCountryCount]);

  const activeCountry = selectedCode
    ? countries.find((c) => c.countryCode === selectedCode) || null
    : countries[0] || null;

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

      {countries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center dark:border-[#313131] dark:bg-[#181818]">
          <Globe className="mx-auto mb-2 h-8 w-8 text-slate-400" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Aún no hay visitas geolocalizadas registradas en este periodo
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            En cuanto lleguen visitas reales a la web en producción, aparecerán aquí por país y ciudad.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.45fr_1fr]">
          {/* Interactive World Map */}
          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-[#0d1f17] p-3 dark:border-[#313131]">
            <svg viewBox="0 0 1000 500" className="h-auto w-full" role="img" aria-label="Mapa mundial de visitas">
              {/* Subtle latitude/longitude grid */}
              <g stroke="rgba(255,255,255,0.06)" strokeWidth="1">
                <line x1="0" y1="125" x2="1000" y2="125" />
                <line x1="0" y1="250" x2="1000" y2="250" />
                <line x1="0" y1="375" x2="1000" y2="375" />
                <line x1="250" y1="0" x2="250" y2="500" />
                <line x1="500" y1="0" x2="500" y2="500" />
                <line x1="750" y1="0" x2="750" y2="500" />
              </g>

              {/* Simplified clean world continent silhouettes */}
              <g fill="#1c3b2c" stroke="#2d5a44" strokeWidth="1.2">
                {/* North & Central America */}
                <path d="M90,85 L185,65 L295,68 L320,105 L270,145 L285,180 L235,215 L220,255 L205,250 L185,215 L155,195 L130,150 L85,120 Z" />
                {/* Greenland */}
                <path d="M335,45 L415,40 L430,85 L370,102 L335,80 Z" />
                {/* South America */}
                <path d="M250,260 L315,268 L365,315 L345,380 L300,455 L275,450 L265,380 L245,315 Z" />
                {/* Europe */}
                <path d="M455,95 L535,78 L585,95 L575,140 L535,160 L485,162 L458,142 Z" />
                {/* Africa */}
                <path d="M455,175 L540,175 L585,220 L585,285 L540,368 L505,368 L480,295 L445,240 Z" />
                {/* Asia */}
                <path d="M585,78 L765,70 L895,95 L880,175 L825,220 L760,245 L690,238 L640,210 L590,175 Z" />
                {/* Japan & SE Asia Islands */}
                <path d="M875,135 L895,130 L890,165 L870,165 Z" />
                <path d="M760,265 L830,265 L840,295 L765,295 Z" />
                {/* Australia & NZ */}
                <path d="M790,325 L880,325 L895,385 L840,405 L785,380 Z" />
                <path d="M925,390 L945,395 L938,425 L920,420 Z" />
              </g>

              {/* Visit bubbles */}
              {markers.map((m) => {
                const isActive = activeCountry?.countryCode === m.countryCode;
                return (
                  <g
                    key={m.countryCode}
                    className="cursor-pointer"
                    onMouseEnter={() => setSelectedCode(m.countryCode)}
                    onClick={() => setSelectedCode(m.countryCode)}
                  >
                    <circle
                      cx={m.x}
                      cy={m.y}
                      r={m.radius + 5}
                      fill={isActive ? 'rgba(251, 191, 36, 0.25)' : 'rgba(52, 211, 153, 0.18)'}
                    />
                    <circle
                      cx={m.x}
                      cy={m.y}
                      r={m.radius}
                      fill={isActive ? '#FBBF24' : '#34D399'}
                      stroke="#0d1f17"
                      strokeWidth="1.5"
                    />
                    <text
                      x={m.x}
                      y={m.y + 3}
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="700"
                      fill="#062016"
                    >
                      {m.countryCode}
                    </text>
                  </g>
                );
              })}
            </svg>

            {activeCountry && (
              <div className="mt-2 flex items-center justify-between rounded-xl bg-black/45 px-3.5 py-2 text-xs text-white">
                <span className="font-semibold">
                  {countryFlag(activeCountry.countryCode)} {countryName(activeCountry.countryCode)} ({activeCountry.countryCode})
                </span>
                <span className="font-bold text-amber-300 tabular-nums">
                  {activeCountry.count.toLocaleString('es-ES')} visitas
                </span>
              </div>
            )}
          </div>

          {/* Highlighted Countries Ranking + Top Cities */}
          <div className="flex flex-col gap-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-[#313131] dark:bg-[#181818]">
              <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">
                Países destacados
              </h3>
              <ol className="max-h-60 space-y-2.5 overflow-y-auto pr-1">
                {countries.slice(0, 12).map((item, idx) => {
                  const pct = Math.max(4, Math.round((item.count / maxCountryCount) * 100));
                  const isActive = activeCountry?.countryCode === item.countryCode;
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
      )}
    </section>
  );
}
