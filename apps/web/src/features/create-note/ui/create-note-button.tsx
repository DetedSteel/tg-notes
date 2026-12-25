"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@heroui/react";
import { useTranslations } from "next-intl";
import type { NoteKind } from "@tg-notes/shared";
import { useCreateNote } from "../model/use-create-note";
import { getApiErrorMessage } from "@/shared/api/http";
import { PlusIcon } from "@/shared/ui";
import { TemplatePicker } from "./template-picker";

export function CreateNoteButton({
  compact = false,
  onCreated,
}: {
  compact?: boolean;
  onCreated?: () => void;
} = {}) {
  const inFlight = useRef(false);
  const t = useTranslations("notes");
  const router = useRouter();
  const createNote = useCreateNote();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pendingKind, setPendingKind] = useState<NoteKind | null>(null);

  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        className={[
          "min-h-11 gap-1.5 px-3 text-accent",
          compact && [
            "bg-transparent! before:pointer-events-none before:absolute before:inset-x-0 before:inset-y-1.5 before:-z-10 before:rounded-lg before:border before:border-border before:transition-colors",
            "hover:before:bg-[var(--button-bg-hover)] data-[hovered=true]:before:bg-[var(--button-bg-hover)] data-[pressed=true]:before:bg-[var(--button-bg-pressed)]",
          ].join(" "),
        ].filter(Boolean).join(" ")}
        size="sm"
        variant={compact ? "ghost" : "outline"}
        onPress={() => setPickerOpen(true)}
      >
        <PlusIcon />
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
              onCreated?.();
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
