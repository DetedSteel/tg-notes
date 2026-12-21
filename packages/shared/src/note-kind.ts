export const NOTE_KINDS = [
  "text",
  "todo",
  "shopping",
  "events",
  "collection",
  "journal",
  "finance",
  "metrics",
  "habits",
] as const;

export type NoteKind = (typeof NOTE_KINDS)[number];

export const DEFAULT_NOTE_KIND: NoteKind = "text";

export function isNoteKind(value: unknown): value is NoteKind {
  return (
    typeof value === "string" && (NOTE_KINDS as readonly string[]).includes(value)
  );
}

/**
 * Storage engines a template builds on. `content` is the legacy TipTap document,
 * `items` is a row per list entry, `records` is a numeric datapoint per row.
 */
export type NoteEngine = "content" | "items" | "records";

export type NoteChart = "none" | "donut" | "line" | "heatmap";

/**
 * How the item list of a template behaves. Every items-based template shares one
 * generic list UI and only flips these switches.
 */
export interface NoteItemsSpec {
  /** Items are completed with a checkbox rather than moved between statuses. */
  checkbox: boolean;
  /** Items expand into a rich-text body (accordion). */
  body: boolean;
  /** Items carry a date, which also drives grouping and reminders. */
  date: boolean;
  /** Items can be assigned to a member of the note. */
  assignee: boolean;
  /** Items can be reordered by hand. */
  reorder: boolean;
  /** Items own a quantity and a unit (shopping). */
  quantity: boolean;
  /** Items are definitions that collect records over time (habits, metrics). */
  tracked: boolean;
  /** Items pick a status from `settings.statuses` instead of a checkbox. */
  statuses: boolean;
  /** Items carry a 1..5 rating and an external link (collection). */
  rating: boolean;
}

const NO_ITEMS: NoteItemsSpec = {
  checkbox: false,
  body: false,
  date: false,
  assignee: false,
  reorder: false,
  quantity: false,
  tracked: false,
  statuses: false,
  rating: false,
};

export interface NoteTemplateSpec {
  kind: NoteKind;
  engines: NoteEngine[];
  items: NoteItemsSpec;
  categories: boolean;
  reminders: boolean;
  chart: NoteChart;
}

export const NOTE_TEMPLATES: Record<NoteKind, NoteTemplateSpec> = {
  text: {
    kind: "text",
    engines: ["content"],
    items: NO_ITEMS,
    categories: false,
    reminders: false,
    chart: "none",
  },
  todo: {
    kind: "todo",
    engines: ["items"],
    items: {
      ...NO_ITEMS,
      checkbox: true,
      body: true,
      date: true,
      assignee: true,
      reorder: true,
    },
    categories: false,
    reminders: true,
    chart: "none",
  },
  shopping: {
    kind: "shopping",
    engines: ["items"],
    items: {
      ...NO_ITEMS,
      checkbox: true,
      reorder: true,
      quantity: true,
    },
    categories: true,
    reminders: false,
    chart: "none",
  },
  events: {
    kind: "events",
    engines: ["items"],
    items: {
      ...NO_ITEMS,
      body: true,
      date: true,
      assignee: true,
    },
    categories: false,
    reminders: true,
    chart: "none",
  },
  collection: {
    kind: "collection",
    engines: ["items"],
    items: {
      ...NO_ITEMS,
      body: true,
      reorder: true,
      statuses: true,
      rating: true,
    },
    categories: false,
    reminders: false,
    chart: "none",
  },
  journal: {
    kind: "journal",
    engines: ["items"],
    items: {
      ...NO_ITEMS,
      body: true,
      date: true,
    },
    categories: false,
    reminders: false,
    chart: "none",
  },
  finance: {
    kind: "finance",
    engines: ["records"],
    items: NO_ITEMS,
    categories: true,
    reminders: false,
    chart: "donut",
  },
  metrics: {
    kind: "metrics",
    engines: ["items", "records"],
    items: { ...NO_ITEMS, tracked: true },
    categories: false,
    reminders: true,
    chart: "line",
  },
  habits: {
    kind: "habits",
    engines: ["items", "records"],
    items: { ...NO_ITEMS, tracked: true, reorder: true },
    categories: false,
    reminders: true,
    chart: "heatmap",
  },
};

export function templateOf(kind: NoteKind): NoteTemplateSpec {
  return NOTE_TEMPLATES[kind];
}

export function usesEngine(kind: NoteKind, engine: NoteEngine): boolean {
  return NOTE_TEMPLATES[kind].engines.includes(engine);
}

export interface CollectionStatusDef {
  id: string;
  label: string;
  done?: boolean;
}

export const DEFAULT_COLLECTION_STATUSES: CollectionStatusDef[] = [
  { id: "planned", label: "planned" },
  { id: "active", label: "active" },
  { id: "done", label: "done", done: true },
];

/**
 * Per-note configuration stored in `notes.settings`. Every field is optional so a
 * note created before a setting existed still parses.
 */
export interface NoteSettings {
  /** ISO 4217 code used by finance totals. */
  currency?: string;
  /** Statuses offered by a collection note. */
  statuses?: CollectionStatusDef[];
  /** Hide completed items instead of moving them to the bottom. */
  hideCompleted?: boolean;
  /** 0 = Sunday, 1 = Monday. Drives weekly grouping. */
  weekStart?: 0 | 1;
}

export const DEFAULT_CURRENCY = "RUB";

export function defaultSettings(kind: NoteKind): NoteSettings {
  switch (kind) {
    case "finance":
      return { currency: DEFAULT_CURRENCY, weekStart: 1 };
    case "collection":
      return { statuses: DEFAULT_COLLECTION_STATUSES };
    case "habits":
      return { weekStart: 1 };
    default:
      return {};
  }
}

export function parseNoteSettings(raw: unknown): NoteSettings {
  if (typeof raw !== "object" || raw === null) return {};
  const value = raw as Record<string, unknown>;
  const settings: NoteSettings = {};

  if (typeof value.currency === "string") settings.currency = value.currency;
  if (value.weekStart === 0 || value.weekStart === 1) {
    settings.weekStart = value.weekStart;
  }
  if (typeof value.hideCompleted === "boolean") {
    settings.hideCompleted = value.hideCompleted;
  }
  if (Array.isArray(value.statuses)) {
    const statuses = value.statuses
      .filter(
        (entry): entry is Record<string, unknown> =>
          typeof entry === "object" && entry !== null,
      )
      .filter(
        (entry) =>
          typeof entry.id === "string" && typeof entry.label === "string",
      )
      .map((entry) => ({
        id: entry.id as string,
        label: entry.label as string,
        ...(entry.done === true ? { done: true } : {}),
      }));
    if (statuses.length) settings.statuses = statuses;
  }

  return settings;
}

export function statusesOf(
  kind: NoteKind,
  settings: NoteSettings,
): CollectionStatusDef[] {
  if (kind !== "collection") return [];
  return settings.statuses?.length
    ? settings.statuses
    : DEFAULT_COLLECTION_STATUSES;
}
