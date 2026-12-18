import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/saas-auth";
import { readSaasDb, sanitizeUser } from "@/lib/saas-db";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = readSaasDb();
  const session = await getSessionFromCookies();

  if (!session) {
    return NextResponse.json({
      authenticated: false,
      user: null,
      impersonatedBy: null,
      platformConfig: db.platformConfig,
    });
  }

  const user = db.users.find((u) => u.id === session.uid);
  if (!user || user.status === "suspended") {
    return NextResponse.json({
      authenticated: false,
      user: null,
      impersonatedBy: null,
      platformConfig: db.platformConfig,
    });
  }

  const impersonator = session.impersonatedByUid
    ? db.users.find((u) => u.id === session.impersonatedByUid)
    : null;

  return NextResponse.json({
    authenticated: true,
    user: sanitizeUser(user),
    impersonatedBy: impersonator ? impersonator.email : null,
    platformConfig: db.platformConfig,
  });
}
