export const PERMANENT_PARTNER_EMAIL = "otmaneb96@gmail.com";

export type SaasRole =
  | "super_admin"
  | "partner"
  | "cabinet_owner"
  | "avocat"
  | "collaborateur"
  | "stagiaire"
  | "secretaire";

export type SaasUserStatus = "active" | "trial" | "suspended" | "expired";
export type SaasPlanTier = "essentiel" | "avance" | "complet";
export type BillingCycle = "monthly" | "annual" | "lifetime";

export interface SaasPlan {
  id: string;
  slug: string;
  nameFr: string;
  nameAr: string;
  taglineFr: string;
  taglineAr: string;
  monthlyMad: number;
  annualMad: number;
  trialDays: number;
  aiQuotaLimit: number; // -1 = unlimited
  storageQuotaMb: number;
  maxUsers: number;
  featuresFr: string[];
  featuresAr: string[];
  highlighted?: boolean;
  active: boolean;
  sortOrder: number;
}

export interface SaasUser {
  id: string;
  fullName: string;
  email: string;
  normalizedEmail?: string;
  passwordHash: string;
  role: SaasRole;
  isPartner: boolean;
  subscriptionExempt: boolean;
  cabinetName: string;
  barreau: string;
  city: string;
  phone: string;
  phoneNormalized?: string;
  address?: string;
  ice?: string;
  planId: string;
  planTier: SaasPlanTier;
  billingCycle: BillingCycle;
  status: SaasUserStatus;
  barCardVerified: boolean;
  aiQuotaLimit: number; // -1 = unlimited
  aiQuotaUsed: number;
  storageQuotaMb: number;
  storageUsedMb: number;
  maxUsers: number;
  trialConsumed?: boolean;
  trialEndsAt?: string;
  subscriptionEndsAt?: string;
  notes?: string;
  createdAt: string;
  lastLoginAt?: string;
}

export type PublicSaasUser = Omit<SaasUser, "passwordHash">;

export interface PlatformConfig {
  saasName: string;
  domain: string;
  maintenanceMode: boolean;
  allowSelfSignup: boolean;
  defaultTrialDays: number;
  mahakimAutoSyncEnabled: boolean;
  mahakimSyncSchedule: string;
  legalLibraryAutoSyncEnabled: boolean;
  legalLibraryLastSyncAt?: string;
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

export interface SubscriptionEvent {
  id: string;
  userId: string;
  userEmail: string;
  type:
    | "trial_started"
    | "activated"
    | "renewed"
    | "plan_changed"
    | "partner_granted"
    | "expired"
    | "suspended"
    | "complimentary";
  planId: string;
  billingCycle: BillingCycle;
  amountMad: number;
  note: string;
  actorEmail: string;
  createdAt: string;
}

export type AssetType = "logo" | "signature" | "stamp";

export interface UserAsset {
  id: string;
  userId: string;
  assetType: AssetType;
  fileName: string;
  mimeType: string;
  dataUrl: string;
  updatedAt: string;
}

export interface SaasDb {
  plans: SaasPlan[];
  users: SaasUser[];
  subscriptionEvents: SubscriptionEvent[];
  platformConfig: PlatformConfig;
  auditLogs: AuditLogEntry[];
}

export interface SaasMetrics {
  totalUsers: number;
  activeSubscribers: number;
  partnerAccounts: number;
  trialUsers: number;
  suspendedUsers: number;
  expiredUsers: number;
  pendingBarVerification: number;
  estimatedMrrMad: number;
  estimatedArrMad: number;
}

export interface AccessEvaluation {
  allowed: boolean;
  effectiveStatus: SaasUserStatus;
  isPartner: boolean;
  subscriptionExempt: boolean;
  trialDaysRemaining: number | null;
  trialExpiringSoon: boolean;
  aiUnlimited: boolean;
  reason?: "account_suspended" | "trial_expired" | "subscription_expired";
}
