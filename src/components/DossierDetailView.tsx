"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  BookmarkCheck,
  BookmarkPlus,
  Building2,
  CalendarClock,
  CheckCircle2,
  Code2,
  FileCheck2,
  Gavel,
  Loader2,
  RefreshCw,
  Scale,
  Users,
  UserCheck,
  Sparkles,
} from "lucide-react";
import { Dictionary, Lang } from "@/lib/i18n";
import { MahakimDossier, TrackedDossier } from "@/lib/mahakim-adapter";

interface DossierDetailViewProps {
  lang: Lang;
  t: Dictionary;
  dossier: MahakimDossier | TrackedDossier | null;
  isTracked: boolean;
  onImport: (dossier: MahakimDossier, clientName?: string) => Promise<void>;
  onForceSync: (dossierId: string) => Promise<void>;
  onUpdateClient: (dossierId: string, clientName: string) => Promise<void>;
}

type DetailTab = "hearings" | "parties" | "notifications" | "diagnostics";

export function DossierDetailView({
  lang,
  t,
  dossier,
  isTracked,
  onImport,
  onForceSync,
  onUpdateClient,
}: DossierDetailViewProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>("hearings");
  const [importing, setImporting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [clientDraft, setClientDraft] = useState("");
  const [savingClient, setSavingClient] = useState(false);

  if (!dossier) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#141c2b]/20 bg-white/80 px-6 py-16 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#141c2b] text-[#d4ae5c] shadow-sm">
          <Scale className="h-7 w-7" />
        </div>
        <h3 className="font-editorial text-xl font-semibold text-[#141c2b]">
          {t.detail.emptyStateTitle}
        </h3>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#5b6577]">
          {t.detail.emptyStateDesc}
        </p>
      </div>
    );
  }

  const tracked = "clientName" in dossier ? (dossier as TrackedDossier) : null;
  const currentClient = tracked?.clientName || "";

  const sourceBadge =
    dossier.sourceMode === "live_mahakim"
      ? {
          bg: "bg-[#1f5e4e]/12 text-[#1f5e4e] border-[#1f5e4e]/30",
          label: lang === "ar" ? "بيانات مباشرة · محاكم.ما" : "Direct Live · Mahakim.ma",
        }
      : dossier.sourceMode === "proxy_mahakim"
      ? {
          bg: "bg-[#1f5e4e]/12 text-[#1f5e4e] border-[#1f5e4e]/30",
          label: lang === "ar" ? "بيانات عبر خادم المغرب" : "Live Proxy Maroc",
        }
      : {
          bg: "bg-[#c9a24b]/15 text-[#8a6a1f] border-[#c9a24b]/40",
          label: lang === "ar" ? "وضع المحاكاة القضائية" : "Sandbox Judiciaire",
        };

  async function handleImport() {
    if (!dossier) return;
    setImporting(true);
    try {
      await onImport(dossier, clientDraft.trim() || currentClient || undefined);
    } finally {
      setImporting(false);
    }
  }

  async function handleSync() {
    if (!dossier) return;
    setSyncing(true);
    try {
      await onForceSync(dossier.id);
    } finally {
      setSyncing(false);
    }
  }

  async function handleSaveClient(e: React.FormEvent) {
    e.preventDefault();
    if (!dossier || !clientDraft.trim()) return;
    setSavingClient(true);
    try {
      await onUpdateClient(dossier.id, clientDraft.trim());
      setClientDraft("");
    } finally {
      setSavingClient(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-[#141c2b]/12 bg-white shadow-sm">
      {/* Navy Case Header */}
      <div className="ruled-paper-dark px-5 py-5 text-white sm:px-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#d4ae5c]">
                {t.detail.caseCardTitle}
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold bg-white/95 ${sourceBadge.bg}`}
              >
                {sourceBadge.label}
              </span>
              {tracked?.hasUnreadUpdate && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#9f2a2a] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  <Sparkles className="h-3 w-3" />
                  {t.tracked.newUpdateBadge}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-baseline gap-3">
              <h2 className="font-editorial text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                <span dir="ltr" className="inline-block font-mono">
                  {dossier.fullNumber}
                </span>
              </h2>
              {dossier.nationalNumber && (
                <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[11px] text-white/75">
                  {lang === "ar" ? "الرقم الوطني:" : "N° National:"} {dossier.nationalNumber}
                </span>
              )}
            </div>
            <p className="flex items-center gap-2 text-sm text-white/85">
              <Building2 className="h-4 w-4 shrink-0 text-[#d4ae5c]" />
              {lang === "ar" ? dossier.courtNameAr : dossier.courtNameFr}
            </p>
            <p className="text-xs text-[#f3d68b]/90">
              {t.detail.status}:{" "}
              <span className="font-semibold text-white">
                {lang === "ar" ? dossier.statusAr : dossier.statusFr}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isTracked ? (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4ae5c]/40 bg-[#d4ae5c]/15 px-3 py-2 text-xs font-semibold text-[#f3d68b]">
                  <BookmarkCheck className="h-4 w-4" />
                  {t.detail.alreadyTracked}
                </span>
                <button
                  type="button"
                  onClick={() => void handleSync()}
                  disabled={syncing}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-[#141c2b] shadow-sm transition hover:bg-[#f5f7fa] disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
                  {syncing ? t.detail.syncingCase : t.detail.forceSync}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => void handleImport()}
                disabled={importing}
                className="inline-flex items-center gap-2 rounded-lg bg-[#c9a24b] px-4 py-2.5 text-sm font-bold text-[#141c2b] shadow-sm transition hover:bg-[#d4ae5c] disabled:opacity-60"
              >
                {importing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <BookmarkPlus className="h-4 w-4" />
                )}
                {t.detail.importToCabinet}
              </button>
            )}
          </div>
        </div>

        {/* Metadata strip */}
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4 sm:grid-cols-4">
          <div>
            <div className="text-[11px] text-white/60">{t.detail.nature}</div>
            <div className="mt-0.5 text-xs font-semibold text-white">
              {lang === "ar" ? dossier.natureAr : dossier.natureFr}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-white/60">{t.detail.chamber}</div>
            <div className="mt-0.5 text-xs font-semibold text-white">
              {lang === "ar" ? dossier.chamberAr : dossier.chamberFr}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-white/60">{t.detail.judge}</div>
            <div className="mt-0.5 text-xs font-semibold text-white">
              {lang === "ar" ? dossier.judgeAr : dossier.judgeFr}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-white/60">
              {dossier.nextHearingDate ? t.detail.nextHearing : t.detail.registrationDate}
            </div>
            <div className="mt-0.5 text-xs font-bold text-[#f3d68b]">
              {dossier.nextHearingDate || dossier.registrationDate}
            </div>
          </div>
        </div>
      </div>

      {/* Automatic Moroccan Deadline Alert Banner */}
      {dossier.deadline && (
        <div
          className={`flex flex-col gap-3 border-b px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 ${
            dossier.deadline.severity === "urgent"
              ? "border-[#9f2a2a]/20 bg-[#9f2a2a]/8 text-[#7a1d1d]"
              : dossier.deadline.severity === "expired"
              ? "border-[#141c2b]/12 bg-[#eef1f5] text-[#3a4456]"
              : "border-[#c9a24b]/25 bg-[#c9a24b]/10 text-[#6e5314]"
          }`}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className={`mt-0.5 h-5 w-5 shrink-0 ${
                dossier.deadline.severity === "expired"
                  ? "text-[#5b6577]"
                  : "text-[#9f2a2a]"
              }`}
            />
            <div>
              <div className="text-xs font-bold uppercase tracking-wide">
                {t.detail.deadlineAlertTitle} —{" "}
                {lang === "ar" ? dossier.deadline.titleAr : dossier.deadline.titleFr}
              </div>
              <div className="mt-0.5 text-xs opacity-90">
                {lang === "ar"
                  ? dossier.deadline.legalBasisAr
                  : dossier.deadline.legalBasisFr}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3 self-end sm:self-center">
            <span className="rounded-md bg-white/85 px-2.5 py-1 font-mono text-xs font-semibold text-[#141c2b]">
              {dossier.deadline.dueDate}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold text-white ${
                dossier.deadline.severity === "expired"
                  ? "bg-[#5b6577]"
                  : "bg-[#9f2a2a]"
              }`}
            >
              {dossier.deadline.daysRemaining < 0
                ? t.detail.expired
                : `J-${dossier.deadline.daysRemaining}`}
            </span>
          </div>
        </div>
      )}

      {/* Client Linking Bar (for tracked dossiers) */}
      {isTracked && (
        <form
          onSubmit={handleSaveClient}
          className="flex flex-wrap items-center justify-between gap-3 border-b border-[#141c2b]/8 bg-[#f5f7fa] px-5 py-3 sm:px-6"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#3a4456]">
            <UserCheck className="h-4 w-4 text-[#1f5e4e]" />
            <span>{t.detail.clientLabel}:</span>
            {currentClient && (
              <span className="rounded-md bg-white px-2.5 py-0.5 font-bold text-[#141c2b] shadow-2xs ring-1 ring-[#141c2b]/10">
                {currentClient}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={clientDraft}
              onChange={(e) => setClientDraft(e.target.value)}
              placeholder={t.detail.clientPlaceholder}
              className="w-56 rounded-lg border border-[#141c2b]/15 bg-white px-3 py-1.5 text-xs text-[#141c2b] focus:border-[#141c2b] focus:outline-none"
            />
            <button
              type="submit"
              disabled={savingClient || !clientDraft.trim()}
              className="rounded-lg bg-[#141c2b] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1f2a3d] disabled:opacity-40"
            >
              {t.detail.saveClient}
            </button>
          </div>
        </form>
      )}

      {/* Detail Tabs */}
      <div className="flex flex-wrap border-b border-[#141c2b]/10 bg-white px-4 pt-2 sm:px-6">
        {(
          [
            { key: "hearings", icon: Gavel, label: t.detail.tabs.hearings, count: dossier.hearings.length },
            { key: "parties", icon: Users, label: t.detail.tabs.parties, count: dossier.parties.length },
            { key: "notifications", icon: FileCheck2, label: t.detail.tabs.notifications, count: dossier.notifications.length },
            { key: "diagnostics", icon: Code2, label: t.detail.tabs.diagnostics },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 border-b-2 px-3.5 py-3 text-xs font-semibold transition sm:text-sm ${
                active
                  ? "border-[#c9a24b] text-[#141c2b]"
                  : "border-transparent text-[#5b6577] hover:text-[#141c2b]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              {"count" in tab && (
                <span className="rounded-full bg-[#eef1f5] px-2 py-0.5 text-[11px] font-bold text-[#3a4456]">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="p-5 sm:p-6">
        {activeTab === "hearings" && (
          <div className="overflow-x-auto">
            {dossier.hearings.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#5b6577]">
                {lang === "ar"
                  ? "لا توجد إجراءات أو جلسات مسجلة حاليا في محاكم.ما"
                  : "Aucune décision ou audience enregistrée sur Mahakim.ma"}
              </p>
            ) : (
              <table className="w-full border-collapse text-start text-sm">
                <thead>
                  <tr className="border-b border-[#141c2b]/10 text-xs font-bold text-[#5b6577]">
                    <th className="py-2.5 pe-4 text-start">{t.detail.table.date}</th>
                    <th className="py-2.5 pe-4 text-start">{t.detail.table.decision}</th>
                    <th className="py-2.5 text-start">{t.detail.table.nextDate}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#141c2b]/8">
                  {dossier.hearings.map((h) => (
                    <tr
                      key={h.id}
                      className={h.isJudgment ? "bg-[#c9a24b]/8" : "hover:bg-[#f5f7fa]"}
                    >
                      <td className="whitespace-nowrap py-3 pe-4 font-mono text-xs font-semibold text-[#141c2b]">
                        {h.date}
                        {h.time && (
                          <span className="ms-1.5 text-[11px] text-[#5b6577]">
                            {h.time}
                          </span>
                        )}
                      </td>
                      <td className="py-3 pe-4 text-xs leading-relaxed font-medium text-[#141c2b] sm:text-sm">
                        {h.judgmentNumber && (
                          <span className="me-1.5 inline-flex items-center rounded bg-[#9f2a2a] px-1.5 py-0.5 text-[10px] font-bold text-white">
                            {lang === "ar"
                              ? `حكم رقم ${h.judgmentNumber}`
                              : `Jugement N° ${h.judgmentNumber}`}
                          </span>
                        )}
                        {lang === "ar" ? h.decisionAr : h.decisionFr}
                      </td>
                      <td className="whitespace-nowrap py-3 font-mono text-xs font-semibold text-[#1f5e4e]">
                        {h.nextHearingDate ? (
                          <span className="inline-flex items-center gap-1">
                            <CalendarClock className="h-3.5 w-3.5" />
                            {h.nextHearingDate}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeTab === "parties" && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {dossier.parties.length === 0 ? (
              <p className="col-span-2 py-6 text-center text-xs text-[#5b6577]">
                {lang === "ar" ? "لا توجد أطراف مسجلة" : "Aucune partie enregistrée"}
              </p>
            ) : (
              dossier.parties.map((p, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[#141c2b]/10 bg-[#f5f7fa] p-4"
                >
                  <span className="inline-block rounded-md bg-[#141c2b] px-2.5 py-0.5 text-[11px] font-semibold text-[#d4ae5c]">
                    {lang === "ar" ? p.roleAr : p.roleFr}
                  </span>
                  <div className="mt-2 text-sm font-bold text-[#141c2b]">
                    {lang === "ar" ? p.fullNameAr : p.fullNameFr}
                  </div>
                  <div className="mt-1.5 text-xs text-[#5b6577]">
                    <span className="font-semibold text-[#3a4456]">
                      {t.detail.table.lawyer}:{" "}
                    </span>
                    {lang === "ar" ? p.lawyerAr : p.lawyerFr}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "notifications" && (
          <div className="space-y-3">
            {dossier.notifications.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#5b6577]">
                {lang === "ar"
                  ? "لا توجد ملفات مرتبطة (تبليغ / تنفيذ / استئناف) مسجلة لهذا الملف"
                  : "Aucun dossier rattaché (notification / exécution / appel)"}
              </p>
            ) : (
              dossier.notifications.map((n, idx) => (
                <div
                  key={`${n.reference}-${idx}`}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[#141c2b]/10 bg-[#f5f7fa] p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span dir="ltr" className="font-mono text-xs font-bold text-[#141c2b]">
                        {n.reference}
                      </span>
                      <span className="rounded-full bg-[#141c2b]/8 px-2.5 py-0.5 text-[11px] font-semibold text-[#141c2b]">
                        {lang === "ar" ? n.typeAr : n.typeFr}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-[#5b6577]">
                      {lang === "ar" ? n.targetAr : n.targetFr}
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#1f5e4e] ring-1 ring-[#1f5e4e]/20">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    {lang === "ar" ? n.statusAr : n.statusFr}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "diagnostics" && (
          <div
            className="space-y-3 rounded-xl border border-[#141c2b]/10 bg-[#141c2b] p-4 font-mono text-xs text-white/90"
            dir="ltr"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
              <span className="font-bold text-[#d4ae5c]">Mahakim Live API Diagnostics</span>
              <span className="rounded bg-white/10 px-2 py-0.5">
                Hash: {dossier.syncHash}
              </span>
            </div>
            <div className="grid gap-1.5 text-[11px]">
              <div>
                <span className="text-white/50">Mode: </span>
                <span className="text-[#d4ae5c]">{dossier.sourceMode}</span>
              </div>
              <div>
                <span className="text-white/50">Mahakim Internal ID: </span>
                <span>{dossier.mahakimInternalId ?? "—"}</span> ·{" "}
                <span className="text-white/50">Affaire Type: </span>
                <span>{dossier.affaireType ?? "—"}</span> ·{" "}
                <span className="text-white/50">Court ID: </span>
                <span>{dossier.courtId}</span>
              </div>
              <div className="break-all">
                <span className="text-white/50">Endpoint: </span>
                <span>{dossier.sourceDiagnostics.attemptedUrl}</span>
              </div>
              <div>
                <span className="text-white/50">Live Reachable: </span>
                <span>{String(dossier.sourceDiagnostics.liveReachable)}</span> ·{" "}
                <span className="text-white/50">Latency: </span>
                <span>{dossier.sourceDiagnostics.latencyMs} ms</span>
              </div>
              <div>
                <span className="text-white/50">Note: </span>
                <span>{dossier.sourceDiagnostics.note}</span>
              </div>
              <div>
                <span className="text-white/50">Fetched At: </span>
                <span>{dossier.sourceDiagnostics.fetchedAt}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
