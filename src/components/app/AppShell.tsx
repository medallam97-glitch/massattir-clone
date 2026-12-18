"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Command,
  CreditCard,
  FileCode2,
  FileText,
  FolderKanban,
  Gavel,
  Info,
  Languages,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Megaphone,
  Menu,
  MessageCircle,
  MessageSquareText,
  Moon,
  PenTool,
  Receipt,
  Scale,
  Search,
  Send,
  Settings,
  Shield,
  Sparkles,
  Sun,
  UserCheck,
  Users,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { FullCabinetData } from "@/lib/cabinet-db";
import type {
  AccessEvaluation,
  PlatformConfig,
  PublicSaasUser,
  SaasPlan,
  UserAsset,
} from "@/lib/saas-types";
import { Lang } from "@/lib/i18n";
import { CommandPalette } from "./CommandPalette";
import { DashboardView } from "./DashboardView";
import { ClientsModule } from "./ClientsModule";
import { DossiersModule } from "./DossiersModule";
import { MahakimLiveModule } from "./MahakimLiveModule";
import {
  AudiencesModule,
  ConsultationsModule,
  ProceduresModule,
  RedactionModule,
  RendezVousModule,
} from "./AgendaModules";
import {
  DocumentsModule,
  FacturationModule,
  ModelesModule,
  ProfessionnelsModule,
  RapportsModule,
} from "./FinanceDocsModules";
import {
  AbonnementModule,
  AssistantAiModule,
  BibliothequeModule,
  EquipeModule,
  InformationsModule,
  ParametresModule,
  SupportModule,
} from "./LegalAiModules";
import { NavKey, tr } from "./types";

