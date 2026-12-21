"use client";

import { useTranslations } from "next-intl";
import { templateOf, type NoteDetailDto } from "@tg-notes/shared";
import { useAuth } from "@/features/auth-telegram";
import { ItemList, ItemsProvider } from "@/features/edit-note-items";
import { ReminderList } from "@/features/schedule-reminder";
import { useCategories } from "@/entities/note-category";

export function NoteTodoBoard({
  note,
  writable,
}: {
  note: NoteDetailDto;
  writable: boolean;
}) {
  const t = useTranslations("notes.todo");
  const { user } = useAuth();
  const categoriesQuery = useCategories(note.id);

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
        <ReminderList
          noteId={note.id}
          itemId={null}
          writable={writable}
          allowLeadTime={false}
        />
    </ItemsProvider>
  );
}
