import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdminAsync } from "@/lib/api-auth";
import { listLegalSyncLogsAsync, queryLegalDocumentsAsync, runOfficialMoroccanLegalSync } from "@/lib/legal-sync";
import { createSessionToken, hashPassword, setSessionCookie, validatePasswordStrength } from "@/lib/saas-auth";
import {
  BillingCycle,
  PERMANENT_PARTNER_EMAIL,
  PlatformConfig,
  SaasPlan,
  SaasPlanTier,
  SaasRole,
  SaasUser,
  SaasUserStatus,
  canonicalizeEmail,
  computeSaasMetrics,
  createPasswordResetTokenAsync,
  deletePlanAsync,
  deleteUserCompletelyAsync,
  evaluateUserAccess,
  normalizePhone,
  offsetDateIso,
  readSaasStateAsync,
  recordAuditLogAsync,
  recordSubscriptionEventAsync,
  sanitizeUser,
  savePlanAsync,
  savePlatformConfigAsync,
  saveUserAsync,
} from "@/lib/saas-db";
import { callAvocatProRpc, isSupabaseRpcConfigured } from "@/lib/supabase-rpc";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireSuperAdminAsync();
  if (!auth.ok) return auth.response;

  const [legalDocs, syncLogs, dbCounts] = await Promise.all([
    queryLegalDocumentsAsync({ limit: 1 }),
    listLegalSyncLogsAsync(15),
    isSupabaseRpcConfigured()
      ? callAvocatProRpc<Record<string, number>>("get_counts").catch(() => ({}))
      : Promise.resolve({}),
  ]);

  const db = auth.saasDb;
  const usersWithAccess = db.users.map((u) => ({
    ...sanitizeUser(u),
    access: evaluateUserAccess(u),
  }));

  return NextResponse.json({
    metrics: computeSaasMetrics(db),
    plans: db.plans.sort((a, b) => a.sortOrder - b.sortOrder),
    users: usersWithAccess,
    subscriptionEvents: db.subscriptionEvents,
    platformConfig: db.platformConfig,
    auditLogs: db.auditLogs,
    legalLibrary: {
      totalDocuments: legalDocs.total,
      categoryCounts: legalDocs.categories,
      syncLogs,
    },
    systemStatus: {
      supabaseConfigured: isSupabaseRpcConfigured(),
      aiGatewayConfigured: Boolean(process.env.AI_GATEWAY_API_KEY),
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      cronConfigured: Boolean(process.env.CRON_SECRET),
      resendConfigured: Boolean(process.env.RESEND_API_KEY),
      dbCounts,
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireSuperAdminAsync();
    if (!auth.ok) return auth.response;

    const body = (await request.json()) as {
      action: string;
      payload?: Record<string, unknown>;
    };
    const db = auth.saasDb;
    const p = (body.payload || {}) as Record<string, unknown>;
    const actor = auth.user.email;
    const today = new Date().toISOString().slice(0, 10);

    switch (body.action) {
      case "createUser": {
        const email = String(p.email || "").trim().toLowerCase();
        const fullName = String(p.fullName || "").trim();
        const rawPassword = String(p.password || "").trim();
        const generatedPassword =
          rawPassword || `AvPro#${crypto.randomBytes(5).toString("hex")}`;

        if (!email || !email.includes("@") || !fullName) {
          return NextResponse.json(
            { error: "Nom complet et e-mail valide requis." },
            { status: 400 }
          );
        }

        const pwErr = validatePasswordStrength(generatedPassword);
        if (pwErr) {
          return NextResponse.json({ error: pwErr }, { status: 400 });
        }

        if (db.users.some((u) => u.email.toLowerCase() === email)) {
          return NextResponse.json(
            { error: "Un utilisateur avec cet e-mail existe déjà." },
            { status: 409 }
          );
        }

        const planId = String(p.planId || p.planTier || "avance");
        const matchedPlan = db.plans.find((pl) => pl.id === planId);
        const planTier: SaasPlanTier =
          matchedPlan?.slug === "essentiel" ||
          matchedPlan?.slug === "avance" ||
          matchedPlan?.slug === "complet"
            ? matchedPlan.slug
            : ((p.planTier as SaasPlanTier) || "avance");

        const grantPartner =
          Boolean(p.grantPartner) ||
          p.role === "partner" ||
          email === PERMANENT_PARTNER_EMAIL;
        const status: SaasUserStatus = grantPartner
          ? "active"
          : (p.status as SaasUserStatus) || "active";
        const billingCycle: BillingCycle = grantPartner
          ? "lifetime"
          : (p.billingCycle as BillingCycle) || "monthly";
        const phone = String(p.phone || "");

        const newUser: SaasUser = {
          id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          fullName,
          email,
          normalizedEmail: canonicalizeEmail(email),
          passwordHash: hashPassword(generatedPassword),
          role: grantPartner ? "partner" : (p.role as SaasRole) || "cabinet_owner",
          isPartner: grantPartner,
          subscriptionExempt: grantPartner || Boolean(p.subscriptionExempt),
          cabinetName:
            String(p.cabinetName || "").trim() || `Cabinet ${fullName}`,
          barreau: String(p.barreau || "Barreau de Casablanca"),
          city: String(p.city || "Casablanca"),
          phone,
          phoneNormalized: normalizePhone(phone),
          planId: grantPartner ? "complet" : planId,
          planTier: grantPartner ? "complet" : planTier,
          billingCycle,
          status,
          barCardVerified: Boolean(p.barCardVerified),
          aiQuotaLimit: grantPartner
            ? -1
            : Number(p.aiQuotaLimit ?? matchedPlan?.aiQuotaLimit ?? 250),
          aiQuotaUsed: 0,
          storageQuotaMb: Number(
            p.storageQuotaMb ?? matchedPlan?.storageQuotaMb ?? 10240
          ),
          storageUsedMb: 0,
          maxUsers: Number(p.maxUsers ?? matchedPlan?.maxUsers ?? 5),
          trialConsumed: true,
          trialEndsAt:
            !grantPartner && status === "trial"
              ? String(p.trialEndsAt || offsetDateIso(15))
              : undefined,
          subscriptionEndsAt: grantPartner
            ? undefined
            : status === "active"
            ? String(
                p.subscriptionEndsAt ||
                  offsetDateIso(billingCycle === "annual" ? 365 : 30)
              )
            : undefined,
          notes: p.notes ? String(p.notes) : undefined,
          createdAt: today,
        };

        const saved = await saveUserAsync(newUser);
        const resetInfo = await createPasswordResetTokenAsync(saved.id, 60 * 24);

        await recordSubscriptionEventAsync({
          userId: saved.id,
          userEmail: saved.email,
          type: grantPartner
            ? "partner_granted"
            : status === "trial"
            ? "trial_started"
            : "activated",
          planId: saved.planId,
          billingCycle: saved.billingCycle,
          amountMad: grantPartner
            ? 0
            : billingCycle === "annual"
            ? matchedPlan?.annualMad || 0
            : matchedPlan?.monthlyMad || 0,
          note: String(p.note || "Compte provisionné par le Super Admin."),
          actorEmail: actor,
        });

        await recordAuditLogAsync({
          actorEmail: actor,
          action: "ADMIN_CREATE_USER",
          target: saved.email,
          details: `Création compte (${saved.role}, plan ${saved.planId}, statut ${saved.status}).`,
        });

        return NextResponse.json({
          ok: true,
          createdUser: sanitizeUser(saved),
          temporaryPassword: rawPassword ? undefined : generatedPassword,
          activationResetToken: resetInfo.token,
        });
      }

      case "updateUser": {
        const userId = String(p.userId || "");
        const target = db.users.find((u) => u.id === userId);
        if (!target) {
          return NextResponse.json(
            { error: "Utilisateur introuvable." },
            { status: 404 }
          );
        }

        const isProtectedPartner =
          target.email.toLowerCase() === PERMANENT_PARTNER_EMAIL;

        // Prevent changing Super Admin role of current session owner
        const nextRole =
          target.id === auth.user.id
            ? "super_admin"
            : isProtectedPartner
            ? "partner"
            : (p.role as SaasRole) ?? target.role;

        const nextStatus =
          target.id === auth.user.id || isProtectedPartner
            ? "active"
            : (p.status as SaasUserStatus) ?? target.status;

        const nextPlanId = String(p.planId ?? target.planId);
        const matchedPlan = db.plans.find((pl) => pl.id === nextPlanId);
        const nextPlanTier =
          matchedPlan?.slug === "essentiel" ||
          matchedPlan?.slug === "avance" ||
          matchedPlan?.slug === "complet"
            ? matchedPlan.slug
            : (p.planTier as SaasPlanTier) ?? target.planTier;

        const updated: SaasUser = {
          ...target,
          fullName:
            p.fullName !== undefined ? String(p.fullName).trim() : target.fullName,
          email:
            p.email !== undefined && !isProtectedPartner
              ? String(p.email).trim().toLowerCase()
              : target.email,
          role: nextRole,
          isPartner: isProtectedPartner
            ? true
            : p.isPartner !== undefined
            ? Boolean(p.isPartner)
            : target.isPartner,
          subscriptionExempt: isProtectedPartner
            ? true
            : p.subscriptionExempt !== undefined
            ? Boolean(p.subscriptionExempt)
            : target.subscriptionExempt,
          cabinetName:
            p.cabinetName !== undefined
              ? String(p.cabinetName).trim()
              : target.cabinetName,
          barreau:
            p.barreau !== undefined ? String(p.barreau).trim() : target.barreau,
          city: p.city !== undefined ? String(p.city).trim() : target.city,
          phone: p.phone !== undefined ? String(p.phone).trim() : target.phone,
          phoneNormalized: normalizePhone(
            p.phone !== undefined ? String(p.phone) : target.phone
          ),
          planId: nextPlanId,
          planTier: nextPlanTier,
          billingCycle:
            (p.billingCycle as BillingCycle) ?? target.billingCycle,
          status: nextStatus,
          barCardVerified:
            p.barCardVerified !== undefined
              ? Boolean(p.barCardVerified)
              : target.barCardVerified,
          aiQuotaLimit:
            p.aiQuotaLimit !== undefined
              ? Number(p.aiQuotaLimit)
              : target.aiQuotaLimit,
          aiQuotaUsed:
            p.aiQuotaUsed !== undefined
              ? Number(p.aiQuotaUsed)
              : target.aiQuotaUsed,
          storageQuotaMb:
            p.storageQuotaMb !== undefined
              ? Number(p.storageQuotaMb)
              : target.storageQuotaMb,
          maxUsers:
            p.maxUsers !== undefined ? Number(p.maxUsers) : target.maxUsers,
          trialEndsAt:
            p.trialEndsAt !== undefined
              ? String(p.trialEndsAt) || undefined
              : target.trialEndsAt,
          subscriptionEndsAt:
            p.subscriptionEndsAt !== undefined
              ? String(p.subscriptionEndsAt) || undefined
              : target.subscriptionEndsAt,
          notes: p.notes !== undefined ? String(p.notes) : target.notes,
        };

        const saved = await saveUserAsync(updated);

        if (
          target.status !== saved.status ||
          target.planId !== saved.planId ||
          target.subscriptionEndsAt !== saved.subscriptionEndsAt ||
          Boolean(p.grantComplimentary)
        ) {
          await recordSubscriptionEventAsync({
            userId: saved.id,
            userEmail: saved.email,
            type: p.grantComplimentary
              ? "complimentary"
              : saved.isPartner
              ? "partner_granted"
              : saved.status === "suspended"
              ? "suspended"
              : saved.planId !== target.planId
              ? "plan_changed"
              : "activated",
            planId: saved.planId,
            billingCycle: saved.billingCycle,
            amountMad: 0,
            note: String(
              p.eventNote ||
                `Mise à jour Super Admin (${saved.status}, fin: ${
                  saved.subscriptionEndsAt || saved.trialEndsAt || "illimité"
                }).`
            ),
            actorEmail: actor,
          });
        }

        await recordAuditLogAsync({
          actorEmail: actor,
          action: "ADMIN_UPDATE_USER",
          target: saved.email,
          details: `Rôle=${saved.role}, Statut=${saved.status}, Plan=${saved.planId}, Partner=${saved.isPartner}.`,
        });
        break;
      }

      case "resetUserPassword": {
        const userId = String(p.userId || "");
        const target = db.users.find((u) => u.id === userId);
        if (!target) {
          return NextResponse.json(
            { error: "Utilisateur introuvable." },
            { status: 404 }
          );
        }

        const customPw = String(p.newPassword || "").trim();
        const nextPw =
          customPw || `AvPro#${crypto.randomBytes(5).toString("hex")}`;
        const pwErr = validatePasswordStrength(nextPw);
        if (pwErr) {
          return NextResponse.json({ error: pwErr }, { status: 400 });
        }

        await saveUserAsync({ ...target, passwordHash: hashPassword(nextPw) });
        await recordAuditLogAsync({
          actorEmail: actor,
          action: "ADMIN_RESET_PASSWORD",
          target: target.email,
          details: "Mot de passe réinitialisé par le Super Admin.",
        });

        return NextResponse.json({
          ok: true,
          temporaryPassword: nextPw,
        });
      }

      case "deleteUser": {
        const userId = String(p.userId || "");
        const target = db.users.find((u) => u.id === userId);
        if (!target) {
          return NextResponse.json(
            { error: "Utilisateur introuvable." },
            { status: 404 }
          );
        }
        if (target.role === "super_admin") {
          return NextResponse.json(
            { error: "Impossible de supprimer le compte Super Admin." },
            { status: 400 }
          );
        }
        if (target.email.toLowerCase() === PERMANENT_PARTNER_EMAIL) {
          return NextResponse.json(
            {
              error:
                "Le compte Partenaire Permanent otmaneb96@gmail.com est protégé et ne peut pas être supprimé.",
            },
            { status: 400 }
          );
        }

        await deleteUserCompletelyAsync(target.id);
        await recordAuditLogAsync({
          actorEmail: actor,
          action: "ADMIN_DELETE_USER",
          target: target.email,
          details: `Suppression complète du compte et de ses données (${target.cabinetName}).`,
        });
        break;
      }

      case "upsertPlan": {
        const incoming = p.plan as Partial<SaasPlan>;
        const id = String(incoming?.id || incoming?.slug || "").trim().toLowerCase();
        if (!id || !incoming?.nameFr) {
          return NextResponse.json(
            { error: "Identifiant et nom du plan requis." },
            { status: 400 }
          );
        }
        const plan: SaasPlan = {
          id,
          slug: String(incoming.slug || id).toLowerCase(),
          nameFr: String(incoming.nameFr).trim(),
          nameAr: String(incoming.nameAr || incoming.nameFr).trim(),
          taglineFr: String(incoming.taglineFr || ""),
          taglineAr: String(incoming.taglineAr || ""),
          monthlyMad: Number(incoming.monthlyMad ?? 0),
          annualMad: Number(incoming.annualMad ?? 0),
          trialDays: Number(incoming.trialDays ?? 15),
          aiQuotaLimit: Number(incoming.aiQuotaLimit ?? 100),
          storageQuotaMb: Number(incoming.storageQuotaMb ?? 5120),
          maxUsers: Number(incoming.maxUsers ?? 3),
          featuresFr: Array.isArray(incoming.featuresFr)
            ? incoming.featuresFr.map(String)
            : [],
          featuresAr: Array.isArray(incoming.featuresAr)
            ? incoming.featuresAr.map(String)
            : [],
          highlighted: Boolean(incoming.highlighted),
          active: incoming.active !== false,
          sortOrder: Number(incoming.sortOrder ?? 10),
        };
        await savePlanAsync(plan);

        // Keep legacy config.pricing synced if matching slug
        if (
          plan.slug === "essentiel" ||
          plan.slug === "avance" ||
          plan.slug === "complet"
        ) {
          db.platformConfig.pricing[plan.slug] = {
            monthlyHt: plan.monthlyMad,
            annualHt: plan.annualMad,
          };
          await savePlatformConfigAsync(db.platformConfig);
        }

        await recordAuditLogAsync({
          actorEmail: actor,
          action: "ADMIN_UPSERT_PLAN",
          target: plan.id,
          details: `Plan ${plan.nameFr} (${plan.monthlyMad} DH/mois · ${plan.annualMad} DH/an).`,
        });
        break;
      }

      case "deletePlan": {
        const planId = String(p.planId || "");
        if (["essentiel", "avance", "complet"].includes(planId)) {
          return NextResponse.json(
            {
              error:
                "Les 3 plans de base peuvent être désactivés mais pas supprimés.",
            },
            { status: 400 }
          );
        }
        await deletePlanAsync(planId);
        await recordAuditLogAsync({
          actorEmail: actor,
          action: "ADMIN_DELETE_PLAN",
          target: planId,
          details: "Plan d'abonnement supprimé.",
        });
        break;
      }

      case "updateConfig": {
        const incoming = p.platformConfig as Partial<PlatformConfig>;
        const nextConfig: PlatformConfig = {
          ...db.platformConfig,
          ...incoming,
          pricing: incoming.pricing
            ? {
                essentiel: {
                  ...db.platformConfig.pricing.essentiel,
                  ...incoming.pricing.essentiel,
                },
                avance: {
                  ...db.platformConfig.pricing.avance,
                  ...incoming.pricing.avance,
                },
                complet: {
                  ...db.platformConfig.pricing.complet,
                  ...incoming.pricing.complet,
                },
              }
            : db.platformConfig.pricing,
        };
        await savePlatformConfigAsync(nextConfig);
        await recordAuditLogAsync({
          actorEmail: actor,
          action: "ADMIN_UPDATE_CONFIG",
          target: "platformConfig",
          details: `Maintenance=${nextConfig.maintenanceMode}, Inscriptions=${nextConfig.allowSelfSignup}, Essai=${nextConfig.defaultTrialDays}j.`,
        });
        break;
      }

      case "syncLegalLibrary": {
        const syncLog = await runOfficialMoroccanLegalSync("manual", actor);
        return NextResponse.json({ ok: true, syncLog });
      }

      case "impersonateUser": {
        const userId = String(p.userId || "");
        const target = db.users.find((u) => u.id === userId);
        if (!target) {
          return NextResponse.json(
            { error: "Compte cible introuvable." },
            { status: 404 }
          );
        }
        await recordAuditLogAsync({
          actorEmail: actor,
          action: "ADMIN_IMPERSONATE",
          target: target.email,
          details: `Inspection du cabinet ${target.cabinetName}.`,
        });

        const token = createSessionToken({
          uid: target.id,
          email: target.email,
          role: target.role,
          impersonatedByUid: auth.user.id,
        });
        const res = NextResponse.json({ ok: true, redirectTo: "/" });
        setSessionCookie(res, token);
        return res;
      }

      default:
        return NextResponse.json(
          { error: `Action admin inconnue : ${body.action}` },
          { status: 400 }
        );
    }

    const refreshed = await readSaasStateAsync();
    return NextResponse.json({
      ok: true,
      metrics: computeSaasMetrics(refreshed),
      plans: refreshed.plans.sort((a, b) => a.sortOrder - b.sortOrder),
      users: refreshed.users.map((u) => ({
        ...sanitizeUser(u),
        access: evaluateUserAccess(u),
      })),
      subscriptionEvents: refreshed.subscriptionEvents,
      platformConfig: refreshed.platformConfig,
      auditLogs: refreshed.auditLogs,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erreur Super Admin" },
      { status: 500 }
    );
  }
}
