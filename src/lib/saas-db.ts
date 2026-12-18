import crypto from "crypto";
import fs from "fs";
import path from "path";
import { hashPassword } from "./saas-auth";
import {
  AccessEvaluation,
  AssetType,
  AuditLogEntry,
  BillingCycle,
  PERMANENT_PARTNER_EMAIL,
  PlatformConfig,
  PublicSaasUser,
  SaasDb,
  SaasMetrics,
  SaasPlan,
  SaasPlanTier,
  SaasRole,
  SaasUser,
  SaasUserStatus,
  SubscriptionEvent,
  UserAsset,
} from "./saas-types";
import { callAvocatProRpc, isSupabaseRpcConfigured } from "./supabase-rpc";

export * from "./saas-types";

const DATA_DIR = process.env.VERCEL
  ? path.join("/tmp", "avocatpro-data")
  : path.join(process.cwd(), "data");
const SAAS_DB_PATH = path.join(DATA_DIR, "avocatpro-saas.json");
const ASSETS_DIR = path.join(DATA_DIR, "user-assets");
const RESETS_PATH = path.join(DATA_DIR, "password-resets.json");

export function offsetDateIso(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function canonicalizeEmail(email: string): string {
  const lower = email.trim().toLowerCase();
  const [local, domain] = lower.split("@");
  if (!local || !domain) return lower;
  if (domain === "gmail.com" || domain === "googlemail.com") {
    const base = local.split("+")[0].replace(/\./g, "");
    return `${base}@gmail.com`;
  }
  const plusIdx = local.indexOf("+");
  const cleanLocal = plusIdx >= 0 ? local.slice(0, plusIdx) : local;
  return `${cleanLocal}@${domain}`;
}

export function normalizePhone(phone: string): string {
  let digits = phone.replace(/[^\d]/g, "");
  if (!digits) return "";
  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }
  if (digits.startsWith("0") && digits.length >= 9) {
    return `212${digits.slice(1)}`;
  }
  return digits;
}

export function isPartnerUser(
  user: Pick<SaasUser, "email" | "role" | "isPartner" | "subscriptionExempt">
): boolean {
  if (user.email.trim().toLowerCase() === PERMANENT_PARTNER_EMAIL) return true;
  return Boolean(user.isPartner && user.subscriptionExempt);
}

export function protectPartnerPrivileges(user: SaasUser): SaasUser {
  if (!isPartnerUser(user)) return user;
  return {
    ...user,
    email:
      user.email.trim().toLowerCase() === PERMANENT_PARTNER_EMAIL
        ? PERMANENT_PARTNER_EMAIL
        : user.email.trim().toLowerCase(),
    normalizedEmail: canonicalizeEmail(user.email),
    role: "partner",
    isPartner: true,
    subscriptionExempt: true,
    status: "active",
    planId: "complet",
    planTier: "complet",
    billingCycle: "lifetime",
    barCardVerified: true,
    aiQuotaLimit: -1,
    storageQuotaMb: Math.max(user.storageQuotaMb || 0, 50000),
    maxUsers: Math.max(user.maxUsers || 0, 50),
    trialEndsAt: undefined,
    subscriptionEndsAt: undefined,
  };
}

