'use client';

import { useState } from 'react';

export interface TimeSeriesPoint {
  label: string;
  value: number;
  secondary?: number;
}

export function InteractiveAreaChart({
  data,
  height = 220,
  primaryLabel = 'Visitas',
  accentColor = '#10b981',
}: {
  data: TimeSeriesPoint[];
  height?: number;
  primaryLabel?: string;
  accentColor?: string;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!data.length) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-500 dark:border-[#313131] dark:text-slate-400">
        Sin actividad registrada en este periodo.
      </div>
    );
  }

  const width = 760;
  const padX = 28;
  const padTop = 20;
  const padBottom = 30;
  const innerW = width - padX * 2;
  const innerH = height - padTop - padBottom;
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  const coords = data.map((point, idx) => {
    const x = data.length === 1 ? padX + innerW / 2 : padX + (idx / (data.length - 1)) * innerW;
    const y = padTop + innerH - (point.value / maxVal) * innerH;
    return { x, y, ...point };
  });

  const linePath = coords.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`;
  const activePoint = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <div className="relative select-none">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full overflow-visible">
        <defs>
          <linearGradient id="admin-area-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.32" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0, 0.5, 1].map((step) => {
          const y = padTop + innerH * (1 - step);
          return (
            <g key={step}>
              <line x1={padX} y1={y} x2={width - padX} y2={y} stroke="currentColor" strokeOpacity="0.08" strokeDasharray="4 4" />
              <text x={padX - 6} y={y + 4} textAnchor="end" className="fill-slate-400 text-[10px]">
                {Math.round(maxVal * step)}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="url(#admin-area-grad)" />
        <path d={linePath} fill="none" stroke={accentColor} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />

        {activePoint && (
          <line
            x1={activePoint.x}
            y1={padTop}
            x2={activePoint.x}
            y2={padTop + innerH}
            stroke={accentColor}
            strokeOpacity="0.45"
            strokeDasharray="3 3"
          />
        )}

        {coords.map((pt, idx) => (
          <g key={pt.label} onMouseEnter={() => setHoveredIdx(idx)} onMouseLeave={() => setHoveredIdx(null)}>
            <rect x={pt.x - Math.max(8, innerW / coords.length / 2)} y={padTop} width={Math.max(16, innerW / coords.length)} height={innerH} fill="transparent" className="cursor-pointer" />
            <circle
              cx={pt.x}
              cy={pt.y}
              r={hoveredIdx === idx ? 5.5 : coords.length <= 16 ? 3.5 : 0}
              fill={accentColor}
              stroke="#fff"
              strokeWidth="1.8"
            />
          </g>
        ))}

        {coords.length > 0 && (
          <>
            <text x={coords[0].x} y={height - 6} textAnchor="start" className="fill-slate-400 text-[10px]">
              {coords[0].label}
            </text>
            {coords.length > 2 && (
              <text x={coords[Math.floor(coords.length / 2)].x} y={height - 6} textAnchor="middle" className="fill-slate-400 text-[10px]">
                {coords[Math.floor(coords.length / 2)].label}
              </text>
            )}
            <text x={coords[coords.length - 1].x} y={height - 6} textAnchor="end" className="fill-slate-400 text-[10px]">
              {coords[coords.length - 1].label}
            </text>
          </>
        )}
      </svg>

      {activePoint && (
        <div
          className="pointer-events-none absolute top-2 rounded-xl border border-slate-200 bg-white/95 px-3 py-1.5 text-xs shadow-lg backdrop-blur-sm dark:border-[#313131] dark:bg-[#181818]/95"
          style={{ left: `${Math.min(82, Math.max(8, (activePoint.x / width) * 100))}%`, transform: 'translateX(-50%)' }}
        >
          <p className="font-semibold text-slate-500 dark:text-slate-400">{activePoint.label}</p>
          <p className="font-bold text-slate-900 dark:text-white">
            {activePoint.value.toLocaleString('es-ES')} {primaryLabel.toLowerCase()}
          </p>
        </div>
      )}
    </div>
  );
}

export interface BreakdownItem {
  label: string;
  value: number;
  color?: string;
  hint?: string;
}

export function InteractiveBarList({ items, emptyText = 'Sin datos suficientes.' }: { items: BreakdownItem[]; emptyText?: string }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const max = Math.max(1, ...items.map((item) => item.value));

  if (!items.length || total === 0) {
    return <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">{emptyText}</p>;
  }

  return (
    <ul className="space-y-3">
      {items.map((item, idx) => {
        const pctWidth = Math.max(3, Math.round((item.value / max) * 100));
        const pctShare = Math.round((item.value / total) * 100);
        const isHovered = hovered === idx;
        return (
          <li
            key={item.label}
            onMouseEnter={() => setHovered(idx)}
            onMouseLeave={() => setHovered(null)}
            className="space-y-1.5 rounded-xl p-1.5 transition-colors hover:bg-slate-50 dark:hover:bg-[#181818]"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate font-semibold text-slate-800 dark:text-slate-200">{item.label}</span>
              <span className="shrink-0 font-mono font-bold text-slate-900 dark:text-white">
                {item.value.toLocaleString('es-ES')} <span className="text-slate-400">({pctShare}%)</span>
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-[#272727]">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${pctWidth}%`,
                  backgroundColor: item.color || (isHovered ? '#059669' : '#10b981'),
                }}
              />
            </div>
            {item.hint && <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.hint}</p>}
          </li>
        );
      })}
    </ul>
  );
}

export function InteractiveDonutChart({ items, centerLabel = 'Total' }: { items: BreakdownItem[]; centerLabel?: string }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const palette = ['#10b981', '#f59e0b', '#3b82f6', '#ec4899', '#8b5cf6', '#ef4444'];

  if (total === 0) {
    return (
      <div className="flex h-44 items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        Sin datos en este periodo.
      </div>
    );
  }

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const segments = items.reduce<Array<{ item: BreakdownItem; idx: number; color: string; dash: number; offset: number }>>((acc, item, idx) => {
    const prevSum = acc.reduce((s, el) => s + el.dash, 0);
    const dash = (item.value / total) * circumference;
    acc.push({
      item,
      idx,
      color: item.color || palette[idx % palette.length],
      dash,
      offset: -prevSum,
    });
    return acc;
  }, []);

  const activeItem = hovered !== null ? items[hovered] : null;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 144 144" className="h-full w-full -rotate-90">
          {segments.map(({ item, idx, color, dash, offset }) => (
            <circle
              key={item.label}
              cx="72"
              cy="72"
              r={radius}
              fill="transparent"
              stroke={color}
              strokeWidth={hovered === idx ? 20 : 16}
              strokeDasharray={`${dash} ${circumference}`}
              strokeDashoffset={offset}
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
              className="cursor-pointer transition-all duration-300"
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {activeItem ? activeItem.label : centerLabel}
          </span>
          <span className="text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">
            {(activeItem ? activeItem.value : total).toLocaleString('es-ES')}
          </span>
        </div>
      </div>

      <ul className="w-full space-y-2 text-xs">
        {items.map((item, idx) => {
          const color = item.color || palette[idx % palette.length];
          const pct = Math.round((item.value / total) * 100);
          return (
            <li
              key={item.label}
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
              className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1 hover:bg-slate-50 dark:hover:bg-[#181818]"
            >
              <span className="flex items-center gap-2 truncate font-semibold text-slate-700 dark:text-slate-200">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                <span className="truncate">{item.label}</span>
              </span>
              <span className="shrink-0 font-mono font-bold text-slate-900 dark:text-white">
                {item.value.toLocaleString('es-ES')} ({pct}%)
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
