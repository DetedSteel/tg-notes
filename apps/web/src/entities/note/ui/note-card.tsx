"use client";

import Link from "next/link";
import { Card, Chip } from "@heroui/react";
import { useFormatter, useTranslations } from "next-intl";
import type { MemberRole, NoteDto } from "@tg-notes/shared";
import { NoteKindIcon } from "./note-kind-icon";

export function NoteCard({ note }: { note: NoteDto }) {
  const t = useTranslations("notes");
  const tKinds = useTranslations("notes.kinds");
  const format = useFormatter();
  const role = (["owner", "editor", "viewer"] as MemberRole[]).includes(
    note.role,
  )
    ? t(`role.${note.role}`)
    : note.role;

  return (
    <Link href={`/notes/${note.id}`} className="block text-inherit no-underline">
      <Card className="w-full rounded-none bg-surface shadow-none">
        <Card.Header className="flex-row items-start justify-between gap-2">
          <div className="flex min-w-0 items-start gap-2">
            <span className="mt-0.5 shrink-0 text-accent">
              <NoteKindIcon kind={note.kind} />
            </span>
            <Card.Title className="min-w-0 break-words text-base">
              {note.title}
            </Card.Title>
          </div>
          <Chip size="sm" variant="soft" className="shrink-0">
            <Chip.Label>{role}</Chip.Label>
          </Chip>
        </Card.Header>
        <Card.Content>
          <p className="m-0 whitespace-pre-wrap text-sm text-muted">
            {note.preview || tKinds(`${note.kind}.name`)}
          </p>
          <p className="mt-2 mb-0 text-xs text-[var(--subtitle)]">
            {t("list.members", { count: note.memberCount })} ·{" "}
            {format.dateTime(new Date(note.updatedAt), {
              dateStyle: "short",
              timeStyle: "short",
            })}
          </p>
        </Card.Content>
      </Card>
    </Link>
  );
}
