"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { useTranslations } from "next-intl";
import { InviteDialog } from "./invite-dialog";

export function InviteButton({
  noteId,
  noteTitle,
}: {
  noteId: string;
  noteTitle: string;
}) {
  const t = useTranslations("notes.editor");
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="outline"
        className="min-h-11"
        onPress={() => setOpen(true)}
      >
        {t("invite")}
      </Button>
      <InviteDialog
        noteId={noteId}
        noteTitle={noteTitle}
        isOpen={open}
        onOpenChange={setOpen}
      />
    </>
  );
}
