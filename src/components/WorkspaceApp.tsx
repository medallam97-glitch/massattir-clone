"use client";

import React, { useEffect, useState } from "react";
import {
  FolderKanban,
  Languages,
  RefreshCw,
  Search,
  Trash2,
  Wifi,
  WifiOff,
  Sparkles,
  CheckCircle2,
  Building2,
} from "lucide-react";
import { DICTIONARIES, Lang } from "@/lib/i18n";
import {
  MahakimDossier,
  SyncSourceMode,
  TrackedDossier,
} from "@/lib/mahakim-adapter";
import { MassattirLogo } from "./MassattirLogo";
import { MahakimLookupCard } from "./MahakimLookupCard";
import { DossierDetailView } from "./DossierDetailView";
import { RoleDuJourPanel } from "./RoleDuJourPanel";

interface HealthResponse {
  mode: SyncSourceMode;
  reachable: boolean;
  latencyMs: number;
  endpoint: string;
  message: string;
}

export function WorkspaceApp() {
  const [lang, setLang] = useState<Lang>("ar");
  const [activeView, setActiveView] = useState<"lookup" | "tracked">("lookup");

  const [trackedDossiers, setTrackedDossiers] = useState<TrackedDossier[]>([]);
  const [lastGlobalSyncAt, setLastGlobalSyncAt] = useState<string | null>(null);
  const [selectedDossier, setSelectedDossier] = useState<
    MahakimDossier | TrackedDossier | null
  >(null);

  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [syncingAll, setSyncingAll] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const t = DICTIONARIES[lang];

  // Sync HTML dir and lang dynamically like massattir.com
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title =
      lang === "ar"
        ? "مساطير — تدبير مكاتب المحاماة والربط مع محاكم.ما"
        : "Massattir — Gestion de cabinet d'avocats & Synchro Mahakim.ma";
  }, [lang]);

  // Initial load: fetch tracked cabinet dossiers + probe Mahakim.ma health
  useEffect(() => {
    async function init() {
      try {
        const [storeRes, healthRes] = await Promise.all([
          fetch("/api/dossiers"),
          fetch("/api/mahakim/health"),
        ]);
        if (storeRes.ok) {
          const store = (await storeRes.json()) as {
            dossiers: TrackedDossier[];
            lastGlobalSyncAt: string;
          };
          setTrackedDossiers(store.dossiers || []);
          setLastGlobalSyncAt(store.lastGlobalSyncAt || null);
          if (store.dossiers?.length > 0) {
            setSelectedDossier(store.dossiers[0]);
          }
        }
        if (healthRes.ok) {
          const h = (await healthRes.json()) as HealthResponse;
          setHealth(h);
        }
      } catch {
        // Ignore initial network errors
      }
    }
    void init();
  }, []);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  async function handleImport(dossier: MahakimDossier, clientName?: string) {
    const res = await fetch("/api/dossiers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dossier, clientName }),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        dossier: TrackedDossier;
        store: { dossiers: TrackedDossier[]; lastGlobalSyncAt: string };
      };
      setTrackedDossiers(json.store.dossiers);
      setSelectedDossier(json.dossier);
      showToast(
        lang === "ar"
          ? `تمت إضافة الملف ${dossier.fullNumber} إلى المكتب بنجاح`
          : `Dossier ${dossier.fullNumber} importé et suivi au cabinet`
      );
    }
  }

  async function handleForceSync(dossierId: string) {
    const res = await fetch("/api/dossiers/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dossierId }),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        updatedCount: number;
        store: { dossiers: TrackedDossier[]; lastGlobalSyncAt: string };
      };
      setTrackedDossiers(json.store.dossiers);
      const updated = json.store.dossiers.find((d) => d.id === dossierId);
      if (updated) setSelectedDossier(updated);

      if (json.updatedCount > 0) {
        showToast(
          lang === "ar"
            ? "تم رصد تحديث جديد من بوابة محاكم.ما وتحديث جدول الجلسات!"
            : "Nouvelle mise à jour détectée depuis Mahakim.ma et Rôle du jour actualisé !"
        );
      } else {
        showToast(
          lang === "ar"
            ? "الملف محدث — لا توجد تغييرات جديدة على محاكم.ما"
            : "Dossier à jour — aucun changement détecté sur Mahakim.ma"
        );
      }
    }
  }

  async function handleSyncAll() {
    setSyncingAll(true);
    try {
      const res = await fetch("/api/dossiers/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          updatedCount: number;
          syncedAt: string;
          store: { dossiers: TrackedDossier[]; lastGlobalSyncAt: string };
        };
        setTrackedDossiers(json.store.dossiers);
        setLastGlobalSyncAt(json.store.lastGlobalSyncAt);
        if (selectedDossier) {
          const refreshed = json.store.dossiers.find(
            (d) => d.id === selectedDossier.id
          );
          if (refreshed) setSelectedDossier(refreshed);
        }
        showToast(
          lang === "ar"
            ? `اكتملت المزامنة (${json.store.dossiers.length} ملفات · ${json.updatedCount} تحديثات)`
            : `Synchronisation terminée (${json.store.dossiers.length} dossiers · ${json.updatedCount} mise(s) à jour)`
        );
      }
    } finally {
      setSyncingAll(false);
    }
  }

  async function handleUpdateClient(dossierId: string, clientName: string) {
    const res = await fetch(`/api/dossiers/${encodeURIComponent(dossierId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientName }),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        dossier: TrackedDossier;
        store: { dossiers: TrackedDossier[] };
      };
      setTrackedDossiers(json.store.dossiers);
      setSelectedDossier(json.dossier);
      showToast(
        lang === "ar" ? "تم ربط الموكل بالملف" : "Client associé au dossier"
      );
    }
  }

  async function handleRemoveDossier(dossierId: string) {
    const res = await fetch(`/api/dossiers/${encodeURIComponent(dossierId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const json = (await res.json()) as { store: { dossiers: TrackedDossier[] } };
      setTrackedDossiers(json.store.dossiers);
      if (selectedDossier?.id === dossierId) {
        setSelectedDossier(json.store.dossiers[0] || null);
      }
    }
  }

  function handleSelectTracked(d: TrackedDossier) {
    setSelectedDossier(d);
    setActiveView("lookup");
    if (d.hasUnreadUpdate) {
      void fetch(`/api/dossiers/${encodeURIComponent(d.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hasUnreadUpdate: false }),
      }).then(async (res) => {
        if (res.ok) {
          const json = (await res.json()) as { store: { dossiers: TrackedDossier[] } };
          setTrackedDossiers(json.store.dossiers);
        }
      });
    }
  }

  const isCurrentTracked = Boolean(
    selectedDossier && trackedDossiers.some((d) => d.id === selectedDossier.id)
  );

  return (
    <div className="min-h-screen pb-14">
      {/* Sticky Massattir Navigation Header */}
      <header className="sticky top-0 z-30 border-b border-[#141c2b]/10 bg-white/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-4">
            <MassattirLogo lang={lang} />
            <span className="hidden rounded-full border border-[#c9a24b]/40 bg-[#c9a24b]/12 px-3 py-1 text-xs font-semibold text-[#8a6a1f] sm:inline-flex">
              {t.phaseBadge}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Live Mahakim Health Indicator */}
            <div
              title={health?.message || ""}
              className={`hidden items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold md:inline-flex ${
                health?.reachable
                  ? "border-[#1f5e4e]/30 bg-[#1f5e4e]/10 text-[#1f5e4e]"
                  : "border-[#c9a24b]/40 bg-[#c9a24b]/12 text-[#8a6a1f]"
              }`}
            >
              {health?.reachable ? (
                <Wifi className="h-3.5 w-3.5" />
              ) : (
                <WifiOff className="h-3.5 w-3.5" />
              )}
              <span>
                {!health
                  ? t.connectionStatus.checking
                  : health.mode === "live_mahakim"
                  ? t.connectionStatus.live
                  : health.mode === "proxy_mahakim"
                  ? t.connectionStatus.proxy
                  : t.connectionStatus.sandbox}
              </span>
            </div>

            {/* Sync All Button */}
            <button
              type="button"
              onClick={() => void handleSyncAll()}
              disabled={syncingAll}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#141c2b] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#1f2a3d] disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[#d4ae5c] ${syncingAll ? "animate-spin" : ""}`}
              />
              <span>{syncingAll ? t.syncing : t.syncAll}</span>
            </button>

            {/* Bilingual FR <-> AR Toggle (matching massattir.com) */}
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === "ar" ? "fr" : "ar"))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#141c2b]/15 bg-white px-3 py-2 text-xs font-bold text-[#141c2b] transition hover:border-[#c9a24b] hover:bg-[#f5f7fa]"
            >
              <Languages className="h-4 w-4 text-[#9a7a2e]" />
              {t.toggleLang}
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 end-5 z-50 flex items-center gap-2 rounded-xl border border-[#c9a24b]/40 bg-[#141c2b] px-4 py-3 text-xs font-semibold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-[#d4ae5c]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Main Content Container */}
      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        {/* Sub-navigation Tabs */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-[#141c2b]/10 bg-white p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveView("lookup")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition sm:text-sm ${
                activeView === "lookup"
                  ? "bg-[#141c2b] text-white"
                  : "text-[#5b6577] hover:text-[#141c2b]"
              }`}
            >
              <Search className="h-4 w-4 text-[#d4ae5c]" />
              {t.tabs.lookup}
            </button>
            <button
              type="button"
              onClick={() => setActiveView("tracked")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition sm:text-sm ${
                activeView === "tracked"
                  ? "bg-[#141c2b] text-white"
                  : "text-[#5b6577] hover:text-[#141c2b]"
              }`}
            >
              <FolderKanban className="h-4 w-4 text-[#d4ae5c]" />
              {t.tabs.tracked}
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] ${
                  activeView === "tracked"
                    ? "bg-[#c9a24b] text-[#141c2b]"
                    : "bg-[#eef1f5] text-[#141c2b]"
                }`}
              >
                {trackedDossiers.length}
              </span>
            </button>
          </div>

          {lastGlobalSyncAt && (
            <div className="text-xs text-[#5b6577]">
              {t.lastGlobalSync}:{" "}
              <span className="font-mono font-semibold text-[#141c2b]">
                {new Date(lastGlobalSyncAt).toLocaleTimeString(
                  lang === "ar" ? "ar-MA" : "fr-MA",
                  { hour: "2-digit", minute: "2-digit" }
                )}
              </span>
            </div>
          )}
        </div>

        {/* 12-Col Grid: Main Mahakim Area (8 cols) + Massattir Rôle du Jour Sidebar (4 cols) */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {activeView === "lookup" ? (
              <>
                <MahakimLookupCard
                  lang={lang}
                  t={t}
                  onDossierFetched={(dossier) => {
                    const existing = trackedDossiers.find((d) => d.id === dossier.id);
                    setSelectedDossier(existing ? { ...existing, ...dossier } : dossier);
                  }}
                />
                <DossierDetailView
                  lang={lang}
                  t={t}
                  dossier={selectedDossier}
                  isTracked={isCurrentTracked}
                  onImport={handleImport}
                  onForceSync={handleForceSync}
                  onUpdateClient={handleUpdateClient}
                />
              </>
            ) : (
              <section className="rounded-2xl border border-[#141c2b]/12 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[#141c2b]/10 pb-4">
                  <div>
                    <h2 className="font-editorial text-xl font-semibold text-[#141c2b]">
                      {t.tracked.title}
                    </h2>
                    <p className="mt-1 text-xs text-[#5b6577]">{t.tracked.subtitle}</p>
                  </div>
                </div>

                {trackedDossiers.length === 0 ? (
                  <p className="rounded-xl bg-[#f5f7fa] p-6 text-center text-sm text-[#5b6577]">
                    {t.tracked.empty}
                  </p>
                ) : (
                  <div className="space-y-3">
                    {trackedDossiers.map((d) => (
                      <div
                        key={d.id}
                        className="flex flex-col justify-between gap-4 rounded-xl border border-[#141c2b]/10 bg-[#f8f9fb] p-4 transition hover:border-[#c9a24b] sm:flex-row sm:items-center"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              dir="ltr"
                              className="font-mono text-sm font-bold text-[#141c2b]"
                            >
                              {d.fullNumber}
                            </span>
                            <span className="rounded-md bg-[#141c2b]/8 px-2 py-0.5 text-[11px] font-semibold text-[#3a4456]">
                              {lang === "ar" ? d.natureAr : d.natureFr}
                            </span>
                            {d.hasUnreadUpdate && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#9f2a2a] px-2.5 py-0.5 text-[10px] font-bold text-white">
                                <Sparkles className="h-3 w-3" />
                                {t.tracked.newUpdateBadge}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-xs font-medium text-[#3a4456]">
                            <Building2 className="h-3.5 w-3.5 text-[#9a7a2e]" />
                            {lang === "ar" ? d.courtNameAr : d.courtNameFr}
                          </div>
                          <div className="text-xs text-[#5b6577]">
                            {d.clientName && (
                              <span className="font-semibold text-[#141c2b]">
                                {d.clientName} ·{" "}
                              </span>
                            )}
                            {lang === "ar" ? d.statusAr : d.statusFr}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSelectTracked(d)}
                            className="rounded-lg bg-[#141c2b] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1f2a3d]"
                          >
                            {t.tracked.viewDetails}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleForceSync(d.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#c9a24b]/50 bg-[#c9a24b]/12 px-3 py-1.5 text-xs font-semibold text-[#141c2b] transition hover:bg-[#c9a24b]/25"
                          >
                            <RefreshCw className="h-3.5 w-3.5 text-[#9a7a2e]" />
                            {t.tracked.syncOne}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleRemoveDossier(d.id)}
                            className="rounded-lg border border-[#9f2a2a]/20 p-1.5 text-[#9f2a2a] transition hover:bg-[#9f2a2a]/10"
                            title={t.tracked.remove}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>

          {/* Right / Left Sticky Massattir Rôle du Jour Panel */}
          <div className="lg:col-span-4 lg:sticky lg:top-20">
            <RoleDuJourPanel
              lang={lang}
              t={t}
              dossiers={trackedDossiers}
              onSelectDossier={handleSelectTracked}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
