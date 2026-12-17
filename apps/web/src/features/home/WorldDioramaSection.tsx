import Link from 'next/link';
import { Compass, MapPin } from '@phosphor-icons/react/dist/ssr';
import type { Locale } from '@curileta/i18n';
import type { Location, NarrativeMilestone } from '@curileta/cms';
import { Globe3DSceneDynamic } from './Globe3DSceneDynamic';

export function WorldDioramaSection({
  locale,
  locations,
  milestones,
}: {
  locale: Locale;
  locations: Location[];
  milestones: NarrativeMilestone[];
}) {
  const isEn = locale === 'en';
  const featuredStops = locations.slice(0, 4);

  return (
    <section
      id="mundo-3d"
      aria-labelledby="diorama-world-title"
      className="relative overflow-hidden bg-[#D9EEFB] px-5 py-16 text-[#132A38] sm:px-8 sm:py-24 lg:px-12"
    >
      {/* Soft clouds matching Proposal 2 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[120%] -translate-x-1/2 rounded-[100%] bg-[#FAF5E9]"
      />

      <div className="relative z-10 mx-auto max-w-7xl pt-6">
        <header className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-1 text-xs font-semibold text-[#1B5E3A] shadow-sm">
            <Compass size={15} weight="duotone" />
            <span>{isEn ? 'Interactive 3D Atlas' : 'Atlas 3D Interactivo'}</span>
          </span>
          <h2
            id="diorama-world-title"
            className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#122634] sm:text-5xl"
          >
            {isEn ? 'A 3D World to Explore' : 'Un Mundo en 3D para Explorar'}
          </h2>
          <p className="mt-2.5 text-sm text-[#315164] sm:text-base">
            {isEn
              ? 'Spin the globe, tap monuments, and travel along Curileta’s route as you scroll.'
              : 'Gira el planeta, explora cada parada y viaja con el scroll por la ruta del libro.'}
          </p>
        </header>

        {/* Orbiting Destination Islands + Central 3D Globe */}
        <div className="mt-10 grid items-center gap-6 lg:grid-cols-[260px_1fr_260px]">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            {featuredStops.slice(0, 2).map((stop, idx) => (
              <Link
                key={stop.id}
                href={`/${locale}/destinos/${stop.slug}`}
                className="animate-curileta-breathe group rounded-3xl border border-white/90 bg-white/85 p-4 shadow-[0_14px_34px_rgba(19,42,56,0.1)] backdrop-blur-md transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1 hover:bg-white"
                style={{ animationDelay: `${idx * 450}ms` }}
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[#2E7D32]">
                  <MapPin size={14} weight="fill" />
                  <span>{stop.country[locale] || stop.country.es}</span>
                </div>
                <p className="mt-1 font-display text-base font-semibold text-[#122634]">
                  {stop.name[locale] || stop.name.es}
                </p>
                <span className="mt-2 inline-block text-xs font-semibold text-[#D96B27] group-hover:underline">
                  {isEn ? 'Open island →' : 'Explorar parada →'}
                </span>
              </Link>
            ))}
          </div>

          <div className="overflow-hidden rounded-[2rem] border border-white/80 bg-[#0B1F2C] shadow-[0_24px_60px_rgba(19,42,56,0.22)]">
            <Globe3DSceneDynamic locale={locale} locations={locations} milestones={milestones} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            {featuredStops.slice(2, 4).map((stop, idx) => (
              <Link
                key={stop.id}
                href={`/${locale}/destinos/${stop.slug}`}
                className="animate-curileta-breathe group rounded-3xl border border-white/90 bg-white/85 p-4 shadow-[0_14px_34px_rgba(19,42,56,0.1)] backdrop-blur-md transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1 hover:bg-white"
                style={{ animationDelay: `${(idx + 2) * 450}ms` }}
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[#2E7D32]">
                  <MapPin size={14} weight="fill" />
                  <span>{stop.country[locale] || stop.country.es}</span>
                </div>
                <p className="mt-1 font-display text-base font-semibold text-[#122634]">
                  {stop.name[locale] || stop.name.es}
                </p>
                <span className="mt-2 inline-block text-xs font-semibold text-[#D96B27] group-hover:underline">
                  {isEn ? 'Open island →' : 'Explorar parada →'}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
