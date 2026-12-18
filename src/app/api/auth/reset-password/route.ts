import { NextRequest, NextResponse } from "next/server";
import { hashPassword, validatePasswordStrength } from "@/lib/saas-auth";
import {
  consumePasswordResetTokenAsync,
  readSaasStateAsync,
  recordAuditLogAsync,
  saveUserAsync,
} from "@/lib/saas-db";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      token?: string;
      newPassword?: string;
    };

    const token = String(body.token || "").trim();
    const newPassword = String(body.newPassword || "");

    const pwErr = validatePasswordStrength(newPassword);
    if (pwErr) {
      return NextResponse.json({ error: pwErr }, { status: 400 });
    }

    const check = await consumePasswordResetTokenAsync(token);
    if (!check.ok || !check.userId) {
      return NextResponse.json(
        { error: check.error || "Jeton invalide ou expiré." },
        { status: 400 }
      );
    }

    const db = await readSaasStateAsync();
    const user = db.users.find((u) => u.id === check.userId);
    if (!user) {
      return NextResponse.json(
        { error: "Compte utilisateur introuvable." },
        { status: 404 }
      );
    }

    await saveUserAsync({
      ...user,
      passwordHash: hashPassword(newPassword),
    });

    await recordAuditLogAsync({
      actorEmail: user.email,
      action: "PASSWORD_RESET_COMPLETED",
      target: user.email,
      details: "Mot de passe réinitialisé via jeton sécurisé.",
    });

    return NextResponse.json({
      ok: true,
      message: "Mot de passe réinitialisé. Vous pouvez maintenant vous connecter.",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Reset failed" },
      { status: 500 }
    );
  }
}
