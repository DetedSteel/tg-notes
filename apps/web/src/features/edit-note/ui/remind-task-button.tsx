"use client";

import { useState } from "react";
import { Button, Chip, Dropdown } from "@heroui/react";
import { useTranslations } from "next-intl";
import type { Editor } from "@tiptap/react";
import { extractTasks, type NoteDoc } from "@tg-notes/shared";
import { getApiErrorMessage } from "@/shared/api/http";
import { memberLabel, useNoteEditorMeta } from "../model/note-editor-meta";
import { useRemindTask } from "../model/use-remind-task";

export function RemindTaskButton({
  editor,
  taskId,
}: {
  editor: Editor;
  taskId: string | null;
}) {
  const t = useTranslations("notes.editor");
  const meta = useNoteEditorMeta();
  const remind = useRemindTask(meta.noteId);
  const [includeOpen, setIncludeOpen] = useState(false);
  const others = meta.members.filter(
    (member) => member.userId !== meta.currentUserId,
  );
  const taskReminders = meta.reminders.filter((row) => row.taskId === taskId);
  const assigneeNames = taskReminders
    .map((row) => meta.members.find((member) => member.userId === row.assigneeId))
    .filter(Boolean)
    .map((member) => memberLabel(member!));

  const extraTaskIds = (): string[] | undefined => {
    if (!includeOpen || !taskId) return undefined;
    const doc = editor.getJSON() as NoteDoc;
    return extractTasks(doc)
      .filter((task) => !task.checked && task.id !== taskId)
      .map((task) => task.id);
  };

  const hasOtherOpen =
    !!taskId &&
    extractTasks(editor.getJSON() as NoteDoc).some(
      (task) => !task.checked && task.id !== taskId,
    );

  if (!meta.writable || !taskId) {
    if (!assigneeNames.length) return null;
    return (
      <div className="flex max-w-full flex-wrap gap-1">
        {assigneeNames.map((name) => (
          <Chip key={name} size="sm" variant="soft">
            <Chip.Label>{name}</Chip.Label>
          </Chip>
        ))}
      </div>
    );
  }

  if (!others.length) {
    return assigneeNames.length ? (
      <div className="flex max-w-full flex-wrap gap-1">
        {assigneeNames.map((name) => (
          <Chip key={name} size="sm" variant="soft">
            <Chip.Label>{name}</Chip.Label>
          </Chip>
        ))}
      </div>
    ) : null;
  }

  return (
    <div className="flex max-w-full flex-wrap items-center gap-1">
      {assigneeNames.map((name) => (
        <Chip key={name} size="sm" variant="soft">
          <Chip.Label>{name}</Chip.Label>
        </Chip>
      ))}
      {hasOtherOpen && (
        <Button
          size="sm"
          variant={includeOpen ? "primary" : "outline"}
          className="min-h-11 px-2 text-xs"
          aria-pressed={includeOpen}
          onPress={() => setIncludeOpen((value) => !value)}
        >
          {t("remindAllOpen")}
        </Button>
      )}
      <Dropdown>
        <Dropdown.Trigger className="min-h-11 min-w-11 px-2 text-xs">
          {t("remind")}
        </Dropdown.Trigger>
        <Dropdown.Popover>
          <Dropdown.Menu
            aria-label={t("remindPick")}
            onAction={(key) => {
              remind.mutate({
                taskId,
                assigneeId: String(key),
                content: editor.getJSON() as NoteDoc,
                taskIds: extraTaskIds(),
              });
            }}
          >
            {others.map((member) => (
              <Dropdown.Item
                key={member.userId}
                id={member.userId}
                textValue={memberLabel(member)}
              >
                {memberLabel(member)}
              </Dropdown.Item>
            ))}
          </Dropdown.Menu>
        </Dropdown.Popover>
      </Dropdown>
      {remind.isError && (
        <span className="text-xs text-danger">
          {getApiErrorMessage(remind.error, t("remindError"))}
        </span>
      )}
    </div>
  );
}
