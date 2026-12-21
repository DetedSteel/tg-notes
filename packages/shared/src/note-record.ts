import type { AccountInterest } from "./account-interest.js";

export type { AccountInterest, AccountInterestInput, InterestPayout } from "./account-interest.js";

export type RecordGroupBy = "day" | "week" | "month";

export const RECORD_GROUP_BY: RecordGroupBy[] = ["day", "week", "month"];

export function isRecordGroupBy(value: unknown): value is RecordGroupBy {
  return value === "day" || value === "week" || value === "month";
}

export const CATEGORY_KINDS = ["expense", "income"] as const;

export type CategoryKind = (typeof CATEGORY_KINDS)[number];

export function isCategoryKind(value: unknown): value is CategoryKind {
  return value === "expense" || value === "income";
}

/** Keys stored in `note_categories.icon` and drawn by the client. */
export const CATEGORY_ICON_KEYS = [
  "cart",
  "cafe",
  "car",
  "bus",
  "home",
  "heart",
  "smile",
  "bag",
  "bill",
  "gift",
  "wallet",
  "briefcase",
  "chart",
  "coin",
  "plane",
  "shirt",
  "phone",
  "dumbbell",
  "paw",
  "book",
  "wrench",
  "spark",
] as const;

export type CategoryIconKey = (typeof CATEGORY_ICON_KEYS)[number];

export function isCategoryIconKey(value: unknown): value is CategoryIconKey {
  return (
    typeof value === "string" &&
    (CATEGORY_ICON_KEYS as readonly string[]).includes(value)
  );
}

export interface NoteCategoryDto {
  id: string;
  noteId: string;
  name: string;
  kind: CategoryKind;
  color: string | null;
  icon: string | null;
  position: string;
  archivedAt: string | null;
}

export interface NoteAccountDto {
  id: string;
  noteId: string;
  name: string;
  color: string | null;
  icon: string | null;
  /** What was on the account before the note started tracking it. */
  initialBalance: number;
  interest: AccountInterest | null;
  /** Interest earned since the last payout, not yet on the ledger. */
  pendingInterest: number;
  position: string;
  archivedAt: string | null;
}

export type RecordSource = "interest";

export interface NoteRecordDto {
  id: string;
  noteId: string;
  itemId: string | null;
  categoryId: string | null;
  accountId: string | null;
  occurredAt: string;
  amount: number;
  comment: string | null;
  source: RecordSource | null;
  createdById: string;
  createdAt: string;
}

export function parseRecordSource(data: unknown): RecordSource | null {
  if (typeof data !== "object" || data === null) return null;
  return (data as { source?: unknown }).source === "interest"
    ? "interest"
    : null;
}

export function interestRecordData(on: string): {
  source: RecordSource;
  on: string;
} {
  return { source: "interest", on };
}

export interface RecordBucketDto {
  /** ISO instant of the period start, in the requested timezone. */
  period: string;
  total: number;
  count: number;
}

export interface RecordCategoryTotalDto {
  categoryId: string | null;
  total: number;
  count: number;
}

export interface RecordAccountTotalDto {
  accountId: string | null;
  total: number;
  count: number;
}

export interface RecordMemberTotalDto {
  userId: string;
  total: number;
  count: number;
}

export interface RecordSeriesDto {
  itemId: string | null;
  points: { at: string; value: number }[];
}

export interface RecordSummaryDto {
  from: string;
  to: string;
  groupBy: RecordGroupBy;
  total: number;
  count: number;
  buckets: RecordBucketDto[];
  byCategory: RecordCategoryTotalDto[];
  byAccount: RecordAccountTotalDto[];
  byMember: RecordMemberTotalDto[];
}

/** Palette used when a category has no explicit colour. */
export const CATEGORY_COLORS = [
  "#2481cc",
  "#e8734a",
  "#38b26b",
  "#b967d6",
  "#e5b53c",
  "#40b7c4",
  "#e2607f",
  "#7b86e8",
] as const;

export function categoryColor(
  category: Pick<NoteCategoryDto, "color" | "id"> | null | undefined,
  index: number,
): string {
  if (category?.color) return category.color;
  return CATEGORY_COLORS[index % CATEGORY_COLORS.length];
}

/** Accounts a finance note starts with, so the picker is never empty. */
export const DEFAULT_ACCOUNTS = ["cash", "card"] as const;

export const DEFAULT_EXPENSE_CATEGORIES = [
  "groceries",
  "cafe",
  "transport",
  "home",
  "health",
  "fun",
] as const;

export const DEFAULT_INCOME_CATEGORIES = [
  "salary",
  "freelance",
  "gifts",
  "investments",
] as const;

export const SEEDED_CATEGORY_KEYS = [
  ...DEFAULT_EXPENSE_CATEGORIES,
  ...DEFAULT_INCOME_CATEGORIES,
] as const;

export type SeededCategoryKey = (typeof SEEDED_CATEGORY_KEYS)[number];

export function isSeededCategoryKey(value: string): value is SeededCategoryKey {
  return (SEEDED_CATEGORY_KEYS as readonly string[]).includes(value);
}

/** Colour and icon a built-in category is created with. */
export const DEFAULT_CATEGORY_APPEARANCE: Record<
  SeededCategoryKey,
  { color: string; icon: CategoryIconKey }
> = {
  groceries: { color: "#38b26b", icon: "cart" },
  cafe: { color: "#e8734a", icon: "cafe" },
  transport: { color: "#2481cc", icon: "car" },
  home: { color: "#e5b53c", icon: "home" },
  health: { color: "#e2607f", icon: "heart" },
  fun: { color: "#b967d6", icon: "smile" },
  salary: { color: "#38b26b", icon: "wallet" },
  freelance: { color: "#2481cc", icon: "briefcase" },
  gifts: { color: "#b967d6", icon: "gift" },
  investments: { color: "#e5b53c", icon: "chart" },
};

/**
 * Finance stores expenses as positive amounts and income as negative, so an
 * account remainder is still `initialBalance - SUM(amount)` after income lands.
 */
export function signedAmount(amount: number, kind: CategoryKind): number {
  const absolute = Math.abs(amount);
  return kind === "income" ? -absolute : absolute;
}

export function recordKind(amount: number): CategoryKind {
  return amount < 0 ? "income" : "expense";
}

export function formatAmount(
  amount: number,
  currency: string,
  locale: string,
): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}
