import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  getSessionFromCookies,
  hashPassword,
  setSessionCookie,
  verifyPassword,
} from "@/lib/saas-auth";
import {
  PlatformConfig,
  SaasDb,
  SaasPlanTier,
  SaasRole,
  SaasUser,
  SaasUserStatus,
  appendAuditLog,
  computeSaasMetrics,
  readSaasDb,
  sanitizeUser,
  writeSaasDb,
} from "@/lib/saas-db";

export const dynamic = "force-dynamic";

async function requireSuperAdmin(allowImpersonating = false): Promise<
  | { ok: true; admin: SaasUser; db: SaasDb; isStopImpersonate: boolean }
  | { ok: false; response: NextResponse }
> {
  const session = await getSessionFromCookies();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentification Super Admin requise." },
        { status: 401 }
      ),
    };
  }

  const db = readSaasDb();

  if (allowImpersonating && session.impersonatedByUid) {
    const originalAdmin = db.users.find(
      (u) => u.id === session.impersonatedByUid
    );
    if (
      originalAdmin &&
      originalAdmin.role === "super_admin" &&
      originalAdmin.status === "active"
    ) {
      return { ok: true, admin: originalAdmin, db, isStopImpersonate: true };
    }
  }

  const actor = db.users.find((u) => u.id === session.uid);
  if (!actor || actor.status === "suspended") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Session invalide ou compte suspendu." },
        { status: 401 }
      ),
    };
  }

  if (actor.role !== "super_admin") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Accès réservé au Super Admin." },
        { status: 403 }
      ),
    };
  }

  return { ok: true, admin: actor, db, isStopImpersonate: false };
}

function buildAdminPayload(db: SaasDb, admin: SaasUser) {
  return {
    currentUser: sanitizeUser(admin),
    users: db.users.map(sanitizeUser),
    metrics: computeSaasMetrics(db),
    platformConfig: db.platformConfig,
    auditLogs: db.auditLogs,
  };
}

function defaultLimitsForPlan(plan: SaasPlanTier): { aiQuotaLimit: number; maxUsers: number } {
  if (plan === "complet") return { aiQuotaLimit: 1000, maxUsers: 6 };
  if (plan === "avance") return { aiQuotaLimit: 200, maxUsers: 3 };
  return { aiQuotaLimit: 0, maxUsers: 1 };
}

