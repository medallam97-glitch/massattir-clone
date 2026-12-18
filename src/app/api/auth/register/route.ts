import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  hashPassword,
  setSessionCookie,
} from "@/lib/saas-auth";
import {
  SaasUser,
  appendAuditLog,
  readSaasDb,
  sanitizeUser,
  writeSaasDb,
} from "@/lib/saas-db";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const db = readSaasDb();
    if (!db.platformConfig.allowSelfSignup) {
      return NextResponse.json(
        {
          error:
            "Les inscriptions publiques sont actuellement désactivées par le Super Admin.",
        },
        { status: 403 }
      );
    }

    const body = (await request.json()) as {
      fullName?: string;
      email?: string;
      password?: string;
      cabinetName?: string;
      barreau?: string;
      city?: string;
      phone?: string;
    };

    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const cabinetName =
      String(body.cabinetName || "").trim() || `Cabinet ${fullName}`;
    const barreau = String(body.barreau || "").trim() || "Barreau de Casablanca";

    if (!fullName || !email || password.length < 6) {
      return NextResponse.json(
        {
          error:
            "Nom complet, e-mail et mot de passe (min. 6 caractères) requis.",
        },
        { status: 400 }
      );
    }

    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      return NextResponse.json(
        { error: "Un compte existe déjà avec cet e-mail." },
        { status: 409 }
      );
    }

    const now = new Date();
    const trialEnd = new Date(now);
    trialEnd.setUTCDate(
      trialEnd.getUTCDate() + (db.platformConfig.defaultTrialDays || 14)
    );

    const newUser: SaasUser = {
      id: `usr-${Date.now()}`,
      fullName,
      email,
      passwordHash: hashPassword(password),
      role: "cabinet_owner",
      cabinetName,
      barreau,
      city: String(body.city || "").trim() || "Casablanca",
      phone: String(body.phone || "").trim(),
      planTier: "complet",
      status: "trial",
      barCardVerified: false,
      aiQuotaLimit: 1000,
      aiQuotaUsed: 0,
      maxUsers: 6,
      trialEndsAt: trialEnd.toISOString().slice(0, 10),
      createdAt: now.toISOString().slice(0, 10),
      lastLoginAt: now.toISOString().slice(0, 10),
    };

    db.users.unshift(newUser);
    appendAuditLog(db, {
      actorEmail: email,
      action: "SELF_SIGNUP",
      target: email,
      details: `Nouveau cabinet inscrit en essai (${db.platformConfig.defaultTrialDays}j) : ${cabinetName}.`,
    });
    writeSaasDb(db);

    const token = createSessionToken({
      uid: newUser.id,
      email: newUser.email,
      role: newUser.role,
    });
    const res = NextResponse.json({ user: sanitizeUser(newUser) });
    setSessionCookie(res, token);
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Signup failed" },
      { status: 500 }
    );
  }
}
