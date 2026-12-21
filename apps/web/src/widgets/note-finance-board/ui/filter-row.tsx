"use client";

import { Button } from "@heroui/react";

export interface FilterOption {
  id: string;
  label: string;
  hint?: string;
}

/**
 * A horizontally scrollable row of chips; `null` means "everything". Scrolling
 * rather than wrapping keeps the board short on a 320px screen.
 */
export function FilterRow({
  label,
  allLabel,
  options,
  value,
  onChange,
}: {
  label: string;
  allLabel: string;
  options: FilterOption[];
  value: string | null;
  onChange: (next: string | null) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1"
    >
      <Button
        size="sm"
        variant={value === null ? "primary" : "outline"}
        className="min-h-11 shrink-0"
        aria-pressed={value === null}
        onPress={() => onChange(null)}
      >
        {allLabel}
      </Button>
      {options.map((option) => (
        <Button
          key={option.id}
          size="sm"
          variant={value === option.id ? "primary" : "outline"}
          className="min-h-11 shrink-0"
          aria-pressed={value === option.id}
          onPress={() => onChange(value === option.id ? null : option.id)}
        >
          {option.label}
          {option.hint && (
            <span className="ml-1 text-xs tabular-nums opacity-70">
              {option.hint}
            </span>
          )}
        </Button>
      ))}
    </div>
  );
}
