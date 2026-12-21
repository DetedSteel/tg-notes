import type { NotesFilter } from "@tg-notes/shared";

export const noteKeys = {
  all: ["notes"] as const,
  lists: () => [...noteKeys.all, "list"] as const,
  list: (filter: NotesFilter) => [...noteKeys.lists(), filter] as const,
  detail: (id: string) => [...noteKeys.all, "detail", id] as const,
};
