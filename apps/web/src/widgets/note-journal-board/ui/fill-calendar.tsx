"use client";

import { useMemo } from "react";
import { useFormatter, useTranslations } from "next-intl";
import type { NoteItemDto } from "@tg-notes/shared";

const DAYS = 91;

function dayKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

/** Three months of "did I write that day", newest column on the right. */
export function FillCalendar({ items }: { items: NoteItemDto[] }) {
  const t = useTranslations("notes.journal");
  const format = useFormatter();

  const filled = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      set.add(dayKey(new Date(item.dueAt ?? item.createdAt)));
    }
    return set;
  }, [items]);

  const days = useMemo(() => {
    const today = new Date();
    const start = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - (DAYS - 1),
    );
    return Array.from({ length: DAYS }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return date;
    });
  }, []);

  const written = days.filter((date) => filled.has(dayKey(date))).length;

  return (
    <section className="rounded-2xl border border-separator bg-surface p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="m-0 text-xs font-semibold tracking-wide text-muted uppercase">
          {t("calendar")}
        </h2>
        <span className="text-xs text-muted">
          {t("written", { count: written, total: DAYS })}
        </span>
      </div>
      <div
        className="grid grid-flow-col grid-rows-7 gap-1 overflow-x-auto"
        role="img"
        aria-label={t("written", { count: written, total: DAYS })}
      >
        {days.map((date) => {
          const active = filled.has(dayKey(date));
          return (
            <span
              key={date.toISOString()}
              title={format.dateTime(date, { dateStyle: "medium" })}
              className={[
                "size-3 rounded-[3px]",
                active ? "bg-accent" : "bg-separator",
              ].join(" ")}
            />
          );
        })}
      </div>
    </section>
  );
}
