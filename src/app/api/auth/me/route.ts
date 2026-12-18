import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/saas-auth";
import {
  evaluateUserAccess,
  readSaasStateAsync,
  sanitizeUser,
} from "@/lib/saas-db";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await readSaasStateAsync();
  const publicPlans = db.plans
    .filter((p) => p.active)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const session = await getSessionFromCookies();

  if (!session) {
    return NextResponse.json({
      authenticated: false,
      user: null,
      access: null,
      impersonatedBy: null,
      platformConfig: db.platformConfig,
      plans: publicPlans,
    });
  }

  const user = db.users.find((u) => u.id === session.uid);
  if (!user || user.status === "suspended") {
    return NextResponse.json({
      authenticated: false,
      user: null,
      access: null,
      impersonatedBy: null,
      platformConfig: db.platformConfig,
      plans: publicPlans,
    });
  }

  const impersonator = session.impersonatedByUid
    ? db.users.find((u) => u.id === session.impersonatedByUid)
    : null;

  return NextResponse.json({
    authenticated: true,
    user: sanitizeUser(user),
    access: evaluateUserAccess(user),
    impersonatedBy: impersonator ? impersonator.email : null,
    platformConfig: db.platformConfig,
    plans: publicPlans,
  });
}
