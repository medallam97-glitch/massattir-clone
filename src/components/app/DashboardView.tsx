"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  Clock,
  FolderKanban,
  Gavel,
  MessageSquareText,
  Plus,
  Receipt,
  RefreshCw,
  Scale,
  TrendingUp,
} from "lucide-react";
import { ModuleProps, tr } from "./types";
import { formatMAD } from "@/lib/moroccan-money";

export function DashboardView({
  lang,
  db,
  onAction,
  onNavigate,
  showToast,
}: ModuleProps) {
  const [hideChecklist, setHideChecklist] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const today = new Date().toISOString().slice(0, 10);
  const activeDossiers = db.dossiers.filter((d) => d.stage !== "archive");
  const closedDossiers = db.dossiers.filter((d) => d.stage === "archive");
  const missingConvention = db.dossiers.filter((d) => !d.hasFeeAgreement);
  const upcomingHearings = db.dossiers
    .filter((d) => Boolean(d.nextHearingDate))
    .sort((a, b) => (a.nextHearingDate || "").localeCompare(b.nextHearingDate || ""));
  const todayHearings = upcomingHearings.filter((d) => d.nextHearingDate === today);
  const openTasks = db.tasks.filter((t) => t.status !== "terminee" && t.status !== "annulee");
  const todayAppointments = db.appointments.filter((a) => a.date === today);
  const paidThisMonth = db.invoices
    .filter((i) => i.status === "payee")
    .reduce((sum, i) => sum + i.amountTtc, 0);
  const unpaidCount = db.invoices.filter(
    (i) => i.status === "non_payee" || i.status === "en_retard"
  ).length;

  const onboardingSteps = [
    { done: db.settings.barCardVerified, label: tr(lang, "Carte professionnelle vérifiée", "تأكيد البطاقة المهنية"), nav: "parametres" as const },
    { done: db.clients.length > 0, label: tr(lang, "Ajouter votre premier client", "إضافة أول موكل"), nav: "clients" as const },
    { done: db.dossiers.length > 0, label: tr(lang, "Créer ou importer un dossier Mahakim", "إنشاء أو استيراد ملف من محاكم.ما"), nav: "mahakim" as const },
    { done: upcomingHearings.length > 0, label: tr(lang, "Planifier / synchroniser une audience", "برمجة أو مزامنة جلسة"), nav: "audiences" as const },
    { done: db.team.length > 1, label: tr(lang, "Inviter un collaborateur", "دعوة متعاون للمكتب"), nav: "equipe" as const },
    { done: db.invoices.length > 0, label: tr(lang, "Préparer une note d'honoraires", "إعداد مذكرة أتعاب"), nav: "facturation" as const },
  ];
  const completedSteps = onboardingSteps.filter((s) => s.done).length;

  async function handleSyncAll() {
    setSyncing(true);
    const ok = await onAction("syncDossiers");
    setSyncing(false);
    if (ok) {
      showToast(
        tr(
          lang,
          "Synchronisation Mahakim.ma terminée pour tous les dossiers du cabinet.",
          "تمت مزامنة جميع ملفات المكتب مع بوابة محاكم.ما بنجاح."
        )
      );
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Greeting Header (Exact Massattir layout) */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#141c2b] sm:text-3xl">
            {tr(lang, `Bonjour, ${db.settings.lawyerName}`, `مرحبا، ${db.settings.lawyerName}`)}
          </h1>
          <p suppressHydrationWarning className="mt-1 text-xs font-medium text-[#5b6577]">
            {new Date().toLocaleDateString(lang === "ar" ? "ar-MA" : "fr-MA", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}{" "}
            · {db.settings.cabinetName} ({db.settings.barreau})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleSyncAll()}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1f5e4e]/30 bg-[#1f5e4e]/10 px-3 py-2 text-xs font-semibold text-[#1f5e4e] transition hover:bg-[#1f5e4e]/20"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            {tr(lang, "Synchro Mahakim.ma", "مزامنة محاكم.ما")}
          </button>
          <button
            type="button"
            onClick={() => onNavigate("audiences")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#141c2b]/15 bg-white px-3 py-2 text-xs font-semibold text-[#141c2b] shadow-2xs transition hover:bg-[#f5f7fa]"
          >
            <Plus className="h-3.5 w-3.5 text-[#c9a24b]" />
            {tr(lang, "Ajouter une audience", "إضافة جلسة")}
          </button>
          <button
            type="button"
            onClick={() => onNavigate("mahakim")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#141c2b] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#1f2a3d]"
          >
            <Scale className="h-3.5 w-3.5 text-[#d4ae5c]" />
            {tr(lang, "+ Importer depuis Mahakim", "+ استيراد من محاكم.ما")}
          </button>
        </div>
      </div>

      {/* Onboarding Progress Checklist (Massattir signature) */}
      {!hideChecklist && completedSteps < onboardingSteps.length && (
        <div className="rounded-2xl border border-[#141c2b]/10 bg-white p-4 shadow-2xs sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#141c2b]">
                {tr(lang, "Bien démarrer avec AvocatPro", "ابدأ بسهولة مع AvocatPro")}
              </h2>
              <p className="text-xs text-[#5b6577]">
                {completedSteps} / {onboardingSteps.length}{" "}
                {tr(lang, "étapes complétées", "مراحل مكتملة")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setHideChecklist(true)}
              className="text-xs font-medium text-[#5b6577] hover:text-[#141c2b]"
            >
              {tr(lang, "Masquer", "إخفاء")}
            </button>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#eef1f5]">
            <div
              className="h-full rounded-full bg-[#c9a24b] transition-all"
              style={{ width: `${(completedSteps / onboardingSteps.length) * 100}%` }}
            />
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {onboardingSteps.map((st, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onNavigate(st.nav)}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-start text-xs font-medium transition ${
                  st.done
                    ? "border-[#1f5e4e]/20 bg-[#1f5e4e]/6 text-[#1f5e4e]"
                    : "border-[#141c2b]/10 bg-[#f8f9fb] text-[#141c2b] hover:border-[#c9a24b]"
                }`}
              >
                <CheckCircle2
                  className={`h-4 w-4 shrink-0 ${st.done ? "text-[#1f5e4e]" : "text-[#8a93a3]"}`}
                />
                <span className={st.done ? "line-through opacity-80" : ""}>{st.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Art. 54 Loi 66.23 Compliance Alert Card (Observed directly on Massattir) */}
      {missingConvention.length > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#c9a24b]/45 bg-[#c9a24b]/10 px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#9a7a2e]" />
            <div>
              <div className="text-sm font-bold text-[#141c2b]">
                {tr(
                  lang,
                  `Dossiers sans convention d'honoraires signée (${missingConvention.length})`,
                  `ملفات بدون اتفاقية أتعاب موقعة (${missingConvention.length})`
                )}
              </div>
              <p className="mt-0.5 text-xs text-[#5b6577]">
                {tr(
                  lang,
                  "Conformité art. 54 de la loi 66.23 régissant la profession d'avocat au Maroc.",
                  "تطبيقاً لمقتضيات المادة 54 من القانون 66.23 المنظم لمهنة المحاماة بالمغرب."
                )}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {missingConvention.slice(0, 4).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onNavigate("dossiers", d.id)}
                className="rounded-lg bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-[#141c2b] shadow-2xs ring-1 ring-[#c9a24b]/40 hover:bg-[#141c2b] hover:text-white"
              >
                {d.internalRef}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate("dossiers")}
          className="rounded-2xl border border-[#141c2b]/10 bg-white p-5 text-start shadow-2xs transition hover:border-[#c9a24b]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#5b6577]">
              {tr(lang, "Dossiers", "الملفات")}
            </span>
            <FolderKanban className="h-4 w-4 text-[#c9a24b]" />
          </div>
          <div className="mt-2 text-3xl font-bold text-[#141c2b]">
            {db.dossiers.length}
          </div>
          <div className="mt-1 text-xs text-[#5b6577]">
            {tr(
              lang,
              `Actifs ${activeDossiers.length} · Clôturés ${closedDossiers.length}`,
              `نشطة ${activeDossiers.length} · مغلقة ${closedDossiers.length}`
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("consultations")}
          className="rounded-2xl border border-[#141c2b]/10 bg-white p-5 text-start shadow-2xs transition hover:border-[#c9a24b]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#5b6577]">
              {tr(lang, "Consultations", "الاستشارات")}
            </span>
            <MessageSquareText className="h-4 w-4 text-[#c9a24b]" />
          </div>
          <div className="mt-2 text-3xl font-bold text-[#141c2b]">
            {db.consultations.length}
          </div>
          <div className="mt-1 text-xs text-[#5b6577]">
            {tr(lang, "Conseils & avis juridiques", "الاستشارات القانونية")}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("procedures")}
          className="rounded-2xl border border-[#141c2b]/10 bg-white p-5 text-start shadow-2xs transition hover:border-[#c9a24b]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#5b6577]">
              {tr(lang, "Procédures & Délais", "الإجراءات والآجال")}
            </span>
            <CheckSquare className="h-4 w-4 text-[#c9a24b]" />
          </div>
          <div className="mt-2 text-3xl font-bold text-[#141c2b]">
            {openTasks.length}
          </div>
          <div className="mt-1 text-xs text-[#5b6577]">
            {tr(lang, "Tâches actives en cours", "إجراءات قيد الإنجاز")}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("facturation")}
          className="rounded-2xl border border-[#141c2b]/10 bg-white p-5 text-start shadow-2xs transition hover:border-[#c9a24b]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#5b6577]">
              {tr(lang, "Encaissé ce mois", "المحصل هذا الشهر")}
            </span>
            <Receipt className="h-4 w-4 text-[#1f5e4e]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1f5e4e]">
            {formatMAD(paidThisMonth)}
          </div>
          <div className="mt-1 text-xs text-[#5b6577]">
            {tr(lang, `${unpaidCount} facture(s) en attente`, `${unpaidCount} فاتورة غير مؤداة`)}
          </div>
        </button>
      </div>

      {/* Programme du jour Grid (Audiences + Appointments/Tasks + Recent Mahakim Activity) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 7 cols: Rôle des audiences & Prochaines audiences */}
        <div className="space-y-6 lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-[#141c2b]/12 bg-white shadow-2xs">
            <div className="gold-ruler-bar h-2 w-full">
              <div className="gold-ruler-ticks h-full w-full" />
            </div>
            <div className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-lg font-semibold text-[#141c2b]">
                  {tr(lang, "Prochaines audiences (Mahakim.ma)", "الجلسات القادمة (محاكم.ما)")}
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate("audiences")}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#9a7a2e] hover:underline"
                >
                  {tr(lang, "Rôle des audiences", "جدول الجلسات")}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-semibold">
                <span className="rounded-full bg-[#eef1f5] px-2.5 py-0.5 text-[#141c2b]">
                  {todayHearings.length} {tr(lang, "Aujourd'hui", "اليوم")}
                </span>
                <span className="rounded-full bg-[#c9a24b]/15 px-2.5 py-0.5 text-[#8a6a1f]">
                  {upcomingHearings.length} {tr(lang, "À venir", "قادمة")}
                </span>
                <span className="rounded-full bg-[#1f5e4e]/10 px-2.5 py-0.5 text-[#1f5e4e]">
                  {todayAppointments.length} {tr(lang, "RDV aujourd'hui", "مواعيد اليوم")}
                </span>
              </div>

              <div className="mt-4 space-y-2.5">
                {upcomingHearings.length === 0 ? (
                  <p className="rounded-xl bg-[#f5f7fa] p-4 text-xs text-[#5b6577]">
                    {tr(lang, "Aucune audience programmée.", "لا توجد جلسات مبرمجة حاليا.")}
                  </p>
                ) : (
                  upcomingHearings.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => onNavigate("dossiers", d.id)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#141c2b]/10 bg-[#f8f9fb] p-3.5 text-start transition hover:border-[#c9a24b] hover:bg-white"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-[#141c2b] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#d4ae5c]">
                            {d.internalRef}
                          </span>
                          <span dir="ltr" className="font-mono text-xs font-bold text-[#141c2b]">
                            {d.fullNumber}
                          </span>
                          <span className="rounded-full bg-[#1f5e4e]/10 px-2 py-0.5 text-[10px] font-semibold text-[#1f5e4e]">
                            mahakim.ma
                          </span>
                        </div>
                        <div className="mt-1 truncate text-xs font-semibold text-[#3a4456]">
                          {lang === "ar" ? d.courtNameAr : d.courtNameFr} — {d.title}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-[#5b6577]">
                          {d.clientName || "—"} c/ {d.opposingParty}
                        </div>
                      </div>
                      <div className="shrink-0 text-end">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#141c2b] px-2.5 py-1 font-mono text-xs font-bold text-white">
                          <Gavel className="h-3 w-3 text-[#d4ae5c]" />
                          {d.nextHearingDate}
                        </span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Activité récente (Mahakim sync logs) */}
          <div className="rounded-2xl border border-[#141c2b]/10 bg-white p-5 shadow-2xs">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#141c2b]">
              <TrendingUp className="h-4 w-4 text-[#c9a24b]" />
              {tr(lang, "Activité récente & Synchronisations", "النشاط الأخير ومزامنة محاكم.ما")}
            </h2>
            <div className="mt-3 space-y-2.5">
              {db.dossiers
                .flatMap((d) =>
                  d.journal.slice(0, 2).map((j) => ({ ...j, ref: d.internalRef, dossierId: d.id }))
                )
                .slice(0, 5)
                .map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate("dossiers", item.dossierId)}
                    className="flex w-full items-start justify-between gap-3 rounded-xl bg-[#f5f7fa] px-3.5 py-2.5 text-start transition hover:bg-[#eef1f5]"
                  >
                    <div className="text-xs text-[#141c2b]">
                      <span className="me-1.5 font-mono font-bold text-[#9a7a2e]">{item.ref}</span>
                      {item.text}
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-[#5b6577]">
                      {item.date.slice(0, 10)}
                    </span>
                  </button>
                ))}
            </div>
          </div>
        </div>

        {/* Right 5 cols: Rendez-vous + Tâches & Procédures */}
        <div className="space-y-6 lg:col-span-5">
          {/* Rendez-vous */}
          <div className="rounded-2xl border border-[#141c2b]/10 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#141c2b]">
                <CalendarDays className="h-4 w-4 text-[#c9a24b]" />
                {tr(lang, "Prochains rendez-vous", "المواعيد القادمة")}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate("rendezvous")}
                className="rounded-md bg-[#f5f7fa] p-1 text-[#141c2b] hover:bg-[#c9a24b]/20"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {db.appointments.slice(0, 4).map((apt) => (
                <div
                  key={apt.id}
                  className="rounded-xl border border-[#141c2b]/8 bg-[#f8f9fb] p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#141c2b]">{apt.title}</span>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#9a7a2e]">
                      <Clock className="h-3 w-3" />
                      {apt.date} · {apt.time}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-[#5b6577]">
                    {apt.clientName} · {apt.location}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Tâches & Procédures */}
          <div className="rounded-2xl border border-[#141c2b]/10 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#141c2b]">
                <CheckSquare className="h-4 w-4 text-[#c9a24b]" />
                {tr(lang, "Tâches & Procédures", "المهام والإجراءات")}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate("procedures")}
                className="rounded-md bg-[#f5f7fa] p-1 text-[#141c2b] hover:bg-[#c9a24b]/20"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {db.tasks.slice(0, 5).map((task) => (
                <div
                  key={task.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-[#141c2b]/8 bg-[#f8f9fb] p-3"
                >
                  <label className="flex cursor-pointer items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={task.status === "terminee"}
                      onChange={() => void onAction("toggleTaskStatus", { id: task.id })}
                      className="mt-0.5 h-4 w-4 accent-[#141c2b]"
                    />
                    <div>
                      <div
                        className={`text-xs font-semibold ${
                          task.status === "terminee"
                            ? "text-[#8a93a3] line-through"
                            : "text-[#141c2b]"
                        }`}
                      >
                        {task.title}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#5b6577]">
                        <span className="font-mono">{task.dueDate}</span>
                        {task.isLegalDeadline && (
                          <span className="rounded bg-[#9f2a2a]/12 px-1.5 py-0.5 text-[10px] font-bold text-[#9f2a2a]">
                            {tr(lang, "Délai légal", "أجل قانوني")}
                          </span>
                        )}
                      </div>
                    </div>
                  </label>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
