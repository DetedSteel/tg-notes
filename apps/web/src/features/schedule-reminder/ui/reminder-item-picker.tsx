"use client";

import { Button } from "@heroui/react";
import { useTranslations } from "next-intl";
import { isItemDone, type NoteItemDto } from "@tg-notes/shared";

/** Multi-select of todos this reminder should mention. Empty = every open todo. */
export function ReminderItemPicker({
  items,
  selectedIds,
  lockedId,
  onChange,
}: {
  items: NoteItemDto[];
  selectedIds: string[];
  lockedId: string | null;
  onChange: (ids: string[]) => void;
}) {
  const t = useTranslations("notes.reminders");
  const open = items.filter((item) => !isItemDone(item) || selectedIds.includes(item.id));

  if (open.length < 2 && lockedId) return null;

  const toggle = (id: string) => {
    if (id === lockedId && selectedIds.includes(id)) return;
    onChange(
      selectedIds.includes(id)
        ? selectedIds.filter((value) => value !== id)
        : [...selectedIds, id],
    );
  };

  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-muted">{t("items")}</span>
      <p className="m-0 text-xs text-muted">{t("itemsHint")}</p>
      <div className="flex flex-col gap-1" role="group" aria-label={t("items")}>
        {open.map((item) => {
          const active = selectedIds.includes(item.id);
          return (
            <Button
              key={item.id}
              size="sm"
              variant={active ? "primary" : "outline"}
              className="min-h-11 justify-start"
              aria-pressed={active}
              onPress={() => toggle(item.id)}
            >
              <span className="truncate">
                {item.title.trim() || t("untitled")}
              </span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
