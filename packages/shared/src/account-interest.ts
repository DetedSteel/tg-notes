import { TZDate } from "@date-fns/tz";
import { addDays, addMonths } from "date-fns";

export const INTEREST_PAYOUTS = ["daily", "monthly", "term"] as const;

export type InterestPayout = (typeof INTEREST_PAYOUTS)[number];

/** Russian deposits typically quote a 365-day year. */
export const INTEREST_DAYS_IN_YEAR = 365;

/** Catch-up cap so a start date in 2010 cannot insert thousands of rows at once. */
export const MAX_INTEREST_POSTINGS = 366;

const YMD = /^\d{4}-\d{2}-\d{2}$/;

export interface AccountInterest {
  /** Annual rate as a percent, e.g. `16.5`. */
  rate: number;
  payout: InterestPayout;
  /** Local calendar day the deposit starts earning, `YYYY-MM-DD`. */
  startsOn: string;
  /** Inclusive last earning day, or null for an open-ended daily/monthly account. */
  endsOn: string | null;
  /** Inclusive last earning day that already has a ledger posting. */
  postedUntil: string | null;
}

export interface InterestPosting {
  /** Local date the income row is recorded on. */
  on: string;
  /** Positive money amount; the API stores income as the negative of this. */
  amount: number;
}

export interface InterestPlan {
  postings: InterestPosting[];
  postedUntil: string | null;
  /** Earned since the last due payout, not yet written to the ledger. */
  pending: number;
}

export interface InterestLedgerRow {
  occurredAt: Date;
  amount: number;
}

export function isInterestPayout(value: unknown): value is InterestPayout {
  return (
    typeof value === "string" &&
    (INTEREST_PAYOUTS as readonly string[]).includes(value)
  );
}

export function isCalendarDay(value: unknown): value is string {
  return typeof value === "string" && YMD.test(value);
}

export function parseAccountInterest(raw: unknown): AccountInterest | null {
  if (typeof raw !== "object" || raw === null) return null;
  const value = raw as Record<string, unknown>;
  if (
    typeof value.rate !== "number" ||
    !Number.isFinite(value.rate) ||
    value.rate <= 0 ||
    value.rate > 1000
  ) {
    return null;
  }
  if (!isInterestPayout(value.payout)) return null;
  if (!isCalendarDay(value.startsOn)) return null;
  const endsOn = isCalendarDay(value.endsOn) ? value.endsOn : null;
  if (value.payout === "term" && !endsOn) return null;
  if (endsOn && endsOn < value.startsOn) return null;
  return {
    rate: value.rate,
    payout: value.payout,
    startsOn: value.startsOn,
    endsOn,
    postedUntil: isCalendarDay(value.postedUntil) ? value.postedUntil : null,
  };
}

/** Fields the client is allowed to send; `postedUntil` stays server-owned. */
export type AccountInterestInput = Omit<AccountInterest, "postedUntil">;

export function parseAccountInterestInput(
  raw: unknown,
): AccountInterestInput | null {
  const parsed = parseAccountInterest(
    raw && typeof raw === "object"
      ? { ...(raw as object), postedUntil: null }
      : raw,
  );
  if (!parsed) return null;
  return {
    rate: parsed.rate,
    payout: parsed.payout,
    startsOn: parsed.startsOn,
    endsOn: parsed.endsOn,
  };
}

export function withPostedUntil(
  input: AccountInterestInput,
  postedUntil: string | null,
): AccountInterest {
  return { ...input, postedUntil };
}

export function calendarDayInZone(date: Date, timezone: string): string {
  const zoned = new TZDate(date.getTime(), timezone);
  return formatYmd(zoned);
}

