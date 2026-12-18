import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedUserAsync } from "@/lib/api-auth";
import {
  hashPassword,
  validatePasswordStrength,
  verifyPassword,
} from "@/lib/saas-auth";
import { recordAuditLogAsync, saveUserAsync } from "@/lib/saas-db";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuthenticatedUserAsync();
    if (!auth.ok) return auth.response;

    const body = (await request.json()) as {
      currentPassword?: string;
      newPassword?: string;
    };

    const currentPassword = String(body.currentPassword || "");
    const newPassword = String(body.newPassword || "");

    if (!verifyPassword(currentPassword, auth.user.passwordHash)) {
      return NextResponse.json(
        { error: "Le mot de passe actuel est incorrect." },
        { status: 400 }
      );
    }

    const strengthErr = validatePasswordStrength(newPassword);
    if (strengthErr) {
      return NextResponse.json({ error: strengthErr }, { status: 400 });
    }

    await saveUserAsync({
      ...auth.user,
      passwordHash: hashPassword(newPassword),
    });

    await recordAuditLogAsync({
      actorEmail: auth.user.email,
      action: "USER_CHANGED_PASSWORD",
      target: auth.user.email,
      details: "Mot de passe modifié depuis le tableau de bord personnel.",
    });

    return NextResponse.json({
      ok: true,
      message: "Votre mot de passe a été mis à jour avec succès.",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erreur changement mot de passe" },
      { status: 500 }
    );
  }
}
