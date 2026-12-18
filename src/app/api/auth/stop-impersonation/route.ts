import { NextResponse } from "next/server";
import {
  createSessionToken,
  getSessionFromCookies,
  setSessionCookie,
} from "@/lib/saas-auth";
import { readSaasStateAsync } from "@/lib/saas-db";

export const dynamic = "force-dynamic";

export async function POST() {
  const session = await getSessionFromCookies();
  if (!session?.impersonatedByUid) {
    return NextResponse.json(
      { error: "Aucune session d'impersonation active." },
      { status: 400 }
    );
  }

  const db = await readSaasStateAsync();
  const adminUser = db.users.find(
    (u) => u.id === session.impersonatedByUid && u.role === "super_admin"
  );

  if (!adminUser) {
    return NextResponse.json(
      { error: "Compte Super Admin introuvable." },
      { status: 403 }
    );
  }

  const token = createSessionToken({
    uid: adminUser.id,
    email: adminUser.email,
    role: adminUser.role,
  });

  const res = NextResponse.json({ ok: true, redirectTo: "/supadmin" });
  setSessionCookie(res, token);
  return res;
}
