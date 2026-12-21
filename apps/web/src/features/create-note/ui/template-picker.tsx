"use client";

import { Modal } from "@heroui/react";
import { useTranslations } from "next-intl";
import { NOTE_KINDS, type NoteKind } from "@tg-notes/shared";
import { NoteKindIcon } from "@/entities/note";

export function TemplatePicker({
  isOpen,
  onOpenChange,
  onPick,
  pendingKind,
  error,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (kind: NoteKind) => void;
  pendingKind: NoteKind | null;
  error?: string;
}) {
  const t = useTranslations("notes.create");
  const common = useTranslations("common");
  const tKinds = useTranslations("notes.kinds");

  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange}>
      <Modal.Backdrop>
        <Modal.Container placement="center" size="lg" scroll="inside">
          <Modal.Dialog>
            <Modal.CloseTrigger aria-label={common("close")} />
            <Modal.Header>
              <Modal.Heading>{t("pickTemplate")}</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              <p className="mt-0 mb-4 text-sm text-muted">{t("hint")}</p>
              {error && <p role="alert" className="text-sm text-danger">{error}</p>}
              <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2">
                {NOTE_KINDS.map((kind) => (
                  <li key={kind}>
                    <button
                      type="button"
                      disabled={pendingKind !== null}
                      onClick={() => onPick(kind)}
                      className="flex w-full min-h-11 items-start gap-3 rounded-2xl border border-separator bg-background p-4 text-left transition-colors hover:border-accent disabled:opacity-60"
                    >
                      <span className="mt-0.5 shrink-0 text-accent">
                        <NoteKindIcon kind={kind} className="size-6" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold">
                          {tKinds(`${kind}.name`)}
                          {pendingKind === kind ? " …" : ""}
                        </span>
                        <span className="mt-0.5 block text-sm text-muted">
                          {tKinds(`${kind}.description`)}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
