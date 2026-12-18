import { NextRequest, NextResponse } from "next/server";
import { getAppBaseUrl } from "@/lib/saas-auth";
import {
  createPasswordResetTokenAsync,
  readSaasStateAsync,
  recordAuditLogAsync,
} from "@/lib/saas-db";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { email?: string };
    const email = String(body.email || "").trim().toLowerCase();
    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Adresse e-mail valide requise." },
        { status: 400 }
      );
    }

    const db = await readSaasStateAsync();
    const user = db.users.find((u) => u.email.toLowerCase() === email);

    let emailDispatched = false;
    if (user && user.status !== "suspended") {
      const { token } = await createPasswordResetTokenAsync(user.id, 30);
      const resetLink = `${getAppBaseUrl()}/connexion?resetToken=${token}`;

      const resendKey = (process.env.RESEND_API_KEY || "").trim();
      const fromEmail =
        (process.env.RESEND_FROM_EMAIL || "").trim() ||
        "AvocatPro <noreply@avocat.2lamarketing.com>";

      if (resendKey) {
        try {
          const emailRes = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${resendKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              from: fromEmail,
              to: [user.email],
              subject: "AvocatPro — Réinitialisation de votre mot de passe",
              html: `<p>Bonjour ${user.fullName},</p><p>Cliquez sur le lien suivant pour définir un nouveau mot de passe (valide 30 minutes) :</p><p><a href="${resetLink}">${resetLink}</a></p>`,
            }),
          });
          emailDispatched = emailRes.ok;
        } catch {
          emailDispatched = false;
        }
      }

      await recordAuditLogAsync({
        actorEmail: user.email,
        action: "PASSWORD_RESET_REQUESTED",
        target: user.email,
        details: emailDispatched
          ? "Jeton de réinitialisation envoyé par e-mail."
          : "Jeton de réinitialisation généré en base (envoi SMTP non configuré : assistance Super Admin disponible).",
      });
    }

    // Never leak whether email exists or return secret token in unauthenticated response
    return NextResponse.json({
      ok: true,
      emailDeliveryConfigured: Boolean(process.env.RESEND_API_KEY),
      message: process.env.RESEND_API_KEY
        ? "Si un compte correspond à cet e-mail, un lien de réinitialisation vient d'être envoyé."
        : "Demande enregistrée. Si aucun service d'envoi e-mail automatique n'est configuré, demandez au Super Admin de générer votre lien ou mot de passe provisoire depuis /supadmin.",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Reset request failed" },
      { status: 500 }
    );
  }
}
