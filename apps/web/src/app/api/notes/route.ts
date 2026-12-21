import { NextResponse } from "next/server";
import { desc, eq, sql, notes, noteMembers } from "@tg-notes/db";
import {
  EMPTY_NOTE_DOC,
  NOTE_CONTENT_MAX_CHARS,
  NOTE_KINDS,
  defaultSettings,
  isNoteDoc,
  parseNoteContent,
  serializeNoteContent,
  withTaskIds,
} from "@tg-notes/shared";
import { z } from "zod";
import { db } from "@/shared/lib/db";
import { getSessionFromCookies } from "@/shared/lib/session";
import { toNoteDto } from "@/shared/lib/note-dto";
import { seedNoteTemplate } from "@/shared/lib/note-seed";

export async function GET(req: Request) {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const filter = searchParams.get("filter") ?? "all";

  const memberships = await db().query.noteMembers.findMany({
    where: eq(noteMembers.userId, session.userId),
    with: { note: true },
    orderBy: [desc(noteMembers.createdAt)],
  });

  const countMap = new Map<string, number>();
  for (const m of memberships) {
    if (!countMap.has(m.noteId)) {
      const rows = await db()
        .select({ count: sql<number>`count(*)::int` })
        .from(noteMembers)
        .where(eq(noteMembers.noteId, m.noteId));
      countMap.set(m.noteId, rows[0]?.count ?? 1);
    }
  }

  let items = memberships
    .filter((m) => m.note)
    .map((m) => toNoteDto(m.note!, m.role, countMap.get(m.noteId) ?? 1));

  if (filter === "personal") {
    items = items.filter((n) => n.memberCount === 1);
  } else if (filter === "shared") {
    items = items.filter((n) => n.memberCount > 1);
  }

  items.sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );

  return NextResponse.json({ notes: items });
}

const createSchema = z.object({
  title: z.string().min(1).max(200).optional().default("Untitled"),
  kind: z.enum(NOTE_KINDS).optional().default("text"),
  content: z.unknown().optional(),
});

export async function POST(req: Request) {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = createSchema.parse(await req.json().catch(() => ({})));
  const content = withTaskIds(
    body.content === undefined
      ? EMPTY_NOTE_DOC
      : isNoteDoc(body.content)
        ? body.content
        : parseNoteContent(body.content),
  );
  const stored = serializeNoteContent(content);
  if (stored.length > NOTE_CONTENT_MAX_CHARS) {
    return NextResponse.json({ error: "Content too large" }, { status: 400 });
  }

  const database = db();

  const [note] = await database
    .insert(notes)
    .values({
      title: body.title,
      kind: body.kind,
      settings: defaultSettings(body.kind),
      content: stored,
      ownerId: session.userId,
    })
    .returning();

  await database.insert(noteMembers).values({
    noteId: note.id,
    userId: session.userId,
    role: "owner",
  });

  await seedNoteTemplate(database, note.id, body.kind);

  return NextResponse.json({
    note: toNoteDto(note, "owner", 1),
  });
}
