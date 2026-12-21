"use client";

import { useCallback, useMemo, useState } from "react";
import { Button } from "@heroui/react";
import { useTranslations } from "next-intl";
import {
  statusesOf,
  templateOf,
  type NoteDetailDto,
  type NoteItemDto,
} from "@tg-notes/shared";
import { useAuth } from "@/features/auth-telegram";
import { ItemList, ItemsProvider } from "@/features/edit-note-items";
import { useItems } from "@/entities/note-item";
import { useCategories } from "@/entities/note-category";

const ALL = "__all";

export function NoteCollectionBoard({
  note,
  writable,
}: {
  note: NoteDetailDto;
  writable: boolean;
}) {
  const t = useTranslations("notes.collection");
  const tStatus = useTranslations("notes.items.statuses");
  const { user } = useAuth();
  const itemsQuery = useItems(note.id);
  const categoriesQuery = useCategories(note.id);
  const [status, setStatus] = useState<string>(ALL);

  const statuses = useMemo(
    () => statusesOf(note.kind, note.settings),
    [note.kind, note.settings],
  );

  const label = useCallback(
    (value: string) =>
      value === "planned" || value === "active" || value === "done"
        ? tStatus(value)
        : value,
    [tStatus],
  );

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of itemsQuery.data ?? []) {
      map.set(item.status, (map.get(item.status) ?? 0) + 1);
    }
    return map;
  }, [itemsQuery.data]);

  const filter = useCallback(
    (item: NoteItemDto) => status === ALL || item.status === status,
    [status],
  );

  if (!user) return null;

  return (
    <ItemsProvider
      value={{
        noteId: note.id,
        kind: note.kind,
        spec: templateOf(note.kind).items,
        settings: note.settings,
        writable,
        currentUserId: user.id,
        members: note.members,
        categories: categoriesQuery.data ?? [],
      }}
    >
      <div className="flex flex-col gap-3">
        <div
          role="group"
          aria-label={t("filterByStatus")}
          className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1"
        >
          <Button
            size="sm"
            variant={status === ALL ? "primary" : "outline"}
            className="min-h-11 shrink-0"
            aria-pressed={status === ALL}
            onPress={() => setStatus(ALL)}
          >
            {t("all")}
          </Button>
          {statuses.map((option) => (
            <Button
              key={option.id}
              size="sm"
              variant={status === option.id ? "primary" : "outline"}
              className="min-h-11 shrink-0"
              aria-pressed={status === option.id}
              onPress={() => setStatus(option.id)}
            >
              {label(option.label)}
              <span className="ml-1 text-xs opacity-70">
                {counts.get(option.id) ?? 0}
              </span>
            </Button>
          ))}
        </div>

        <ItemList
          emptyMessage={t("empty")}
          addPlaceholder={t("addPlaceholder")}
          filter={filter}
          defaults={{
            status: status === ALL ? statuses[0]?.id : status,
          }}
        />
      </div>
    </ItemsProvider>
  );
}
