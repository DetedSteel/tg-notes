import { NextResponse } from "next/server";
import { eq } from "@tg-notes/db";
import { users } from "@tg-notes/db";
import { db } from "@/shared/lib/db";
import { getSessionFromCookies, clearSessionCookie } from "@/shared/lib/session";
import { rememberTimezone } from "@/shared/lib/users";

export async function GET(req: Request) {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  const user = await db().query.users.findFirst({
    where: eq(users.id, session.userId),
  });

  if (!user) {
    return clearSessionCookie(NextResponse.json({ user: null }, { status: 401 }), req.headers);
  }

  await rememberTimezone(
    db(),
    user.id,
    req.headers.get("x-timezone"),
    user.timezone,
  );

  return NextResponse.json({
    user: {
      id: user.id,
      telegramId: user.telegramId,
      firstName: user.firstName,
      lastName: user.lastName,
      username: user.username,
      photoUrl: user.photoUrl,
    },
  });
}

export async function DELETE(req: Request) {
  return clearSessionCookie(NextResponse.json({ ok: true }), req.headers);
}
