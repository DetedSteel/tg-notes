"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@heroui/react";
import { useTranslations } from "next-intl";
import type { NoteKind } from "@tg-notes/shared";
import { useCreateNote } from "../model/use-create-note";
import { getApiErrorMessage } from "@/shared/api/http";
import { TemplatePicker } from "./template-picker";

export function CreateNoteButton() {
  const inFlight = useRef(false);
  const t = useTranslations("notes");
  const router = useRouter();
  const createNote = useCreateNote();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pendingKind, setPendingKind] = useState<NoteKind | null>(null);

  return (
    <div className="flex flex-col items-stretch gap-2 sm:items-end">
      <Button
        className="min-h-11"
        size="sm"
        onPress={() => setPickerOpen(true)}
      >
        {t("list.new")}
      </Button>

      <TemplatePicker
        isOpen={pickerOpen}
        onOpenChange={(open) => {
          setPickerOpen(open);
          if (!open && !inFlight.current) setPendingKind(null);
        }}
        pendingKind={pendingKind}
        error={createNote.isError ? getApiErrorMessage(createNote.error, t("create.error")) : undefined}
        onPick={(kind) => {
          if (inFlight.current) return;
          inFlight.current = true;
          setPendingKind(kind);
          createNote.mutate(kind, {
            onSuccess: (note) => {
              setPickerOpen(false);
              router.push(`/notes/${note.id}`);
            },
            onError: () => setPendingKind(null),
            onSettled: () => { inFlight.current = false; },
          });
        }}
      />

      {createNote.isError && (
        <p className="m-0 text-sm text-danger">
          {getApiErrorMessage(createNote.error, t("create.error"))}
        </p>
      )}
    </div>
  );
}
