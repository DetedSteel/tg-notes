"use client";

import { useState } from "react";
import { Button, Input } from "@heroui/react";
import { useTranslations } from "next-intl";
import {
  DEFAULT_REMINDER_TIME,
  type ReminderFreq,
  type ReminderRule,
} from "@tg-notes/shared";
import { DateTimeField, TimeField } from "@/shared/ui";

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0];

/**
 * Builds a `ReminderRule`. `before` is only offered when the thing being reminded
 * about has a date of its own, which is what `allowLeadTime` means.
 */
export function ReminderEditor({
  initial,
  allowLeadTime,
  onSubmit,
  onCancel,
  isPending,
  bare,
}: {
  initial?: ReminderRule;
  allowLeadTime: boolean;
  onSubmit: (rule: ReminderRule) => void;
  onCancel: () => void;
  isPending?: boolean;
  /** Skip the outer card when the parent already draws a border. */
  bare?: boolean;
}) {
  const t = useTranslations("notes.reminders");
  const tDays = useTranslations("notes.reminders.weekdays");

  const [freq, setFreq] = useState<ReminderFreq>(initial?.freq ?? "once");
  const [at, setAt] = useState<string | null>(initial?.at ?? null);
  const [time, setTime] = useState(initial?.time ?? DEFAULT_REMINDER_TIME);
  const [interval, setInterval] = useState(initial?.interval ?? 1);
  const [weekdays, setWeekdays] = useState<number[]>(
    initial?.byWeekday ?? [new Date().getDay()],
  );
  const [monthDay, setMonthDay] = useState(
    initial?.byMonthDay?.[0] ?? new Date().getDate(),
  );
  const [leadMinutes, setLeadMinutes] = useState(initial?.leadMinutes ?? 60);

  const options: ReminderFreq[] = allowLeadTime
    ? ["once", "before", "daily", "weekly", "monthly"]
    : ["once", "daily", "weekly", "monthly"];

  const build = (): ReminderRule | null => {
    switch (freq) {
      case "once":
        return at ? { freq, at } : null;
      case "before":
        return { freq, leadMinutes };
      case "daily":
        return { freq, time, interval };
      case "weekly":
        return weekdays.length
          ? { freq, time, interval, byWeekday: [...weekdays].sort() }
          : null;
      case "monthly":
        return { freq, time, interval, byMonthDay: [monthDay] };
      default:
        return null;
    }
  };

  const rule = build();

  return (
    <div
      className={
        bare
          ? "flex flex-col gap-3"
          : "flex flex-col gap-3 rounded-2xl border border-separator bg-surface p-3"
      }
    >
      <div role="group" aria-label={t("frequency")} className="flex flex-wrap gap-1">
        {options.map((option) => (
          <Button
            key={option}
            size="sm"
            variant={freq === option ? "primary" : "outline"}
            className="min-h-11"
            aria-pressed={freq === option}
            onPress={() => setFreq(option)}
          >
            {t(`freq.${option}`)}
          </Button>
        ))}
      </div>

      {freq === "once" && (
        <DateTimeField
          value={at}
          dateLabel={t("date")}
          timeLabel={t("time")}
          fallbackTime={DEFAULT_REMINDER_TIME}
          onChange={setAt}
        />
      )}

      {freq === "before" && (
        <label className="flex flex-col gap-1">
          <span className="text-xs text-muted">{t("leadMinutes")}</span>
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            max={43200}
            aria-label={t("leadMinutes")}
            value={String(leadMinutes)}
            onChange={(event) =>
              setLeadMinutes(Math.max(0, Number(event.target.value) || 0))
            }
          />
        </label>
      )}

      {(freq === "daily" || freq === "weekly" || freq === "monthly") && (
        <div className="flex flex-wrap gap-2">
          <label className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-xs text-muted">{t("time")}</span>
            <TimeField
              ariaLabel={t("time")}
              value={time}
              onChange={setTime}
            />
          </label>
          <label className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-xs text-muted">{t(`every.${freq}`)}</span>
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              max={365}
              aria-label={t(`every.${freq}`)}
              value={String(interval)}
              onChange={(event) =>
                setInterval(Math.max(1, Number(event.target.value) || 1))
              }
            />
          </label>
        </div>
      )}

      {freq === "weekly" && (
        <div className="flex flex-wrap gap-1" role="group" aria-label={t("days")}>
          {WEEKDAYS.map((day) => {
            const active = weekdays.includes(day);
            return (
              <Button
                key={day}
                size="sm"
                variant={active ? "primary" : "outline"}
                className="min-h-11 min-w-11 px-2"
                aria-pressed={active}
                onPress={() =>
                  setWeekdays((current) =>
                    active
                      ? current.filter((value) => value !== day)
                      : [...current, day],
                  )
                }
              >
                {tDays(String(day) as "0")}
              </Button>
            );
          })}
        </div>
      )}

      {freq === "monthly" && (
        <label className="flex flex-col gap-1">
          <span className="text-xs text-muted">{t("monthDay")}</span>
          <Input
            type="number"
            inputMode="numeric"
            min={1}
            max={31}
            aria-label={t("monthDay")}
            value={String(monthDay)}
            onChange={(event) =>
              setMonthDay(
                Math.min(31, Math.max(1, Number(event.target.value) || 1)),
              )
            }
          />
        </label>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          className="min-h-11"
          isDisabled={!rule}
          isPending={isPending}
          onPress={() => rule && onSubmit(rule)}
        >
          {t("save")}
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="min-h-11"
          onPress={onCancel}
        >
          {t("cancel")}
        </Button>
      </div>
    </div>
  );
}
