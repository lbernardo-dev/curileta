'use client';

import Image from 'next/image';
import { useState } from 'react';
import { ArrowSquareOut, ShieldCheck, X } from '@phosphor-icons/react';
import {
  PARTNER_BANNER_CONFIG,
  shouldShowPartnerBanner,
  type PartnerBannerConfig,
} from './core/partnerBanner';

interface PartnerBannerProps {
  locale: string;
  config?: PartnerBannerConfig;
}

/**
 * Partner banner placed at the bottom of the Games Hub: a solid white pill that
 * blends the partner logo into a single banner. Never rendered inside active
 * games. Opens in a new tab after a calm confirmation notice for parents and
 * guardians.
 */
export function PartnerBanner({ locale, config = PARTNER_BANNER_CONFIG }: PartnerBannerProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (!shouldShowPartnerBanner(config, locale)) {
    return null;
  }

  const isEn = locale === 'en';
  const label = isEn ? config.titleEn : config.titleEs;

  return (
    <>
      <aside
        aria-label={isEn ? 'Partner collaboration' : 'Colaboración'}
        className="flex flex-wrap items-center justify-center gap-4 border-t border-[#1f3a2e]/70 pt-8 text-center"
      >
        <span className="text-sm font-medium text-emerald-100/65">
          {label || (isEn ? 'In collaboration with' : 'En colaboración con')}
        </span>

        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          aria-label={
            isEn
              ? `Open ${config.partnerName} in a new tab`
              : `Abrir ${config.partnerName} en una nueva pestaña`
          }
          style={{ background: '#ffffff', backgroundColor: '#ffffff', color: '#0f172a', WebkitAppearance: 'none', appearance: 'none' }}
          className="group inline-flex min-h-12 items-center gap-3 rounded-full border border-white/80 px-5 py-2 shadow-sm transition duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:scale-[1.02] hover:shadow-md active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
        >
          {config.image ? (
            <Image
              src={config.image}
              alt={config.partnerName}
              width={900}
              height={191}
              className="h-8 w-auto object-contain"
            />
          ) : (
            <span className="text-base font-bold text-slate-900">{config.partnerName}</span>
          )}
          <ArrowSquareOut
            size={18}
            weight="bold"
            className="text-slate-500 transition group-hover:text-emerald-700"
            aria-hidden="true"
          />
        </button>
      </aside>

      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? 'Leaving Curileta' : 'Saliendo de Curileta'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-3xl border border-[#2a4a3b] bg-[#0c2018] p-6 text-white shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-400/15 text-emerald-300">
                <ShieldCheck size={24} weight="fill" aria-hidden="true" />
              </span>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                aria-label={isEn ? 'Close' : 'Cerrar'}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-[#2a4a3b] text-emerald-100 transition hover:border-emerald-400"
              >
                <X size={18} weight="bold" aria-hidden="true" />
              </button>
            </div>
            <h4 className="mt-4 font-display text-xl font-bold">
              {isEn ? 'For parents and guardians' : 'Para padres y tutores'}
            </h4>
            <p className="mt-2 text-sm text-emerald-100/80">
              {isEn
                ? `This link opens ${config.partnerName} in a new tab outside Curileta.`
                : `Este enlace abre ${config.partnerName} en una nueva pestaña fuera de Curileta.`}
            </p>
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <a
                href={config.destinationUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setConfirmOpen(false)}
                className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-emerald-400 px-4 text-sm font-bold text-slate-950 transition hover:bg-emerald-300"
              >
                <span>{isEn ? 'Open link' : 'Abrir enlace'}</span>
                <ArrowSquareOut size={16} weight="bold" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-[#2a4a3b] px-4 text-sm font-bold text-emerald-100 transition hover:border-emerald-400"
              >
                {isEn ? 'Stay here' : 'Seguir aquí'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
