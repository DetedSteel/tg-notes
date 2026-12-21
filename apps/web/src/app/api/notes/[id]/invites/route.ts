import { NextResponse } from "next/server";
import { eq, noteInvites, users } from "@tg-notes/db";
import type { MemberRole } from "@tg-notes/shared";
import { nanoid } from "nanoid";
import { z } from "zod";
import { db } from "@/shared/lib/db";
import { requireNoteAccess } from "@/shared/lib/note-access";
import { displayName } from "@/shared/lib/users";
import { enqueueNotification } from "@/shared/lib/queue";
import { inviteUrls } from "@/shared/lib/invite-urls";
import {
  findReusableLinkInvite,
  findPendingPersonalInvite,
  findUserByUsername,
  hasMembership,
  listPendingInvitesForNote,
  toInviteDto,
  toNoteInviteListItem,
} from "@/shared/lib/invite-actions";

type Ctx = { params: Promise<{ id: string }> };

const createInviteSchema = z.object({
  role: z.enum(["editor", "viewer"]).default("editor"),
  kind: z.enum(["user", "link"]).default("link"),
  userId: z.string().uuid().optional(),
  username: z.string().min(1).max(33).optional(),
  expiresInHours: z.number().int().positive().max(24 * 30).optional(),
});

export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const { error } = await requireNoteAccess(id, "manage");
  if (error) return error;

  const invites = await listPendingInvitesForNote(db(), id);
  return NextResponse.json({
    invites: invites.map(toNoteInviteListItem),
  });
}

export async function POST(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "manage");
  if (error) return error;

  const body = createInviteSchema.parse(await req.json().catch(() => ({})));
  const actor = await db().query.users.findFirst({
    where: eq(users.id, access.userId),
  });
  if (!actor) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (body.kind === "link") {
    const existing = await findReusableLinkInvite(db(), id, body.role);
    if (existing) {
      const urls = inviteUrls(existing.token);
      return NextResponse.json({
        invite: {
          ...toInviteDto(existing, {
            userId: access.userId,
            telegramId: actor.telegramId,
          }, false),
          id: existing.id,
          ...urls,
          notified: false,
        },
      });
    }
  }

  let invitedUser: typeof actor | null = null;
  if (body.kind === "user") {
    if (body.userId) {
      invitedUser =
        (await db().query.users.findFirst({
          where: eq(users.id, body.userId),
        })) ?? null;
    } else if (body.username) {
      invitedUser = await findUserByUsername(db(), body.username);
    }
    if (!invitedUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    if (invitedUser.id === access.userId) {
      return NextResponse.json(
        { error: "You are already in this note" },
        { status: 400 },
      );
    }
    if (await hasMembership(db(), id, invitedUser.id)) {
      return NextResponse.json(
        { error: "User is already a member" },
        { status: 409 },
      );
    }
    const pending = await findPendingPersonalInvite(db(), id, invitedUser.id);
    if (pending) {
      return NextResponse.json(
        { error: "User is already invited" },
        { status: 409 },
      );
    }
  }

  const token = nanoid(24);
  const expiresAt = body.expiresInHours
    ? new Date(Date.now() + body.expiresInHours * 3600_000)
    : body.kind === "user"
      ? new Date(Date.now() + 14 * 24 * 3600_000)
      : null;

  const [invite] = await db()
    .insert(noteInvites)
    .values({
      noteId: id,
      token,
      role: body.role as MemberRole,
      createdById: access.userId,
      invitedUserId: invitedUser?.id ?? null,
      invitedTelegramId: invitedUser?.telegramId ?? null,
      expiresAt,
    })
    .returning();

  let notified = false;
  if (invitedUser) {
    await enqueueNotification({
      type: "note.invite",
      noteId: id,
      noteTitle: access.title,
      actorId: actor.id,
      actorName: displayName(actor),
      targetTelegramIds: [invitedUser.telegramId],
      inviteToken: token,
    });
    notified = true;
  }

  const full = await db().query.noteInvites.findFirst({
    where: eq(noteInvites.id, invite.id),
    with: { note: true, invitedUser: true, createdBy: true },
  });
  if (!full) {
    return NextResponse.json({ error: "Invite not found" }, { status: 500 });
  }

  const urls = inviteUrls(token);
  return NextResponse.json({
    invite: {
      ...toInviteDto(
        full,
        { userId: access.userId, telegramId: actor.telegramId },
        false,
      ),
      id: invite.id,
      ...urls,
      notified,
    },
  });
}
