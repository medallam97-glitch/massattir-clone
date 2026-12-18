import { NextRequest, NextResponse } from "next/server";
import { runOfficialMoroccanLegalSync } from "@/lib/legal-sync";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const cronSecret = (process.env.CRON_SECRET || "").trim();
  const authHeader = request.headers.get("authorization") || "";

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json(
      { error: "Unauthorized cron invocation" },
      { status: 401 }
    );
  }

  try {
    const log = await runOfficialMoroccanLegalSync(
      "cron",
      "vercel-cron@avocat.2lamarketing.com"
    );
    return NextResponse.json({ ok: true, log });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Cron sync error" },
      { status: 500 }
    );
  }
}
