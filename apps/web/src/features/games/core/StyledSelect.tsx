'use client';

import { CaretDown } from '@phosphor-icons/react';

export interface StyledSelectOption<T extends string> {
  value: T;
  label: string;
}

interface StyledSelectProps<T extends string> {
  value: T;
  options: readonly StyledSelectOption<T>[];
  onChange: (value: T) => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
}

/**
 * Renders a visually consistent pill (centered text, single CaretDown icon)
 * across Safari, iOS, Android and desktop while preserving native <select>
 * keyboard, screen-reader and mobile picker semantics via an invisible overlay.
 */
export function StyledSelect<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  size = 'md',
}: StyledSelectProps<T>) {
  const selected = options.find((opt) => opt.value === value) ?? options[0];
  const isSmall = size === 'sm';

  return (
    <span
      className={`relative inline-flex items-center justify-between gap-2.5 border border-[#2a4a3b] font-bold text-white transition focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-emerald-400 hover:border-emerald-400/70 ${
        isSmall
          ? 'min-h-11 rounded-xl bg-[#10281e] px-3.5 text-xs'
          : 'min-h-12 rounded-2xl bg-[#091812] px-4 text-sm'
      }`}
    >
      <span className="truncate leading-none">{selected?.label ?? ''}</span>
      <CaretDown
        size={isSmall ? 14 : 16}
        weight="bold"
        className="shrink-0 text-emerald-300"
        aria-hidden="true"
      />
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        aria-label={ariaLabel}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-[#091812] text-white">
            {opt.label}
          </option>
        ))}
      </select>
    </span>
  );
}
