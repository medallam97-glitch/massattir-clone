"use client";

import React from "react";
import { AlertTriangle, CalendarDays, Clock, ArrowUpRight } from "lucide-react";
import { Dictionary, Lang } from "@/lib/i18n";
import { TrackedDossier } from "@/lib/mahakim-adapter";

interface RoleDuJourPanelProps {
  lang: Lang;
  t: Dictionary;
  dossiers: TrackedDossier[];
  onSelectDossier: (dossier: TrackedDossier) => void;
}

export function RoleDuJourPanel({
  lang,
  t,
  dossiers,
  onSelectDossier,
}: RoleDuJourPanelProps) {
  const upcomingHearings = dossiers
    .filter((d) => Boolean(d.nextHearingDate))
    .sort((a, b) => (a.nextHearingDate || "").localeCompare(b.nextHearingDate || ""));

  const activeDeadlines = dossiers
    .filter((d) => Boolean(d.deadline))
    .sort(
      (a, b) =>
        (a.deadline?.daysRemaining ?? 999) - (b.deadline?.daysRemaining ?? 999)
    );

  const unreadCount = dossiers.filter((d) => d.hasUnreadUpdate).length;

  return (
    <aside className="relative overflow-hidden rounded-2xl border border-[#141c2b]/15 bg-white shadow-md">
      {/* Signature Massattir gold ruler top */}
      <div className="gold-ruler-bar h-3 w-full">
        <div className="gold-ruler-ticks h-full w-full" />
      </div>

      {/* Circular Crimson Cachet Stamp (Massattir signature motif) */}
      <div
        className="crimson-stamp pointer-events-none absolute top-5 end-4 flex h-16 w-16 flex-col items-center justify-center rounded-full text-center opacity-85"
        aria-hidden="true"
      >
        <span className="text-xs font-extrabold leading-none">مساطير</span>
        <span className="mt-0.5 text-[7px] font-bold tracking-tight">
          {t.roleDuJour.stampSub}
        </span>
      </div>

      <div className="p-5">
        <div className="pe-16">
          <div
            suppressHydrationWarning
            className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#9a7a2e]"
          >
            <CalendarDays className="h-3.5 w-3.5" />
            {new Date().toLocaleDateString(lang === "ar" ? "ar-MA" : "fr-MA", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </div>
          <h2 className="font-editorial mt-1 text-xl font-semibold text-[#141c2b]">
            {t.roleDuJour.title}
          </h2>
          <p className="mt-0.5 text-xs text-[#5b6577]">{t.roleDuJour.subtitle}</p>
        </div>

        {/* Mini KPI Strip */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-[#141c2b]/8 bg-[#f5f7fa] px-3 py-2.5">
            <div className="text-[11px] font-medium text-[#5b6577]">
              {t.roleDuJour.trackedCount}
            </div>
            <div className="mt-0.5 text-xl font-bold text-[#141c2b]">
              {dossiers.length}
            </div>
          </div>
          <div className="rounded-xl border border-[#141c2b]/8 bg-[#f5f7fa] px-3 py-2.5">
            <div className="text-[11px] font-medium text-[#5b6577]">
              {t.roleDuJour.updatesDetected}
            </div>
            <div
              className={`mt-0.5 text-xl font-bold ${
                unreadCount > 0 ? "text-[#9f2a2a]" : "text-[#1f5e4e]"
              }`}
            >
              {unreadCount}
            </div>
          </div>
        </div>

        {/* Upcoming Hearings (Rôle du jour) */}
        <div className="mt-5">
          <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#3a4456]">
            <Clock className="h-3.5 w-3.5 text-[#c9a24b]" />
            {t.roleDuJour.upcomingHearings}
          </h3>
          {upcomingHearings.length === 0 ? (
            <p className="rounded-lg bg-[#f5f7fa] p-3 text-xs text-[#5b6577]">
              {t.roleDuJour.noHearings}
            </p>
          ) : (
            <div className="space-y-2.5">
              {upcomingHearings.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onSelectDossier(d)}
                  className="group w-full rounded-xl border border-[#141c2b]/10 bg-[#f8f9fb] p-3 text-start transition hover:border-[#c9a24b] hover:bg-white"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      dir="ltr"
                      className="font-mono text-xs font-bold text-[#141c2b]"
                    >
                      {d.fullNumber}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#141c2b] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#d4ae5c]">
                      {d.nextHearingDate}
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-semibold text-[#3a4456]">
                    {lang === "ar" ? d.courtNameAr : d.courtNameFr}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-[#5b6577]">
                    <span className="truncate">
                      {d.clientName || (lang === "ar" ? d.chamberAr : d.chamberFr)}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#9a7a2e] opacity-0 transition group-hover:opacity-100" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Critical Moroccan Deadlines */}
        {activeDeadlines.length > 0 && (
          <div className="mt-5 border-t border-[#141c2b]/10 pt-4">
            <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#9f2a2a]">
              <AlertTriangle className="h-3.5 w-3.5" />
              {t.roleDuJour.activeDeadlines}
            </h3>
            <div className="space-y-2">
              {activeDeadlines.map((d) => {
                const dl = d.deadline!;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onSelectDossier(d)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#9f2a2a]/20 bg-[#9f2a2a]/6 px-3 py-2.5 text-start transition hover:bg-[#9f2a2a]/12"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-[#7a1d1d]">
                        {lang === "ar" ? dl.titleAr : dl.titleFr}
                      </div>
                      <div className="truncate text-[11px] text-[#5b6577]">
                        <span dir="ltr" className="font-mono">
                          {d.fullNumber}
                        </span>{" "}
                        · {dl.dueDate}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#9f2a2a] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      {dl.daysRemaining < 0 ? "!" : `J-${dl.daysRemaining}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
