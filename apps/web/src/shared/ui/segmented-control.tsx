"use client";

import type { ReactNode } from "react";
import { Button } from "@heroui/react";

/**
 * Exclusive pill options with a sliding accent thumb. Always use this for
 * 2-3 way switches (theme, locale, expense/income, period, filters) - swapping Button
 * variants snaps and looks unfinished.
 */
export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  size = "sm",
  "aria-label": ariaLabel,
  className,
  isDisabled = false,
  isPending = false,
}: {
  value: T;
  options: readonly { id: T; label: string; icon?: ReactNode; disabled?: boolean }[];
  onChange: (value: T) => void;
  size?: "sm" | "md";
  "aria-label": string;
  className?: string;
  isDisabled?: boolean;
  isPending?: boolean;
}) {
  const index = Math.max(
    0,
    options.findIndex((option) => option.id === value),
  );
  const count = options.length;
  const compact = size === "sm";

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      aria-busy={isPending}
      className={[
        "segmented-control relative grid border border-separator bg-surface p-0.5",
        className ?? "w-max",
      ]
        .filter(Boolean)
        .join(" ")}
      style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0.5">
      <span
        aria-hidden
        className="segmented-control__thumb absolute inset-y-0 left-0 z-0 shadow-sm transition-transform duration-300 ease-out motion-reduce:transition-none"
        style={{
          width: `${100 / count}%`,
          transform: `translateX(${index * 100}%)`,
        }}
      />
      </div>
      {options.map((option) => (
        <Button
          key={option.id}
          fullWidth
          size={compact ? "sm" : "md"}
          variant="ghost"
          aria-label={option.label}
          isDisabled={isDisabled || isPending || option.disabled}
          aria-pressed={value === option.id}
          className={[
            "segmented-control__button relative z-10 flex w-full min-w-11 items-center justify-center bg-transparent text-center whitespace-normal break-words shadow-none hover:bg-transparent",
            compact
              ? "min-h-11 h-auto px-2 sm:px-3"
              : "min-h-11 px-3",
            value === option.id ? "text-[var(--segment-foreground)]" : "text-foreground",
          ].join(" ")}
          onPress={() => onChange(option.id)}
        >
          {option.icon ?? option.label}
        </Button>
      ))}
    </div>
  );
}
