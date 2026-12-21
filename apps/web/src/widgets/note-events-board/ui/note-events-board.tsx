"use client";

import { useCallback, useState } from "react";
import { Button } from "@heroui/react";
import { useFormatter, useTranslations } from "next-intl";
import { templateOf, type NoteDetailDto, type NoteItemDto } from "@tg-notes/shared";
import { useAuth } from "@/features/auth-telegram";
import { ItemList, ItemsProvider } from "@/features/edit-note-items";
import { ReminderList } from "@/features/schedule-reminder";
import { useCategories } from "@/entities/note-category";

const NO_DATE = "\uffff";

export function NoteEventsBoard({
  note,
  writable,
}: {
  note: NoteDetailDto;
  writable: boolean;
}) {
  const t = useTranslations("notes.events");
  const format = useFormatter();
  const { user } = useAuth();
  const categoriesQuery = useCategories(note.id);
  const [showPast, setShowPast] = useState(false);

  // Undated events sort last; the sentinel key keeps them out of the day groups.
  const groupBy = useCallback(
    (item: NoteItemDto) => {
      if (!item.dueAt) return { key: NO_DATE, label: t("noDate") };
      const date = new Date(item.dueAt);
      const day = new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
      );
      return {
        key: day.toISOString(),
        label: format.dateTime(day, {
          weekday: "long",
          day: "numeric",
          month: "long",
        }),
      };
    },
    [format, t],
  );

  const filter = useCallback(
    (item: NoteItemDto) => {
      if (showPast || !item.dueAt) return true;
      const endOfDay = new Date(item.dueAt);
      endOfDay.setHours(23, 59, 59, 999);
      return endOfDay.getTime() >= Date.now();
    },
    [showPast],
  );

  const sort = useCallback((a: NoteItemDto, b: NoteItemDto) => {
    if (!a.dueAt && !b.dueAt) return a.position < b.position ? -1 : 1;
    if (!a.dueAt) return 1;
    if (!b.dueAt) return -1;
    return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();
  }, []);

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
          <ReminderList
            noteId={note.id}
            itemId={item.id}
            writable={writable}
            allowLeadTime={Boolean(item.dueAt)}
          />
        ),
      }}
    >
      <div className="flex flex-col gap-3">
        <Button
          size="sm"
          variant="outline"
          className="min-h-11 w-fit"
          aria-pressed={showPast}
          onPress={() => setShowPast((value) => !value)}
        >
          {showPast ? t("hidePast") : t("showPast")}
        </Button>

        <ItemList
          emptyMessage={t("empty")}
          addPlaceholder={t("addPlaceholder")}
          groupBy={groupBy}
          filter={filter}
          sort={sort}
        />
      </div>
    </ItemsProvider>
  );
}
