"use client";

import { useTranslations } from "next-intl";
import type { ReminderRule } from "@tg-notes/shared";

/** Turns a rule into the one-liner shown next to the bell icon. */
export function useRuleLabel() {
  const t = useTranslations("notes.reminders");
  const tDays = useTranslations("notes.reminders.weekdays");

  return (rule: ReminderRule): string => {
    const interval = rule.interval ?? 1;
    const time = rule.time ?? "09:00";

    switch (rule.freq) {
      case "once":
        return t("summary.once");

      case "before":
        return t("summary.before", { minutes: rule.leadMinutes ?? 0 });

      case "daily":
        return interval === 1
          ? t("summary.daily", { time })
          : t("summary.dailyEvery", { interval, time });

      case "weekly": {
        const days = (rule.byWeekday ?? [])
          .map((day) => tDays(String(day) as "0"))
          .join(", ");
        return interval === 1
          ? t("summary.weekly", { days, time })
          : t("summary.weeklyEvery", { interval, days, time });
      }

      case "monthly": {
        const day = rule.byMonthDay?.[0] ?? 1;
        return interval === 1
          ? t("summary.monthly", { day, time })
          : t("summary.monthlyEvery", { interval, day, time });
      }

      default:
        return t("summary.once");
    }
  };
}