export async function GET() {
  const auth = await requireSuperAdmin(false);
  if (!auth.ok) return auth.response;
  return NextResponse.json(buildAdminPayload(auth.db, auth.admin));
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      action?: string;
      payload?: Record<string, unknown>;
    };

    const action = String(body.action || "");
    const p = (body.payload || {}) as Record<string, unknown>;

    const auth = await requireSuperAdmin(action === "stopImpersonating");
    if (!auth.ok) return auth.response;

    const { admin, db } = auth;

    switch (action) {
      case "stopImpersonating": {
        const token = createSessionToken({
          uid: admin.id,
          email: admin.email,
          role: admin.role,
        });
        appendAuditLog(db, {
          actorEmail: admin.email,
          action: "STOP_IMPERSONATE",
          target: admin.email,
          details: "Retour au compte Super Admin.",
        });
        writeSaasDb(db);
        const res = NextResponse.json(buildAdminPayload(db, admin));
        setSessionCookie(res, token);
        return res;
      }

      case "createUser": {
        const fullName = String(p.fullName || "").trim();
        const email = String(p.email || "").trim().toLowerCase();
        const password = String(p.password || "");
        const role = (p.role as SaasRole) || "cabinet_owner";
        const planTier = (p.planTier as SaasPlanTier) || "avance";
        const status = (p.status as SaasUserStatus) || "active";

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
            { error: "Un utilisateur existe déjà avec cet e-mail." },
            { status: 409 }
          );
        }

        const planDefaults = defaultLimitsForPlan(planTier);
        const nowIso = new Date().toISOString().slice(0, 10);
        const subEnd = new Date();
        subEnd.setUTCDate(subEnd.getUTCDate() + (status === "trial" ? 14 : 365));

        const newUser: SaasUser = {
          id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          fullName,
          email,
          passwordHash: hashPassword(password),
          role,
          cabinetName: String(p.cabinetName || "").trim() || `Cabinet ${fullName}`,
          barreau: String(p.barreau || "").trim() || "Barreau de Casablanca",
          city: String(p.city || "").trim() || "Casablanca",
          phone: String(p.phone || "").trim(),
          planTier,
          status,
          barCardVerified: Boolean(p.barCardVerified ?? true),
          aiQuotaLimit: Number(p.aiQuotaLimit ?? planDefaults.aiQuotaLimit),
          aiQuotaUsed: 0,
          maxUsers: Number(p.maxUsers ?? planDefaults.maxUsers),
          trialEndsAt: status === "trial" ? subEnd.toISOString().slice(0, 10) : undefined,
          subscriptionEndsAt: status === "active" ? subEnd.toISOString().slice(0, 10) : undefined,
          createdAt: nowIso,
        };

        db.users.unshift(newUser);
        appendAuditLog(db, {
          actorEmail: admin.email,
          action: "CREATE_USER",
          target: newUser.email,
          details: `Créé (${newUser.role} · ${newUser.planTier} · ${newUser.status}).`,
        });
        writeSaasDb(db);
        return NextResponse.json(buildAdminPayload(db, admin));
      }

      case "updateUser": {
        const id = String(p.id || "");
        const idx = db.users.findIndex((u) => u.id === id);
        if (idx === -1) {
          return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
        }

        const target = db.users[idx];
        const activeSuperAdmins = db.users.filter(
          (u) => u.role === "super_admin" && u.status === "active"
        );

        const nextRole = (p.role as SaasRole) ?? target.role;
        const nextStatus = (p.status as SaasUserStatus) ?? target.status;

        if (
          target.role === "super_admin" &&
          activeSuperAdmins.length <= 1 &&
          (nextRole !== "super_admin" || nextStatus !== "active")
        ) {
          return NextResponse.json(
            { error: "Impossible de rétrograder ou suspendre le dernier Super Admin actif." },
            { status: 400 }
          );
        }

        const nextPlan = (p.planTier as SaasPlanTier) ?? target.planTier;
        const planChanged = p.planTier && p.planTier !== target.planTier;
        const planDefaults = defaultLimitsForPlan(nextPlan);

        db.users[idx] = {
          ...target,
          fullName: typeof p.fullName === "string" ? p.fullName.trim() : target.fullName,
          cabinetName: typeof p.cabinetName === "string" ? p.cabinetName.trim() : target.cabinetName,
          barreau: typeof p.barreau === "string" ? p.barreau.trim() : target.barreau,
          role: nextRole,
          planTier: nextPlan,
          status: nextStatus,
          barCardVerified:
            typeof p.barCardVerified === "boolean"
              ? p.barCardVerified
              : target.barCardVerified,
          aiQuotaLimit:
            typeof p.aiQuotaLimit === "number"
              ? p.aiQuotaLimit
              : planChanged
              ? planDefaults.aiQuotaLimit
              : target.aiQuotaLimit,
          maxUsers:
            typeof p.maxUsers === "number"
              ? p.maxUsers
              : planChanged
              ? planDefaults.maxUsers
              : target.maxUsers,
          subscriptionEndsAt:
            typeof p.subscriptionEndsAt === "string"
              ? p.subscriptionEndsAt
              : target.subscriptionEndsAt,
        };

        appendAuditLog(db, {
          actorEmail: admin.email,
          action: "UPDATE_USER",
          target: target.email,
          details: `Rôle=${nextRole}, Plan=${nextPlan}, Statut=${nextStatus}, CartePro=${db.users[idx].barCardVerified}`,
        });
        writeSaasDb(db);
        return NextResponse.json(buildAdminPayload(db, admin));
      }

      case "resetUserPassword": {
        const id = String(p.id || "");
        const newPassword = String(p.newPassword || "");
        if (newPassword.length < 6) {
          return NextResponse.json(
            { error: "Le mot de passe doit contenir au moins 6 caractères." },
            { status: 400 }
          );
        }
        const target = db.users.find((u) => u.id === id);
        if (!target) {
          return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
        }
        target.passwordHash = hashPassword(newPassword);
        appendAuditLog(db, {
          actorEmail: admin.email,
          action: "RESET_PASSWORD",
          target: target.email,
          details: "Mot de passe réinitialisé par le Super Admin.",
        });
        writeSaasDb(db);
        return NextResponse.json(buildAdminPayload(db, admin));
      }

      case "deleteUser": {
        const id = String(p.id || "");
        if (id === admin.id) {
          return NextResponse.json(
            { error: "Vous ne pouvez pas supprimer votre propre compte Super Admin." },
            { status: 400 }
          );
        }
        const target = db.users.find((u) => u.id === id);
        if (!target) {
          return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
        }
        const activeSuperAdmins = db.users.filter(
          (u) => u.role === "super_admin" && u.status === "active"
        );
        if (target.role === "super_admin" && activeSuperAdmins.length <= 1) {
          return NextResponse.json(
            { error: "Impossible de supprimer le dernier Super Admin actif." },
            { status: 400 }
          );
        }

        db.users = db.users.filter((u) => u.id !== id);
        appendAuditLog(db, {
          actorEmail: admin.email,
          action: "DELETE_USER",
          target: target.email,
          details: `Compte supprimé (${target.cabinetName}).`,
        });
        writeSaasDb(db);
        return NextResponse.json(buildAdminPayload(db, admin));
      }

      case "impersonateUser": {
        const id = String(p.id || "");
        const target = db.users.find((u) => u.id === id);
        if (!target) {
          return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
        }
        const token = createSessionToken({
          uid: target.id,
          email: target.email,
          role: target.role,
          impersonatedByUid: admin.id,
        });
        appendAuditLog(db, {
          actorEmail: admin.email,
          action: "IMPERSONATE_USER",
          target: target.email,
          details: `Connexion directe au cabinet de ${target.fullName}.`,
        });
        writeSaasDb(db);

        const res = NextResponse.json({
          ok: true,
          impersonated: sanitizeUser(target),
        });
        setSessionCookie(res, token);
        return res;
      }

      case "updatePlatformConfig": {
        const next = (p.platformConfig || {}) as Partial<PlatformConfig>;
        db.platformConfig = {
          ...db.platformConfig,
          ...next,
          pricing: next.pricing
            ? {
                essentiel: { ...db.platformConfig.pricing.essentiel, ...next.pricing.essentiel },
                avance: { ...db.platformConfig.pricing.avance, ...next.pricing.avance },
                complet: { ...db.platformConfig.pricing.complet, ...next.pricing.complet },
              }
            : db.platformConfig.pricing,
        };
        appendAuditLog(db, {
          actorEmail: admin.email,
          action: "UPDATE_PLATFORM_CONFIG",
          target: "platformConfig",
          details: `Maintenance=${db.platformConfig.maintenanceMode}, Inscriptions=${db.platformConfig.allowSelfSignup}, AutoSyncMahakim=${db.platformConfig.mahakimAutoSyncEnabled}`,
        });
        writeSaasDb(db);
        return NextResponse.json(buildAdminPayload(db, admin));
      }

      case "changeOwnPassword": {
        const currentPassword = String(p.currentPassword || "");
        const newPassword = String(p.newPassword || "");
        if (!verifyPassword(currentPassword, admin.passwordHash)) {
          return NextResponse.json(
            { error: "Mot de passe actuel incorrect." },
            { status: 400 }
          );
        }
        if (newPassword.length < 8) {
          return NextResponse.json(
            { error: "Le nouveau mot de passe doit contenir au moins 8 caractères." },
            { status: 400 }
          );
        }
        admin.passwordHash = hashPassword(newPassword);
        appendAuditLog(db, {
          actorEmail: admin.email,
          action: "CHANGE_ADMIN_PASSWORD",
          target: admin.email,
          details: "Mot de passe Super Admin modifié.",
        });
        writeSaasDb(db);
        return NextResponse.json(buildAdminPayload(db, admin));
      }

      default:
        return NextResponse.json(
          { error: `Action admin inconnue: ${action}` },
          { status: 400 }
        );
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Admin action failed" },
      { status: 500 }
    );
  }
}
