import { NextResponse } from "next/server";
import { eq, noteInvites } from "@tg-notes/db";
import { db } from "@/shared/lib/db";
import { getSessionFromCookies } from "@/shared/lib/session";
import { displayName } from "@/shared/lib/users";
import { enqueueNotification } from "@/shared/lib/queue";
import {
  canRespondToInvite,
  findInviteByToken,
  hasMembership,
  inviteKindOf,
  isInviteExpired,
} from "@/shared/lib/invite-actions";

type Ctx = { params: Promise<{ token: string }> };

export async function POST(_req: Request, ctx: Ctx) {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { token } = await ctx.params;
  const invite = await findInviteByToken(db(), token);

  if (!invite || !invite.note) {
    return NextResponse.json({ error: "Invite not found" }, { status: 404 });
  }

  if (isInviteExpired(invite.expiresAt)) {
    return NextResponse.json({ error: "Invite expired" }, { status: 410 });
  }

  if (await hasMembership(db(), invite.noteId, session.userId)) {
    return NextResponse.json({ ok: true, noteId: invite.noteId });
  }

  if (!canRespondToInvite(invite, session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (inviteKindOf(invite) === "user") {
    await db()
      .update(noteInvites)
      .set({ status: "declined", respondedAt: new Date() })
      .where(eq(noteInvites.id, invite.id));

    if (invite.createdBy && invite.createdBy.id !== session.userId) {
      const actor = invite.invitedUser ?? invite.createdBy;
      await enqueueNotification({
        type: "note.invite.declined",
        noteId: invite.noteId,
        noteTitle: invite.note.title,
        actorId: session.userId,
        actorName: displayName(actor),
        targetTelegramIds: [invite.createdBy.telegramId],
      });
    }
  }

  return NextResponse.json({ ok: true });
}