function formatYmd(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function atLocalMidnight(on: string, timezone: string): TZDate {
  const [year, month, day] = on.split("-").map(Number);
  return new TZDate(year, month - 1, day, timezone);
}

export function instantAtLocalNoon(on: string, timezone: string): Date {
  const midnight = atLocalMidnight(on, timezone);
  return new Date(midnight.getTime() + 12 * 60 * 60 * 1000);
}

export function shiftCalendarDay(
  on: string,
  days: number,
  timezone: string,
): string {
  return formatYmd(addDays(atLocalMidnight(on, timezone), days));
}

function minDay(a: string, b: string): string {
  return a < b ? a : b;
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function dailyInterest(balance: number, rate: number): number {
  if (balance <= 0 || rate <= 0) return 0;
  return roundMoney((balance * rate) / 100 / INTEREST_DAYS_IN_YEAR);
}

/**
 * First monthly anniversary of `startsOn` that falls strictly after `after`.
 * Used as the payout date for days in the preceding month-long window.
 */
export function nextPayoutAnniversary(
  startsOn: string,
  after: string,
  timezone: string,
): string {
  const start = atLocalMidnight(startsOn, timezone);
  const afterDate = atLocalMidnight(after, timezone);
  let months =
    (afterDate.getFullYear() - start.getFullYear()) * 12 +
    (afterDate.getMonth() - start.getMonth());
  if (months < 1) months = 1;
  let candidate = addMonths(start, months);
  while (formatYmd(candidate) <= after) {
    months += 1;
    candidate = addMonths(start, months);
  }
  return formatYmd(candidate);
}

function payoutDateFor(
  interest: AccountInterest,
  earningOn: string,
  timezone: string,
): string {
  if (interest.payout === "daily") return earningOn;
  if (interest.payout === "term") return interest.endsOn ?? earningOn;
  const anniversary = nextPayoutAnniversary(
    interest.startsOn,
    earningOn,
    timezone,
  );
  return interest.endsOn && interest.endsOn < anniversary
    ? interest.endsOn
    : anniversary;
}

/**
 * True when catch-up might still have ledger rows to insert. Pending monthly
 * or term interest does not count — that stays off the books until the payout.
 */
export function interestMayNeedAccrual(
  interest: AccountInterest,
  today: string,
): boolean {
  const lastEarn = minDay(today, interest.endsOn ?? today);
  const from = interest.postedUntil
    ? shiftCalendarDay(interest.postedUntil, 1, "UTC")
    : interest.startsOn;
  if (from > lastEarn) return false;
  if (interest.payout === "daily") return true;
  if (interest.payout === "term") {
    return Boolean(interest.endsOn && interest.endsOn <= today);
  }
  const after = interest.postedUntil ?? shiftCalendarDay(interest.startsOn, -1, "UTC");
  const payOn = nextPayoutAnniversary(interest.startsOn, after, "UTC");
  const dueOn = interest.endsOn && interest.endsOn < payOn ? interest.endsOn : payOn;
  return dueOn <= today;
}

/**
 * Walks calendar days and groups earned interest into payouts. Daily posts one
 * row per day; monthly posts on the opening-date anniversary; term posts once
 * on `endsOn`. Unpaid buckets become `pending` instead of ledger rows.
 */
export function planInterest(
  interest: AccountInterest,
  initialBalance: number,
  records: InterestLedgerRow[],
  now: Date,
  timezone: string,
): InterestPlan {
  const today = calendarDayInZone(now, timezone);
  const lastEarn = minDay(today, interest.endsOn ?? today);
  const from = interest.postedUntil
    ? shiftCalendarDay(interest.postedUntil, 1, timezone)
    : interest.startsOn;

  const amountsByDay = new Map<string, number>();
  for (const row of records) {
    const on = calendarDayInZone(row.occurredAt, timezone);
    amountsByDay.set(on, (amountsByDay.get(on) ?? 0) + row.amount);
  }

  let balance = initialBalance;
  for (const [on, amount] of amountsByDay) {
    if (on < from) balance -= amount;
  }

  const postings: InterestPosting[] = [];
  let pending = 0;
  let postedUntil = interest.postedUntil;

  if (from > lastEarn) {
    return { postings, postedUntil, pending };
  }

  let bucketOn: string | null = null;
  let bucketAmount = 0;
  let bucketLastEarn: string | null = null;

  const flush = (payOn: string, due: boolean): boolean => {
    if (!bucketLastEarn) {
      bucketOn = null;
      bucketAmount = 0;
      return true;
    }
    const amount = roundMoney(bucketAmount);
    const lastEarnDay = bucketLastEarn;
    if (!due) {
      pending += amount;
      bucketOn = null;
      bucketAmount = 0;
      bucketLastEarn = null;
      return true;
    }
    if (postings.length >= MAX_INTEREST_POSTINGS) return false;
    if (amount > 0) {
      postings.push({ on: payOn, amount });
      // Income is stored negative, so remainder `initial - SUM(amount)` grows.
      balance += amount;
    }
    postedUntil = lastEarnDay;
    bucketOn = null;
    bucketAmount = 0;
    bucketLastEarn = null;
    return true;
  };

  let cursor = from;
  while (cursor <= lastEarn) {
    const payOn = payoutDateFor(interest, cursor, timezone);
    // Hitting the payout date (or the next period) credits the closed bucket
    // before today's interest, so monthly/term compounding matches the ledger.
    if (bucketOn && bucketOn !== payOn) {
      if (!flush(bucketOn, bucketOn <= today)) break;
    }

    const earned = dailyInterest(balance, interest.rate);
    if (!bucketOn) bucketOn = payOn;
    bucketAmount += earned;
    bucketLastEarn = cursor;

    balance -= amountsByDay.get(cursor) ?? 0;
    cursor = shiftCalendarDay(cursor, 1, timezone);
  }

  if (bucketOn) {
    flush(bucketOn, bucketOn <= today);
  }

  return {
    postings,
    postedUntil,
    pending: roundMoney(pending),
  };
}
