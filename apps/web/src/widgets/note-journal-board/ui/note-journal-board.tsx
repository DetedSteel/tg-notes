"use client";

import { useCallback, useMemo } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { templateOf, type NoteDetailDto, type NoteItemDto } from "@tg-notes/shared";
import { useAuth } from "@/features/auth-telegram";
import { ItemList, ItemsProvider } from "@/features/edit-note-items";
import { useItems } from "@/entities/note-item";
import { useCategories } from "@/entities/note-category";
import { MoodPicker } from "./mood-picker";
import { FillCalendar } from "./fill-calendar";

export function NoteJournalBoard({
  note,
  writable,
}: {
  note: NoteDetailDto;
  writable: boolean;
}) {
  const t = useTranslations("notes.journal");
  const format = useFormatter();
  const { user } = useAuth();
  const itemsQuery = useItems(note.id);
  const categoriesQuery = useCategories(note.id);

  const items = useMemo(() => itemsQuery.data ?? [], [itemsQuery.data]);

  // Newest first: a journal is read from the top.
  const sort = useCallback((a: NoteItemDto, b: NoteItemDto) => {
    const left = new Date(a.dueAt ?? a.createdAt).getTime();
    const right = new Date(b.dueAt ?? b.createdAt).getTime();
    return right - left;
  }, []);

  const groupBy = useCallback(
    (item: NoteItemDto) => {
      const date = new Date(item.dueAt ?? item.createdAt);
      const month = new Date(date.getFullYear(), date.getMonth(), 1);
      return {
        key: month.toISOString(),
        label: format.dateTime(month, { month: "long", year: "numeric" }),
      };
    },
    [format],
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
        renderItemExtras: (item) => (
          <MoodPicker noteId={note.id} item={item} writable={writable} />
        ),
      }}
    >
      <div className="flex flex-col gap-3">
        <FillCalendar items={items} />
        <ItemList
          emptyMessage={t("empty")}
          addPlaceholder={t("addPlaceholder")}
          sort={sort}
          groupBy={groupBy}
          defaults={{ dueAt: new Date().toISOString() }}
        />
      </div>
    </ItemsProvider>
  );
}
