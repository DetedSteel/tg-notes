import type { NoteDoc } from "./note-content.js";

export const ITEM_STATUS_OPEN = "open";
export const ITEM_STATUS_DONE = "done";

export const ITEM_TITLE_MAX = 500;

export type TrackPeriod = "day" | "week" | "month";

/** Template-specific fields that do not deserve their own column. */
export interface NoteItemData {
  /** shopping: how much to buy */
  qty?: number;
  /** shopping unit ("шт", "кг") or metrics unit ("кг", "км") */
  unit?: string;
  /** collection */
  rating?: number;
  url?: string;
  /** journal */
  mood?: string;
  /** events */
  location?: string;
  /** habits: how many records per period count as done */
  target?: number;
  period?: TrackPeriod;
  /** metrics: target value drawn as a reference line */
  goal?: number;
  /** metrics/habits: accent colour of the series */
  color?: string;
}

/** Patch shape for `data`: null clears a field, an absent key leaves it alone. */
export type NoteItemDataInput = {
  [K in keyof NoteItemData]?: NoteItemData[K] | null;
};

export interface NoteItemDto {
  id: string;
  noteId: string;
  parentId: string | null;
  categoryId: string | null;
  position: string;
  title: string;
  body: NoteDoc | null;
  status: string;
  checkedAt: string | null;
  dueAt: string | null;
  allDay: boolean;
  assigneeId: string | null;
  createdById: string;
  data: NoteItemData;
  createdAt: string;
  updatedAt: string;
}

export function isItemDone(item: NoteItemDto): boolean {
  return item.status === ITEM_STATUS_DONE;
}

export function parseItemData(raw: unknown): NoteItemData {
  if (typeof raw !== "object" || raw === null) return {};
  const value = raw as Record<string, unknown>;
  const data: NoteItemData = {};

  const num = (key: keyof NoteItemData) => {
    const candidate = value[key];
    if (typeof candidate === "number" && Number.isFinite(candidate)) {
      return candidate;
    }
    return undefined;
  };
  const str = (key: keyof NoteItemData) => {
    const candidate = value[key];
    return typeof candidate === "string" && candidate ? candidate : undefined;
  };

  const qty = num("qty");
  if (qty !== undefined) data.qty = qty;
  const rating = num("rating");
  if (rating !== undefined) data.rating = rating;
  const target = num("target");
  if (target !== undefined) data.target = target;
  const goal = num("goal");
  if (goal !== undefined) data.goal = goal;

  const unit = str("unit");
  if (unit) data.unit = unit;
  const url = str("url");
  if (url) data.url = url;
  const mood = str("mood");
  if (mood) data.mood = mood;
  const location = str("location");
  if (location) data.location = location;
  const color = str("color");
  if (color) data.color = color;

  if (
    value.period === "day" ||
    value.period === "week" ||
    value.period === "month"
  ) {
    data.period = value.period;
  }

  return data;
}

/** Applies a `data` patch; nulls and blanks drop out through `parseItemData`. */
export function mergeItemData(
  base: NoteItemData,
  patch: NoteItemDataInput,
): NoteItemData {
  return parseItemData({ ...base, ...patch });
}

/**
 * Orders a flat item list into parent-then-children order, sorting each level by
 * its fractional position.
 */
export function sortItemTree(items: NoteItemDto[]): NoteItemDto[] {
  const byParent = new Map<string | null, NoteItemDto[]>();
  for (const item of items) {
    const siblings = byParent.get(item.parentId) ?? [];
    siblings.push(item);
    byParent.set(item.parentId, siblings);
  }
  for (const siblings of byParent.values()) {
    siblings.sort((a, b) => (a.position < b.position ? -1 : 1));
  }

  const result: NoteItemDto[] = [];
  const visit = (parentId: string | null) => {
    for (const item of byParent.get(parentId) ?? []) {
      result.push(item);
      visit(item.id);
    }
  };
  visit(null);

  // Items whose parent was deleted mid-flight still need to show up.
  if (result.length !== items.length) {
    const seen = new Set(result.map((item) => item.id));
    for (const item of items) {
      if (!seen.has(item.id)) result.push(item);
    }
  }

  return result;
}
