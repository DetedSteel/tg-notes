"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { useTranslations } from "next-intl";
import type { NoteDetailDto, NoteDoc } from "@tg-notes/shared";
import { useAuth } from "@/features/auth-telegram";
import { useUpdateNote } from "@/entities/note";
import { RichNoteEditor } from "@/features/edit-note";
import { getApiErrorMessage } from "@/shared/api/http";

export function NoteTextBoard({
  note,
  writable,
}: {
  note: NoteDetailDto;
  writable: boolean;
}) {
  const t = useTranslations("notes.editor");
  const { user } = useAuth();
  const updateNote = useUpdateNote(note.id);
  const [content, setContent] = useState<NoteDoc>(note.content);
  const [status, setStatus] = useState<string | null>(null);
  const [notifyMembers, setNotifyMembers] = useState(false);

  if (!user) return null;

  return (
    <>
      <RichNoteEditor
        noteId={note.id}
        currentUserId={user.id}
        members={note.members}
        reminders={note.reminders ?? []}
        writable={writable}
        initialContent={note.content}
        onChange={setContent}
        onTasksCheckedChange={(next) => {
          setContent(next);
          if (!writable) return;
          updateNote.mutate({ content: next, notify: false });
        }}
      />

      {writable && (
        <div className="mt-3 flex flex-col gap-3">
          <Button
            size="sm"
            variant={notifyMembers ? "primary" : "outline"}
            className="min-h-11 w-fit"
            aria-pressed={notifyMembers}
            onPress={() => setNotifyMembers((value) => !value)}
          >
            {t("notifyMembers")}
          </Button>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              className="min-h-11"
              isPending={updateNote.isPending}
              onPress={() => {
                setStatus(null);
                updateNote.mutate(
                  { content, notify: notifyMembers },
                  {
                    onSuccess: () =>
                      setStatus(
                        notifyMembers ? t("savedNotified") : t("saved"),
                      ),
                    onError: (error) =>
                      setStatus(getApiErrorMessage(error, t("saveError"))),
                  },
                );
              }}
            >
              {updateNote.isPending ? t("saving") : t("save")}
            </Button>
            {status && <span className="text-sm text-accent">{status}</span>}
          </div>
        </div>
      )}
    </>
  );
}
