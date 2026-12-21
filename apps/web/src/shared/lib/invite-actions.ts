import "server-only";

import {
  and,
  eq,
  inArray,
  isNull,
  ne,
  noteInvites,
  noteMembers,
  or,
  sql,
  users,
  type Db,
} from "@tg-notes/db";
import type {
  InviteDto,
  InviteKind,
  InviteStatus,
  MemberRole,
  NoteInviteListItemDto,
} from "@tg-notes/shared";
import { displayName } from "@/shared/lib/users";

const USERNAME_RE = /^[a-zA-Z0-9_]{5,32}$/;

type InviteRow = {
  id: string;
  noteId: string;
  token: string;
  role: string;
  status: string;
  invitedUserId: string | null;
  invitedTelegramId: string | null;
  expiresAt: Date | null;
  createdAt: Date;
  note: { id: string; title: string } | null;
  invitedUser: {
    id: string;
    firstName: string;
    lastName: string | null;
    username: string | null;
  } | null;
  createdBy: {
    id: string;
    firstName: string;
    lastName: string | null;
    username: string | null;
  } | null;
};

export function normalizeUsername(raw: string) {
  return raw.trim().replace(/^@/, "").replace(/[%_]/g, "");
}

export function isUsername(value: string) {
  return USERNAME_RE.test(value);
}

export function inviteKindOf(invite: {
  invitedUserId: string | null;
  invitedTelegramId: string | null;
}): InviteKind {
  return invite.invitedUserId || invite.invitedTelegramId ? "user" : "link";
}

export function isInviteExpired(expiresAt: Date | null) {
  return !!expiresAt && expiresAt.getTime() < Date.now();
}

export function canRespondToInvite(
  invite: {
    status: string;
    expiresAt: Date | null;
    invitedUserId: string | null;
    invitedTelegramId: string | null;
  },
  session: { userId: string; telegramId: string } | null,
) {
  if (invite.status !== "pending" || isInviteExpired(invite.expiresAt)) {
    return false;
  }
  if (!session) return false;
  if (invite.invitedUserId) return invite.invitedUserId === session.userId;
  if (invite.invitedTelegramId) {
    return invite.invitedTelegramId === session.telegramId;
  }
  return true;
}

export function toInviteDto(
  invite: InviteRow,
  session: { userId: string; telegramId: string } | null,
  alreadyMember: boolean,
): InviteDto {
  return {
    token: invite.token,
    noteId: invite.noteId,
    noteTitle: invite.note?.title ?? "",
    role: invite.role as MemberRole,
    status: invite.status as InviteStatus,
    kind: inviteKindOf(invite),
    expiresAt: invite.expiresAt?.toISOString() ?? null,
    invitedUserId: invite.invitedUserId,
    invitedName: invite.invitedUser ? displayName(invite.invitedUser) : null,
    invitedUsername: invite.invitedUser?.username ?? null,
    createdByName: invite.createdBy ? displayName(invite.createdBy) : null,
    canRespond: !alreadyMember && canRespondToInvite(invite, session),
    alreadyMember,
  };
}

export function toNoteInviteListItem(invite: InviteRow): NoteInviteListItemDto {
  return {
    id: invite.id,
    token: invite.token,
    role: invite.role as MemberRole,
    status: invite.status as InviteStatus,
    kind: inviteKindOf(invite),
    invitedUserId: invite.invitedUserId,
    invitedName: invite.invitedUser ? displayName(invite.invitedUser) : null,
    invitedUsername: invite.invitedUser?.username ?? null,
    expiresAt: invite.expiresAt?.toISOString() ?? null,
    createdAt: invite.createdAt.toISOString(),
  };
}

export async function findInviteByToken(database: Db, token: string) {
  return database.query.noteInvites.findFirst({
    where: eq(noteInvites.token, token),
    with: { note: true, invitedUser: true, createdBy: true },
  });
}

export async function findUserByUsername(database: Db, username: string) {
  const normalized = normalizeUsername(username).toLowerCase();
  if (!isUsername(normalized)) return null;
  const [row] = await database
    .select()
    .from(users)
    .where(sql`lower(${users.username}) = ${normalized}`)
    .limit(1);
  return row ?? null;
}

export async function hasMembership(
  database: Db,
  noteId: string,
  userId: string,
) {
  const row = await database.query.noteMembers.findFirst({
    where: and(eq(noteMembers.noteId, noteId), eq(noteMembers.userId, userId)),
  });
  return !!row;
}

