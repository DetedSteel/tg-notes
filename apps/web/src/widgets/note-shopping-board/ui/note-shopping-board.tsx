"use client";

import { useTranslations } from "next-intl";
import { isItemDone, templateOf, type NoteDetailDto } from "@tg-notes/shared";
import { useAuth } from "@/features/auth-telegram";
import { ItemList, ItemsProvider } from "@/features/edit-note-items";
import { useItems } from "@/entities/note-item";
import { useCategories } from "@/entities/note-category";

export function NoteShoppingBoard({
  note,
  writable,
}: {
  note: NoteDetailDto;
  writable: boolean;
}) {
  const t = useTranslations("notes.shopping");
  const { user } = useAuth();
  const itemsQuery = useItems(note.id);
  const categoriesQuery = useCategories(note.id);

  if (!user) return null;

  const items = itemsQuery.data ?? [];
  const remaining = items.filter((item) => !isItemDone(item)).length;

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
        {items.length > 0 && (
          <section className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-separator bg-surface px-3 py-2">
            <span className="text-sm text-muted">
              {t("remaining", { count: remaining })}
            </span>
            <span className="text-sm text-muted">
              {t("inCart", { count: items.length - remaining })}
            </span>
          </section>
        )}

        <ItemList
          emptyMessage={t("empty")}
          addPlaceholder={t("addPlaceholder")}
        />
      </div>
    </ItemsProvider>
  );
}
