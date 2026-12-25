import { NextResponse } from "next/server";
import { z } from "zod";
import { botLoginUrl, createLoginTicket } from "@/shared/lib/login-ticket";
import { getLocalPath } from "@/shared/lib/local-path";

const bodySchema = z.object({
  next: z.string().startsWith("/").max(300).optional(),
});

export async function POST(req: Request) {
  try {
    const body = bodySchema.parse(await req.json().catch(() => ({})));
    const token = await createLoginTicket(getLocalPath(body.next));
    return NextResponse.json({
      token,
      botUrl: botLoginUrl(token),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to start login";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
