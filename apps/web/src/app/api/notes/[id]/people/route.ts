import { NextResponse } from "next/server";
import { requireNoteAccess } from "@/shared/lib/note-access";
import { searchInviteCandidates } from "@/shared/lib/invite-actions";
import { db } from "@/shared/lib/db";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const { access, error } = await requireNoteAccess(id, "manage");
  if (error) return error;

  const q = new URL(req.url).searchParams.get("q") ?? "";
  const people = await searchInviteCandidates(db(), {
    noteId: access.noteId,
    actorId: access.userId,
    q,
  });

  return NextResponse.json({ people });
}
