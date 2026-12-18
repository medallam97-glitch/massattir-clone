import fs from "fs";
import path from "path";
import { hashPassword } from "./saas-auth";

export type SaasRole =
  | "super_admin"
  | "cabinet_owner"
  | "avocat"
  | "collaborateur"
  | "stagiaire"
  | "secretaire";

export type SaasUserStatus = "active" | "trial" | "suspended" | "expired";
export type SaasPlanTier = "essentiel" | "avance" | "complet";

export interface SaasUser {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  role: SaasRole;
  cabinetName: string;
  barreau: string;
  city: string;
  phone: string;
  planTier: SaasPlanTier;
  status: SaasUserStatus;
  barCardVerified: boolean;
  aiQuotaLimit: number;
  aiQuotaUsed: number;
  maxUsers: number;
  trialEndsAt?: string;
  subscriptionEndsAt?: string;
  createdAt: string;
  lastLoginAt?: string;
}

export type PublicSaasUser = Omit<SaasUser, "passwordHash">;

export interface PlatformConfig {
  saasName: string;
  maintenanceMode: boolean;
  allowSelfSignup: boolean;
  defaultTrialDays: number;
  mahakimAutoSyncEnabled: boolean;
  mahakimSyncSchedule: string;
  globalAnnouncementFr: string;
  globalAnnouncementAr: string;
  pricing: {
    essentiel: { monthlyHt: number; annualHt: number };
    avance: { monthlyHt: number; annualHt: number };
    complet: { monthlyHt: number; annualHt: number };
  };
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorEmail: string;
  action: string;
  target: string;
  details: string;
}

export interface SaasDb {
  users: SaasUser[];
  platformConfig: PlatformConfig;
  auditLogs: AuditLogEntry[];
}

export interface SaasMetrics {
  totalUsers: number;
  activeSubscribers: number;
  trialUsers: number;
  suspendedUsers: number;
  expiredUsers: number;
  pendingBarVerification: number;
  estimatedMrrMad: number;
  estimatedArrMad: number;
}

const DATA_DIR = process.env.VERCEL
  ? path.join("/tmp", "massattir-data")
  : path.join(process.cwd(), "data");
const SAAS_DB_PATH = path.join(DATA_DIR, "saas-admin.json");

