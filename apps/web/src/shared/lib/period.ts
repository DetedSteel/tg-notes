import type { RecordGroupBy } from "@tg-notes/shared";

export interface Period {
  from: Date;
  to: Date;
}

/**
 * The window a board shows: one day, one week or one month, in the browser's
 * local time. `offset` steps backwards (-1) or forwards (1) through periods.
 */
export function periodRange(unit: RecordGroupBy, offset = 0): Period {
  const now = new Date();

  if (unit === "day") {
    const from = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + offset,
    );
    const to = new Date(from);
    to.setDate(to.getDate() + 1);
    return { from, to };
  }

  if (unit === "week") {
    // Weeks start on Monday, matching Postgres `date_trunc('week', ...)`.
    const day = (now.getDay() + 6) % 7;
    const from = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - day + offset * 7,
    );
    const to = new Date(from);
    to.setDate(to.getDate() + 7);
    return { from, to };
  }

  const from = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const to = new Date(from.getFullYear(), from.getMonth() + 1, 1);
  return { from, to };
}

export function toRange(period: Period) {
  return { from: period.from.toISOString(), to: period.to.toISOString() };
}
