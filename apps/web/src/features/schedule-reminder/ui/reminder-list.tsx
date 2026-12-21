"use client";

import { useMemo, useState } from "react";
import { Button, Chip } from "@heroui/react";
import { useFormatter, useTranslations } from "next-intl";
import { isItemDone, type NoteReminderDto, type ReminderRule } from "@tg-notes/shared";
import { useItems } from "@/entities/note-item";
import {
  useCreateReminder,
  useDeleteReminder,
  useReminders,
  useUpdateReminder,
} from "@/entities/note-reminder";
import { BellIcon } from "@/shared/ui";
import { ReminderEditor } from "./reminder-editor";
import { ReminderItemPicker } from "./reminder-item-picker";
import { useRuleLabel } from "../lib/rule-label";

function itemIdsOf(reminder: NoteReminderDto): string[] {
  if (reminder.itemIds?.length) return reminder.itemIds;
  return reminder.itemId ? [reminder.itemId] : [];
}

function coversItem(reminder: NoteReminderDto, itemId: string | null) {
  const ids = itemIdsOf(reminder);
  if (itemId === null) return ids.length === 0;
  return ids.includes(itemId);
}

/**
 * The reminders attached to one item (or to the note itself when `itemId` is
 * null). Shown inside the expanded item, so the collapsed row stays quiet.
 */
export function ReminderList({
  noteId,
  itemId,
  writable,
  allowLeadTime,
}: {
  noteId: string;
  itemId: string | null;
  writable: boolean;
  allowLeadTime: boolean;
}) {
  const t = useTranslations("notes.reminders");
  const format = useFormatter();
  const ruleLabel = useRuleLabel();
  const remindersQuery = useReminders(noteId);
  const itemsQuery = useItems(noteId);
  const createReminder = useCreateReminder(noteId);
  const updateReminder = useUpdateReminder(noteId);
  const deleteReminder = useDeleteReminder(noteId);
  const [editing, setEditing] = useState<NoteReminderDto | "new" | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>(itemId ? [itemId] : []);

  const items = itemsQuery.data ?? [];
  const reminders = (remindersQuery.data ?? []).filter((reminder) =>
    coversItem(reminder, itemId),
  );

  const startEdit = (value: NoteReminderDto | "new") => {
    setSelectedIds(
      value === "new"
        ? itemId
          ? [itemId]
          : []
        : itemIdsOf(value),
    );
    setEditing(value);
  };

  const leadTime = useMemo(() => {
    if (allowLeadTime) return true;
    return items.some(
      (item) => selectedIds.includes(item.id) && Boolean(item.dueAt),
    );
  }, [allowLeadTime, items, selectedIds]);

  const submit = (rule: ReminderRule) => {
    if (editing === "new") {
      createReminder.mutate(
        { itemId, itemIds: selectedIds, rule },
        { onSuccess: () => setEditing(null) },
      );
    } else if (editing) {
      updateReminder.mutate(
        { reminderId: editing.id, payload: { rule, itemIds: selectedIds } },
        { onSuccess: () => setEditing(null) },
      );
    }
  };

  const titlesFor = (reminder: NoteReminderDto) => {
    const ids = itemIdsOf(reminder);
    if (!ids.length) return t("itemsAll");
    const names = ids
      .map((id) => items.find((item) => item.id === id))
      .filter((item) => item && !isItemDone(item))
      .map((item) => item!.title.trim() || t("untitled"));
    if (!names.length) return t("itemCount", { count: ids.length });
    if (names.length === 1) return names[0];
    return t("itemCount", { count: names.length });
  };

  return (
    <div className="flex flex-col gap-2">
      {itemId === null && (writable || reminders.length > 0) && (
        <h2 className="m-0 text-xs font-semibold tracking-wide text-muted uppercase">
          {t("noteLevel")}
        </h2>
      )}
      {reminders.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {reminders.map((reminder) => (
            <li
              key={reminder.id}
              className="flex flex-wrap items-center gap-2 rounded-xl bg-background px-2 py-1.5"
            >
              <BellIcon className="size-4 shrink-0 text-accent" />
              <span className="min-w-0 flex-1 text-xs">
                {ruleLabel(reminder.rule)}
                <span className="ml-1 text-muted">· {titlesFor(reminder)}</span>
                {reminder.nextRunAt && reminder.active && (
                  <span className="ml-1 text-muted">
                    ·{" "}
                    {format.dateTime(new Date(reminder.nextRunAt), {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </span>
                )}
              </span>
              {!reminder.active && (
                <Chip size="sm" variant="soft">
                  <Chip.Label>{t("paused")}</Chip.Label>
                </Chip>
              )}
              {writable && (
                <div className="flex shrink-0 gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="min-h-11 px-2 text-xs"
                    onPress={() => startEdit(reminder)}
                  >
                    {t("edit")}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="min-h-11 px-2 text-xs text-danger"
                    onPress={() => deleteReminder.mutate(reminder.id)}
                  >
                    {t("remove")}
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {editing ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-separator bg-surface p-3">
          <ReminderItemPicker
            items={items}
            selectedIds={selectedIds}
            lockedId={itemId}
            onChange={setSelectedIds}
          />
          <ReminderEditor
            initial={editing === "new" ? undefined : editing.rule}
            allowLeadTime={leadTime}
            isPending={createReminder.isPending || updateReminder.isPending}
            onSubmit={submit}
            onCancel={() => setEditing(null)}
            bare
          />
        </div>
      ) : (
        writable && (
          <Button
            size="sm"
            variant="outline"
            className="min-h-11 w-fit"
            onPress={() => startEdit("new")}
          >
            <BellIcon />
            <span className="ml-1">{t("add")}</span>
          </Button>
        )
      )}
    </div>
  );
}
