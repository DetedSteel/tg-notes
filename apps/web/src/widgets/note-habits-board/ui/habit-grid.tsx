"use client";

import { useFormatter, useTranslations } from "next-intl";
import { dayKey, lastDays } from "@/shared/lib/habits";

export const GRID_DAYS = 30;

/**
 * The last 30 days as tappable squares. Filled means the habit was marked that
 * day; tapping toggles the mark, which is why cells are buttons and not divs.
 */
export function HabitGrid({
  days,
  color,
  writable,
  onToggle,
}: {
  days: Set<string>;
  color?: string;
  writable: boolean;
  onToggle: (date: Date) => void;
}) {
  const t = useTranslations("notes.habits");
  const format = useFormatter();
  const window = lastDays(GRID_DAYS);

  return (
    <div className="grid grid-cols-10 gap-1">
      {window.map((date) => {
        const done = days.has(dayKey(date));
        const label = format.dateTime(date, { dateStyle: "medium" });
        return (
          <button
            key={dayKey(date)}
            type="button"
            disabled={!writable}
            title={label}
            aria-pressed={done}
            aria-label={done ? t("unmarkDay", { date: label }) : t("markDay", { date: label })}
            onClick={() => onToggle(date)}
            className={[
              "flex aspect-square items-center justify-center rounded-md text-[10px] tabular-nums transition-colors",
              done
                ? "text-accent-foreground"
                : "bg-background text-muted hover:bg-separator",
            ].join(" ")}
            style={done ? { background: color || "var(--accent)" } : undefined}
          >
            {date.getDate()}
          </button>
        );
      })}
    </div>
  );
}
