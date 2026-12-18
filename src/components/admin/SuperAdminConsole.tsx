"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  Building2,
  CheckCircle2,
  CreditCard,
  Database,
  Edit3,
  KeyRound,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Settings2,
  Shield,
  ShieldAlert,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { AvocatProLogo } from "@/components/AvocatProLogo";
import type { LegalSyncLogEntry } from "@/lib/legal-sync";
import {
  AccessEvaluation,
  AuditLogEntry,
  BillingCycle,
  PERMANENT_PARTNER_EMAIL,
  PlatformConfig,
  PublicSaasUser,
  SaasMetrics,
  SaasPlan,
  SaasRole,
  SaasUserStatus,
  SubscriptionEvent,
} from "@/lib/saas-types";

type UserWithAccess = PublicSaasUser & { access: AccessEvaluation };

interface AdminData {
  metrics: SaasMetrics;
  plans: SaasPlan[];
  users: UserWithAccess[];
  subscriptionEvents: SubscriptionEvent[];
  platformConfig: PlatformConfig;
  auditLogs: AuditLogEntry[];
  legalLibrary: {
    totalDocuments: number;
    categoryCounts: Record<string, number>;
    syncLogs: LegalSyncLogEntry[];
  };
  systemStatus: {
    supabaseConfigured: boolean;
    aiGatewayConfigured: boolean;
    geminiConfigured: boolean;
    cronConfigured: boolean;
    resendConfigured: boolean;
    dbCounts: Record<string, number>;
  };
}

type AdminTab = "users" | "plans" | "subscriptions" | "legal" | "config";

