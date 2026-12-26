import { NextResponse } from "next/server";
import { and, eq, lte, noteInvites, or, users } from "@tg-notes/db";
import { nanoid } from "nanoid";
import { z } from "zod";
import { db } from "@/shared/lib/db";
import { requireNoteAccess } from "@/shared/lib/note-access";
import { displayName } from "@/shared/lib/users";
import { enqueueNotification } from "@/shared/lib/queue";
import { inviteUrls } from "@/shared/lib/invite-urls";
import {
  findReusableLinkInvite,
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

  const parsed = createInviteSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid invitation" }, { status: 400 });
  }
  const body = parsed.data;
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
  }

  const token = nanoid(24);
  const expiresAt = body.expiresInHours
    ? new Date(Date.now() + body.expiresInHours * 3600_000)
    : body.kind === "user"
      ? new Date(Date.now() + 14 * 24 * 3600_000)
      : null;

  const values = {
    noteId: id,
    token,
    role: body.role,
    createdById: access.userId,
    invitedUserId: invitedUser?.id ?? null,
    invitedTelegramId: invitedUser?.telegramId ?? null,
    expiresAt,
  };
  const [invite] = invitedUser
    ? await db().transaction(async (tx) => {
        // Both partial unique indexes include expired pending invitations.
        await tx.delete(noteInvites).where(and(
          eq(noteInvites.noteId, id),
          eq(noteInvites.status, "pending"),
          lte(noteInvites.expiresAt, new Date()),
          or(
            eq(noteInvites.invitedUserId, invitedUser.id),
            eq(noteInvites.invitedTelegramId, invitedUser.telegramId),
          ),
        ));
        return tx.insert(noteInvites).values(values).onConflictDoNothing().returning();
      })
    : await db().insert(noteInvites).values(values).returning();
  if (!invite) {
    return NextResponse.json({ error: "User is already invited" }, { status: 409 });
  }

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
