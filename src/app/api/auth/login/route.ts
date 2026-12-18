import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  setSessionCookie,
  verifyPassword,
} from "@/lib/saas-auth";
import {
  appendAuditLog,
  readSaasDb,
  sanitizeUser,
  writeSaasDb,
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

    const db = readSaasDb();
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
            "Ce compte a été suspendu par l'administrateur de la plateforme.",
        },
        { status: 403 }
      );
    }

    user.lastLoginAt = new Date().toISOString().slice(0, 10);
    appendAuditLog(db, {
      actorEmail: user.email,
      action: "USER_LOGIN",
      target: user.email,
      details: `Connexion réussie (rôle: ${user.role}).`,
    });
    writeSaasDb(db);

    const token = createSessionToken({
      uid: user.id,
      email: user.email,
      role: user.role,
    });

    const res = NextResponse.json({ user: sanitizeUser(user) });
    setSessionCookie(res, token);
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Login failed" },
      { status: 500 }
    );
  }
}
