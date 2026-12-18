import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  hashPassword,
  setSessionCookie,
  validatePasswordStrength,
} from "@/lib/saas-auth";
import {
  SaasPlanTier,
  SaasUser,
  canonicalizeEmail,
  evaluateUserAccess,
  normalizePhone,
  offsetDateIso,
  readSaasStateAsync,
  recordAuditLogAsync,
  recordSubscriptionEventAsync,
  sanitizeUser,
  saveUserAsync,
} from "@/lib/saas-db";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const db = await readSaasStateAsync();
    if (!db.platformConfig.allowSelfSignup) {
      return NextResponse.json(
        {
          error:
            "Les inscriptions publiques sont actuellement suspendues par l'administration.",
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
      planId?: string;
    };

    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const cabinetName =
      String(body.cabinetName || "").trim() || `Cabinet ${fullName}`;
    const barreau = String(body.barreau || "").trim() || "Barreau de Casablanca";
    const phone = String(body.phone || "").trim();

    if (!fullName || !email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Nom complet et adresse e-mail professionnelle valides requis." },
        { status: 400 }
      );
    }

    const pwErr = validatePasswordStrength(password);
    if (pwErr) {
      return NextResponse.json({ error: pwErr }, { status: 400 });
    }

    const canonEmail = canonicalizeEmail(email);
    const normPhone = normalizePhone(phone);

    // Prevent duplicate registrations & duplicate 15-day free trial abuse
    if (
      db.users.some(
        (u) =>
          u.email.toLowerCase() === email ||
          canonicalizeEmail(u.email) === canonEmail
      )
    ) {
      return NextResponse.json(
        {
          error:
            "Un compte ou un essai gratuit existe déjà pour cette adresse e-mail.",
        },
        { status: 409 }
      );
    }

    if (
      normPhone.length >= 9 &&
      db.users.some(
        (u) => (u.phoneNormalized || normalizePhone(u.phone)) === normPhone
      )
    ) {
      return NextResponse.json(
        {
          error:
            "Ce numéro de téléphone est déjà associé à un essai gratuit ou compte AvocatPro existant.",
        },
        { status: 409 }
      );
    }

    const requestedPlanId = String(body.planId || "avance").toLowerCase();
    const matchedPlan =
      db.plans.find((p) => p.active && (p.id === requestedPlanId || p.slug === requestedPlanId)) ||
      db.plans.find((p) => p.active && p.id === "avance") ||
      db.plans[0];

    const trialDays = matchedPlan?.trialDays || db.platformConfig.defaultTrialDays || 15;
    const planTier: SaasPlanTier =
      matchedPlan?.slug === "essentiel" ||
      matchedPlan?.slug === "avance" ||
      matchedPlan?.slug === "complet"
        ? matchedPlan.slug
        : "avance";

    const today = new Date().toISOString().slice(0, 10);
    const newUser: SaasUser = {
      id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      fullName,
      email,
      normalizedEmail: canonEmail,
      passwordHash: hashPassword(password),
      role: "cabinet_owner",
      isPartner: false,
      subscriptionExempt: false,
      cabinetName,
      barreau,
      city: String(body.city || "").trim() || "Casablanca",
      phone,
      phoneNormalized: normPhone,
      planId: matchedPlan?.id || planTier,
      planTier,
      billingCycle: "monthly",
      status: "trial",
      barCardVerified: false,
      aiQuotaLimit: matchedPlan?.aiQuotaLimit ?? 250,
      aiQuotaUsed: 0,
      storageQuotaMb: matchedPlan?.storageQuotaMb ?? 10240,
      storageUsedMb: 0,
      maxUsers: matchedPlan?.maxUsers ?? 5,
      trialConsumed: true,
      trialEndsAt: offsetDateIso(trialDays),
      createdAt: today,
      lastLoginAt: today,
    };

    const saved = await saveUserAsync(newUser);
    await recordSubscriptionEventAsync({
      userId: saved.id,
      userEmail: saved.email,
      type: "trial_started",
      planId: saved.planId,
      billingCycle: "monthly",
      amountMad: 0,
      note: `Essai gratuit de ${trialDays} jours activé automatiquement à l'inscription.`,
      actorEmail: saved.email,
    });
    await recordAuditLogAsync({
      actorEmail: saved.email,
      action: "SELF_SIGNUP_TRIAL",
      target: saved.email,
      details: `Nouveau cabinet inscrit en essai gratuit (${trialDays}j, plan ${saved.planId}) : ${cabinetName}.`,
    });

    const token = createSessionToken({
      uid: saved.id,
      email: saved.email,
      role: saved.role,
    });
    const access = evaluateUserAccess(saved);
    const res = NextResponse.json({ user: sanitizeUser(saved), access });
    setSessionCookie(res, token);
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Inscription échouée." },
      { status: 500 }
    );
  }
}
