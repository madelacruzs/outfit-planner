"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface ChoiceOption<T extends string | number> {
  value: T;
  label: string;
  hint?: string;
}

/** Large, touch-friendly single choice (radio) buttons. */
export function ChoiceGroup<T extends string | number>({
  name,
  options,
  value,
  onChange,
  columns = 2,
}: {
  name: string;
  options: ChoiceOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  columns?: 1 | 2 | 3 | 5;
}) {
  return (
    <div
      role="radiogroup"
      className={cn(
        "grid gap-2",
        columns === 1 && "grid-cols-1",
        columns === 2 && "grid-cols-2",
        columns === 3 && "grid-cols-3",
        columns === 5 && "grid-cols-5",
      )}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={selected}
            name={name}
            onClick={() => onChange(option.value)}
            className={cn(
              "min-h-14 rounded-2xl border-2 px-3 py-2 text-left transition-colors",
              selected ? "border-accent bg-accent-soft" : "border-line bg-surface hover:border-ink/30",
            )}
          >
            <span className="block font-bold leading-tight">{option.label}</span>
            {option.hint ? <span className="mt-0.5 block text-sm leading-snug text-muted">{option.hint}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

/** Pill-shaped toggles, single or multiple selection. */
export function Chips<T extends string>({
  options,
  selected,
  onToggle,
  ariaLabel,
}: {
  options: { value: T; label: string }[];
  selected: T[];
  onToggle: (value: T) => void;
  ariaLabel: string;
}) {
  return (
    <div role="group" aria-label={ariaLabel} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const isOn = selected.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isOn}
            onClick={() => onToggle(option.value)}
            className={cn(
              "inline-flex h-12 items-center gap-1.5 rounded-full border-2 px-4 font-bold transition-colors",
              isOn ? "border-ink bg-ink text-canvas" : "border-line bg-surface text-ink hover:border-ink/30",
            )}
          >
            {isOn ? <Check className="size-4" aria-hidden /> : null}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-14 w-full items-center justify-between gap-4 rounded-2xl border-2 border-line bg-surface px-4 py-3 text-left"
    >
      <span>
        <span className="block font-bold">{label}</span>
        {hint ? <span className="block text-sm text-muted">{hint}</span> : null}
      </span>
      <span
        aria-hidden
        className={cn(
          "relative h-8 w-14 shrink-0 rounded-full transition-colors",
          checked ? "bg-accent" : "bg-line",
        )}
      >
        <span
          className={cn(
            "absolute top-1 size-6 rounded-full bg-white shadow transition-transform",
            checked ? "translate-x-7" : "translate-x-1",
          )}
        />
      </span>
    </button>
  );
}
