import "server-only";

import { NextResponse } from "next/server";
import { eq, notes } from "@tg-notes/db";
import {
  canManage,
  canRead,
  canWrite,
  isNoteKind,
  parseNoteSettings,
  type MemberRole,
  type NoteKind,
  type NoteSettings,
} from "@tg-notes/shared";
import { db } from "@/shared/lib/db";
import { getSessionFromCookies } from "@/shared/lib/session";
import { getMembership } from "@/shared/lib/users";

export type NoteAccess = {
  userId: string;
  noteId: string;
  title: string;
  kind: NoteKind;
  settings: NoteSettings;
  role: MemberRole;
};

type Level = "read" | "write" | "manage";

/**
 * Resolves the session and membership for a note route. Returns a ready-to-return
 * error response instead of throwing, so handlers stay flat.
 */
export async function requireNoteAccess(
  noteId: string,
  level: Level,
): Promise<{ access: NoteAccess; error: null } | { access: null; error: NextResponse }> {
  const session = await getSessionFromCookies();
  if (!session) {
    return {
      access: null,
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const membership = await getMembership(db(), noteId, session.userId);
  const role = membership?.role as MemberRole | undefined;
  const allowed =
    level === "read"
      ? canRead(role)
      : level === "write"
        ? canWrite(role)
        : canManage(role);

  if (!allowed) {
    return {
      access: null,
      error: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  const note = await db().query.notes.findFirst({ where: eq(notes.id, noteId) });
  if (!note) {
    return {
      access: null,
      error: NextResponse.json({ error: "Not found" }, { status: 404 }),
    };
  }

  return {
    access: {
      userId: session.userId,
      noteId,
      title: note.title,
      kind: isNoteKind(note.kind) ? note.kind : "text",
      settings: parseNoteSettings(note.settings),
      role: role!,
    },
    error: null,
  };
}

/** Marks the note as touched so the list ordering stays meaningful. */
export async function touchNote(noteId: string) {
  await db()
    .update(notes)
    .set({ updatedAt: new Date() })
    .where(eq(notes.id, noteId));
}
