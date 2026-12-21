import { TZDate } from "@date-fns/tz";
import {
  addDays,
  differenceInCalendarDays,
  differenceInCalendarMonths,
  differenceInCalendarWeeks,
  startOfDay,
} from "date-fns";

export type ReminderFreq = "once" | "before" | "daily" | "weekly" | "monthly";

export const REMINDER_FREQS: ReminderFreq[] = [
  "once",
  "before",
  "daily",
  "weekly",
  "monthly",
];

export interface ReminderRule {
  freq: ReminderFreq;
  /** Absolute instant for `once`. */
  at?: string;
  /** Minutes before the linked item's due date, for `before`. */
  leadMinutes?: number;
  /** Local wall-clock time "HH:mm" for the recurring frequencies. */
  time?: string;
  /** Repeat every N days/weeks/months. Defaults to 1. */
  interval?: number;
  /** 0 = Sunday .. 6 = Saturday. Used by `weekly`. */
  byWeekday?: number[];
  /** 1..31. Used by `monthly`. */
  byMonthDay?: number[];
  /**
   * Local date "YYYY-MM-DD" the interval counts from. Defaults to the day the
   * reminder was created, so "every 3 days" stays stable across recomputes.
   */
  anchor?: string;
}

export const DEFAULT_REMINDER_TIME = "09:00";
export const MAX_LEAD_MINUTES = 60 * 24 * 30;

export function isReminderFreq(value: unknown): value is ReminderFreq {
  return (
    typeof value === "string" &&
    (REMINDER_FREQS as string[]).includes(value)
  );
}

export function isRecurring(rule: ReminderRule): boolean {
  return rule.freq !== "once" && rule.freq !== "before";
}

function parseTime(time: string | undefined): { hours: number; minutes: number } {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time ?? DEFAULT_REMINDER_TIME);
  if (!match) return { hours: 9, minutes: 0 };
  const hours = Math.min(23, Math.max(0, Number(match[1])));
  const minutes = Math.min(59, Math.max(0, Number(match[2])));
  return { hours, minutes };
}

function anchorDay(rule: ReminderRule, timezone: string, fallback: Date) {
  if (rule.anchor && /^\d{4}-\d{2}-\d{2}$/.test(rule.anchor)) {
    const [year, month, day] = rule.anchor.split("-").map(Number);
    return startOfDay(new TZDate(year, month - 1, day, timezone));
  }
  return startOfDay(new TZDate(fallback.getTime(), timezone));
}

function dayMatches(
  rule: ReminderRule,
  day: TZDate,
  anchor: TZDate,
  weekStartsOn: 0 | 1,
): boolean {
  const interval = Math.max(1, Math.trunc(rule.interval ?? 1));

  switch (rule.freq) {
    case "daily":
      return differenceInCalendarDays(day, anchor) % interval === 0;

    case "weekly": {
      const weekdays = rule.byWeekday?.length
        ? rule.byWeekday
        : [anchor.getDay()];
      if (!weekdays.includes(day.getDay())) return false;
      const weeks = differenceInCalendarWeeks(day, anchor, { weekStartsOn });
      return weeks % interval === 0;
    }

    case "monthly": {
      const monthDays = rule.byMonthDay?.length
        ? rule.byMonthDay
        : [anchor.getDate()];
      if (!monthDays.includes(day.getDate())) return false;
      return differenceInCalendarMonths(day, anchor) % interval === 0;
    }

    default:
      return false;
  }
}

/**
 * First moment the reminder should fire strictly after `after`, or null when it
 * never will again.
 *
 * `dueAt` is the due date of the linked item and is only used by `before`.
 */
export function computeNextRun(
  rule: ReminderRule,
  timezone: string,
  after: Date = new Date(),
  dueAt: Date | null = null,
): Date | null {
  if (rule.freq === "once") {
    if (!rule.at) return null;
    const at = new Date(rule.at);
    if (Number.isNaN(at.getTime()) || at.getTime() <= after.getTime()) {
      return null;
    }
    return at;
  }

  if (rule.freq === "before") {
    if (!dueAt) return null;
    const at = new Date(
      dueAt.getTime() - Math.max(0, rule.leadMinutes ?? 0) * 60_000,
    );
    return at.getTime() > after.getTime() ? at : null;
  }

  const { hours, minutes } = parseTime(rule.time);
  const zone = safeTimezone(timezone);
  const anchor = anchorDay(rule, zone, after);
  const weekStartsOn: 0 | 1 = 1;

  let day = startOfDay(new TZDate(after.getTime(), zone));

  // Two years of look-ahead covers every rule we support, including "31st of the
  // month" in a run of short months.
  for (let i = 0; i < 800; i++) {
    if (day >= anchor && dayMatches(rule, day, anchor, weekStartsOn)) {
      const candidate = new TZDate(
        day.getFullYear(),
        day.getMonth(),
        day.getDate(),
        hours,
        minutes,
        0,
        0,
        zone,
      );
      if (candidate.getTime() > after.getTime()) {
        return new Date(candidate.getTime());
      }
    }
    day = addDays(day, 1);
  }

  return null;
}

export function safeTimezone(timezone: string | null | undefined): string {
  if (!timezone) return "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
    return timezone;
  } catch {
    return "UTC";
  }
}

export function parseReminderRule(raw: unknown): ReminderRule | null {
  if (typeof raw !== "object" || raw === null) return null;
  const value = raw as Record<string, unknown>;
  if (!isReminderFreq(value.freq)) return null;

  const rule: ReminderRule = { freq: value.freq };

  if (typeof value.at === "string") rule.at = value.at;
  if (typeof value.time === "string") rule.time = value.time;
  if (typeof value.anchor === "string") rule.anchor = value.anchor;
  if (typeof value.interval === "number" && value.interval >= 1) {
    rule.interval = Math.trunc(value.interval);
  }
  if (typeof value.leadMinutes === "number" && value.leadMinutes >= 0) {
    rule.leadMinutes = Math.trunc(value.leadMinutes);
  }
  if (Array.isArray(value.byWeekday)) {
    rule.byWeekday = value.byWeekday.filter(
      (day): day is number => typeof day === "number" && day >= 0 && day <= 6,
    );
  }
  if (Array.isArray(value.byMonthDay)) {
    rule.byMonthDay = value.byMonthDay.filter(
      (day): day is number => typeof day === "number" && day >= 1 && day <= 31,
    );
  }

  return rule;
}

export interface NoteReminderDto {
  id: string;
  noteId: string;
  itemId: string | null;
  /** Items this reminder covers. Empty means every open todo on the note. */
  itemIds: string[];
  rule: ReminderRule;
  timezone: string;
  nextRunAt: string | null;
  lastRunAt: string | null;
  active: boolean;
  createdById: string;
  targetUserIds: string[];
  createdAt: string;
}
