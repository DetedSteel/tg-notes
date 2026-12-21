import { NextResponse } from "next/server";
import { db } from "@/shared/lib/db";
import { getSessionFromCookies } from "@/shared/lib/session";
import {
  hasMembership,
  listIncomingInvites,
  toInviteDto,
} from "@/shared/lib/invite-actions";

export async function GET() {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rows = await listIncomingInvites(db(), session);
  const invites = await Promise.all(
    rows.map(async (invite) =>
      toInviteDto(
        invite,
        session,
        await hasMembership(db(), invite.noteId, session.userId),
      ),
    ),
  );

  return NextResponse.json({
    invites: invites.filter((invite) => invite.canRespond),
  });
}
