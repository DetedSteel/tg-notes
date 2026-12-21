"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Input } from "@heroui/react";
import { useFormatter, useTranslations } from "next-intl";
import Link from "next/link";
import {
  canManage,
  canWrite,
  type MemberRole,
  type NoteDetailDto,
} from "@tg-notes/shared";
import { useDeleteNote, useNote, useUpdateNote } from "@/entities/note";
import { InviteButton } from "@/features/invite-to-note";
import { useConfirmDialog } from "@/shared/ui";
import { ArrowLeftIcon, TrashIcon } from "@/shared/ui/icons";

function roleLabel(
  t: ReturnType<typeof useTranslations<"notes">>,
  role: string,
) {
  if (role === "owner" || role === "editor" || role === "viewer") {
    return t(`role.${role as MemberRole}`);
  }
  return role;
}

/**
 * Everything a note page has regardless of its template: title, sharing, deletion
 * and the member footer. The template-specific board is rendered as a child.
 */
export function NoteEditorChrome({
  noteId,
  children,
}: {
  noteId: string;
  children: (note: NoteDetailDto, writable: boolean) => React.ReactNode;
}) {
  const t = useTranslations("notes");
  const tCommon = useTranslations("common");
  const format = useFormatter();
  const router = useRouter();
  const confirm = useConfirmDialog();
  const noteQuery = useNote(noteId);
  const updateNote = useUpdateNote(noteId);
  const deleteNote = useDeleteNote(noteId);
  const [title, setTitle] = useState("");
  const savedTitle = useRef("");

  useEffect(() => {
    if (!noteQuery.data) return;
    // Only adopt the server title while the field is untouched, so a refetch
    // cannot overwrite what the user is typing.
    if (savedTitle.current === noteQuery.data.title) return;
    if (savedTitle.current === "") {
      setTitle(noteQuery.data.title);
      savedTitle.current = noteQuery.data.title;
    }
  }, [noteQuery.data]);

  if (noteQuery.isLoading) {
    return <p className="m-0 text-muted">{tCommon("loading")}</p>;
  }

  if (noteQuery.isError || !noteQuery.data) {
    return (
      <div>
        <p className="text-danger">{t("editor.notFound")}</p>
        <Link href="/" className="text-accent">
          <ArrowLeftIcon className="size-5 shrink-0" />
          {t("editor.back")}
        </Link>
      </div>
    );
  }

  const note = noteQuery.data;
  const writable = canWrite(note.role);
  const manageable = canManage(note.role);

  const commitTitle = () => {
    const next = title.trim();
    if (!writable || !next || next === savedTitle.current) return;
    savedTitle.current = next;
    updateNote.mutate({ title: next, notify: false });
  };

  return (
    <>
      <header className="mb-4 flex flex-wrap items-center gap-2">
        <Button
          variant="ghost"
          className="min-h-11 w-fit gap-2 bg-transparent px-3"
          onPress={() => router.push("/")}
        >
          <ArrowLeftIcon className="size-5 shrink-0" />
          {t("editor.back")}
        </Button>
        <div className="ml-auto flex flex-wrap gap-2">
          {manageable && (
            <InviteButton noteId={noteId} noteTitle={note.title} />
          )}
        </div>
      </header>

      <Input
        fullWidth
        aria-label={t("editor.titlePlaceholder")}
        className="mb-3 text-xl font-bold"
        value={title}
        disabled={!writable}
        onChange={(event) => setTitle(event.target.value)}
        onBlur={commitTitle}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.blur();
          }
        }}
        placeholder={t("editor.titlePlaceholder")}
      />

      {children(note, writable)}

      <section className="mt-4">
        <p className="m-0 text-sm text-muted">
          {t("editor.meta", {
            role: roleLabel(t, note.role),
            count: note.memberCount,
            date: format.dateTime(new Date(note.updatedAt), {
              dateStyle: "short",
              timeStyle: "short",
            }),
          })}
        </p>
        <ul className="mt-2 pl-4 text-muted">
          {note.members.map((member) => (
            <li key={member.userId}>
              {t("editor.memberLine", {
                name: `${member.firstName}${member.username ? ` (@${member.username})` : ""}`,
                role: roleLabel(t, member.role),
              })}
            </li>
          ))}
        </ul>
      </section>
      {manageable && (
        <footer className="mt-6 border-t border-separator pt-4">
            <Button
              variant="ghost"
              className="min-h-11 gap-2 text-danger hover:bg-danger/10"
              isPending={deleteNote.isPending}
              onPress={async () => {
                const ok = await confirm({
                  title: t("editor.deleteConfirm"),
                });
                if (!ok) return;
                deleteNote.mutate(undefined, {
                  onSuccess: () => router.push("/"),
                });
              }}
            >
              <TrashIcon className="size-5 shrink-0" />
              {t("editor.delete")}
            </Button>
        </footer>
      )}
    </>
  );
}

