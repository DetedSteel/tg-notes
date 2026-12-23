import { NextResponse } from "next/server";
import { z } from "zod";
import { applySessionCookie } from "@/shared/lib/session";
import { validateLoginWidget } from "@/shared/lib/telegram-auth";
import { issueSession } from "@/shared/lib/complete-login";

const bodySchema = z.object({
  id: z.number(),
  first_name: z.string(),
  last_name: z.string().optional(),
  username: z.string().optional(),
  photo_url: z.string().optional(),
  auth_date: z.number(),
  hash: z.string(),
});

export async function POST(req: Request) {
  try {
    const body = bodySchema.parse(await req.json());
    const data = validateLoginWidget(body);
    const session = await issueSession(data);
    const res = NextResponse.json({ user: session.user });
    return applySessionCookie(res, session.token, req.headers);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Auth failed";
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