export function AppShell({
  onSignedOut,
}: {
  onSignedOut?: () => void;
}) {
  const router = useRouter();
  const [lang, setLang] = useState<Lang>("fr");
  const [darkMode, setDarkMode] = useState(false);
  const [activeNav, setActiveNav] = useState<NavKey>("dashboard");
  const [focusId, setFocusId] = useState<string | null>(null);

  const [db, setDb] = useState<FullCabinetData | null>(null);
  const [userAssets, setUserAssets] = useState<UserAsset[]>([]);
  const [authUser, setAuthUser] = useState<PublicSaasUser | null>(null);
  const [authAccess, setAuthAccess] = useState<AccessEvaluation | null>(null);
  const [plans, setPlans] = useState<SaasPlan[]>([]);
  const [impersonatedBy, setImpersonatedBy] = useState<string | null>(null);
  const [platformConfig, setPlatformConfig] = useState<PlatformConfig | null>(null);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [mahakimLive, setMahakimLive] = useState<boolean | null>(null);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatDraft, setChatDraft] = useState("");
  const [globalQuery, setGlobalQuery] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }, []);

  // Sync HTML dir/lang dynamically
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title =
      lang === "ar"
        ? "AvocatPro — الذكاء القانوني وتدبير مكاتب المحاماة بالمغرب"
        : "AvocatPro — Moroccan Legal Intelligence & Management SaaS";
  }, [lang]);

  // Ctrl+K / Cmd+K Command Palette shortcut
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const loadSessionAndData = useCallback(async () => {
    try {
      const [cabRes, healthRes, meRes] = await Promise.all([
        fetch("/api/cabinet", { cache: "no-store" }),
        fetch("/api/mahakim/health"),
        fetch("/api/auth/me", { cache: "no-store" }),
      ]);
      if (cabRes.ok) {
        const cabJson = (await cabRes.json()) as FullCabinetData & {
          userAssets?: UserAsset[];
        };
        setDb(cabJson);
        if (Array.isArray(cabJson.userAssets)) {
          setUserAssets(cabJson.userAssets);
        }
      }
      if (healthRes.ok) {
        const h = (await healthRes.json()) as { reachable: boolean };
        setMahakimLive(Boolean(h.reachable));
      }
      if (meRes.ok) {
        const me = (await meRes.json()) as {
          authenticated?: boolean;
          user: PublicSaasUser | null;
          access?: AccessEvaluation | null;
          impersonatedBy: string | null;
          platformConfig: PlatformConfig | null;
          plans?: SaasPlan[];
        };
        setAuthUser(me.user);
        setAuthAccess(me.access || null);
        setPlans(me.plans || []);
        setImpersonatedBy(me.impersonatedBy);
        setPlatformConfig(me.platformConfig);
        if (!me.authenticated) {
          onSignedOut?.();
        }
      }
    } catch {
      // ignore
    }
  }, [onSignedOut]);

  useEffect(() => {
    void loadSessionAndData();
  }, [loadSessionAndData]);

  const handleAction = useCallback(
    async (action: string, payload?: Record<string, unknown>): Promise<boolean> => {
      try {
        const res = await fetch("/api/cabinet", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, payload }),
        });
        if (!res.ok) return false;
        const json = (await res.json()) as { db?: FullCabinetData };
        if (json.db) setDb(json.db);
        return true;
      } catch {
        return false;
      }
    },
    []
  );

  const navigate = useCallback((nav: NavKey, id?: string) => {
    setActiveNav(nav);
    setFocusId(id || null);
    setMobileMenuOpen(false);
    setGlobalQuery("");
  }, []);

  if (!db) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f7fa]">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0e1a2d] text-lg font-bold text-[#d4ae5c] shadow-md ring-2 ring-[#c9a24b]/50">
            AP
          </div>
          <p className="text-xs font-semibold text-[#5b6577]">
            Chargement de votre espace AvocatPro & synchronisation Mahakim.ma…
          </p>
        </div>
      </div>
    );
  }

  // Maintenance Mode Gate (blocks non-super-admins when enabled in Super Admin console)
  if (platformConfig?.maintenanceMode && authUser?.role !== "super_admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0f172a] p-6 text-white">
        <div className="max-w-md space-y-4 rounded-2xl border border-[#c9a24b]/30 bg-[#1e293b] p-8 text-center shadow-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#9f2a2a]/20 text-[#f87171]">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <h1 className="font-editorial text-2xl font-semibold">
            {tr(lang, "Maintenance en cours", "المنصة في وضع الصيانة")}
          </h1>
          <p className="text-xs leading-relaxed text-white/75">
            {tr(
              lang,
              "La plateforme AvocatPro est temporairement en maintenance. Veuillez réessayer dans quelques minutes.",
              "منصة AvocatPro تخضع حالياً لصيانة مجدولة. يرجى المحاولة بعد قليل."
            )}
          </p>
          <button
            type="button"
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              if (onSignedOut) onSignedOut();
              else router.push("/connexion");
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-2 text-xs font-bold text-white"
          >
            <LogOut className="h-4 w-4" />
            {tr(lang, "Déconnexion", "تسجيل الخروج")}
          </button>
        </div>
      </div>
    );
  }

  // Expired Trial or Subscription Paywall (never blocks permanent partner otmaneb96@gmail.com or super_admin)
  if (authAccess && !authAccess.allowed) {
    return (
      <div className="min-h-screen bg-[#f5f7fa] p-6 text-[#141c2b]">
        <div className="mx-auto max-w-4xl space-y-6 rounded-2xl border border-[#141c2b]/12 bg-white p-8 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
            <div>
              <h1 className="font-editorial text-2xl font-bold text-[#0e1a2d]">
                {authAccess.reason === "trial_expired"
                  ? "Votre essai gratuit de 15 jours est terminé"
                  : "Votre abonnement AvocatPro a expiré"}
              </h1>
              <p className="mt-1 text-xs text-[#5b6577]">
                Compte : <strong>{authUser?.email}</strong> — Vos dossiers et données restent préservés. Choisissez un plan pour réactiver votre accès.
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                if (onSignedOut) onSignedOut();
                else router.push("/connexion");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold"
            >
              <LogOut className="h-3.5 w-3.5" />
              Déconnexion
            </button>
          </div>
          <AbonnementModule
            lang={lang}
            db={db}
            darkMode={false}
            authUser={authUser}
            authAccess={authAccess}
            plans={plans}
            onAction={handleAction}
            onNavigate={navigate}
            showToast={showToast}
          />
        </div>
      </div>
    );
  }

  const displayUserName = authUser?.fullName || db.settings.lawyerName;
  const displayBarreau = authUser?.barreau || db.settings.barreau;

  const unreadNotifs = db.notifications.filter((n) => !n.read).length;
  const redactionCount = db.dossiers.filter((d) => d.redactionStatus === "a_rediger").length;

  const workspaceItems: Array<{
    key: NavKey;
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    badge?: string | number;
    highlight?: boolean;
  }> = [
    { key: "mahakim", icon: Scale, label: tr(lang, "Mahakim.ma Live", "محاكم.ما مباشر"), badge: "LIVE", highlight: true },
    { key: "clients", icon: Users, label: tr(lang, "Clients", "الموكلون"), badge: db.clients.length },
    { key: "dossiers", icon: FolderKanban, label: tr(lang, "Dossiers", "الملفات"), badge: db.dossiers.length },
    { key: "consultations", icon: MessageSquareText, label: tr(lang, "Consultations", "الاستشارات") },
    { key: "audiences", icon: Gavel, label: tr(lang, "Audiences", "الجلسات") },
    { key: "redaction", icon: PenTool, label: tr(lang, "Agenda de rédaction", "أجندة الكتابة"), badge: redactionCount || undefined },
    { key: "procedures", icon: CheckSquare, label: tr(lang, "Procédures", "الإجراءات") },
    { key: "rendezvous", icon: Calendar, label: tr(lang, "Rendez-vous", "المواعيد") },
    { key: "facturation", icon: Receipt, label: tr(lang, "Facturation", "الفوترة") },
    { key: "documents", icon: FileText, label: tr(lang, "Documents", "الوثائق") },
    { key: "modeles", icon: FileCode2, label: tr(lang, "Modèles", "النماذج") },
    { key: "professionnels", icon: Briefcase, label: tr(lang, "Professionnels jud.", "المهنيون القضائيون") },
    { key: "rapports", icon: BarChart3, label: tr(lang, "Rapports", "التقارير") },
    { key: "bibliotheque", icon: BookOpen, label: tr(lang, "Bibliothèque jur.", "المكتبة القانونية"), badge: tr(lang, "Nouveau", "جديد") },
    { key: "assistant", icon: Sparkles, label: tr(lang, "Assistant IA", "المساعد الذكي") },
  ];

  const cabinetItems: Array<{
    key: NavKey;
    icon: React.ComponentType<{ className?: string }>;
    label: string;
  }> = [
    { key: "equipe", icon: UserCheck, label: tr(lang, "Équipe", "الفريق") },
    { key: "informations", icon: Info, label: tr(lang, "Informations", "الإخبارات") },
    { key: "abonnement", icon: CreditCard, label: tr(lang, "Abonnement", "الاشتراك") },
    { key: "parametres", icon: Settings, label: tr(lang, "Paramètres", "الإعدادات") },
    { key: "support", icon: LifeBuoy, label: tr(lang, "Support", "الدعم") },
  ];

  // Live global search matches
  const q = globalQuery.trim().toLowerCase();
  const searchDossiers = q
    ? db.dossiers
        .filter((d) =>
          `${d.internalRef} ${d.fullNumber} ${d.title} ${d.clientName || ""} ${d.courtNameAr} ${d.courtNameFr}`
            .toLowerCase()
            .includes(q)
        )
        .slice(0, 4)
    : [];
  const searchClients = q
    ? db.clients
        .filter((c) => `${c.fullName} ${c.cinOrRc} ${c.phone}`.toLowerCase().includes(q))
        .slice(0, 3)
    : [];

  const moduleProps = {
    lang,
    db,
    userAssets,
    authUser,
    authAccess,
    plans,
    onAssetsUpdated: (next: UserAsset[]) => setUserAssets(next),
    onRefreshSession: loadSessionAndData,
    darkMode,
    onAction: handleAction,
    onNavigate: navigate,
    focusId,
    clearFocusId: () => setFocusId(null),
    showToast,
  };

  function renderActiveView() {
    switch (activeNav) {
      case "dashboard":
        return <DashboardView {...moduleProps} />;
      case "mahakim":
        return <MahakimLiveModule {...moduleProps} />;
      case "clients":
        return <ClientsModule {...moduleProps} />;
      case "dossiers":
        return <DossiersModule {...moduleProps} />;
      case "consultations":
        return <ConsultationsModule {...moduleProps} />;
      case "audiences":
        return <AudiencesModule {...moduleProps} />;
      case "redaction":
        return <RedactionModule {...moduleProps} />;
      case "procedures":
        return <ProceduresModule {...moduleProps} />;
      case "rendezvous":
        return <RendezVousModule {...moduleProps} />;
      case "facturation":
        return <FacturationModule {...moduleProps} />;
      case "documents":
        return <DocumentsModule {...moduleProps} />;
      case "modeles":
        return <ModelesModule {...moduleProps} />;
      case "professionnels":
        return <ProfessionnelsModule {...moduleProps} />;
      case "rapports":
        return <RapportsModule {...moduleProps} />;
      case "bibliotheque":
        return <BibliothequeModule {...moduleProps} />;
      case "assistant":
        return <AssistantAiModule {...moduleProps} />;
      case "equipe":
        return <EquipeModule {...moduleProps} />;
      case "informations":
        return <InformationsModule {...moduleProps} />;
      case "parametres":
        return <ParametresModule {...moduleProps} />;
      case "abonnement":
        return <AbonnementModule {...moduleProps} />;
      case "support":
        return <SupportModule {...moduleProps} />;
      default:
        return <DashboardView {...moduleProps} />;
    }
  }

  const SidebarContent = (
    <div className="flex h-full flex-col bg-[#0f172a] text-white">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
        <button
          type="button"
          onClick={() => navigate("dashboard")}
          className="flex items-center gap-2.5 text-start"
        >
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1e293b] ring-1 ring-[#c9a24b]/50">
            <Scale className="h-4 w-4 text-[#d4ae5c]" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-white">
              Avocat<span className="text-[#d4ae5c]">Pro</span>
            </div>
            <div className="truncate text-[10px] text-white/60">
              {db.settings.cabinetName}
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="rounded-lg p-1 text-white/60 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Scrollable Navigation */}
      <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-3 text-xs">
        <button
          type="button"
          onClick={() => navigate("dashboard")}
          className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 font-semibold transition ${
            activeNav === "dashboard"
              ? "bg-[#c9a24b] text-[#0f172a]"
              : "text-white/80 hover:bg-white/8 hover:text-white"
          }`}
        >
          <LayoutDashboard className="h-4 w-4 shrink-0" />
          <span>{tr(lang, "Tableau de bord", "لوحة القيادة")}</span>
        </button>

        {/* ESPACE DE TRAVAIL */}
        <div>
          <div className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-white/40">
            {tr(lang, "ESPACE DE TRAVAIL", "مساحة العمل")}
          </div>
          <div className="space-y-0.5">
            {workspaceItems.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigate(item.key)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 font-medium transition ${
                    active
                      ? "bg-[#c9a24b] font-bold text-[#0f172a]"
                      : item.highlight
                      ? "bg-[#1f5e4e]/35 text-[#86efac] hover:bg-[#1f5e4e]/55"
                      : "text-white/75 hover:bg-white/8 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active
                          ? "bg-[#0f172a]/20 text-[#0f172a]"
                          : item.highlight
                          ? "bg-[#1f5e4e] text-white"
                          : "bg-white/10 text-[#d4ae5c]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* CABINET */}
        <div>
          <div className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-white/40">
            {tr(lang, "CABINET", "المكتب")}
          </div>
          <div className="space-y-0.5">
            {cabinetItems.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigate(item.key)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 font-medium transition ${
                    active
                      ? "bg-[#c9a24b] font-bold text-[#0f172a]"
                      : "text-white/75 hover:bg-white/8 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Bottom Profile & Language Footer */}
      <div className="border-t border-white/10 p-3 text-xs">
        {authUser?.role === "super_admin" && (
          <Link
            href="/supadmin"
            className="mb-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[#c9a24b] py-2 font-bold text-[#0f172a] transition hover:bg-[#d4ae5c]"
          >
            <Shield className="h-3.5 w-3.5" />
            {tr(lang, "Console Super Admin", "لوحة المشرف العام")}
          </Link>
        )}
        <button
          type="button"
          onClick={() => setLang((l) => (l === "fr" ? "ar" : "fr"))}
          className="mb-2 flex w-full items-center justify-center gap-2 rounded-lg bg-white/8 py-2 font-semibold text-white hover:bg-white/15"
        >
          <Languages className="h-3.5 w-3.5 text-[#d4ae5c]" />
          {lang === "fr" ? "العربية" : "Français"}
        </button>
        <div className="flex items-center justify-between px-1 pt-1">
          <div className="truncate">
            <div className="truncate font-bold text-white">{displayUserName}</div>
            <div className="truncate text-[10px] text-white/50">{displayBarreau}</div>
          </div>
          <button
            type="button"
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              if (onSignedOut) onSignedOut();
              else router.push("/connexion");
            }}
            title={tr(lang, "Déconnexion", "تسجيل الخروج")}
            className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className={`flex min-h-screen ${darkMode ? "bg-[#0b1120] text-slate-100" : "ruled-paper text-[#141c2b]"}`}>
      {/* Fixed Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="fixed bottom-0 top-0 w-64">{SidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 shadow-2xl">{SidebarContent}</div>
          <div
            className="flex-1 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Persistent AvocatPro Top Header */}
        <header className="sticky top-0 z-30 border-b border-[#141c2b]/10 bg-white/95 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
            <div className="flex flex-1 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg border border-[#141c2b]/15 p-2 text-[#141c2b] lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>

              {/* Global Search with Live Dropdown */}
              <div className="relative w-full max-w-md">
                <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-[#8a93a3]" />
                <input
                  type="text"
                  value={globalQuery}
                  onChange={(e) => setGlobalQuery(e.target.value)}
                  placeholder={tr(
                    lang,
                    "Rechercher un dossier, client, n° de dossier…",
                    "ابحث عن ملف، موكل، رقم ملف..."
                  )}
                  className="w-full rounded-xl border border-[#141c2b]/12 bg-[#f5f7fa] py-2 pe-3 ps-9 text-xs text-[#141c2b] focus:border-[#c9a24b] focus:bg-white focus:outline-none"
                />
                {(searchDossiers.length > 0 || searchClients.length > 0) && (
                  <div className="absolute start-0 end-0 top-full z-40 mt-1 rounded-xl border border-[#141c2b]/15 bg-white p-2 shadow-xl">
                    {searchDossiers.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => navigate("dossiers", d.id)}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start text-xs hover:bg-[#f5f7fa]"
                      >
                        <span className="font-bold text-[#141c2b]">
                          {d.internalRef} · {d.fullNumber} — {d.title}
                        </span>
                        <span className="text-[10px] text-[#9a7a2e]">Dossier</span>
                      </button>
                    ))}
                    {searchClients.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => navigate("clients")}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start text-xs hover:bg-[#f5f7fa]"
                      >
                        <span className="font-semibold text-[#141c2b]">{c.fullName}</span>
                        <span className="text-[10px] text-[#1f5e4e]">Client</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Actions rapides ⌘K */}
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="hidden items-center gap-1.5 rounded-xl border border-[#141c2b]/12 bg-[#f5f7fa] px-3 py-2 text-xs font-semibold text-[#3a4456] hover:border-[#c9a24b] md:inline-flex"
              >
                <Command className="h-3.5 w-3.5 text-[#9a7a2e]" />
                <span>{tr(lang, "Actions rapides", "إجراءات سريعة")}</span>
                <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#5b6577] ring-1 ring-[#141c2b]/10">
                  ⌘K
                </kbd>
              </button>
            </div>

            {/* Right Header Controls */}
            <div className="flex items-center gap-2">
              {authUser?.role === "super_admin" && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#141c2b] px-3 py-1 text-[11px] font-bold text-[#d4ae5c] ring-1 ring-[#c9a24b]/50 hover:bg-[#1f2a3d]"
                >
                  <Shield className="h-3 w-3" />
                  Super Admin
                </Link>
              )}

              {/* Live Mahakim.ma Pill */}
              <button
                type="button"
                onClick={() => navigate("mahakim")}
                className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold sm:inline-flex ${
                  mahakimLive
                    ? "border-[#1f5e4e]/30 bg-[#1f5e4e]/10 text-[#1f5e4e]"
                    : "border-[#c9a24b]/40 bg-[#c9a24b]/12 text-[#8a6a1f]"
                }`}
              >
                {mahakimLive ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                {mahakimLive ? "Mahakim.ma Live" : "Mahakim"}
              </button>

              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                title="Apparence"
                className="rounded-lg border border-[#141c2b]/12 p-2 text-[#3a4456] hover:bg-[#f5f7fa]"
              >
                {darkMode ? <Sun className="h-4 w-4 text-[#c9a24b]" /> : <Moon className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => setLang((l) => (l === "fr" ? "ar" : "fr"))}
                className="rounded-lg border border-[#141c2b]/12 px-2.5 py-1.5 text-xs font-bold text-[#141c2b] hover:bg-[#f5f7fa]"
              >
                {lang === "fr" ? "ع" : "FR"}
              </button>

              {/* Notifications Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative rounded-lg border border-[#141c2b]/12 p-2 text-[#141c2b] hover:bg-[#f5f7fa]"
                >
                  <Bell className="h-4 w-4" />
                  {unreadNotifs > 0 && (
                    <span className="absolute -end-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#9f2a2a] text-[10px] font-bold text-white">
                      {unreadNotifs}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute end-0 top-full z-40 mt-2 w-80 overflow-hidden rounded-2xl border border-[#141c2b]/15 bg-white shadow-2xl">
                    <div className="flex items-center justify-between border-b bg-[#f5f7fa] px-4 py-2.5 text-xs font-bold">
                      <span>{tr(lang, "Alertes & Mahakim", "التنبيهات")}</span>
                      <button
                        type="button"
                        onClick={() => void handleAction("markNotificationsRead")}
                        className="text-[11px] font-semibold text-[#1f5e4e] hover:underline"
                      >
                        {tr(lang, "Tout marquer lu", "تحديد الكل كمقروء")}
                      </button>
                    </div>
                    <div className="max-h-72 divide-y overflow-y-auto">
                      {db.notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-3.5 text-xs ${n.read ? "bg-white" : "bg-[#c9a24b]/8"}`}
                        >
                          <div className="font-bold text-[#141c2b]">
                            {lang === "ar" ? n.titleAr : n.titleFr}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#5b6577]">
                            {lang === "ar" ? n.bodyAr : n.bodyFr}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sub-header Online Team Status Bar */}
          <div className="flex items-center justify-between border-t border-[#141c2b]/6 bg-[#f8f9fb] px-4 py-1.5 text-[11px] text-[#5b6577] sm:px-6">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#1f5e4e]" />
              <span className="font-semibold text-[#141c2b]">
                {db.team.filter((m) => m.online).length}{" "}
                {tr(lang, "en ligne", "متصل")}
              </span>
              <span>· {db.settings.barreau}</span>
            </div>
            <button
              type="button"
              onClick={() => setChatOpen(true)}
              className="font-semibold text-[#9a7a2e] hover:underline"
            >
              {tr(lang, "Ouvrir la messagerie d'équipe", "فتح محادثة الفريق")}
            </button>
          </div>
        </header>

        {/* Active Module Content */}
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
          {/* Super Admin Impersonation Banner */}
          {impersonatedBy && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#c9a24b] bg-[#141c2b] px-4 py-2.5 text-xs text-white shadow-sm">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-[#d4ae5c]" />
                <span>
                  {tr(
                    lang,
                    `Mode Impersonation Super Admin — connecté en tant que ${authUser?.email}`,
                    `وضع الدخول المباشر للمشرف العام — متصل بصفة ${authUser?.email}`
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const res = await fetch("/api/auth/stop-impersonation", {
                    method: "POST",
                  });
                  if (res.ok) router.push("/supadmin");
                }}
                className="rounded-lg bg-[#c9a24b] px-3 py-1 font-bold text-[#0f172a] hover:bg-[#d4ae5c]"
              >
                {tr(lang, "Retour Super Admin", "العودة للمشرف العام")}
              </button>
            </div>
          )}

          {/* Partner Permanent / Trial Countdown Status Banner */}
          {authAccess?.isPartner && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1f5e4e]/30 bg-[#1f5e4e]/10 px-4 py-2 text-xs font-semibold text-[#1f5e4e]">
              <span>
                Compte Partenaire Permanent ({authUser?.email}) — Accès complet, IA illimitée, sans expiration ni abonnement requis.
              </span>
              <span className="rounded-full bg-[#1f5e4e] px-2.5 py-0.5 text-[10px] font-bold text-white">
                PARTENAIRE ILLIMITÉ
              </span>
            </div>
          )}

          {authAccess?.effectiveStatus === "trial" && (
            <div
              className={`mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2 text-xs font-semibold ${
                authAccess.trialExpiringSoon
                  ? "border-red-300 bg-red-50 text-red-800"
                  : "border-[#c9a24b]/40 bg-[#c9a24b]/12 text-[#8a6a1f]"
              }`}
            >
              <span>
                Essai gratuit AvocatPro :{" "}
                <strong>{authAccess.trialDaysRemaining} jour(s) restant(s)</strong>{" "}
                (jusqu&apos;au {authUser?.trialEndsAt}).
              </span>
              <button
                type="button"
                onClick={() => navigate("abonnement")}
                className="rounded-lg bg-[#0e1a2d] px-3 py-1 text-[11px] font-bold text-white"
              >
                Voir les plans
              </button>
            </div>
          )}

          {/* Global SaaS Broadcast Banner */}
          {!announcementDismissed &&
            (lang === "ar"
              ? platformConfig?.globalAnnouncementAr || platformConfig?.globalAnnouncementFr
              : platformConfig?.globalAnnouncementFr || platformConfig?.globalAnnouncementAr) && (
              <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-[#c9a24b]/45 bg-[#c9a24b]/12 px-4 py-2.5 text-xs font-semibold text-[#141c2b]">
                <span className="flex items-center gap-2">
                  <Megaphone className="h-4 w-4 shrink-0 text-[#9a7a2e]" />
                  {lang === "ar"
                    ? platformConfig?.globalAnnouncementAr || platformConfig?.globalAnnouncementFr
                    : platformConfig?.globalAnnouncementFr || platformConfig?.globalAnnouncementAr}
                </span>
                <button
                  type="button"
                  onClick={() => setAnnouncementDismissed(true)}
                  className="rounded p-1 text-[#5b6577] hover:bg-white/60"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

          {renderActiveView()}
        </main>
      </div>

      {/* Command Palette (⌘K) */}
      <CommandPalette
        open={paletteOpen}
        lang={lang}
        onClose={() => setPaletteOpen(false)}
        onNavigate={(nav) => navigate(nav)}
      />

      {/* Floating Team Chat Widget */}
      <div className="fixed bottom-5 end-5 z-40">
        {chatOpen ? (
          <div className="flex h-96 w-80 flex-col overflow-hidden rounded-2xl border border-[#141c2b]/15 bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#141c2b] px-4 py-3 text-xs font-bold text-white">
              <span>
                {tr(lang, `Messagerie de l'équipe (${db.team.length})`, `محادثة الفريق (${db.team.length})`)}
              </span>
              <button type="button" onClick={() => setChatOpen(false)}>
                <X className="h-4 w-4 text-white/70 hover:text-white" />
              </button>
            </div>
            <div className="flex-1 space-y-2.5 overflow-y-auto p-3 text-xs">
              {db.teamMessages.map((m) => (
                <div key={m.id} className="rounded-xl bg-[#f5f7fa] p-2.5">
                  <div className="flex items-center justify-between text-[10px] font-bold text-[#9a7a2e]">
                    <span>{m.senderName}</span>
                    <span className="font-mono text-[#8a93a3]">{m.createdAt.slice(11, 16)}</span>
                  </div>
                  <p className="mt-1 text-[#141c2b]">{m.text}</p>
                </div>
              ))}
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!chatDraft.trim()) return;
                await handleAction("sendTeamMessage", { text: chatDraft });
                setChatDraft("");
              }}
              className="flex gap-1.5 border-t p-2.5"
            >
              <input
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                placeholder={tr(lang, "Message à l'équipe…", "رسالة للفريق...")}
                className="flex-1 rounded-lg border border-[#141c2b]/15 px-2.5 py-1.5 text-xs text-[#141c2b]"
              />
              <button type="submit" className="rounded-lg bg-[#141c2b] px-2.5 py-1.5 text-white">
                <Send className="h-3.5 w-3.5 text-[#d4ae5c]" />
              </button>
            </form>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setChatOpen(true)}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-[#141c2b] text-[#d4ae5c] shadow-xl ring-2 ring-[#c9a24b]/50 transition hover:scale-105"
            title={tr(lang, "Messagerie de l'équipe", "محادثة الفريق")}
          >
            <MessageCircle className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Toast Feedback */}
      {toast && (
        <div className="fixed bottom-5 start-5 z-50 flex items-center gap-2 rounded-xl border border-[#c9a24b]/40 bg-[#141c2b] px-4 py-3 text-xs font-semibold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-[#d4ae5c]" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