export async function findPendingPersonalInvite(
  database: Db,
  noteId: string,
  userId: string,
) {
  return database.query.noteInvites.findFirst({
    where: and(
      eq(noteInvites.noteId, noteId),
      eq(noteInvites.invitedUserId, userId),
      eq(noteInvites.status, "pending"),
    ),
  });
}

export async function findReusableLinkInvite(
  database: Db,
  noteId: string,
  role: MemberRole,
) {
  const invite = await database.query.noteInvites.findFirst({
    where: and(
      eq(noteInvites.noteId, noteId),
      eq(noteInvites.role, role),
      eq(noteInvites.status, "pending"),
      isNull(noteInvites.invitedUserId),
      isNull(noteInvites.invitedTelegramId),
    ),
    with: { note: true, invitedUser: true, createdBy: true },
    orderBy: (table, { desc }) => [desc(table.createdAt)],
  });
  if (!invite || isInviteExpired(invite.expiresAt)) return null;
  return invite;
}

export async function addMember(
  database: Db,
  noteId: string,
  userId: string,
  role: MemberRole,
) {
  if (await hasMembership(database, noteId, userId)) return;
  await database.insert(noteMembers).values({ noteId, userId, role });
}

export async function searchInviteCandidates(
  database: Db,
  opts: { noteId: string; actorId: string; q: string },
) {
  const members = await database
    .select({ userId: noteMembers.userId })
    .from(noteMembers)
    .where(eq(noteMembers.noteId, opts.noteId));
  const memberIds = members.map((row) => row.userId);

  const pending = await database
    .select({ invitedUserId: noteInvites.invitedUserId })
    .from(noteInvites)
    .where(
      and(
        eq(noteInvites.noteId, opts.noteId),
        eq(noteInvites.status, "pending"),
      ),
    );
  const pendingIds = new Set(
    pending
      .map((row) => row.invitedUserId)
      .filter((id): id is string => !!id),
  );

  const myNotes = await database
    .select({ noteId: noteMembers.noteId })
    .from(noteMembers)
    .where(eq(noteMembers.userId, opts.actorId));
  const myNoteIds = myNotes.map((row) => row.noteId);

  const q = normalizeUsername(opts.q).toLowerCase();
  const people = new Map<
    string,
    {
      id: string;
      firstName: string;
      lastName: string | null;
      username: string | null;
      photoUrl: string | null;
    }
  >();

  const takeUser = (user: {
    id: string;
    firstName: string;
    lastName: string | null;
    username: string | null;
    photoUrl: string | null;
  }) => {
    if (memberIds.includes(user.id) || people.has(user.id)) return;
    people.set(user.id, user);
  };

  if (q.length >= 5 && isUsername(q)) {
    const exact = await findUserByUsername(database, q);
    if (exact) takeUser(exact);
  }

  if (myNoteIds.length) {
    const rows = await database
      .select({
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        username: users.username,
        photoUrl: users.photoUrl,
      })
      .from(noteMembers)
      .innerJoin(users, eq(users.id, noteMembers.userId))
      .where(
        and(
          inArray(noteMembers.noteId, myNoteIds),
          ne(noteMembers.userId, opts.actorId),
        ),
      );

    for (const row of rows) {
      if (q) {
        const hay = [row.firstName, row.lastName ?? "", row.username ?? ""]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q) && row.username?.toLowerCase() !== q) continue;
      }
      takeUser(row);
      if (people.size >= 20) break;
    }
  }

  return [...people.values()].slice(0, 20).map((user) => ({
    ...user,
    invited: pendingIds.has(user.id),
  }));
}

export async function listPendingInvitesForNote(database: Db, noteId: string) {
  const rows = await database.query.noteInvites.findMany({
    where: and(
      eq(noteInvites.noteId, noteId),
      eq(noteInvites.status, "pending"),
    ),
    with: { note: true, invitedUser: true, createdBy: true },
    orderBy: (table, { desc }) => [desc(table.createdAt)],
  });
  return rows.filter(
    (row) => inviteKindOf(row) === "user" && !isInviteExpired(row.expiresAt),
  );
}

export async function listIncomingInvites(
  database: Db,
  session: { userId: string; telegramId: string },
) {
  const rows = await database.query.noteInvites.findMany({
    where: and(
      eq(noteInvites.status, "pending"),
      or(
        eq(noteInvites.invitedUserId, session.userId),
        eq(noteInvites.invitedTelegramId, session.telegramId),
      ),
    ),
    with: { note: true, invitedUser: true, createdBy: true },
    orderBy: (table, { desc }) => [desc(table.createdAt)],
  });
  return rows.filter((row) => !isInviteExpired(row.expiresAt));
}
