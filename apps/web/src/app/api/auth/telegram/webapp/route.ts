import { NextResponse } from "next/server";
import { z } from "zod";
import { applySessionCookie } from "@/shared/lib/session";
import { validateWebAppInitData } from "@/shared/lib/telegram-auth";
import { issueSession } from "@/shared/lib/complete-login";

const bodySchema = z.object({
  initData: z.string().min(1),
  unpartitioned: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    const body = bodySchema.parse(await req.json());
    const { user } = validateWebAppInitData(body.initData);
    const session = await issueSession(user);
    const res = NextResponse.json({ user: session.user });
    return applySessionCookie(res, session.token, req.headers, body.unpartitioned);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Auth failed";
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