export function evaluateUserAccess(user: SaasUser): AccessEvaluation {
  if (user.role === "super_admin") {
    return {
      allowed: true,
      effectiveStatus: "active",
      isPartner: false,
      subscriptionExempt: true,
      trialDaysRemaining: null,
      trialExpiringSoon: false,
      aiUnlimited: true,
    };
  }

  if (isPartnerUser(user)) {
    return {
      allowed: true,
      effectiveStatus: "active",
      isPartner: true,
      subscriptionExempt: true,
      trialDaysRemaining: null,
      trialExpiringSoon: false,
      aiUnlimited: true,
    };
  }

  if (user.status === "suspended") {
    return {
      allowed: false,
      effectiveStatus: "suspended",
      isPartner: false,
      subscriptionExempt: false,
      trialDaysRemaining: null,
      trialExpiringSoon: false,
      aiUnlimited: false,
      reason: "account_suspended",
    };
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const todayMidnightMs = new Date(`${todayIso}T00:00:00Z`).getTime();

  if (user.status === "trial") {
    if (user.trialEndsAt) {
      const endMidnightMs = new Date(`${user.trialEndsAt}T00:00:00Z`).getTime();
      const diffDays = Math.round((endMidnightMs - todayMidnightMs) / 86400000);
      if (diffDays <= 0) {
        return {
          allowed: false,
          effectiveStatus: "expired",
          isPartner: false,
          subscriptionExempt: false,
          trialDaysRemaining: 0,
          trialExpiringSoon: false,
          aiUnlimited: false,
          reason: "trial_expired",
        };
      }
      return {
        allowed: true,
        effectiveStatus: "trial",
        isPartner: false,
        subscriptionExempt: false,
        trialDaysRemaining: diffDays,
        trialExpiringSoon: diffDays <= 3,
        aiUnlimited: user.aiQuotaLimit < 0,
      };
    }
    return {
      allowed: true,
      effectiveStatus: "trial",
      isPartner: false,
      subscriptionExempt: false,
      trialDaysRemaining: 15,
      trialExpiringSoon: false,
      aiUnlimited: user.aiQuotaLimit < 0,
    };
  }

  if (user.status === "active") {
    if (user.subscriptionEndsAt && !user.subscriptionExempt) {
      const endMidnightMs = new Date(
        `${user.subscriptionEndsAt}T00:00:00Z`
      ).getTime();
      if (endMidnightMs < todayMidnightMs) {
        return {
          allowed: false,
          effectiveStatus: "expired",
          isPartner: false,
          subscriptionExempt: false,
          trialDaysRemaining: null,
          trialExpiringSoon: false,
          aiUnlimited: false,
          reason: "subscription_expired",
        };
      }
    }
    return {
      allowed: true,
      effectiveStatus: "active",
      isPartner: false,
      subscriptionExempt: Boolean(user.subscriptionExempt),
      trialDaysRemaining: null,
      trialExpiringSoon: false,
      aiUnlimited: user.aiQuotaLimit < 0,
    };
  }

  return {
    allowed: false,
    effectiveStatus: "expired",
    isPartner: false,
    subscriptionExempt: false,
    trialDaysRemaining: null,
    trialExpiringSoon: false,
    aiUnlimited: false,
    reason: "subscription_expired",
  };
}

export function sanitizeUser(u: SaasUser): PublicSaasUser {
  const { passwordHash: _omitted, ...rest } = u;
  void _omitted;
  return rest;
}

export function buildDefaultPlans(): SaasPlan[] {
  return [
    {
      id: "essentiel",
      slug: "essentiel",
      nameFr: "Essentiel",
      nameAr: "الأساسية",
      taglineFr: "Pour avocat indépendant & suivi Mahakim",
      taglineAr: "للمحامي المستقل وتتبع محاكم",
      monthlyMad: 250,
      annualMad: 2500,
      trialDays: 15,
      aiQuotaLimit: 30,
      storageQuotaMb: 2048,
      maxUsers: 1,
      featuresFr: [
        "Suivi en temps réel Mahakim.ma (1ère Instance & Appel)",
        "Gestion complète des dossiers, clients & audiences",
        "Bibliothèque juridique marocaine synchronisée",
        "30 requêtes/mois Assistant IA Juridique Marocain",
        "Documents PDF avec logo, signature & cachet",
      ],
      featuresAr: [
        "تتبع فوري لملفات محاكم.ما (ابتدائي واستئنافي)",
        "تدبير شامل للملفات، الموكلين والجلسات",
        "المكتبة القانونية المغربية المحدّثة يومياً",
        "30 استشارة/شهر بالمساعد الذكي القانوني",
        "وثائق PDF باللوجو والتوقيع والخاتم",
      ],
      highlighted: false,
      active: true,
      sortOrder: 1,
    },
    {
      id: "avance",
      slug: "avance",
      nameFr: "Avancé",
      nameAr: "المتقدمة",
      taglineFr: "Pour cabinets en croissance (jusqu'à 5 utilisateurs)",
      taglineAr: "للمكاتب النامية (حتى 5 مستخدمين)",
      monthlyMad: 490,
      annualMad: 4900,
      trialDays: 15,
      aiQuotaLimit: 250,
      storageQuotaMb: 10240,
      maxUsers: 5,
      featuresFr: [
        "Tout le pack Essentiel + Collaboration équipe",
        "250 analyses/mois IA Marocaine (FR/AR + Documents)",
        "Portail client sécurisé & alertes délais légaux",
        "Facturation, TVA & notes d'honoraires automatisées",
        "10 Go de stockage documentaire chiffré",
      ],
      featuresAr: [
        "كل مزايا الأساسية + عمل جماعي للفريق",
        "250 تحليلاً/شهر بالذكاء الاصطناعي المغربي",
        "بوابة خاصة للموكل وتنبيهات الآجال القانونية",
        "الفوترة والضريبة ومذكرات الأتعاب التلقائية",
        "10 جيغا تخزين آمن للوثائق",
      ],
      highlighted: true,
      active: true,
      sortOrder: 2,
    },
    {
      id: "complet",
      slug: "complet",
      nameFr: "Complet Cabinet",
      nameAr: "الشاملة للمكاتب",
      taglineFr: "Intelligence juridique maximale & multi-barreaux",
      taglineAr: "أقصى قدرات الذكاء القانوني وتعدد المحامين",
      monthlyMad: 890,
      annualMad: 8900,
      trialDays: 15,
      aiQuotaLimit: -1,
      storageQuotaMb: 51200,
      maxUsers: 25,
      featuresFr: [
        "Requêtes IA Juridique Marocaine ILLIMITÉES",
        "Analyse approfondie de décisions, contrats & mémoires",
        "Jusqu'à 25 utilisateurs (avocats, stagiaires, secrétariat)",
        "Personnalisation complète entête, signature & cachet",
        "Support prioritaire & 50 Go de stockage",
      ],
      featuresAr: [
        "استشارات وبحوث غير محدودة بالذكاء القانوني",
        "تحليل معمق للأحكام والعقود والمذكرات",
        "حتى 25 مستخدماً (محامون، متمرنون، كتابة)",
        "تخصيص كامل للرأسية والتوقيع والخاتم",
        "دعم أولوي و50 جيغا تخزين",
      ],
      highlighted: false,
      active: true,
      sortOrder: 3,
    },
  ];
}

export function buildDefaultPlatformConfig(): PlatformConfig {
  return {
    saasName: "AvocatPro",
    domain: "https://avocat.2lamarketing.com",
    maintenanceMode: false,
    allowSelfSignup: true,
    defaultTrialDays: 15,
    mahakimAutoSyncEnabled: true,
    mahakimSyncSchedule: "08:00, 12:00, 16:00",
    legalLibraryAutoSyncEnabled: true,
    globalAnnouncementFr: "",
    globalAnnouncementAr: "",
    pricing: {
      essentiel: { monthlyHt: 250, annualHt: 2500 },
      avance: { monthlyHt: 490, annualHt: 4900 },
      complet: { monthlyHt: 890, annualHt: 8900 },
    },
  };
}

function getConfiguredSuperAdmin(): { email: string; password: string } {
  return {
    email: (process.env.SUPER_ADMIN_EMAIL || "admin@avocatpro.local")
      .trim()
      .toLowerCase(),
    password:
      process.env.SUPER_ADMIN_PASSWORD || crypto.randomBytes(24).toString("hex"),
  };
}

function getConfiguredPartnerPassword(): string {
  return (
    process.env.PARTNER_DEFAULT_PASSWORD ||
    crypto.randomBytes(24).toString("hex")
  );
}

function makeSuperAdminUser(): SaasUser {
  const sa = getConfiguredSuperAdmin();
  return {
    id: "usr-super-admin",
    fullName: "Super Admin AvocatPro",
    email: sa.email,
    normalizedEmail: canonicalizeEmail(sa.email),
    passwordHash: hashPassword(sa.password),
    role: "super_admin",
    isPartner: false,
    subscriptionExempt: true,
    cabinetName: "AvocatPro Direction Plateforme",
    barreau: "Administration SaaS",
    city: "Casablanca",
    phone: "+212 5 22 00 00 00",
    planId: "complet",
    planTier: "complet",
    billingCycle: "lifetime",
    status: "active",
    barCardVerified: true,
    aiQuotaLimit: -1,
    aiQuotaUsed: 0,
    storageQuotaMb: 100000,
    storageUsedMb: 0,
    maxUsers: 999,
    createdAt: new Date().toISOString().slice(0, 10),
  };
}

function makePermanentPartnerUser(): SaasUser {
  return protectPartnerPrivileges({
    id: "usr-partner-otmane",
    fullName: "Me Otmane Bourzah",
    email: PERMANENT_PARTNER_EMAIL,
    normalizedEmail: canonicalizeEmail(PERMANENT_PARTNER_EMAIL),
    passwordHash: hashPassword(getConfiguredPartnerPassword()),
    role: "partner",
    isPartner: true,
    subscriptionExempt: true,
    cabinetName: "Cabinet Me Otmane Bourzah — Partenaire Fondateur",
    barreau: "Barreau de Meknès",
    city: "Meknès",
    phone: "+212 6 00 00 00 00",
    planId: "complet",
    planTier: "complet",
    billingCycle: "lifetime",
    status: "active",
    barCardVerified: true,
    aiQuotaLimit: -1,
    aiQuotaUsed: 0,
    storageQuotaMb: 51200,
    storageUsedMb: 0,
    maxUsers: 50,
    notes: "Compte Partenaire Permanent — Accès illimité sans expiration.",
    createdAt: new Date().toISOString().slice(0, 10),
  });
}

function normalizeUserRecord(u: Partial<SaasUser> & { email: string; id: string }): SaasUser {
  const tier = (u.planTier || "essentiel") as SaasPlanTier;
  const normalized: SaasUser = {
    id: u.id,
    fullName: u.fullName || "Avocat",
    email: u.email.trim().toLowerCase(),
    normalizedEmail: u.normalizedEmail || canonicalizeEmail(u.email),
    passwordHash: u.passwordHash || "",
    role: (u.role || "cabinet_owner") as SaasRole,
    isPartner: Boolean(u.isPartner),
    subscriptionExempt: Boolean(u.subscriptionExempt),
    cabinetName: u.cabinetName || "Cabinet AvocatPro",
    barreau: u.barreau || "Barreau du Maroc",
    city: u.city || "Casablanca",
    phone: u.phone || "",
    phoneNormalized: u.phoneNormalized || normalizePhone(u.phone || ""),
    address: u.address || "",
    ice: u.ice || "",
    planId: u.planId || tier,
    planTier: tier,
    billingCycle: u.billingCycle || "monthly",
    status: u.status || "trial",
    barCardVerified: Boolean(u.barCardVerified),
    aiQuotaLimit: typeof u.aiQuotaLimit === "number" ? u.aiQuotaLimit : 30,
    aiQuotaUsed: typeof u.aiQuotaUsed === "number" ? u.aiQuotaUsed : 0,
    storageQuotaMb: typeof u.storageQuotaMb === "number" ? u.storageQuotaMb : 2048,
    storageUsedMb: typeof u.storageUsedMb === "number" ? u.storageUsedMb : 0,
    maxUsers: typeof u.maxUsers === "number" ? u.maxUsers : 1,
    trialConsumed: u.trialConsumed ?? true,
    trialEndsAt: u.trialEndsAt,
    subscriptionEndsAt: u.subscriptionEndsAt,
    notes: u.notes,
    createdAt: u.createdAt || new Date().toISOString().slice(0, 10),
    lastLoginAt: u.lastLoginAt,
  };
  return protectPartnerPrivileges(normalized);
}

export function computeSaasMetrics(db: SaasDb): SaasMetrics {
  const nonAdmins = db.users.filter((u) => u.role !== "super_admin");
  const partnerAccounts = nonAdmins.filter((u) => isPartnerUser(u)).length;
  const activeSubscribers = nonAdmins.filter(
    (u) => !isPartnerUser(u) && u.status === "active"
  ).length;
  const trialUsers = nonAdmins.filter((u) => u.status === "trial").length;
  const suspendedUsers = nonAdmins.filter((u) => u.status === "suspended").length;
  const expiredUsers = nonAdmins.filter((u) => u.status === "expired").length;
  const pendingBarVerification = nonAdmins.filter((u) => !u.barCardVerified).length;

  const planMap = new Map(db.plans.map((p) => [p.id, p]));
  const estimatedMrrMad = nonAdmins
    .filter((u) => u.status === "active" && !isPartnerUser(u) && !u.subscriptionExempt)
    .reduce((sum, u) => {
      const plan = planMap.get(u.planId) || planMap.get(u.planTier);
      if (plan) {
        return sum + (u.billingCycle === "annual" ? Math.round(plan.annualMad / 12) : plan.monthlyMad);
      }
      return sum + (db.platformConfig.pricing[u.planTier]?.monthlyHt ?? 0);
    }, 0);

  return {
    totalUsers: db.users.length,
    activeSubscribers,
    partnerAccounts,
    trialUsers,
    suspendedUsers,
    expiredUsers,
    pendingBarVerification,
    estimatedMrrMad,
    estimatedArrMad: estimatedMrrMad * 12,
  };
}

export function appendAuditLog(
  db: SaasDb,
  entry: Omit<AuditLogEntry, "id" | "timestamp">
): AuditLogEntry {
  const full: AuditLogEntry = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  db.auditLogs.unshift(full);
  if (db.auditLogs.length > 200) {
    db.auditLogs = db.auditLogs.slice(0, 200);
  }
  return full;
}

// ---------- Local JSON Fallback (only when Supabase RPC isn't configured) ----------
function readLocalSaasDb(): SaasDb {
  try {
    if (fs.existsSync(SAAS_DB_PATH)) {
      const raw = fs.readFileSync(SAAS_DB_PATH, "utf-8");
      const parsed = JSON.parse(raw) as Partial<SaasDb>;
      if (parsed && Array.isArray(parsed.users)) {
        return {
          plans: parsed.plans?.length ? parsed.plans : buildDefaultPlans(),
          users: parsed.users.map(normalizeUserRecord),
          subscriptionEvents: parsed.subscriptionEvents || [],
          platformConfig: parsed.platformConfig || buildDefaultPlatformConfig(),
          auditLogs: parsed.auditLogs || [],
        };
      }
    }
  } catch {
    // re-seed
  }
  const seeded: SaasDb = {
    plans: buildDefaultPlans(),
    users: [makeSuperAdminUser(), makePermanentPartnerUser()],
    subscriptionEvents: [],
    platformConfig: buildDefaultPlatformConfig(),
    auditLogs: [],
  };
  writeLocalSaasDb(seeded);
  return seeded;
}

function writeLocalSaasDb(db: SaasDb): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(SAAS_DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

// ---------- Asynchronous PostgreSQL State Operations ----------
export async function readSaasStateAsync(): Promise<SaasDb> {
  if (!isSupabaseRpcConfigured()) {
    const local = readLocalSaasDb();
    await ensureCoreStateConsistency(local, false);
    return local;
  }

  const raw = await callAvocatProRpc<{
    plans?: SaasPlan[];
    users?: SaasUser[];
    subscriptionEvents?: SubscriptionEvent[];
    platformConfig?: PlatformConfig | null;
    auditLogs?: AuditLogEntry[];
  }>("get_saas_state");

  const db: SaasDb = {
    plans: Array.isArray(raw.plans) && raw.plans.length > 0 ? raw.plans : [],
    users: Array.isArray(raw.users) ? raw.users.map(normalizeUserRecord) : [],
    subscriptionEvents: Array.isArray(raw.subscriptionEvents)
      ? raw.subscriptionEvents
      : [],
    platformConfig: raw.platformConfig || buildDefaultPlatformConfig(),
    auditLogs: Array.isArray(raw.auditLogs) ? raw.auditLogs : [],
  };

  await ensureCoreStateConsistency(db, true);
  return db;
}

async function ensureCoreStateConsistency(
  db: SaasDb,
  remote: boolean
): Promise<void> {
  // 1. Seed plans if empty
  if (db.plans.length === 0) {
    db.plans = buildDefaultPlans();
    if (remote) {
      for (const p of db.plans) {
        await callAvocatProRpc("upsert_plan", { id: p.id, data: p });
      }
    }
  }

  // 2. Seed platform config if missing or outdated branding
  if (!db.platformConfig || !db.platformConfig.domain) {
    db.platformConfig = buildDefaultPlatformConfig();
    if (remote) {
      await callAvocatProRpc("set_platform_config", { data: db.platformConfig });
    }
  } else if (
    db.platformConfig.saasName.includes("Massattir") ||
    !db.platformConfig.defaultTrialDays
  ) {
    db.platformConfig = {
      ...db.platformConfig,
      saasName: "AvocatPro",
      domain: "https://avocat.2lamarketing.com",
      defaultTrialDays: db.platformConfig.defaultTrialDays || 15,
      legalLibraryAutoSyncEnabled: true,
    };
    if (remote) {
      await callAvocatProRpc("set_platform_config", { data: db.platformConfig });
    }
  }

  // 3. Ensure configured Super Admin exists
  const sa = getConfiguredSuperAdmin();
  const saIdx = db.users.findIndex((u) => u.email.toLowerCase() === sa.email);
  if (saIdx < 0) {
    const adminUser = makeSuperAdminUser();
    db.users.unshift(adminUser);
    if (remote) {
      await persistUserRemote(adminUser);
    }
  } else if (db.users[saIdx].role !== "super_admin" || db.users[saIdx].status !== "active") {
    db.users[saIdx].role = "super_admin";
    db.users[saIdx].status = "active";
    if (remote) {
      await persistUserRemote(db.users[saIdx]);
    }
  }

  // 4. Ensure permanent partner account otmaneb96@gmail.com exists and stays protected
  const partnerIdx = db.users.findIndex(
    (u) => u.email.toLowerCase() === PERMANENT_PARTNER_EMAIL
  );
  if (partnerIdx < 0) {
    const partner = makePermanentPartnerUser();
    db.users.push(partner);
    if (remote) {
      await persistUserRemote(partner);
      await recordSubscriptionEventAsync({
        userId: partner.id,
        userEmail: partner.email,
        type: "partner_granted",
        planId: "complet",
        billingCycle: "lifetime",
        amountMad: 0,
        note: "Provisionnement compte Partenaire Permanent sans expiration.",
        actorEmail: "system@avocatpro",
      });
    }
  } else {
    const protectedPartner = protectPartnerPrivileges(db.users[partnerIdx]);
    if (
      db.users[partnerIdx].status !== protectedPartner.status ||
      !db.users[partnerIdx].isPartner ||
      !db.users[partnerIdx].subscriptionExempt ||
      db.users[partnerIdx].role !== "partner" ||
      Boolean(db.users[partnerIdx].subscriptionEndsAt)
    ) {
      db.users[partnerIdx] = protectedPartner;
      if (remote) {
        await persistUserRemote(protectedPartner);
      }
    }
  }

  // 5. Reconcile expired trials & paid subscriptions (never touches partners or super_admin)
  for (let i = 0; i < db.users.length; i++) {
    const u = db.users[i];
    if (u.role === "super_admin" || isPartnerUser(u)) continue;
    const evalRes = evaluateUserAccess(u);
    if (
      (u.status === "trial" || u.status === "active") &&
      evalRes.effectiveStatus === "expired"
    ) {
      const updated: SaasUser = { ...u, status: "expired" };
      db.users[i] = updated;
      if (remote) {
        await persistUserRemote(updated);
        await recordSubscriptionEventAsync({
          userId: updated.id,
          userEmail: updated.email,
          type: "expired",
          planId: updated.planId,
          billingCycle: updated.billingCycle,
          amountMad: 0,
          note:
            u.status === "trial"
              ? "Expiration automatique de la période d'essai (15 jours)."
              : "Expiration automatique de l'abonnement.",
          actorEmail: "system@avocatpro",
        });
      }
    }
  }

  if (!remote) {
    writeLocalSaasDb(db);
  }
}

async function persistUserRemote(user: SaasUser): Promise<void> {
  const safe = protectPartnerPrivileges(user);
  await callAvocatProRpc("upsert_user", {
    id: safe.id,
    email: safe.email,
    role: safe.role,
    isPartner: safe.isPartner,
    data: safe,
  });
}

export async function saveUserAsync(user: SaasUser): Promise<SaasUser> {
  const safe = normalizeUserRecord(user);
  if (!isSupabaseRpcConfigured()) {
    const db = readLocalSaasDb();
    const idx = db.users.findIndex((u) => u.id === safe.id);
    if (idx >= 0) db.users[idx] = safe;
    else db.users.unshift(safe);
    writeLocalSaasDb(db);
    return safe;
  }
  await persistUserRemote(safe);
  return safe;
}

export async function deleteUserCompletelyAsync(userId: string): Promise<void> {
  if (!isSupabaseRpcConfigured()) {
    const db = readLocalSaasDb();
    db.users = db.users.filter((u) => u.id !== userId);
    writeLocalSaasDb(db);
    return;
  }
  await callAvocatProRpc("delete_user", { id: userId });
}

export async function savePlanAsync(plan: SaasPlan): Promise<void> {
  if (!isSupabaseRpcConfigured()) {
    const db = readLocalSaasDb();
    const idx = db.plans.findIndex((p) => p.id === plan.id);
    if (idx >= 0) db.plans[idx] = plan;
    else db.plans.push(plan);
    writeLocalSaasDb(db);
    return;
  }
  await callAvocatProRpc("upsert_plan", { id: plan.id, data: plan });
}

export async function deletePlanAsync(planId: string): Promise<void> {
  if (!isSupabaseRpcConfigured()) {
    const db = readLocalSaasDb();
    db.plans = db.plans.filter((p) => p.id !== planId);
    writeLocalSaasDb(db);
    return;
  }
  await callAvocatProRpc("delete_plan", { id: planId });
}

export async function savePlatformConfigAsync(
  config: PlatformConfig
): Promise<void> {
  if (!isSupabaseRpcConfigured()) {
    const db = readLocalSaasDb();
    db.platformConfig = config;
    writeLocalSaasDb(db);
    return;
  }
  await callAvocatProRpc("set_platform_config", { data: config });
}

export async function recordSubscriptionEventAsync(
  ev: Omit<SubscriptionEvent, "id" | "createdAt">
): Promise<SubscriptionEvent> {
  const full: SubscriptionEvent = {
    id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    ...ev,
  };
  if (!isSupabaseRpcConfigured()) {
    const db = readLocalSaasDb();
    db.subscriptionEvents.unshift(full);
    writeLocalSaasDb(db);
    return full;
  }
  await callAvocatProRpc("add_subscription_event", {
    id: full.id,
    userId: full.userId,
    data: full,
  });
  return full;
}

export async function recordAuditLogAsync(
  entry: Omit<AuditLogEntry, "id" | "timestamp">
): Promise<AuditLogEntry> {
  const full: AuditLogEntry = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  if (!isSupabaseRpcConfigured()) {
    const db = readLocalSaasDb();
    db.auditLogs.unshift(full);
    writeLocalSaasDb(db);
    return full;
  }
  await callAvocatProRpc("add_audit_log", { id: full.id, data: full });
  return full;
}

// ---------- Per-User Assets (Logo, Signature, Stamp) ----------
export async function listUserAssetsAsync(userId: string): Promise<UserAsset[]> {
  if (!isSupabaseRpcConfigured()) {
    const file = path.join(ASSETS_DIR, `${userId}.json`);
    if (!fs.existsSync(file)) return [];
    return JSON.parse(fs.readFileSync(file, "utf-8")) as UserAsset[];
  }
  const res = await callAvocatProRpc<{ assets?: UserAsset[] }>(
    "list_user_assets",
    { userId }
  );
  return Array.isArray(res.assets) ? res.assets : [];
}

export async function upsertUserAssetAsync(asset: UserAsset): Promise<void> {
  if (!isSupabaseRpcConfigured()) {
    if (!fs.existsSync(ASSETS_DIR)) {
      fs.mkdirSync(ASSETS_DIR, { recursive: true });
    }
    const current = await listUserAssetsAsync(asset.userId);
    const next = current.filter((a) => a.assetType !== asset.assetType);
    next.unshift(asset);
    fs.writeFileSync(
      path.join(ASSETS_DIR, `${asset.userId}.json`),
      JSON.stringify(next, null, 2),
      "utf-8"
    );
    return;
  }
  await callAvocatProRpc("upsert_user_asset", {
    id: asset.id,
    userId: asset.userId,
    assetType: asset.assetType,
    data: asset,
  });
}

export async function deleteUserAssetAsync(
  userId: string,
  assetType: AssetType
): Promise<void> {
  if (!isSupabaseRpcConfigured()) {
    const current = await listUserAssetsAsync(userId);
    const next = current.filter((a) => a.assetType !== assetType);
    if (!fs.existsSync(ASSETS_DIR)) {
      fs.mkdirSync(ASSETS_DIR, { recursive: true });
    }
    fs.writeFileSync(
      path.join(ASSETS_DIR, `${userId}.json`),
      JSON.stringify(next, null, 2),
      "utf-8"
    );
    return;
  }
  await callAvocatProRpc("delete_user_asset", { userId, assetType });
}

// ---------- Password Reset Tokens ----------
export async function createPasswordResetTokenAsync(
  userId: string,
  ttlMinutes = 30
): Promise<{ token: string; expiresAt: string }> {
  const token = crypto.randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + ttlMinutes * 60000).toISOString();

  if (!isSupabaseRpcConfigured()) {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    const list = fs.existsSync(RESETS_PATH)
      ? (JSON.parse(fs.readFileSync(RESETS_PATH, "utf-8")) as Array<{
          token: string;
          userId: string;
          expiresAt: string;
          used: boolean;
        }>)
      : [];
    list.push({ token, userId, expiresAt, used: false });
    fs.writeFileSync(RESETS_PATH, JSON.stringify(list, null, 2), "utf-8");
    return { token, expiresAt };
  }

  await callAvocatProRpc("create_password_reset", {
    token,
    userId,
    expiresAt,
  });
  return { token, expiresAt };
}

export async function consumePasswordResetTokenAsync(
  token: string
): Promise<{ ok: boolean; userId?: string; error?: string }> {
  if (!token) return { ok: false, error: "Jeton manquant." };

  if (!isSupabaseRpcConfigured()) {
    if (!fs.existsSync(RESETS_PATH)) {
      return { ok: false, error: "Jeton invalide ou expiré." };
    }
    const list = JSON.parse(fs.readFileSync(RESETS_PATH, "utf-8")) as Array<{
      token: string;
      userId: string;
      expiresAt: string;
      used: boolean;
    }>;
    const item = list.find((x) => x.token === token);
    if (!item || item.used || new Date(item.expiresAt).getTime() < Date.now()) {
      return { ok: false, error: "Jeton invalide ou expiré." };
    }
    item.used = true;
    fs.writeFileSync(RESETS_PATH, JSON.stringify(list, null, 2), "utf-8");
    return { ok: true, userId: item.userId };
  }

  const res = await callAvocatProRpc<{
    found: boolean;
    record?: { token: string; userId: string; expiresAt: string; used: boolean };
  }>("get_password_reset", { token });

  if (
    !res.found ||
    !res.record ||
    res.record.used ||
    new Date(res.record.expiresAt).getTime() < Date.now()
  ) {
    return { ok: false, error: "Jeton de réinitialisation invalide ou expiré." };
  }

  await callAvocatProRpc("mark_password_reset_used", { token });
  return { ok: true, userId: res.record.userId };
}
