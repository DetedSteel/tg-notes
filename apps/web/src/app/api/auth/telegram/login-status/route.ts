import { NextResponse } from "next/server";
import { consumeLoginTicket, readLoginTicket } from "@/shared/lib/login-ticket";
import { issueSession } from "@/shared/lib/complete-login";
import { applySessionCookie } from "@/shared/lib/session";
import { getLocalPath } from "@/shared/lib/local-path";

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token");
  if (!token) {
    return NextResponse.json({ error: "Missing token" }, { status: 400 });
  }

  const ticket = await readLoginTicket(token);
  if (!ticket) {
    return NextResponse.json({ status: "expired" });
  }

  if (ticket.status !== "confirmed") {
    return NextResponse.json({ status: "pending" });
  }

  const consumed = await consumeLoginTicket(token);
  if (!consumed) {
    return NextResponse.json({ status: "pending" });
  }
  if (consumed.status !== "confirmed") {
    return NextResponse.json({ status: "pending" });
  }

  const session = await issueSession(consumed.user);
  const res = NextResponse.json({
    status: "confirmed",
    user: session.user,
    next: getLocalPath(consumed.next),
  });
  return applySessionCookie(res, session.token, req.headers);
}
