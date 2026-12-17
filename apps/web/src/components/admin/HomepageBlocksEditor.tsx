'use client';

import { ArrowUp, ArrowDown, Eye, EyeSlash } from '@phosphor-icons/react';
import { HOMEPAGE_BLOCK_DEFINITIONS, type ResolvedHomepageSection } from '@/lib/homepage-sections';

export function HomepageBlocksEditor({
  sections,
  onChange,
}: {
  sections: ResolvedHomepageSection[];
  onChange: (next: ResolvedHomepageSection[]) => void;
}) {
  const labelsByKey = new Map<string, string>(
    HOMEPAGE_BLOCK_DEFINITIONS.map((def) => [def.key, def.labelEs]),
  );

  function move(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChange(copy.map((item, idx) => ({ ...item, order: idx })));
  }

  function toggleVisible(index: number) {
    const copy = sections.map((item, idx) =>
      idx === index ? { ...item, visible: !item.visible } : item,
    );
    onChange(copy);
  }

  function updateField(index: number, field: 'titleEs' | 'titleEn' | 'ctaLabelEs' | 'ctaLabelEn' | 'ctaHref', value: string) {
    const copy = sections.map((item, idx) =>
      idx === index ? { ...item, [field]: value } : item,
    );
    onChange(copy);
  }

  return (
    <div className="space-y-2">
      {sections.map((section, index) => (
        <div
          key={section.key}
          className="rounded-xl border border-slate-200 bg-white p-3 dark:border-white/10 dark:bg-[#1f1f1f]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-700 dark:bg-white/10 dark:text-slate-200">
                {index + 1}
              </span>
              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                {labelsByKey.get(section.key) || section.key}
              </span>
              <span className="text-xs text-slate-400">({section.key})</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => move(index, -1)}
                disabled={index === 0}
                aria-label="Subir bloque"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 dark:border-white/10 dark:text-slate-200"
              >
                <ArrowUp size={16} />
              </button>
              <button
                type="button"
                onClick={() => move(index, 1)}
                disabled={index === sections.length - 1}
                aria-label="Bajar bloque"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 dark:border-white/10 dark:text-slate-200"
              >
                <ArrowDown size={16} />
              </button>
              <button
                type="button"
                onClick={() => toggleVisible(index)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                  section.visible
                    ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200'
                    : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-400'
                }`}
              >
                {section.visible ? <Eye size={15} /> : <EyeSlash size={15} />}
                <span>{section.visible ? 'Visible' : 'Oculto'}</span>
              </button>
            </div>
          </div>

          <div className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            <input
              type="text"
              value={section.titleEs || ''}
              onChange={(e) => updateField(index, 'titleEs', e.target.value)}
              placeholder="Título ES (opcional)"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-white/10 dark:bg-black/30"
            />
            <input
              type="text"
              value={section.titleEn || ''}
              onChange={(e) => updateField(index, 'titleEn', e.target.value)}
              placeholder="Título EN (opcional)"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-white/10 dark:bg-black/30"
            />
            <input
              type="text"
              value={section.ctaLabelEs || ''}
              onChange={(e) => updateField(index, 'ctaLabelEs', e.target.value)}
              placeholder="CTA ES (opcional)"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-white/10 dark:bg-black/30"
            />
            <input
              type="text"
              value={section.ctaLabelEn || ''}
              onChange={(e) => updateField(index, 'ctaLabelEn', e.target.value)}
              placeholder="CTA EN (opcional)"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-white/10 dark:bg-black/30"
            />
            <input
              type="text"
              value={section.ctaHref || ''}
              onChange={(e) => updateField(index, 'ctaHref', e.target.value)}
              placeholder="Destino CTA (ej. /videos)"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-white/10 dark:bg-black/30"
            />
          </div>
        </div>
      ))}
    </div>
  );
}
