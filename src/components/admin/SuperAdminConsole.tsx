"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Building2,
  CheckCircle2,
  CreditCard,
  History,
  KeyRound,
  Languages,
  LayoutDashboard,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Scale,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import type {
  AuditLogEntry,
  PlatformConfig,
  PublicSaasUser,
  SaasMetrics,
  SaasPlanTier,
  SaasRole,
  SaasUserStatus,
} from "@/lib/saas-db";
import { Lang } from "@/lib/i18n";
import { formatMAD } from "@/lib/moroccan-money";

interface AdminPayload {
  currentUser: PublicSaasUser;
  users: PublicSaasUser[];
  metrics: SaasMetrics;
  platformConfig: PlatformConfig;
  auditLogs: AuditLogEntry[];
}

type AdminTab = "overview" | "users" | "plans" | "config" | "audit";

function tr(lang: Lang, fr: string, ar: string): string {
  return lang === "ar" ? ar : fr;
}

export function SuperAdminConsole() {
  const router = useRouter();
  const [lang, setLang] = useState<Lang>("fr");
  const [tab, setTab] = useState<AdminTab>("overview");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<AdminPayload | null>(null);
  const [mahakimLive, setMahakimLive] = useState<{ reachable: boolean; latencyMs: number; message: string } | null>(null);

  // Login gate state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Users management state
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [resetTarget, setResetTarget] = useState<PublicSaasUser | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState("");

  const [createForm, setCreateForm] = useState({
    fullName: "",
    email: "",
    password: "",
    role: "cabinet_owner" as SaasRole,
    cabinetName: "",
    barreau: "Barreau de Casablanca",
    city: "Casablanca",
    phone: "",
    planTier: "avance" as SaasPlanTier,
    status: "active" as SaasUserStatus,
    barCardVerified: true,
  });

  // Config draft & admin password change
  const [configDraft, setConfigDraft] = useState<PlatformConfig | null>(null);
  const [ownPwd, setOwnPwd] = useState({ currentPassword: "", newPassword: "" });

  const [toast, setToast] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title =
      lang === "ar"
        ? "مساطير — لوحة تحكم المشرف العام (Super Admin)"
        : "Massattir — Console Super Admin SaaS";
  }, [lang]);

  const loadAdmin = useCallback(async () => {
    setLoading(true);
    setErrorBanner(null);
    try {
      const [adminRes, healthRes] = await Promise.all([
        fetch("/api/admin", { cache: "no-store" }),
        fetch("/api/mahakim/health", { cache: "no-store" }),
      ]);
      if (healthRes.ok) {
        setMahakimLive(
          (await healthRes.json()) as {
            reachable: boolean;
            latencyMs: number;
            message: string;
          }
        );
      }
      if (adminRes.ok) {
        const payload = (await adminRes.json()) as AdminPayload;
        setData(payload);
        setConfigDraft(payload.platformConfig);
      } else {
        setData(null);
      }
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAdmin();
  }, [loadAdmin]);

  async function handleAdminLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const json = (await res.json()) as { user?: PublicSaasUser; error?: string };
      if (!res.ok || !json.user) {
        setLoginError(json.error || tr(lang, "Connexion échouée.", "فشل تسجيل الدخول."));
        return;
      }
      if (json.user.role !== "super_admin") {
        setLoginError(
          tr(
            lang,
            "Ce compte n'a pas les privilèges Super Admin. Connectez-vous via /connexion.",
            "هذا الحساب لا يملك صلاحيات المشرف العام."
          )
        );
        return;
      }
      setLoginPassword("");
      await loadAdmin();
    } catch {
      setLoginError(tr(lang, "Erreur réseau.", "خطأ في الاتصال."));
    } finally {
      setLoggingIn(false);
    }
  }

  async function runAdminAction(
    action: string,
    payload?: Record<string, unknown>,
    successMsg?: string
  ): Promise<boolean> {
    setErrorBanner(null);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, payload }),
      });
      const json = (await res.json()) as Partial<AdminPayload> & { error?: string };
      if (!res.ok) {
        setErrorBanner(json.error || "Erreur opération admin");
        return false;
      }
      if (json.users && json.metrics && json.platformConfig) {
        setData(json as AdminPayload);
        setConfigDraft(json.platformConfig);
      }
      if (successMsg) showToast(successMsg);
      return true;
    } catch {
      setErrorBanner(tr(lang, "Erreur réseau.", "خطأ في الاتصال."));
      return false;
    }
  }

  async function handleImpersonate(user: PublicSaasUser) {
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "impersonateUser", payload: { id: user.id } }),
    });
    if (res.ok) {
      router.push("/");
    } else {
      const json = (await res.json()) as { error?: string };
      setErrorBanner(json.error || "Impossible d'ouvrir la session utilisateur.");
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setData(null);
    setLoginPassword("");
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0f172a] text-white">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1e293b] ring-2 ring-[#c9a24b]/60">
            <Shield className="h-6 w-6 text-[#d4ae5c]" />
          </div>
          <p className="text-xs font-semibold text-white/70">
            {tr(lang, "Vérification de la session Super Admin…", "جاري التحقق من صلاحيات المشرف العام...")}
          </p>
        </div>
      </div>
    );
  }

  // =========================================================================
  // AUTH GATE (Rendered when unauthenticated or non-super_admin)
  // =========================================================================
  if (!data) {
    return (
      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
        <div className="ruled-paper-dark flex flex-col justify-between p-10 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1e293b] ring-1 ring-[#c9a24b]/60">
                <Shield className="h-6 w-6 text-[#d4ae5c]" />
              </div>
              <div>
                <div className="text-lg font-bold">
                  مساطير <span className="text-[#d4ae5c]">Super Admin</span>
                </div>
                <div className="text-[11px] text-white/60">
                  {tr(lang, "Centre de contrôle SaaS & Multi-Cabinets", "مركز التحكم الشامل للمنصة")}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLang((l) => (l === "fr" ? "ar" : "fr"))}
              className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/10"
            >
              {lang === "fr" ? "العربية" : "Français"}
            </button>
          </div>

          <div className="my-12 max-w-md space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#c9a24b]/20 px-3 py-1 text-xs font-bold text-[#d4ae5c]">
              <ShieldCheck className="h-3.5 w-3.5" />
              {tr(lang, "Accès Propriétaire SaaS", "صلاحيات مالك المنصة")}
            </span>
            <h1 className="font-editorial text-4xl font-semibold leading-tight">
              {tr(
                lang,
                "Contrôle total de votre SaaS juridique.",
                "تحكم كامل في منصة مساطير للمحاماة."
              )}
            </h1>
            <ul className="space-y-3 text-sm text-white/85">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#d4ae5c]" />
                {tr(lang, "Créer, modifier, suspendre ou supprimer tout utilisateur / cabinet", "إضافة، تعديل، تعليق أو حذف أي مستخدم أو مكتب محاماة")}
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#d4ae5c]" />
                {tr(lang, "Gérer les formules (Essentiel / Avancé / Complet), tarifs & quotas IA", "تدبير الباقات، الأسعار وحصص الذكاء الاصطناعي")}
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#d4ae5c]" />
                {tr(lang, "Valider les cartes professionnelles, mode maintenance & impersonation", "التحقق من البطاقات المهنية، وضع الصيانة والدخول المباشر للمكاتب")}
              </li>
            </ul>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/70 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            {tr(lang, "Retour à l'espace avocat", "العودة إلى فضاء المحامي")}
          </Link>
        </div>

        <div className="flex items-center justify-center bg-white p-8">
          <form onSubmit={handleAdminLogin} className="w-full max-w-md space-y-5">
            <div>
              <h2 className="font-editorial text-3xl font-semibold text-[#141c2b]">
                {tr(lang, "Connexion Super Admin", "دخول المشرف العام")}
              </h2>
              <p className="mt-1 text-xs text-[#5b6577]">
                {tr(
                  lang,
                  "Authentifiez-vous avec vos identifiants Super Admin pour gérer utilisateurs et abonnements.",
                  "أدخل بيانات المشرف العام للوصول إلى إدارة المستخدمين والمنصة."
                )}
              </p>
            </div>

            {loginError && (
              <div className="flex items-start gap-2 rounded-xl border border-[#9f2a2a]/25 bg-[#9f2a2a]/8 p-3 text-xs font-semibold text-[#9f2a2a]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#141c2b]">E-mail</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-[#8a93a3]" />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="admin@..."
                    className="w-full rounded-xl border border-[#141c2b]/15 py-2.5 pe-3 ps-9 text-sm focus:border-[#c9a24b] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#141c2b]">
                  {tr(lang, "Mot de passe", "كلمة المرور")}
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-[#8a93a3]" />
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full rounded-xl border border-[#141c2b]/15 py-2.5 pe-3 ps-9 text-sm focus:border-[#c9a24b] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-xl bg-[#141c2b] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#1f2a3d] disabled:opacity-60"
            >
              {loggingIn
                ? tr(lang, "Connexion…", "جاري الدخول...")
                : tr(lang, "Ouvrir la Console Super Admin", "فتح لوحة تحكم المشرف العام")}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // =========================================================================
  // AUTHENTICATED SUPER ADMIN CONTROL CENTER
  // =========================================================================
  const filteredUsers = data.users.filter((u) => {
    if (roleFilter !== "all" && u.role !== roleFilter) return false;
    if (statusFilter !== "all" && u.status !== statusFilter) return false;
    if (userSearch.trim()) {
      const q = userSearch.toLowerCase();
      return `${u.fullName} ${u.email} ${u.cabinetName} ${u.barreau} ${u.city}`
        .toLowerCase()
        .includes(q);
    }
    return true;
  });

  return (
    <div className="min-h-screen ruled-paper text-[#141c2b]">
      {/* Executive Dark Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0f172a] text-white shadow-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1e293b] ring-1 ring-[#c9a24b]/60">
              <Shield className="h-5 w-5 text-[#d4ae5c]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold">
                  مساطير <span className="text-[#d4ae5c]">Super Admin</span>
                </span>
                {data.platformConfig.maintenanceMode && (
                  <span className="rounded-full bg-[#9f2a2a] px-2 py-0.5 text-[10px] font-bold text-white">
                    MAINTENANCE ON
                  </span>
                )}
              </div>
              <div className="text-[11px] text-white/60">
                {data.currentUser.email} · {tr(lang, "Contrôle total du SaaS", "التحكم الكامل في المنصة")}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {mahakimLive && (
              <span
                className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold sm:inline-flex ${
                  mahakimLive.reachable
                    ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                    : "border-amber-400/40 bg-amber-500/15 text-amber-200"
                }`}
              >
                {mahakimLive.reachable ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
                {mahakimLive.reachable
                  ? `Mahakim.ma Live (${mahakimLive.latencyMs}ms)`
                  : "Mahakim Offline"}
              </span>
            )}

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15"
            >
              <Scale className="h-3.5 w-3.5 text-[#d4ae5c]" />
              {tr(lang, "Espace Avocat", "فضاء المحامي")}
            </Link>

            <button
              type="button"
              onClick={() => setLang((l) => (l === "fr" ? "ar" : "fr"))}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-white/10"
            >
              <Languages className="h-3.5 w-3.5 text-[#d4ae5c]" />
              {lang === "fr" ? "العربية" : "FR"}
            </button>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1 rounded-lg bg-[#9f2a2a] px-3 py-1.5 text-xs font-bold text-white hover:opacity-90"
            >
              <LogOut className="h-3.5 w-3.5" />
              {tr(lang, "Déconnexion", "خروج")}
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-7xl flex-wrap gap-1 px-4 sm:px-6">
          {(
            [
              { k: "overview", icon: LayoutDashboard, l: tr(lang, "Vue d'ensemble", "نظرة عامة") },
              { k: "users", icon: Users, l: `${tr(lang, "Utilisateurs & Cabinets", "المستخدمون والمكاتب")} (${data.users.length})` },
              { k: "plans", icon: CreditCard, l: tr(lang, "Abonnements & Tarifs", "الاشتراكات والأسعار") },
              { k: "config", icon: Sliders, l: tr(lang, "Contrôle SaaS", "إعدادات المنصة") },
              { k: "audit", icon: History, l: `${tr(lang, "Journal d'audit", "سجل العمليات")} (${data.auditLogs.length})` },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.k;
            return (
              <button
                key={item.k}
                type="button"
                onClick={() => setTab(item.k)}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-bold transition ${
                  active
                    ? "border-[#d4ae5c] text-[#d4ae5c]"
                    : "border-transparent text-white/65 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.l}
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
        {errorBanner && (
          <div className="flex items-center justify-between rounded-xl border border-[#9f2a2a]/30 bg-[#9f2a2a]/10 px-4 py-3 text-xs font-bold text-[#9f2a2a]">
            <span>{errorBanner}</span>
            <button type="button" onClick={() => setErrorBanner(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* =================================================================
         * TAB 1: OVERVIEW
         * =============================================================== */}
        {tab === "overview" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
                  {tr(lang, "Tableau de bord Super Admin", "لوحة تحكم المشرف العام")}
                </h1>
                <p className="text-xs text-[#5b6577]">
                  {tr(
                    lang,
                    "Vue globale des abonnés, revenus SaaS, vérifications barreau et passerelle Mahakim.ma.",
                    "نظرة شاملة على المشتركين، المداخيل، البطاقات المهنية وبوابة محاكم.ما."
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTab("users");
                  setShowCreateModal(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#141c2b] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#1f2a3d]"
              >
                <UserPlus className="h-4 w-4 text-[#d4ae5c]" />
                {tr(lang, "+ Ajouter un utilisateur", "+ إضافة مستخدم جديد")}
              </button>
            </div>

            {/* KPI Grid */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-[#141c2b]/12 bg-white p-5 shadow-2xs">
                <div className="text-xs font-semibold text-[#5b6577]">
                  {tr(lang, "Revenu mensuel (MRR HT)", "الدخل الشهري المتوقع")}
                </div>
                <div className="mt-2 font-mono text-2xl font-bold text-[#1f5e4e]">
                  {formatMAD(data.metrics.estimatedMrrMad)}
                </div>
                <div className="mt-1 text-[11px] text-[#5b6577]">
                  ARR: {formatMAD(data.metrics.estimatedArrMad)}
                </div>
              </div>

              <div className="rounded-2xl border border-[#141c2b]/12 bg-white p-5 shadow-2xs">
                <div className="text-xs font-semibold text-[#5b6577]">
                  {tr(lang, "Comptes totaux", "إجمالي الحسابات")}
                </div>
                <div className="mt-2 text-3xl font-bold text-[#141c2b]">
                  {data.metrics.totalUsers}
                </div>
                <div className="mt-1 text-[11px] text-[#5b6577]">
                  {data.metrics.activeSubscribers} {tr(lang, "actifs", "نشط")} ·{" "}
                  {data.metrics.trialUsers} {tr(lang, "essai", "تجريبي")}
                </div>
              </div>

              <div className="rounded-2xl border border-[#141c2b]/12 bg-white p-5 shadow-2xs">
                <div className="text-xs font-semibold text-[#5b6577]">
                  {tr(lang, "Cartes Pro à vérifier", "بطاقات مهنية للمراجعة")}
                </div>
                <div className="mt-2 text-3xl font-bold text-[#9a7a2e]">
                  {data.metrics.pendingBarVerification}
                </div>
                <div className="mt-1 text-[11px] text-[#5b6577]">
                  {data.metrics.suspendedUsers} {tr(lang, "suspendu(s)", "معلق")}
                </div>
              </div>

              <div className="rounded-2xl border border-[#141c2b]/12 bg-white p-5 shadow-2xs">
                <div className="text-xs font-semibold text-[#5b6577]">
                  {tr(lang, "Passerelle Mahakim.ma", "بوابة محاكم.ما")}
                </div>
                <div className="mt-2 flex items-center gap-2 text-lg font-bold text-[#1f5e4e]">
                  <Activity className="h-5 w-5" />
                  {mahakimLive?.reachable
                    ? tr(lang, "En ligne", "متصل مباشر")
                    : tr(lang, "Fallback", "وضع احتياطي")}
                </div>
                <div className="mt-1 text-[11px] text-[#5b6577]">
                  Auto-sync: {data.platformConfig.mahakimSyncSchedule}
                </div>
              </div>
            </div>

            {/* Recent Audit Trail */}
            <div className="rounded-2xl border border-[#141c2b]/12 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#141c2b]">
                  {tr(lang, "Dernières actions d'administration", "آخر عمليات الإدارة")}
                </h2>
                <button
                  type="button"
                  onClick={() => setTab("audit")}
                  className="text-xs font-bold text-[#9a7a2e] hover:underline"
                >
                  {tr(lang, "Voir tout →", "عرض الكل ←")}
                </button>
              </div>
              <div className="mt-3 space-y-2">
                {data.auditLogs.slice(0, 6).map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f8f9fb] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="me-2 rounded bg-[#141c2b] px-2 py-0.5 font-mono text-[10px] font-bold text-[#d4ae5c]">
                        {log.action}
                      </span>
                      <span className="font-bold text-[#141c2b]">{log.target}</span>{" "}
                      <span className="text-[#5b6577]">— {log.details}</span>
                    </div>
                    <span className="font-mono text-[10px] text-[#8a93a3]">
                      {log.timestamp.replace("T", " ").slice(0, 16)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* =================================================================
         * TAB 2: USERS & CABINETS CRUD
         * =============================================================== */}
        {tab === "users" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
                  {tr(lang, "Gestion complète des utilisateurs", "الإدارة الشاملة للمستخدمين والمكاتب")}
                </h1>
                <p className="text-xs text-[#5b6577]">
                  {tr(
                    lang,
                    "Ajouter, modifier, vérifier, suspendre, réinitialiser le mot de passe, imiter ou supprimer tout utilisateur.",
                    "إضافة، تعديل، توثيق، تعليق، إعادة تعيين كلمة المرور، الدخول كمستخدم أو الحذف النهائي."
                  )}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void loadAdmin()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#141c2b]/15 bg-white px-3 py-2 text-xs font-semibold"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {tr(lang, "Actualiser", "تحديث")}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#141c2b] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#1f2a3d]"
                >
                  <Plus className="h-4 w-4 text-[#d4ae5c]" />
                  {tr(lang, "Ajouter un utilisateur", "إضافة مستخدم")}
                </button>
              </div>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#141c2b]/10 bg-white p-3.5">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-[#8a93a3]" />
                <input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder={tr(lang, "Rechercher nom, e-mail, cabinet, barreau…", "ابحث بالاسم، البريد، المكتب، الهيئة...")}
                  className="w-full rounded-lg border border-[#141c2b]/15 py-2 pe-3 ps-9 text-xs"
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs font-semibold"
              >
                <option value="all">{tr(lang, "Tous les rôles", "كل الأدوار")}</option>
                <option value="super_admin">Super Admin</option>
                <option value="cabinet_owner">Cabinet Owner</option>
                <option value="avocat">Avocat</option>
                <option value="collaborateur">Collaborateur</option>
                <option value="stagiaire">Stagiaire</option>
                <option value="secretaire">Secrétaire</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs font-semibold"
              >
                <option value="all">{tr(lang, "Tous statuts", "كل الحالات")}</option>
                <option value="active">{tr(lang, "Actif", "نشط")}</option>
                <option value="trial">{tr(lang, "Essai", "تجريبي")}</option>
                <option value="suspended">{tr(lang, "Suspendu", "معلق")}</option>
                <option value="expired">{tr(lang, "Expiré", "منتهي")}</option>
              </select>
            </div>

            {/* Users Table */}
            <div className="overflow-hidden rounded-2xl border border-[#141c2b]/12 bg-white shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs">
                  <thead className="border-b border-[#141c2b]/10 bg-[#f5f7fa] text-[11px] font-bold text-[#5b6577]">
                    <tr>
                      <th className="px-4 py-3 text-start">{tr(lang, "Utilisateur & Cabinet", "المستخدم والمكتب")}</th>
                      <th className="px-4 py-3 text-start">{tr(lang, "Rôle", "الدور")}</th>
                      <th className="px-4 py-3 text-start">{tr(lang, "Forfait", "الباقة")}</th>
                      <th className="px-4 py-3 text-start">{tr(lang, "Statut", "الحالة")}</th>
                      <th className="px-4 py-3 text-start">{tr(lang, "Carte Pro", "البطاقة المهنية")}</th>
                      <th className="px-4 py-3 text-end">{tr(lang, "Actions Contrôle", "إجراءات التحكم")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#141c2b]/8">
                    {filteredUsers.map((u) => {
                      const isSelf = u.id === data.currentUser.id;
                      return (
                        <tr key={u.id} className="hover:bg-[#f8f9fb]">
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[#141c2b]">{u.fullName}</span>
                              {u.role === "super_admin" && (
                                <span className="rounded bg-[#141c2b] px-1.5 py-0.5 text-[10px] font-bold text-[#d4ae5c]">
                                  ADMIN
                                </span>
                              )}
                            </div>
                            <div className="font-mono text-[11px] text-[#5b6577]">{u.email}</div>
                            <div className="mt-0.5 flex items-center gap-1 text-[11px] text-[#8a93a3]">
                              <Building2 className="h-3 w-3" />
                              {u.cabinetName} · {u.barreau}
                            </div>
                          </td>

                          <td className="px-4 py-3.5">
                            <select
                              disabled={isSelf}
                              value={u.role}
                              onChange={(e) =>
                                void runAdminAction(
                                  "updateUser",
                                  { id: u.id, role: e.target.value },
                                  tr(lang, "Rôle mis à jour.", "تم تحديث الدور.")
                                )
                              }
                              className="rounded-lg border border-[#141c2b]/15 bg-white px-2 py-1 text-xs font-semibold disabled:opacity-60"
                            >
                              <option value="super_admin">super_admin</option>
                              <option value="cabinet_owner">cabinet_owner</option>
                              <option value="avocat">avocat</option>
                              <option value="collaborateur">collaborateur</option>
                              <option value="stagiaire">stagiaire</option>
                              <option value="secretaire">secretaire</option>
                            </select>
                          </td>

                          <td className="px-4 py-3.5">
                            <select
                              value={u.planTier}
                              onChange={(e) =>
                                void runAdminAction(
                                  "updateUser",
                                  { id: u.id, planTier: e.target.value },
                                  tr(lang, "Forfait mis à jour.", "تم تحديث الباقة.")
                                )
                              }
                              className="rounded-lg border border-[#141c2b]/15 bg-white px-2 py-1 text-xs font-semibold"
                            >
                              <option value="essentiel">Essentiel</option>
                              <option value="avance">Avancé</option>
                              <option value="complet">Complet</option>
                            </select>
                            <div className="mt-1 font-mono text-[10px] text-[#8a93a3]">
                              IA: {u.aiQuotaUsed}/{u.aiQuotaLimit}
                            </div>
                          </td>

                          <td className="px-4 py-3.5">
                            <select
                              disabled={isSelf}
                              value={u.status}
                              onChange={(e) =>
                                void runAdminAction(
                                  "updateUser",
                                  { id: u.id, status: e.target.value },
                                  tr(lang, "Statut mis à jour.", "تم تحديث الحالة.")
                                )
                              }
                              className={`rounded-lg border px-2 py-1 text-xs font-bold disabled:opacity-60 ${
                                u.status === "active"
                                  ? "border-[#1f5e4e]/30 bg-[#1f5e4e]/10 text-[#1f5e4e]"
                                  : u.status === "suspended"
                                  ? "border-[#9f2a2a]/30 bg-[#9f2a2a]/10 text-[#9f2a2a]"
                                  : "border-[#c9a24b]/40 bg-[#c9a24b]/15 text-[#8a6a1f]"
                              }`}
                            >
                              <option value="active">{tr(lang, "Actif", "نشط")}</option>
                              <option value="trial">{tr(lang, "Essai", "تجريبي")}</option>
                              <option value="suspended">{tr(lang, "Suspendu", "معلق")}</option>
                              <option value="expired">{tr(lang, "Expiré", "منتهي")}</option>
                            </select>
                          </td>

                          <td className="px-4 py-3.5">
                            <button
                              type="button"
                              onClick={() =>
                                void runAdminAction(
                                  "updateUser",
                                  { id: u.id, barCardVerified: !u.barCardVerified },
                                  tr(lang, "Vérification barreau modifiée.", "تم تحديث حالة البطاقة.")
                                )
                              }
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                                u.barCardVerified
                                  ? "bg-[#1f5e4e]/12 text-[#1f5e4e]"
                                  : "bg-[#c9a24b]/20 text-[#8a6a1f]"
                              }`}
                            >
                              <BadgeCheck className="h-3.5 w-3.5" />
                              {u.barCardVerified
                                ? tr(lang, "Vérifiée", "موثقة")
                                : tr(lang, "À vérifier", "للمراجعة")}
                            </button>
                          </td>

                          <td className="whitespace-nowrap px-4 py-3.5 text-end">
                            <div className="inline-flex items-center gap-1.5">
                              {!isSelf && (
                                <button
                                  type="button"
                                  onClick={() => void handleImpersonate(u)}
                                  title={tr(lang, "Se connecter en tant que cet utilisateur", "الدخول كأنك هذا المستخدم")}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#141c2b]/15 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#141c2b] hover:bg-[#f5f7fa]"
                                >
                                  <LogIn className="h-3.5 w-3.5 text-[#1f5e4e]" />
                                  {tr(lang, "Ouvrir", "دخول")}
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => {
                                  setResetTarget(u);
                                  setNewPasswordInput("");
                                }}
                                title={tr(lang, "Réinitialiser mot de passe", "تغيير كلمة المرور")}
                                className="rounded-lg border border-[#141c2b]/15 bg-white p-1.5 text-[#141c2b] hover:bg-[#f5f7fa]"
                              >
                                <KeyRound className="h-3.5 w-3.5 text-[#9a7a2e]" />
                              </button>

                              {!isSelf && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (
                                      window.confirm(
                                        tr(
                                          lang,
                                          `Supprimer définitivement le compte ${u.email} ?`,
                                          `هل تريد حذف الحساب ${u.email} نهائياً؟`
                                        )
                                      )
                                    ) {
                                      void runAdminAction(
                                        "deleteUser",
                                        { id: u.id },
                                        tr(lang, "Utilisateur supprimé.", "تم حذف المستخدم.")
                                      );
                                    }
                                  }}
                                  title={tr(lang, "Supprimer définitivement", "حذف المستخدم")}
                                  className="rounded-lg border border-[#9f2a2a]/25 bg-white p-1.5 text-[#9f2a2a] hover:bg-[#9f2a2a]/10"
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
          </div>
        )}

        {/* =================================================================
         * TAB 3: PLANS & PRICING CONTROL
         * =============================================================== */}
        {tab === "plans" && configDraft && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
                {tr(lang, "Tarifs SaaS & Abonnements", "الباقات والأسعار")}
              </h1>
              <button
                type="button"
                onClick={() =>
                  void runAdminAction(
                    "updatePlatformConfig",
                    { platformConfig: configDraft },
                    tr(lang, "Tarifs mis à jour.", "تم تحديث الأسعار.")
                  )
                }
                className="rounded-xl bg-[#141c2b] px-4 py-2 text-xs font-bold text-white"
              >
                {tr(lang, "Enregistrer les tarifs", "حفظ الأسعار")}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {(["essentiel", "avance", "complet"] as const).map((tier) => {
                const count = data.users.filter(
                  (u) => u.role !== "super_admin" && u.planTier === tier
                ).length;
                return (
                  <div key={tier} className="rounded-2xl border border-[#141c2b]/12 bg-white p-5 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <span className="font-editorial text-lg font-bold capitalize text-[#141c2b]">
                        {tier}
                      </span>
                      <span className="rounded-full bg-[#141c2b]/8 px-2.5 py-0.5 text-xs font-bold text-[#141c2b]">
                        {count} {tr(lang, "cabinet(s)", "مكتب")}
                      </span>
                    </div>
                    <div className="mt-4 space-y-3 text-xs">
                      <div>
                        <label className="mb-1 block font-semibold text-[#5b6577]">
                          {tr(lang, "Prix Mensuel HT (DH)", "السعر الشهري (درهم)")}
                        </label>
                        <input
                          type="number"
                          value={configDraft.pricing[tier].monthlyHt}
                          onChange={(e) =>
                            setConfigDraft({
                              ...configDraft,
                              pricing: {
                                ...configDraft.pricing,
                                [tier]: {
                                  ...configDraft.pricing[tier],
                                  monthlyHt: Number(e.target.value),
                                },
                              },
                            })
                          }
                          className="w-full rounded-lg border border-[#141c2b]/15 px-3 py-2 font-mono font-bold"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-semibold text-[#5b6577]">
                          {tr(lang, "Prix Annuel HT (DH)", "السعر السنوي (درهم)")}
                        </label>
                        <input
                          type="number"
                          value={configDraft.pricing[tier].annualHt}
                          onChange={(e) =>
                            setConfigDraft({
                              ...configDraft,
                              pricing: {
                                ...configDraft.pricing,
                                [tier]: {
                                  ...configDraft.pricing[tier],
                                  annualHt: Number(e.target.value),
                                },
                              },
                            })
                          }
                          className="w-full rounded-lg border border-[#141c2b]/15 px-3 py-2 font-mono font-bold"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* =================================================================
         * TAB 4: PLATFORM CONFIG & SAAS CONTROLS
         * =============================================================== */}
        {tab === "config" && configDraft && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
                {tr(lang, "Contrôle global de la plateforme SaaS", "التحكم العام في المنصة")}
              </h1>
              <button
                type="button"
                onClick={() =>
                  void runAdminAction(
                    "updatePlatformConfig",
                    { platformConfig: configDraft },
                    tr(lang, "Configuration SaaS enregistrée.", "تم حفظ إعدادات المنصة.")
                  )
                }
                className="rounded-xl bg-[#141c2b] px-4 py-2 text-xs font-bold text-white"
              >
                <Settings className="me-1 inline h-3.5 w-3.5 text-[#d4ae5c]" />
                {tr(lang, "Enregistrer", "حفظ الإعدادات")}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* Feature Flags & Maintenance */}
              <div className="space-y-4 rounded-2xl border border-[#141c2b]/12 bg-white p-5">
                <h2 className="text-sm font-bold text-[#141c2b]">
                  {tr(lang, "Accès & Maintenance", "الوصول ووضع الصيانة")}
                </h2>

                <label className="flex items-center justify-between rounded-xl border border-[#9f2a2a]/20 bg-[#9f2a2a]/6 p-3.5 text-xs">
                  <div>
                    <div className="font-bold text-[#9f2a2a]">
                      <AlertTriangle className="me-1 inline h-3.5 w-3.5" />
                      {tr(lang, "Mode Maintenance", "وضع الصيانة")}
                    </div>
                    <div className="text-[11px] text-[#5b6577]">
                      {tr(lang, "Bloque l'espace avocat pour tous sauf le Super Admin.", "يغلق المنصة للجميع باستثناء المشرف العام.")}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={configDraft.maintenanceMode}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, maintenanceMode: e.target.checked })
                    }
                    className="h-5 w-5 accent-[#9f2a2a]"
                  />
                </label>

                <label className="flex items-center justify-between rounded-xl border border-[#141c2b]/10 bg-[#f8f9fb] p-3.5 text-xs">
                  <div>
                    <div className="font-bold text-[#141c2b]">
                      {tr(lang, "Autoriser les inscriptions publiques", "السماح بالتسجيل الذاتي")}
                    </div>
                    <div className="text-[11px] text-[#5b6577]">
                      {tr(lang, "Active/désactive la création de comptes depuis /connexion.", "تفعيل أو إيقاف التسجيل الجديد.")}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={configDraft.allowSelfSignup}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, allowSelfSignup: e.target.checked })
                    }
                    className="h-5 w-5 accent-[#141c2b]"
                  />
                </label>

                <label className="flex items-center justify-between rounded-xl border border-[#141c2b]/10 bg-[#f8f9fb] p-3.5 text-xs">
                  <div>
                    <div className="font-bold text-[#141c2b]">
                      {tr(lang, "Synchronisation automatique Mahakim.ma", "المزامنة التلقائية مع محاكم.ما")}
                    </div>
                    <div className="text-[11px] text-[#5b6577]">
                      {configDraft.mahakimSyncSchedule}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={configDraft.mahakimAutoSyncEnabled}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        mahakimAutoSyncEnabled: e.target.checked,
                      })
                    }
                    className="h-5 w-5 accent-[#1f5e4e]"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="mb-1 block font-semibold text-[#5b6577]">
                      {tr(lang, "Durée essai gratuit (jours)", "مدة التجربة المجانية (أيام)")}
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
                      className="w-full rounded-lg border border-[#141c2b]/15 px-3 py-2 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-[#5b6577]">
                      {tr(lang, "Horaires synchro Mahakim", "أوقات المزامنة")}
                    </label>
                    <input
                      value={configDraft.mahakimSyncSchedule}
                      onChange={(e) =>
                        setConfigDraft({
                          ...configDraft,
                          mahakimSyncSchedule: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-[#141c2b]/15 px-3 py-2 font-mono text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Global Announcement + Admin Password */}
              <div className="space-y-4">
                <div className="space-y-3 rounded-2xl border border-[#141c2b]/12 bg-white p-5 text-xs">
                  <h2 className="text-sm font-bold text-[#141c2b]">
                    {tr(lang, "Bannière d'annonce globale (tous les cabinets)", "إعلان عام لجميع المكاتب")}
                  </h2>
                  <input
                    value={configDraft.globalAnnouncementFr}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, globalAnnouncementFr: e.target.value })
                    }
                    placeholder="Annonce en français (laisser vide pour masquer)"
                    className="w-full rounded-lg border border-[#141c2b]/15 px-3 py-2"
                  />
                  <input
                    dir="rtl"
                    value={configDraft.globalAnnouncementAr}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, globalAnnouncementAr: e.target.value })
                    }
                    placeholder="نص الإعلان بالعربية (اتركه فارغاً للإخفاء)"
                    className="w-full rounded-lg border border-[#141c2b]/15 px-3 py-2"
                  />
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const ok = await runAdminAction(
                      "changeOwnPassword",
                      ownPwd,
                      tr(lang, "Mot de passe Super Admin modifié.", "تم تغيير كلمة مرور المشرف العام.")
                    );
                    if (ok) setOwnPwd({ currentPassword: "", newPassword: "" });
                  }}
                  className="space-y-3 rounded-2xl border border-[#141c2b]/12 bg-white p-5 text-xs"
                >
                  <h2 className="text-sm font-bold text-[#141c2b]">
                    {tr(lang, "Changer mon mot de passe Super Admin", "تغيير كلمة مرور المشرف العام")}
                  </h2>
                  <input
                    type="password"
                    required
                    placeholder={tr(lang, "Mot de passe actuel", "كلمة المرور الحالية")}
                    value={ownPwd.currentPassword}
                    onChange={(e) => setOwnPwd({ ...ownPwd, currentPassword: e.target.value })}
                    className="w-full rounded-lg border border-[#141c2b]/15 px-3 py-2"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder={tr(lang, "Nouveau mot de passe (min 8 car.)", "كلمة المرور الجديدة (8 أحرف على الأقل)")}
                    value={ownPwd.newPassword}
                    onChange={(e) => setOwnPwd({ ...ownPwd, newPassword: e.target.value })}
                    className="w-full rounded-lg border border-[#141c2b]/15 px-3 py-2"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-[#141c2b] px-4 py-2 font-bold text-white"
                  >
                    {tr(lang, "Mettre à jour le mot de passe", "تحديث كلمة المرور")}
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* =================================================================
         * TAB 5: AUDIT LOGS
         * =============================================================== */}
        {tab === "audit" && (
          <div className="rounded-2xl border border-[#141c2b]/12 bg-white p-5 shadow-2xs">
            <h1 className="font-editorial text-xl font-semibold text-[#141c2b]">
              {tr(lang, "Journal d'audit sécurité & SaaS", "سجل عمليات الأمان والإدارة")}
            </h1>
            <div className="mt-4 space-y-2">
              {data.auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f8f9fb] px-4 py-2.5 text-xs"
                >
                  <div>
                    <span className="me-2 rounded bg-[#141c2b] px-2 py-0.5 font-mono text-[10px] font-bold text-[#d4ae5c]">
                      {log.action}
                    </span>
                    <span className="font-semibold text-[#141c2b]">{log.actorEmail}</span>{" "}
                    <span className="text-[#5b6577]">→ {log.target}</span>{" "}
                    <span className="text-[#3a4456]">({log.details})</span>
                  </div>
                  <span className="font-mono text-[10px] text-[#8a93a3]">
                    {log.timestamp.replace("T", " ").slice(0, 19)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* ===================================================================
       * MODAL: CREATE USER
       * ================================================================= */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/60 p-4 backdrop-blur-xs"
          onClick={() => setShowCreateModal(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await runAdminAction(
                "createUser",
                createForm,
                tr(lang, `Utilisateur ${createForm.email} créé !`, `تم إنشاء المستخدم ${createForm.email}!`)
              );
              if (ok) {
                setShowCreateModal(false);
                setCreateForm({
                  fullName: "",
                  email: "",
                  password: "",
                  role: "cabinet_owner",
                  cabinetName: "",
                  barreau: "Barreau de Casablanca",
                  city: "Casablanca",
                  phone: "",
                  planTier: "avance",
                  status: "active",
                  barCardVerified: true,
                });
              }
            }}
            className="w-full max-w-xl space-y-4 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-editorial text-xl font-bold text-[#141c2b]">
                {tr(lang, "Ajouter un utilisateur / cabinet", "إضافة مستخدم أو مكتب جديد")}
              </h3>
              <button type="button" onClick={() => setShowCreateModal(false)}>
                <X className="h-5 w-5 text-[#5b6577]" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <input
                required
                placeholder={tr(lang, "Nom complet * (ex: Me Nadia Alaoui)", "الاسم الكامل *")}
                value={createForm.fullName}
                onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })}
                className="rounded-lg border border-[#141c2b]/15 px-3 py-2"
              />
              <input
                required
                type="email"
                placeholder="E-mail *"
                value={createForm.email}
                onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                className="rounded-lg border border-[#141c2b]/15 px-3 py-2"
              />
              <input
                required
                type="password"
                minLength={6}
                placeholder={tr(lang, "Mot de passe initial * (min 6 car.)", "كلمة المرور *")}
                value={createForm.password}
                onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                className="rounded-lg border border-[#141c2b]/15 px-3 py-2"
              />
              <input
                placeholder={tr(lang, "Nom du cabinet", "اسم المكتب")}
                value={createForm.cabinetName}
                onChange={(e) => setCreateForm({ ...createForm, cabinetName: e.target.value })}
                className="rounded-lg border border-[#141c2b]/15 px-3 py-2"
              />
              <input
                placeholder={tr(lang, "Barreau (ex: Barreau de Meknès)", "هيئة المحامين")}
                value={createForm.barreau}
                onChange={(e) => setCreateForm({ ...createForm, barreau: e.target.value })}
                className="rounded-lg border border-[#141c2b]/15 px-3 py-2"
              />
              <input
                placeholder={tr(lang, "Téléphone", "الهاتف")}
                value={createForm.phone}
                onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                className="rounded-lg border border-[#141c2b]/15 px-3 py-2"
              />
              <select
                value={createForm.role}
                onChange={(e) => setCreateForm({ ...createForm, role: e.target.value as SaasRole })}
                className="rounded-lg border border-[#141c2b]/15 px-3 py-2 font-semibold"
              >
                <option value="cabinet_owner">Cabinet Owner</option>
                <option value="avocat">Avocat</option>
                <option value="collaborateur">Collaborateur</option>
                <option value="stagiaire">Stagiaire</option>
                <option value="secretaire">Secrétaire</option>
                <option value="super_admin">Super Admin</option>
              </select>
              <select
                value={createForm.planTier}
                onChange={(e) =>
                  setCreateForm({ ...createForm, planTier: e.target.value as SaasPlanTier })
                }
                className="rounded-lg border border-[#141c2b]/15 px-3 py-2 font-semibold"
              >
                <option value="essentiel">Essentiel (250 DH)</option>
                <option value="avance">Avancé (400 DH)</option>
                <option value="complet">Complet (800 DH)</option>
              </select>
              <select
                value={createForm.status}
                onChange={(e) =>
                  setCreateForm({ ...createForm, status: e.target.value as SaasUserStatus })
                }
                className="rounded-lg border border-[#141c2b]/15 px-3 py-2 font-semibold"
              >
                <option value="active">{tr(lang, "Actif", "نشط")}</option>
                <option value="trial">{tr(lang, "Essai (14j)", "تجريبي (14 يوم)")}</option>
                <option value="suspended">{tr(lang, "Suspendu", "معلق")}</option>
              </select>
              <label className="flex items-center gap-2 font-semibold text-[#141c2b]">
                <input
                  type="checkbox"
                  checked={createForm.barCardVerified}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, barCardVerified: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#1f5e4e]"
                />
                {tr(lang, "Carte professionnelle vérifiée", "البطاقة المهنية موثقة")}
              </label>
            </div>

            <div className="flex justify-end gap-2 border-t pt-3">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg border px-4 py-2 text-xs font-semibold"
              >
                {tr(lang, "Annuler", "إلغاء")}
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#141c2b] px-4 py-2 text-xs font-bold text-white"
              >
                <UserCheck className="h-4 w-4 text-[#d4ae5c]" />
                {tr(lang, "Créer le compte", "إنشاء الحساب")}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ===================================================================
       * MODAL: RESET USER PASSWORD
       * ================================================================= */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/60 p-4 backdrop-blur-xs"
          onClick={() => setResetTarget(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await runAdminAction(
                "resetUserPassword",
                { id: resetTarget.id, newPassword: newPasswordInput },
                tr(lang, "Mot de passe réinitialisé.", "تم تغيير كلمة المرور.")
              );
              if (ok) setResetTarget(null);
            }}
            className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h3 className="font-editorial text-lg font-bold text-[#141c2b]">
              {tr(lang, "Réinitialiser mot de passe", "إعادة تعيين كلمة المرور")}
            </h3>
            <p className="text-xs text-[#5b6577]">{resetTarget.email}</p>
            <input
              type="password"
              required
              minLength={6}
              value={newPasswordInput}
              onChange={(e) => setNewPasswordInput(e.target.value)}
              placeholder={tr(lang, "Nouveau mot de passe (min 6 car.)", "كلمة المرور الجديدة")}
              className="w-full rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="rounded-lg border px-3 py-1.5 text-xs"
              >
                {tr(lang, "Annuler", "إلغاء")}
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#141c2b] px-4 py-1.5 text-xs font-bold text-white"
              >
                {tr(lang, "Enregistrer", "حفظ")}
              </button>
            </div>
          </form>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 end-5 z-50 flex items-center gap-2 rounded-xl border border-[#c9a24b]/40 bg-[#141c2b] px-4 py-3 text-xs font-semibold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-[#d4ae5c]" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
