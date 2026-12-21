import { NextResponse } from "next/server";
import { eq, noteInvites, users } from "@tg-notes/db";
import type { MemberRole } from "@tg-notes/shared";
import { db } from "@/shared/lib/db";
import { getSessionFromCookies } from "@/shared/lib/session";
import { displayName } from "@/shared/lib/users";
import { enqueueNotification } from "@/shared/lib/queue";
import {
  addMember,
  canRespondToInvite,
  findInviteByToken,
  hasMembership,
  inviteKindOf,
  isInviteExpired,
  toInviteDto,
} from "@/shared/lib/invite-actions";

type Ctx = { params: Promise<{ token: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const session = await getSessionFromCookies();
  const { token } = await ctx.params;
  const invite = await findInviteByToken(db(), token);

  if (!invite || !invite.note) {
    return NextResponse.json({ error: "Invite not found" }, { status: 404 });
  }

  if (isInviteExpired(invite.expiresAt)) {
    return NextResponse.json({ error: "Invite expired" }, { status: 410 });
  }

  if (invite.status === "declined") {
    return NextResponse.json({ error: "Invite declined" }, { status: 410 });
  }

  const alreadyMember = session
    ? await hasMembership(db(), invite.noteId, session.userId)
    : false;

  if (
    invite.status === "accepted" &&
    !alreadyMember &&
    inviteKindOf(invite) === "user"
  ) {
    return NextResponse.json({ error: "Invite already used" }, { status: 410 });
  }

  return NextResponse.json({
    invite: toInviteDto(invite, session, alreadyMember),
  });
}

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

  if (invite.status === "declined") {
    return NextResponse.json({ error: "Invite declined" }, { status: 410 });
  }

  const alreadyMember = await hasMembership(
    db(),
    invite.noteId,
    session.userId,
  );

  if (alreadyMember) {
    if (invite.status === "pending" && inviteKindOf(invite) === "user") {
      await db()
        .update(noteInvites)
        .set({ status: "accepted", respondedAt: new Date() })
        .where(eq(noteInvites.id, invite.id));
    }
    return NextResponse.json({
      noteId: invite.noteId,
      role: invite.role,
      noteTitle: invite.note.title,
    });
  }

  if (!canRespondToInvite(invite, session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await addMember(
    db(),
    invite.noteId,
    session.userId,
    invite.role as MemberRole,
  );

  if (inviteKindOf(invite) === "user") {
    await db()
      .update(noteInvites)
      .set({ status: "accepted", respondedAt: new Date() })
      .where(eq(noteInvites.id, invite.id));
  }

  if (invite.createdBy && invite.createdBy.id !== session.userId) {
    const actor =
      (await db().query.users.findFirst({
        where: eq(users.id, session.userId),
      })) ?? invite.createdBy;
    await enqueueNotification({
      type: "note.invite.accepted",
      noteId: invite.noteId,
      noteTitle: invite.note.title,
      actorId: session.userId,
      actorName: displayName(actor),
      targetTelegramIds: [invite.createdBy.telegramId],
    });
  }

  return NextResponse.json({
    noteId: invite.noteId,
    role: invite.role,
    noteTitle: invite.note.title,
  });
}
