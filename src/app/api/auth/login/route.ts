import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  setSessionCookie,
  verifyPassword,
} from "@/lib/saas-auth";
import {
  evaluateUserAccess,
  readSaasStateAsync,
  recordAuditLogAsync,
  sanitizeUser,
  saveUserAsync,
} from "@/lib/saas-db";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };

    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "E-mail et mot de passe requis." },
        { status: 400 }
      );
    }

    const db = await readSaasStateAsync();
    const user = db.users.find((u) => u.email.toLowerCase() === email);

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Identifiants invalides." },
        { status: 401 }
      );
    }

    if (user.status === "suspended") {
      return NextResponse.json(
        {
          error:
            "Ce compte a été suspendu par l'administrateur AvocatPro.",
        },
        { status: 403 }
      );
    }

    const updated = {
      ...user,
      lastLoginAt: new Date().toISOString().slice(0, 10),
    };
    await saveUserAsync(updated);
    await recordAuditLogAsync({
      actorEmail: updated.email,
      action: "USER_LOGIN",
      target: updated.email,
      details: `Connexion réussie (rôle: ${updated.role}${updated.isPartner ? ", Partenaire Permanent" : ""}).`,
    });

    const token = createSessionToken({
      uid: updated.id,
      email: updated.email,
      role: updated.role,
    });

    const access = evaluateUserAccess(updated);
    const res = NextResponse.json({
      user: sanitizeUser(updated),
      access,
    });
    setSessionCookie(res, token);
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Login failed" },
      { status: 500 }
    );
  }
}
