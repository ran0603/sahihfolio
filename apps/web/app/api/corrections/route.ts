import { NextResponse } from "next/server";
import { correctionSchema } from "@sahihfolio/shared";

const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>(); // swap for Upstash/Redis in production

function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > MAX_PER_WINDOW;
}

export async function POST(req: Request) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (rateLimited(ip)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const parsed = correctionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  // Honeypot filled: pretend success so bots don't retry
  if (parsed.data.website) return NextResponse.json({ ok: true });

  const { category, message, email, pageUrl } = parsed.data;

  // TODO: insert into a `correction_requests` table (Drizzle) and/or notify admin.
  // Store only what's needed. Do not log the email.

  return NextResponse.json({ ok: true });
}
