import { NextResponse } from "next/server";
import { and, eq, noteInvites } from "@tg-notes/db";
import { canManage } from "@tg-notes/shared";
import { db } from "@/shared/lib/db";
import { getSessionFromCookies } from "@/shared/lib/session";
import { getMembership } from "@/shared/lib/users";

type Ctx = { params: Promise<{ id: string; inviteId: string }> };

export async function DELETE(_req: Request, ctx: Ctx) {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, inviteId } = await ctx.params;
  const membership = await getMembership(db(), id, session.userId);
  if (!canManage(membership?.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const deleted = await db()
    .delete(noteInvites)
    .where(and(eq(noteInvites.id, inviteId), eq(noteInvites.noteId, id)))
    .returning({ id: noteInvites.id });

  if (!deleted.length) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
