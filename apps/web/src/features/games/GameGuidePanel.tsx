'use client';

import { useEffect, useRef, useState } from 'react';
import type { Locale } from '@curileta/i18n';
import { BookOpen, ChevronDown, ChevronUp, HelpCircle, Users } from 'lucide-react';

export interface TutorialStep {
  visual: string;
  labelEs: string;
  labelEn: string;
}

export interface ParentGuideInfo {
  ageEs: string;
  ageEn: string;
  skillEs: string;
  skillEn: string;
  tipEs: string;
  tipEn: string;
}

interface GameGuidePanelProps {
  locale: Locale;
  steps: TutorialStep[];
  parentGuide: ParentGuideInfo;
  defaultOpenKids?: boolean;
  guideSeen?: boolean;
  onGuideSeen?: () => void;
}

export function GameGuidePanel({
  locale,
  steps,
  parentGuide,
  defaultOpenKids = true,
  guideSeen = false,
  onGuideSeen,
}: GameGuidePanelProps) {
  const isEn = locale === 'en';
  const [kidsOpen, setKidsOpen] = useState(() => defaultOpenKids && !guideSeen);
  const [parentsOpen, setParentsOpen] = useState(false);
  const reportedSeenRef = useRef(false);

  useEffect(() => {
    if (!kidsOpen || reportedSeenRef.current) return;
    reportedSeenRef.current = true;
    onGuideSeen?.();
  }, [kidsOpen, onGuideSeen]);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setKidsOpen((v) => !v)}
          aria-expanded={kidsOpen}
          className={`inline-flex min-h-12 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${
            kidsOpen
              ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
              : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
          }`}
        >
          <HelpCircle className="h-3.5 w-3.5" />
          <span>{isEn ? 'How to play (for kids)' : '¿Cómo se juega? (para peques)'}</span>
          {kidsOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={() => setParentsOpen((v) => !v)}
          aria-expanded={parentsOpen}
          className={`inline-flex min-h-12 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${
            parentsOpen
              ? 'border-emerald-400/50 bg-emerald-400/15 text-emerald-200'
              : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          <span>{isEn ? 'Guide for parents' : 'Instrucciones para padres'}</span>
          {parentsOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {kidsOpen && (
        <div className="rounded-2xl border border-amber-400/25 bg-[#0d241a] p-3.5 sm:p-4">
          <div className="grid gap-2.5 sm:grid-cols-3">
            {steps.map((step, idx) => (
              <div
                key={idx}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-xl">
                  {step.visual}
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    {isEn ? `Step ${idx + 1}` : `Paso ${idx + 1}`}
                  </p>
                  <p className="text-xs font-semibold leading-snug text-white">
                    {isEn ? step.labelEn : step.labelEs}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {parentsOpen && (
        <div className="rounded-2xl border border-emerald-400/25 bg-[#0b1f16] p-4 text-xs text-slate-200">
          <div className="mb-2 flex items-center gap-2 font-bold text-emerald-300">
            <BookOpen className="h-4 w-4" />
            <span>{isEn ? 'Family & learning guide' : 'Guía pedagógica para familias'}</span>
          </div>
          <ul className="space-y-1.5 leading-relaxed">
            <li>
              <strong className="text-white">{isEn ? 'Recommended age:' : 'Edad recomendada:'}</strong>{' '}
              {isEn ? parentGuide.ageEn : parentGuide.ageEs}
            </li>
            <li>
              <strong className="text-white">{isEn ? 'What they practice:' : 'Qué practican:'}</strong>{' '}
              {isEn ? parentGuide.skillEn : parentGuide.skillEs}
            </li>
            <li>
              <strong className="text-white">{isEn ? 'How to help:' : 'Cómo acompañarles:'}</strong>{' '}
              {isEn ? parentGuide.tipEn : parentGuide.tipEs}
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