function offsetDateIso(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function getConfiguredSuperAdmin(): { email: string; password: string } {
  return {
    email: (process.env.SUPER_ADMIN_EMAIL || "admin@massattir.local").trim().toLowerCase(),
    password: process.env.SUPER_ADMIN_PASSWORD || "Massattir#Admin2026",
  };
}

export function sanitizeUser(u: SaasUser): PublicSaasUser {
  const { passwordHash: _omitted, ...rest } = u;
  void _omitted;
  return rest;
}

export function appendAuditLog(
  db: SaasDb,
  entry: Omit<AuditLogEntry, "id" | "timestamp">
): void {
  db.auditLogs.unshift({
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  });
  if (db.auditLogs.length > 200) {
    db.auditLogs = db.auditLogs.slice(0, 200);
  }
}

export function computeSaasMetrics(db: SaasDb): SaasMetrics {
  const nonAdmins = db.users.filter((u) => u.role !== "super_admin");
  const activeSubscribers = nonAdmins.filter((u) => u.status === "active").length;
  const trialUsers = nonAdmins.filter((u) => u.status === "trial").length;
  const suspendedUsers = nonAdmins.filter((u) => u.status === "suspended").length;
  const expiredUsers = nonAdmins.filter((u) => u.status === "expired").length;
  const pendingBarVerification = nonAdmins.filter((u) => !u.barCardVerified).length;

  const estimatedMrrMad = nonAdmins
    .filter((u) => u.status === "active")
    .reduce((sum, u) => sum + (db.platformConfig.pricing[u.planTier]?.monthlyHt ?? 0), 0);

  return {
    totalUsers: db.users.length,
    activeSubscribers,
    trialUsers,
    suspendedUsers,
    expiredUsers,
    pendingBarVerification,
    estimatedMrrMad,
    estimatedArrMad: estimatedMrrMad * 12,
  };
}

function buildInitialSaasDb(): SaasDb {
  const now = new Date().toISOString();
  const sa = getConfiguredSuperAdmin();

  const superAdmin: SaasUser = {
    id: "usr-super-admin",
    fullName: "Super Admin Massattir",
    email: sa.email,
    passwordHash: hashPassword(sa.password),
    role: "super_admin",
    cabinetName: "Massattir HQ (Platform Owner)",
    barreau: "Administration SaaS",
    city: "Casablanca",
    phone: "+212 5 22 00 00 00",
    planTier: "complet",
    status: "active",
    barCardVerified: true,
    aiQuotaLimit: 10000,
    aiQuotaUsed: 0,
    maxUsers: 999,
    subscriptionEndsAt: offsetDateIso(365),
    createdAt: now.slice(0, 10),
  };

  const tenantDemoHash = hashPassword("CabinetDemo#2026");

  const users: SaasUser[] = [
    superAdmin,
    {
      id: "usr-cabinet-1",
      fullName: "Me Karim Alaoui",
      email: "k.alaoui@barreau-casablanca.ma",
      passwordHash: tenantDemoHash,
      role: "cabinet_owner",
      cabinetName: "Cabinet Maître Karim Alaoui",
      barreau: "Barreau de Casablanca",
      city: "Casablanca",
      phone: "+212 6 61 12 34 56",
      planTier: "complet",
      status: "active",
      barCardVerified: true,
      aiQuotaLimit: 1000,
      aiQuotaUsed: 142,
      maxUsers: 6,
      subscriptionEndsAt: offsetDateIso(240),
      createdAt: offsetDateIso(-45),
      lastLoginAt: offsetDateIso(-1),
    },
    {
      id: "usr-cabinet-2",
      fullName: "Me Nadia El Fassi",
      email: "n.elfassi@barreau-rabat.ma",
      passwordHash: tenantDemoHash,
      role: "avocat",
      cabinetName: "Cabinet El Fassi & Associés",
      barreau: "Barreau de Rabat",
      city: "Rabat",
      phone: "+212 6 62 45 78 90",
      planTier: "avance",
      status: "active",
      barCardVerified: true,
      aiQuotaLimit: 200,
      aiQuotaUsed: 54,
      maxUsers: 3,
      subscriptionEndsAt: offsetDateIso(120),
      createdAt: offsetDateIso(-28),
      lastLoginAt: offsetDateIso(-2),
    },
    {
      id: "usr-cabinet-3",
      fullName: "Me Youssef Tazi",
      email: "y.tazi@barreau-meknes.ma",
      passwordHash: tenantDemoHash,
      role: "cabinet_owner",
      cabinetName: "Cabinet Tazi Meknès & El Hajeb",
      barreau: "Barreau de Meknès",
      city: "Meknès",
      phone: "+212 6 63 99 10 22",
      planTier: "essentiel",
      status: "trial",
      barCardVerified: false,
      aiQuotaLimit: 0,
      aiQuotaUsed: 0,
      maxUsers: 1,
      trialEndsAt: offsetDateIso(11),
      createdAt: offsetDateIso(-3),
    },
  ];

  return {
    users,
    platformConfig: {
      saasName: "مساطير · Massattir",
      maintenanceMode: false,
      allowSelfSignup: true,
      defaultTrialDays: 14,
      mahakimAutoSyncEnabled: true,
      mahakimSyncSchedule: "09:00, 12:00, 15:00, 18:00",
      globalAnnouncementFr: "",
      globalAnnouncementAr: "",
      pricing: {
        essentiel: { monthlyHt: 250, annualHt: 2500 },
        avance: { monthlyHt: 400, annualHt: 4000 },
        complet: { monthlyHt: 800, annualHt: 8000 },
      },
    },
    auditLogs: [
      {
        id: "aud-init-1",
        timestamp: now,
        actorEmail: sa.email,
        action: "SAAS_INITIALIZED",
        target: "platform",
        details: "Super Admin control center initialized with multi-tenant lawyer accounts.",
      },
    ],
  };
}

function ensureConfiguredSuperAdmin(db: SaasDb): boolean {
  const sa = getConfiguredSuperAdmin();
  const existingIdx = db.users.findIndex(
    (u) => u.email.toLowerCase() === sa.email
  );
  if (existingIdx >= 0) {
    if (db.users[existingIdx].role !== "super_admin") {
      db.users[existingIdx].role = "super_admin";
      db.users[existingIdx].status = "active";
      return true;
    }
    return false;
  }

  // Ensure the env-configured super admin always exists
  db.users.unshift({
    id: "usr-super-admin",
    fullName: "Super Admin Massattir",
    email: sa.email,
    passwordHash: hashPassword(sa.password),
    role: "super_admin",
    cabinetName: "Massattir HQ (Platform Owner)",
    barreau: "Administration SaaS",
    city: "Casablanca",
    phone: "+212 5 22 00 00 00",
    planTier: "complet",
    status: "active",
    barCardVerified: true,
    aiQuotaLimit: 10000,
    aiQuotaUsed: 0,
    maxUsers: 999,
    subscriptionEndsAt: offsetDateIso(365),
    createdAt: new Date().toISOString().slice(0, 10),
  });
  return true;
}

export function readSaasDb(): SaasDb {
  try {
    if (fs.existsSync(SAAS_DB_PATH)) {
      const raw = fs.readFileSync(SAAS_DB_PATH, "utf-8");
      const parsed = JSON.parse(raw) as SaasDb;
      if (parsed && Array.isArray(parsed.users) && parsed.platformConfig) {
        if (ensureConfiguredSuperAdmin(parsed)) {
          writeSaasDb(parsed);
        }
        return parsed;
      }
    }
  } catch {
    // Re-seed if unreadable
  }

  const seeded = buildInitialSaasDb();
  writeSaasDb(seeded);
  return seeded;
}

export function writeSaasDb(db: SaasDb): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(SAAS_DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}