export function SuperAdminConsole() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [needLogin, setNeedLogin] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  const [data, setData] = useState<AdminData | null>(null);
  const [tab, setTab] = useState<AdminTab>("users");
  const [toast, setToast] = useState<string | null>(null);
  const [secretNotice, setSecretNotice] = useState<string | null>(null);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginErr, setLoginErr] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [createForm, setCreateForm] = useState({
    fullName: "",
    email: "",
    password: "",
    role: "cabinet_owner" as SaasRole,
    cabinetName: "",
    barreau: "Barreau de Casablanca",
    city: "Casablanca",
    phone: "",
    planId: "avance",
    billingCycle: "monthly" as BillingCycle,
    status: "active" as SaasUserStatus,
    barCardVerified: true,
    grantPartner: false,
  });

  const [editingUser, setEditingUser] = useState<UserWithAccess | null>(null);
  const [editingPlan, setEditingPlan] = useState<SaasPlan | null>(null);
  const [configDraft, setConfigDraft] = useState<PlatformConfig | null>(null);
  const [syncingLegal, setSyncingLegal] = useState(false);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }, []);

  const fetchAdmin = useCallback(async () => {
    setLoading(true);
    setNeedLogin(false);
    setAccessDenied(false);
    try {
      const res = await fetch("/api/supadmin", { cache: "no-store" });
      if (res.status === 401) {
        setNeedLogin(true);
        return;
      }
      if (res.status === 403) {
        setAccessDenied(true);
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as AdminData;
        setData(json);
        setConfigDraft(json.platformConfig);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = "AvocatPro — Super Administration (/supadmin)";
    void fetchAdmin();
  }, [fetchAdmin]);

  async function adminAction(
    action: string,
    payload?: Record<string, unknown>
  ): Promise<Record<string, unknown> | null> {
    const res = await fetch("/api/supadmin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, payload }),
    });
    const json = (await res.json()) as Record<string, unknown> & {
      error?: string;
    };
    if (!res.ok) {
      notify(json.error || "Erreur opération Super Admin");
      return null;
    }
    await fetchAdmin();
    return json;
  }

  async function handleAdminLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginErr(null);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: loginEmail, password: loginPassword }),
    });
    const json = (await res.json()) as {
      error?: string;
      user?: PublicSaasUser;
    };
    if (!res.ok) {
      setLoginErr(json.error || "Identifiants invalides");
      return;
    }
    if (json.user?.role !== "super_admin") {
      setLoginErr("Ce compte n'a pas les privilèges Super Admin.");
      return;
    }
    await fetchAdmin();
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0e1a2d] text-white">
        <div className="text-center">
          <Shield className="mx-auto h-10 w-10 animate-pulse text-[#d4ae5c]" />
          <p className="mt-3 text-xs font-semibold">
            Chargement de la console Super Admin AvocatPro…
          </p>
        </div>
      </div>
    );
  }

  if (needLogin || accessDenied) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0e1a2d] p-4 text-white">
        <div className="w-full max-w-md rounded-2xl border border-[#d4ae5c]/30 bg-white p-7 text-[#141c2b] shadow-2xl">
          <AvocatProLogo lang="fr" />
          <div className="mt-5 flex items-center gap-2 text-sm font-bold text-[#0e1a2d]">
            <ShieldAlert className="h-5 w-5 text-[#9f2a2a]" />
            Accès Super Administration (/supadmin)
          </div>

          {accessDenied && (
            <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
              Votre session actuelle n&apos;a pas le rôle <code>super_admin</code>.
              Connectez-vous avec le compte Super Admin ou retournez à votre espace client.
            </div>
          )}

          {loginErr && (
            <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
              {loginErr}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="mt-4 space-y-3">
            <input
              required
              type="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="E-mail Super Admin"
              className="w-full rounded-xl border border-[#141c2b]/15 px-3.5 py-2.5 text-sm"
            />
            <input
              required
              type="password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Mot de passe Super Admin"
              className="w-full rounded-xl border border-[#141c2b]/15 px-3.5 py-2.5 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#0e1a2d] py-3 text-xs font-bold text-[#d4ae5c] hover:bg-[#1a2c44]"
            >
              Ouvrir la Console Super Admin
            </button>
          </form>

          <div className="mt-4 flex justify-between text-xs text-[#5b6577]">
            <Link href="/" className="hover:underline">
              ← Retour accueil AvocatPro
            </Link>
            {accessDenied && (
              <button
                type="button"
                onClick={async () => {
                  await fetch("/api/auth/logout", { method: "POST" });
                  setAccessDenied(false);
                  setNeedLogin(true);
                }}
                className="font-semibold text-[#9f2a2a]"
              >
                Changer de compte
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const filteredUsers = data.users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${u.fullName} ${u.email} ${u.cabinetName} ${u.barreau} ${u.role} ${u.planId} ${u.status}`
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="min-h-screen bg-[#f5f7fa] text-[#141c2b]">
      {/* Dark Navy Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#d4ae5c]/25 bg-[#0e1a2d] text-white shadow-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <AvocatProLogo lang="fr" dark />
            <span className="rounded-full bg-[#d4ae5c] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#0e1a2d]">
              SUPER ADMIN
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 font-semibold text-white hover:bg-white/20"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Espace Cabinet
            </Link>
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                router.push("/connexion");
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-500/20 px-3 py-1.5 font-semibold text-red-200 hover:bg-red-500/30"
            >
              <LogOut className="h-3.5 w-3.5" />
              Déconnexion
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-7xl flex-wrap gap-1 border-t border-white/10 px-4 py-2 text-xs font-bold sm:px-6">
          {(
            [
              { k: "users", l: "Utilisateurs & Partenaires", icon: Users },
              { k: "plans", l: "Plans & Tarifs", icon: CreditCard },
              { k: "subscriptions", l: "Abonnements & Revenus", icon: Activity },
              { k: "legal", l: "Bibliothèque Juridique & Synchro", icon: BookOpen },
              { k: "config", l: "Configuration & Audit", icon: Settings2 },
            ] as const
          ).map((t) => (
            <button
              key={t.k}
              type="button"
              onClick={() => setTab(t.k)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                tab === t.k
                  ? "bg-[#d4ae5c] text-[#0e1a2d]"
                  : "text-white/75 hover:bg-white/10 hover:text-white"
              }`}
            >
              <t.icon className="h-3.5 w-3.5" />
              {t.l}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
        {/* Global KPI Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-2xl border bg-white p-4">
            <div className="text-[11px] font-semibold text-[#5b6577]">Total Comptes</div>
            <div className="mt-1 text-2xl font-bold">{data.metrics.totalUsers}</div>
          </div>
          <div className="rounded-2xl border bg-white p-4">
            <div className="text-[11px] font-semibold text-[#1f5e4e]">Actifs Payants</div>
            <div className="mt-1 text-2xl font-bold text-[#1f5e4e]">
              {data.metrics.activeSubscribers}
            </div>
          </div>
          <div className="rounded-2xl border bg-white p-4">
            <div className="text-[11px] font-semibold text-[#8a6a1f]">Partenaires Perm.</div>
            <div className="mt-1 text-2xl font-bold text-[#8a6a1f]">
              {data.metrics.partnerAccounts}
            </div>
          </div>
          <div className="rounded-2xl border bg-white p-4">
            <div className="text-[11px] font-semibold text-amber-700">Essais 15j</div>
            <div className="mt-1 text-2xl font-bold text-amber-700">
              {data.metrics.trialUsers}
            </div>
          </div>
          <div className="rounded-2xl border bg-white p-4">
            <div className="text-[11px] font-semibold text-[#5b6577]">MRR Estimé</div>
            <div className="mt-1 font-mono text-xl font-bold">
              {data.metrics.estimatedMrrMad.toLocaleString("fr-FR")} DH
            </div>
          </div>
          <div className="rounded-2xl border bg-white p-4">
            <div className="text-[11px] font-semibold text-[#5b6577]">Textes Légaux DB</div>
            <div className="mt-1 font-mono text-xl font-bold">
              {data.legalLibrary.totalDocuments}
            </div>
          </div>
        </div>

        {/* One-time generated credentials banner */}
        {secretNotice && (
          <div className="flex items-start justify-between gap-3 rounded-2xl border-2 border-[#b48a3a] bg-amber-50 p-4 text-xs text-[#141c2b]">
            <div>
              <div className="font-bold text-[#8a6a1f]">
                Identifiants générés (affichés une seule fois) :
              </div>
              <div className="mt-1 font-mono font-semibold">{secretNotice}</div>
            </div>
            <button type="button" onClick={() => setSecretNotice(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* TAB 1: USERS & PARTNERS */}
        {tab === "users" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtrer par nom, e-mail, barreau, statut…"
                className="w-full max-w-sm rounded-xl border border-[#141c2b]/15 bg-white px-3.5 py-2 text-xs"
              />
              <button
                type="button"
                onClick={() => setShowCreateUser((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0e1a2d] px-4 py-2 text-xs font-bold text-[#d4ae5c]"
              >
                <Plus className="h-4 w-4" />
                Créer un compte utilisateur
              </button>
            </div>

            {showCreateUser && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await adminAction("createUser", createForm);
                  if (res) {
                    setShowCreateUser(false);
                    if (res.temporaryPassword) {
                      setSecretNotice(
                        `Email: ${createForm.email} | Mot de passe temporaire: ${String(
                          res.temporaryPassword
                        )}`
                      );
                    }
                    setCreateForm({
                      ...createForm,
                      fullName: "",
                      email: "",
                      password: "",
                      cabinetName: "",
                      phone: "",
                    });
                    notify("Compte utilisateur créé en base PostgreSQL.");
                  }
                }}
                className="grid grid-cols-1 gap-3 rounded-2xl border border-[#b48a3a]/40 bg-white p-5 sm:grid-cols-4"
              >
                <input
                  required
                  placeholder="Nom complet *"
                  value={createForm.fullName}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, fullName: e.target.value })
                  }
                  className="rounded-lg border px-3 py-2 text-xs"
                />
                <input
                  required
                  type="email"
                  placeholder="E-mail *"
                  value={createForm.email}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, email: e.target.value })
                  }
                  className="rounded-lg border px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Mot de passe (vide = auto-généré)"
                  value={createForm.password}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, password: e.target.value })
                  }
                  className="rounded-lg border px-3 py-2 text-xs"
                />
                <input
                  placeholder="Nom du cabinet"
                  value={createForm.cabinetName}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, cabinetName: e.target.value })
                  }
                  className="rounded-lg border px-3 py-2 text-xs"
                />
                <input
                  placeholder="Barreau"
                  value={createForm.barreau}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, barreau: e.target.value })
                  }
                  className="rounded-lg border px-3 py-2 text-xs"
                />
                <input
                  placeholder="Téléphone"
                  value={createForm.phone}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, phone: e.target.value })
                  }
                  className="rounded-lg border px-3 py-2 text-xs"
                />
                <select
                  value={createForm.planId}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, planId: e.target.value })
                  }
                  className="rounded-lg border px-3 py-2 text-xs"
                >
                  {data.plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      Plan {p.nameFr}
                    </option>
                  ))}
                </select>
                <select
                  value={createForm.status}
                  onChange={(e) =>
                    setCreateForm({
                      ...createForm,
                      status: e.target.value as SaasUserStatus,
                    })
                  }
                  className="rounded-lg border px-3 py-2 text-xs"
                >
                  <option value="active">Actif (Abonnement)</option>
                  <option value="trial">Essai 15j</option>
                  <option value="suspended">Suspendu</option>
                </select>
                <label className="flex items-center gap-2 text-xs font-semibold sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={createForm.grantPartner}
                    onChange={(e) =>
                      setCreateForm({
                        ...createForm,
                        grantPartner: e.target.checked,
                      })
                    }
                  />
                  Accès Partenaire Permanent (illimité, sans expiration)
                </label>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0e1a2d] px-4 py-2 text-xs font-bold text-white sm:col-span-2"
                >
                  Créer & Enregistrer en Base
                </button>
              </form>
            )}

            <div className="overflow-x-auto rounded-2xl border bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b bg-[#f8f9fb] text-[11px] font-bold text-[#5b6577]">
                  <tr>
                    <th className="px-4 py-3">Avocat / Cabinet</th>
                    <th className="px-4 py-3">Rôle & Privilège</th>
                    <th className="px-4 py-3">Plan & Cycle</th>
                    <th className="px-4 py-3">Statut & Expiration</th>
                    <th className="px-4 py-3">Quota IA</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredUsers.map((u) => {
                    const isPermPartner =
                      u.email.toLowerCase() === PERMANENT_PARTNER_EMAIL;
                    return (
                      <tr key={u.id} className="hover:bg-[#f8f9fb]">
                        <td className="px-4 py-3">
                          <div className="font-bold text-[#141c2b]">
                            {u.fullName}
                          </div>
                          <div className="text-[11px] text-[#5b6577]">{u.email}</div>
                          <div className="text-[10px] text-[#8a93a3]">
                            <Building2 className="me-1 inline h-3 w-3" />
                            {u.cabinetName} · {u.barreau}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded bg-[#141c2b]/8 px-2 py-0.5 font-mono text-[10px] font-bold uppercase">
                            {u.role}
                          </span>
                          {u.isPartner && (
                            <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#1f5e4e]/15 px-2 py-0.5 text-[10px] font-bold text-[#1f5e4e]">
                              <BadgeCheck className="h-3 w-3" />
                              Partenaire Permanent
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold uppercase">{u.planId}</div>
                          <div className="text-[10px] text-[#5b6577]">
                            {u.billingCycle} · max {u.maxUsers} util.
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              u.status === "active"
                                ? "bg-emerald-100 text-emerald-800"
                                : u.status === "trial"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {u.status}
                          </span>
                          <div className="mt-1 font-mono text-[10px] text-[#5b6577]">
                            {u.isPartner
                              ? "Sans expiration"
                              : u.status === "trial"
                              ? `Essai fin: ${u.trialEndsAt || "—"} (${u.access.trialDaysRemaining ?? 0}j)`
                              : `Fin: ${u.subscriptionEndsAt || "Illimité"}`}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px]">
                          {u.aiQuotaLimit < 0 || u.access.aiUnlimited
                            ? `${u.aiQuotaUsed} / ∞`
                            : `${u.aiQuotaUsed} / ${u.aiQuotaLimit}`}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingUser(u)}
                              title="Éditer utilisateur / abonnement"
                              className="rounded-lg border p-1.5 hover:bg-white"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await adminAction(
                                  "resetUserPassword",
                                  { userId: u.id }
                                );
                                if (res?.temporaryPassword) {
                                  setSecretNotice(
                                    `Nouveau mot de passe pour ${u.email} : ${String(
                                      res.temporaryPassword
                                    )}`
                                  );
                                  notify("Mot de passe réinitialisé.");
                                }
                              }}
                              title="Réinitialiser mot de passe"
                              className="rounded-lg border p-1.5 text-amber-700 hover:bg-amber-50"
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                            </button>
                            {u.role !== "super_admin" && (
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await adminAction(
                                    "impersonateUser",
                                    { userId: u.id }
                                  );
                                  if (res) router.push("/");
                                }}
                                title="Accéder au cabinet (Impersonation)"
                                className="rounded-lg border p-1.5 text-indigo-700 hover:bg-indigo-50"
                              >
                                <LogIn className="h-3.5 w-3.5" />
                              </button>
                            )}
                            {u.role !== "super_admin" && !isPermPartner && (
                              <button
                                type="button"
                                onClick={async () => {
                                  if (
                                    confirm(
                                      `Supprimer définitivement ${u.email} et toutes ses données ?`
                                    )
                                  ) {
                                    await adminAction("deleteUser", {
                                      userId: u.id,
                                    });
                                    notify("Utilisateur supprimé.");
                                  }
                                }}
                                title="Supprimer compte"
                                className="rounded-lg border p-1.5 text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: PLANS & PRICING */}
        {tab === "plans" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-bold">
                Gestion dynamique des Plans & Tarifs
              </h2>
              <button
                type="button"
                onClick={() =>
                  setEditingPlan({
                    id: `plan-${Date.now()}`,
                    slug: `custom-${Date.now()}`,
                    nameFr: "Nouveau Plan",
                    nameAr: "باقة جديدة",
                    taglineFr: "Formule sur mesure",
                    taglineAr: "باقة مخصصة",
                    monthlyMad: 650,
                    annualMad: 6500,
                    trialDays: 15,
                    aiQuotaLimit: 500,
                    storageQuotaMb: 20480,
                    maxUsers: 10,
                    featuresFr: ["Suivi Mahakim.ma", "Bibliothèque juridique"],
                    featuresAr: ["تتبع محاكم.ما", "المكتبة القانونية"],
                    highlighted: false,
                    active: true,
                    sortOrder: data.plans.length + 1,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0e1a2d] px-4 py-2 text-xs font-bold text-[#d4ae5c]"
              >
                <Plus className="h-4 w-4" />
                Nouveau plan
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {data.plans.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col justify-between rounded-2xl border bg-white p-5"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-editorial text-lg font-bold">
                        {p.nameFr}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          p.active
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {p.active ? "Actif" : "Masqué"}
                      </span>
                    </div>
                    <div className="mt-2 font-mono text-xl font-bold text-[#0e1a2d]">
                      {p.monthlyMad} DH/mois · {p.annualMad} DH/an
                    </div>
                    <div className="mt-1 text-xs text-[#5b6577]">
                      Essai {p.trialDays}j · IA{" "}
                      {p.aiQuotaLimit < 0 ? "Illimitée" : `${p.aiQuotaLimit}/mois`} ·{" "}
                      {p.maxUsers} util. · {Math.round(p.storageQuotaMb / 1024)} Go
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingPlan(p)}
                      className="flex-1 rounded-lg border py-2 text-xs font-bold hover:bg-[#f5f7fa]"
                    >
                      Modifier tarifs & limites
                    </button>
                    {!["essentiel", "avance", "complet"].includes(p.id) && (
                      <button
                        type="button"
                        onClick={async () => {
                          await adminAction("deletePlan", { planId: p.id });
                          notify("Plan supprimé.");
                        }}
                        className="rounded-lg border px-3 py-2 text-xs font-bold text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: SUBSCRIPTION EVENTS */}
        {tab === "subscriptions" && (
          <div className="rounded-2xl border bg-white p-5">
            <h2 className="font-editorial text-lg font-bold">
              Historique des Abonnements, Essais & Privilèges Partenaires
            </h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b bg-[#f8f9fb] text-[11px] font-bold text-[#5b6577]">
                  <tr>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Utilisateur</th>
                    <th className="px-3 py-2">Événement</th>
                    <th className="px-3 py-2">Plan / Cycle</th>
                    <th className="px-3 py-2">Note</th>
                    <th className="px-3 py-2">Acteur</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {data.subscriptionEvents.map((ev) => (
                    <tr key={ev.id}>
                      <td className="px-3 py-2 font-mono text-[10px]">
                        {ev.createdAt.slice(0, 16).replace("T", " ")}
                      </td>
                      <td className="px-3 py-2 font-semibold">{ev.userEmail}</td>
                      <td className="px-3 py-2 font-mono text-[10px] font-bold">
                        {ev.type}
                      </td>
                      <td className="px-3 py-2">
                        {ev.planId} ({ev.billingCycle})
                      </td>
                      <td className="px-3 py-2 text-[#5b6577]">{ev.note}</td>
                      <td className="px-3 py-2 font-mono text-[10px]">
                        {ev.actorEmail}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: LEGAL LIBRARY & SYNC LOGS */}
        {tab === "legal" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white p-5">
              <div>
                <h2 className="font-editorial text-lg font-bold">
                  Synchronisation Bibliothèque Juridique Marocaine
                </h2>
                <p className="text-xs text-[#5b6577]">
                  Cron automatique quotidien à 05h00 UTC sur SGG, Portail Adala, Cour
                  Constitutionnelle, Ministère de la Justice et CSPJ.
                </p>
              </div>
              <button
                type="button"
                disabled={syncingLegal}
                onClick={async () => {
                  setSyncingLegal(true);
                  try {
                    const res = await adminAction("syncLegalLibrary");
                    if (res) {
                      notify(
                        "Synchronisation officielle SGG / Adala / Cour Constitutionnelle terminée."
                      );
                    }
                  } finally {
                    setSyncingLegal(false);
                  }
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0e1a2d] px-4 py-2.5 text-xs font-bold text-[#d4ae5c] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-4 w-4 ${syncingLegal ? "animate-spin" : ""}`}
                />
                {syncingLegal
                  ? "Synchronisation en cours…"
                  : "Lancer une synchronisation manuelle"}
              </button>
            </div>

            <div className="space-y-3">
              {data.legalLibrary.syncLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-2xl border bg-white p-5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          log.status === "success"
                            ? "bg-emerald-100 text-emerald-800"
                            : log.status === "partial"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {log.status}
                      </span>
                      <span className="font-bold">
                        Trigger: {log.trigger} · par {log.triggeredBy}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-[#5b6577]">
                      {log.finishedAt.slice(0, 19).replace("T", " ")} UTC ·{" "}
                      {log.upsertedCount} traités · {log.versionsRecorded} nouvelles
                      versions
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
                    {log.sources.map((s, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-[#141c2b]/10 bg-[#f8f9fb] p-3"
                      >
                        <div className="flex items-center justify-between font-bold">
                          <span>{s.name}</span>
                          <span
                            className={`font-mono text-[10px] ${
                              s.reachable ? "text-emerald-700" : "text-red-700"
                            }`}
                          >
                            {s.reachable
                              ? `HTTP ${s.httpStatus} · ${s.latencyMs}ms`
                              : `ECHEC (${s.error || "unreachable"})`}
                          </span>
                        </div>
                        <div className="mt-1 text-[11px] text-[#5b6577]">{s.note}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: PLATFORM CONFIG & AUDIT LOGS */}
        {tab === "config" && configDraft && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-2xl border bg-white p-5 space-y-3 text-xs">
                <h2 className="flex items-center gap-2 font-editorial text-lg font-bold">
                  <Database className="h-4 w-4 text-[#b48a3a]" />
                  État des intégrations serveur
                </h2>
                <div className="space-y-2">
                  {[
                    ["PostgreSQL Supabase (avocatpro)", data.systemStatus.supabaseConfigured],
                    ["Vercel AI Gateway", data.systemStatus.aiGatewayConfigured],
                    ["Google Gemini API Key", data.systemStatus.geminiConfigured],
                    ["Vercel Daily Cron Secret", data.systemStatus.cronConfigured],
                    ["Resend Email Delivery", data.systemStatus.resendConfigured],
                  ].map(([label, ok]) => (
                    <div
                      key={String(label)}
                      className="flex items-center justify-between rounded-lg bg-[#f8f9fb] px-3 py-2"
                    >
                      <span className="font-semibold">{String(label)}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                          ok
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {ok ? "CONFIGURÉ" : "NON CONFIGURÉ"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border bg-white p-5 space-y-3 text-xs">
                <h2 className="font-editorial text-lg font-bold">
                  Paramètres généraux de la plateforme
                </h2>
                <label className="flex items-center justify-between rounded-lg border p-2.5">
                  <span className="font-semibold">Autoriser les inscriptions publiques</span>
                  <input
                    type="checkbox"
                    checked={configDraft.allowSelfSignup}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        allowSelfSignup: e.target.checked,
                      })
                    }
                  />
                </label>
                <label className="flex items-center justify-between rounded-lg border p-2.5">
                  <span className="font-semibold text-red-700">
                    Mode Maintenance (bloque hors Super Admin)
                  </span>
                  <input
                    type="checkbox"
                    checked={configDraft.maintenanceMode}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        maintenanceMode: e.target.checked,
                      })
                    }
                  />
                </label>
                <div>
                  <label className="mb-1 block font-semibold">
                    Durée essai gratuit par défaut (jours)
                  </label>
                  <input
                    type="number"
                    value={configDraft.defaultTrialDays}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        defaultTrialDays: Number(e.target.value),
                      })
                    }
                    className="w-32 rounded-lg border px-3 py-1.5 font-mono"
                  />
                </div>
                <input
                  placeholder="Annonce globale FR (optionnel)"
                  value={configDraft.globalAnnouncementFr}
                  onChange={(e) =>
                    setConfigDraft({
                      ...configDraft,
                      globalAnnouncementFr: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border px-3 py-2"
                />
                <input
                  placeholder="Annonce globale AR (optionnel)"
                  value={configDraft.globalAnnouncementAr}
                  onChange={(e) =>
                    setConfigDraft({
                      ...configDraft,
                      globalAnnouncementAr: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border px-3 py-2"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const res = await adminAction("updateConfig", {
                      platformConfig: configDraft,
                    });
                    if (res) notify("Configuration plateforme enregistrée.");
                  }}
                  className="rounded-xl bg-[#0e1a2d] px-4 py-2 font-bold text-[#d4ae5c]"
                >
                  Sauvegarder la configuration
                </button>
              </div>
            </div>

            <div className="rounded-2xl border bg-white p-5">
              <h2 className="font-editorial text-lg font-bold">
                Journal d&apos;Audit Plateforme
              </h2>
              <div className="mt-3 max-h-96 overflow-y-auto divide-y text-xs">
                {data.auditLogs.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2"
                  >
                    <div>
                      <span className="font-mono text-[10px] font-bold text-[#9a7a2e]">
                        {a.action}
                      </span>{" "}
                      · <strong>{a.actorEmail}</strong> → {a.target}
                      <div className="text-[11px] text-[#5b6577]">{a.details}</div>
                    </div>
                    <span className="font-mono text-[10px] text-[#8a93a3]">
                      {a.timestamp.slice(0, 19).replace("T", " ")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Edit User Modal */}
      {editingUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setEditingUser(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await adminAction("updateUser", {
                userId: editingUser.id,
                fullName: editingUser.fullName,
                role: editingUser.role,
                cabinetName: editingUser.cabinetName,
                barreau: editingUser.barreau,
                city: editingUser.city,
                phone: editingUser.phone,
                planId: editingUser.planId,
                billingCycle: editingUser.billingCycle,
                status: editingUser.status,
                barCardVerified: editingUser.barCardVerified,
                aiQuotaLimit: editingUser.aiQuotaLimit,
                maxUsers: editingUser.maxUsers,
                trialEndsAt: editingUser.trialEndsAt || "",
                subscriptionEndsAt: editingUser.subscriptionEndsAt || "",
                isPartner: editingUser.isPartner,
                subscriptionExempt: editingUser.subscriptionExempt,
              });
              if (res) {
                setEditingUser(null);
                notify("Utilisateur mis à jour.");
              }
            }}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 space-y-3 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-editorial text-lg font-bold">
                Modifier : {editingUser.email}
              </h3>
              <button type="button" onClick={() => setEditingUser(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                value={editingUser.fullName}
                onChange={(e) =>
                  setEditingUser({ ...editingUser, fullName: e.target.value })
                }
                placeholder="Nom complet"
                className="rounded-lg border px-3 py-2"
              />
              <input
                value={editingUser.cabinetName}
                onChange={(e) =>
                  setEditingUser({ ...editingUser, cabinetName: e.target.value })
                }
                placeholder="Cabinet"
                className="rounded-lg border px-3 py-2"
              />
              <select
                value={editingUser.role}
                disabled={
                  editingUser.email.toLowerCase() === PERMANENT_PARTNER_EMAIL
                }
                onChange={(e) =>
                  setEditingUser({
                    ...editingUser,
                    role: e.target.value as SaasRole,
                  })
                }
                className="rounded-lg border px-3 py-2"
              >
                <option value="cabinet_owner">cabinet_owner</option>
                <option value="avocat">avocat</option>
                <option value="collaborateur">collaborateur</option>
                <option value="partner">partner</option>
                <option value="super_admin">super_admin</option>
              </select>
              <select
                value={editingUser.status}
                disabled={
                  editingUser.email.toLowerCase() === PERMANENT_PARTNER_EMAIL
                }
                onChange={(e) =>
                  setEditingUser({
                    ...editingUser,
                    status: e.target.value as SaasUserStatus,
                  })
                }
                className="rounded-lg border px-3 py-2"
              >
                <option value="active">active</option>
                <option value="trial">trial</option>
                <option value="expired">expired</option>
                <option value="suspended">suspended</option>
              </select>
              <select
                value={editingUser.planId}
                onChange={(e) =>
                  setEditingUser({ ...editingUser, planId: e.target.value })
                }
                className="rounded-lg border px-3 py-2"
              >
                {data.plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nameFr}
                  </option>
                ))}
              </select>
              <select
                value={editingUser.billingCycle}
                onChange={(e) =>
                  setEditingUser({
                    ...editingUser,
                    billingCycle: e.target.value as BillingCycle,
                  })
                }
                className="rounded-lg border px-3 py-2"
              >
                <option value="monthly">monthly</option>
                <option value="annual">annual</option>
                <option value="lifetime">lifetime</option>
              </select>
              <div>
                <label className="mb-1 block text-[10px] font-bold">
                  Fin essai (YYYY-MM-DD)
                </label>
                <input
                  value={editingUser.trialEndsAt || ""}
                  onChange={(e) =>
                    setEditingUser({ ...editingUser, trialEndsAt: e.target.value })
                  }
                  className="w-full rounded-lg border px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-bold">
                  Fin abonnement (YYYY-MM-DD)
                </label>
                <input
                  value={editingUser.subscriptionEndsAt || ""}
                  onChange={(e) =>
                    setEditingUser({
                      ...editingUser,
                      subscriptionEndsAt: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-bold">
                  Quota IA (-1 = illimité)
                </label>
                <input
                  type="number"
                  value={editingUser.aiQuotaLimit}
                  onChange={(e) =>
                    setEditingUser({
                      ...editingUser,
                      aiQuotaLimit: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-lg border px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-bold">
                  Utilisateurs max
                </label>
                <input
                  type="number"
                  value={editingUser.maxUsers}
                  onChange={(e) =>
                    setEditingUser({
                      ...editingUser,
                      maxUsers: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-lg border px-3 py-2 font-mono"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={editingUser.barCardVerified}
                onChange={(e) =>
                  setEditingUser({
                    ...editingUser,
                    barCardVerified: e.target.checked,
                  })
                }
              />
              Carte professionnelle Barreau vérifiée
            </label>
            <label className="flex items-center gap-2 font-semibold text-[#1f5e4e]">
              <input
                type="checkbox"
                disabled={
                  editingUser.email.toLowerCase() === PERMANENT_PARTNER_EMAIL
                }
                checked={editingUser.isPartner}
                onChange={(e) =>
                  setEditingUser({
                    ...editingUser,
                    isPartner: e.target.checked,
                    subscriptionExempt: e.target.checked,
                  })
                }
              />
              Privilège Partenaire Permanent / Accès gracieux sans expiration
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="rounded-lg border px-4 py-2 font-semibold"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#0e1a2d] px-4 py-2 font-bold text-[#d4ae5c]"
              >
                Enregistrer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Plan Modal */}
      {editingPlan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setEditingPlan(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await adminAction("upsertPlan", { plan: editingPlan });
              if (res) {
                setEditingPlan(null);
                notify("Plan d'abonnement sauvegardé.");
              }
            }}
            className="w-full max-w-lg rounded-2xl bg-white p-6 space-y-3 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-editorial text-lg font-bold">
                Plan : {editingPlan.nameFr}
              </h3>
              <button type="button" onClick={() => setEditingPlan(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                value={editingPlan.nameFr}
                onChange={(e) =>
                  setEditingPlan({ ...editingPlan, nameFr: e.target.value })
                }
                placeholder="Nom FR"
                className="rounded-lg border px-3 py-2"
              />
              <input
                value={editingPlan.nameAr}
                onChange={(e) =>
                  setEditingPlan({ ...editingPlan, nameAr: e.target.value })
                }
                placeholder="Nom AR"
                className="rounded-lg border px-3 py-2"
              />
              <div>
                <label className="mb-1 block font-bold">Prix Mensuel (DH)</label>
                <input
                  type="number"
                  value={editingPlan.monthlyMad}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      monthlyMad: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-lg border px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold">Prix Annuel (DH)</label>
                <input
                  type="number"
                  value={editingPlan.annualMad}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      annualMad: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-lg border px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold">Essai (jours)</label>
                <input
                  type="number"
                  value={editingPlan.trialDays}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      trialDays: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-lg border px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold">Quota IA (-1 = ∞)</label>
                <input
                  type="number"
                  value={editingPlan.aiQuotaLimit}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      aiQuotaLimit: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-lg border px-3 py-2 font-mono"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={editingPlan.active}
                onChange={(e) =>
                  setEditingPlan({ ...editingPlan, active: e.target.checked })
                }
              />
              Afficher ce plan sur la page publique
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingPlan(null)}
                className="rounded-lg border px-4 py-2 font-semibold"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#0e1a2d] px-4 py-2 font-bold text-[#d4ae5c]"
              >
                Enregistrer le plan
              </button>
            </div>
          </form>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-[#0e1a2d] px-4 py-3 text-xs font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-[#d4ae5c]" />
          {toast}
        </div>
      )}
    </div>
  );
}
