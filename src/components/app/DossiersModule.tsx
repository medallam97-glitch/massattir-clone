"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  Calculator,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  Gavel,
  History,
  MessageSquare,
  Plus,
  Receipt,
  RefreshCw,
  Scale,
  Search,
  StickyNote,
  Trash2,
  Users,
} from "lucide-react";
import { CabinetDossier, DossierStage } from "@/lib/cabinet-db";
import { formatMAD } from "@/lib/moroccan-money";
import { ModuleProps, downloadCsv, tr } from "./types";

const STAGES: Array<{ key: DossierStage; fr: string; ar: string }> = [
  { key: "en_preparation", fr: "En préparation", ar: "قيد التحضير" },
  { key: "en_procedure", fr: "En procédure", ar: "في المسطرة" },
  { key: "en_audience", fr: "En audience", ar: "في الجلسات" },
  { key: "en_notification", fr: "En notification", ar: "في التبليغ" },
  { key: "en_execution", fr: "En exécution", ar: "في التنفيذ" },
  { key: "juge", fr: "Jugé", ar: "محكوم" },
  { key: "archive", fr: "Archivé", ar: "مؤرشف" },
];

type DossierTab =
  | "synthese"
  | "audiences"
  | "historique"
  | "parties"
  | "lies"
  | "delais"
  | "comptabilite"
  | "notes"
  | "journal";

export function DossiersModule({
  lang,
  db,
  onAction,
  onNavigate,
  focusId,
  clearFocusId,
  showToast,
}: ModuleProps) {
  const [selectedId, setSelectedId] = useState<string | null>(focusId || null);
  const [activeTab, setActiveTab] = useState<DossierTab>("synthese");
  const [stageFilter, setStageFilter] = useState<string>("all");
  const [ownershipFilter, setOwnershipFilter] = useState<"all" | "personnel" | "correspondance">("all");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  // Sub-forms inside detail view
  const [noteDraft, setNoteDraft] = useState("");
  const [journalDraft, setJournalDraft] = useState("");
  const [journalChannel, setJournalChannel] = useState<CabinetDossier["journal"][number]["channel"]>("appel");
  const [accDraft, setAccDraft] = useState({ kind: "frais", label: "", amount: "" });
  const [deadlineStart, setDeadlineStart] = useState(new Date().toISOString().slice(0, 10));
  const [deadlineDays, setDeadlineDays] = useState(30);

  const [newDossierForm, setNewDossierForm] = useState({
    title: "",
    year: "2026",
    caseCode: "1201",
    caseNumber: "",
    courtNameAr: "المحكمة الابتدائية بالحاجب",
    courtId: "163",
    clientId: "",
    opposingParty: "",
    agreedFees: "10000",
    degree: "1ere_instance",
  });

  useEffect(() => {
    if (focusId) {
      setSelectedId(focusId);
      setActiveTab("synthese");
      clearFocusId?.();
    }
  }, [focusId, clearFocusId]);

  const selected: CabinetDossier | null =
    db.dossiers.find((d) => d.id === selectedId) || null;

  const filtered = db.dossiers.filter((d) => {
    if (stageFilter !== "all" && d.stage !== stageFilter) return false;
    if (ownershipFilter !== "all" && d.ownership !== ownershipFilter) return false;
    if (search.trim()) {
      const hay = `${d.internalRef} ${d.fullNumber} ${d.title} ${d.clientName || ""} ${d.opposingParty} ${d.courtNameAr} ${d.courtNameFr}`.toLowerCase();
      if (!hay.includes(search.toLowerCase())) return false;
    }
    return true;
  });

  function exportDossiersCsv() {
    downloadCsv(
      "massattir-dossiers.csv",
      ["Ref", "N° Mahakim", "Titre", "Client", "Partie adverse", "Juridiction", "Degré", "Prochaine audience", "Statut"],
      filtered.map((d) => [
        d.internalRef,
        d.fullNumber,
        d.title,
        d.clientName || "",
        d.opposingParty,
        lang === "ar" ? d.courtNameAr : d.courtNameFr,
        d.degree,
        d.nextHearingDate || "",
        d.stage,
      ])
    );
    showToast(tr(lang, "Export CSV des dossiers téléchargé.", "تم تصدير ملف CSV بنجاح."));
  }

  async function handleSyncOne(id: string) {
    setSyncingId(id);
    const ok = await onAction("syncDossiers", { dossierId: id });
    setSyncingId(null);
    if (ok) {
      showToast(
        tr(lang, "Dossier synchronisé en direct avec Mahakim.ma !", "تم تحديث الملف مباشرة من محاكم.ما!")
      );
    }
  }

  function computeDeadlineEnd(start: string, days: number): string {
    const dt = new Date(start + "T09:00:00Z");
    if (Number.isNaN(dt.getTime())) return "—";
    dt.setUTCDate(dt.getUTCDate() + days);
    return dt.toISOString().slice(0, 10);
  }

  // =========================================================================
  // DOSSIER DETAIL VIEW (Massattir 13-tab rich workspace)
  // =========================================================================
  if (selected) {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const portalUrl = `${origin}/portal/${selected.portalToken}`;
    const totalFrais = selected.accounting
      .filter((a) => a.kind === "frais")
      .reduce((s, a) => s + a.amount, 0);
    const totalHonoraires = selected.accounting
      .filter((a) => a.kind === "honoraires")
      .reduce((s, a) => s + a.amount, 0);
    const toBill = selected.accounting
      .filter((a) => !a.billed)
      .reduce((s, a) => s + a.amount, 0);
    const computedDue = computeDeadlineEnd(deadlineStart, deadlineDays);

    return (
      <div className="space-y-5">
        {/* Top Back + Inline Status + Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5b6577] hover:text-[#141c2b]"
          >
            <ArrowLeft className="h-4 w-4" />
            {tr(lang, "Retour aux dossiers", "العودة إلى الملفات")}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selected.stage}
              onChange={(e) =>
                void onAction("updateDossier", {
                  id: selected.id,
                  stage: e.target.value,
                })
              }
              className="rounded-lg border border-[#141c2b]/15 bg-white px-3 py-1.5 text-xs font-bold text-[#141c2b]"
            >
              {STAGES.map((st) => (
                <option key={st.key} value={st.key}>
                  {lang === "ar" ? st.ar : st.fr}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => void handleSyncOne(selected.id)}
              disabled={syncingId === selected.id}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1f5e4e] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${syncingId === selected.id ? "animate-spin" : ""}`}
              />
              {tr(lang, "Actualiser Mahakim.ma", "تحديث من محاكم.ما")}
            </button>

            <button
              type="button"
              onClick={async () => {
                await onAction("deleteDossier", { id: selected.id });
                setSelectedId(null);
              }}
              className="rounded-lg border border-[#9f2a2a]/20 bg-white p-1.5 text-[#9f2a2a] hover:bg-[#9f2a2a]/10"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navy Dossier Header Card */}
        <div className="overflow-hidden rounded-2xl border border-[#141c2b]/15 bg-white shadow-sm">
          <div className="ruled-paper-dark p-6 text-white">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#c9a24b] px-2 py-0.5 font-mono text-xs font-extrabold text-[#141c2b]">
                {selected.internalRef}
              </span>
              <span dir="ltr" className="rounded-md bg-white/10 px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                {selected.fullNumber}
              </span>
              <span className="rounded-full bg-[#1f5e4e] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                {selected.degree === "appel"
                  ? tr(lang, "Appel", "استئناف")
                  : selected.degree === "cassation"
                  ? tr(lang, "Cassation", "نقض")
                  : tr(lang, "1ère instance", "ابتدائي")}
              </span>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-[#f3d68b]">
                {lang === "ar" ? selected.natureAr : selected.natureFr}
              </span>
            </div>

            <h1 className="font-editorial mt-2.5 text-2xl font-semibold text-white">
              {selected.title}
            </h1>
            <p className="mt-1 text-xs text-white/80">
              <span className="font-bold text-white">{selected.clientName || "—"}</span>{" "}
              <span className="text-[#d4ae5c]">({tr(lang, "Client", "الموكل")})</span>{" "}
              {tr(lang, "contre", "ضد")}{" "}
              <span className="font-bold text-white">{selected.opposingParty}</span>
            </p>
            <p className="mt-1.5 text-xs text-white/75">
              {lang === "ar" ? selected.courtNameAr : selected.courtNameFr} ·{" "}
              {lang === "ar" ? selected.chamberAr : selected.chamberFr} ·{" "}
              {tr(lang, "Juge rapporteur :", "القاضي المقرر:")}{" "}
              <span className="text-white">{lang === "ar" ? selected.judgeAr : selected.judgeFr}</span>
            </p>
          </div>

          {/* Massattir Tabs Strip */}
          <div className="flex flex-wrap gap-1 border-b border-[#141c2b]/10 bg-[#f5f7fa] px-4 pt-2">
            {(
              [
                { k: "synthese", icon: FileText, label: tr(lang, "Synthèse", "ملخص الملف") },
                { k: "audiences", icon: Gavel, label: `${tr(lang, "Audiences", "الجلسات")} (${selected.hearings.length})` },
                { k: "historique", icon: History, label: tr(lang, "Historique", "السجل") },
                { k: "parties", icon: Users, label: `${tr(lang, "Parties", "الأطراف")} (${selected.parties.length})` },
                { k: "lies", icon: FileCheck2, label: `${tr(lang, "Dossiers liés", "الملفات المرتبطة")} (${selected.notifications.length})` },
                { k: "delais", icon: Calculator, label: tr(lang, "Délais légaux", "حاسبة الآجال") },
                { k: "comptabilite", icon: Receipt, label: tr(lang, "Comptabilité", "المحاسبة") },
                { k: "notes", icon: StickyNote, label: `${tr(lang, "Notes", "ملاحظات")} (${selected.notes.length})` },
                { k: "journal", icon: MessageSquare, label: `${tr(lang, "Journal", "اليومية")} (${selected.journal.length})` },
              ] as const
            ).map((tb) => {
              const Icon = tb.icon;
              const active = activeTab === tb.k;
              return (
                <button
                  key={tb.k}
                  type="button"
                  onClick={() => setActiveTab(tb.k)}
                  className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-bold transition ${
                    active
                      ? "border-[#c9a24b] bg-white text-[#141c2b] rounded-t-lg"
                      : "border-transparent text-[#5b6577] hover:text-[#141c2b]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tb.label}
                </button>
              );
            })}
          </div>

          {/* Tab Panel */}
          <div className="p-5 sm:p-6">
            {activeTab === "synthese" && (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-7">
                  <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#141c2b]/10 bg-[#f8f9fb] p-4 text-xs sm:grid-cols-3">
                    <div>
                      <div className="text-[#5b6577]">{tr(lang, "Date d'ouverture", "تاريخ الفتح")}</div>
                      <div className="mt-0.5 font-mono font-bold text-[#141c2b]">{selected.registrationDate}</div>
                    </div>
                    <div>
                      <div className="text-[#5b6577]">{tr(lang, "Honoraires convenus", "الأتعاب المتفق عليها")}</div>
                      <div className="mt-0.5 font-bold text-[#1f5e4e]">{formatMAD(selected.agreedFees)}</div>
                    </div>
                    <div>
                      <div className="text-[#5b6577]">{tr(lang, "Prochaine audience", "الجلسة القادمة")}</div>
                      <div className="mt-0.5 font-mono font-bold text-[#9a7a2e]">
                        {selected.nextHearingDate || "—"}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#5b6577]">{tr(lang, "Avocat responsable", "المحامي المسؤول")}</div>
                      <div className="mt-0.5 font-semibold text-[#141c2b]">{selected.responsibleLawyer}</div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-[#5b6577]">{tr(lang, "Dernier état Mahakim.ma", "آخر مآل من محاكم.ما")}</div>
                      <div className="mt-0.5 font-semibold text-[#141c2b]">
                        {lang === "ar" ? selected.statusAr : selected.statusFr}
                      </div>
                    </div>
                  </div>

                  {/* Convention Art. 54 toggle */}
                  <div className="flex items-center justify-between rounded-xl border border-[#c9a24b]/35 bg-[#c9a24b]/8 p-4">
                    <div>
                      <div className="text-xs font-bold text-[#141c2b]">
                        {tr(lang, "Convention d'honoraires (Art. 54 Loi 66.23)", "اتفاقية الأتعاب (المادة 54 من القانون 66.23)")}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#5b6577]">
                        {selected.hasFeeAgreement
                          ? tr(lang, "Signée et enregistrée au dossier.", "موقعة ومحفوظة بالملف.")
                          : tr(lang, "En attente de signature du client.", "في انتظار توقيع الموكل.")}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void onAction("updateDossier", {
                          id: selected.id,
                          hasFeeAgreement: !selected.hasFeeAgreement,
                        })
                      }
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                        selected.hasFeeAgreement
                          ? "bg-[#1f5e4e] text-white"
                          : "bg-[#141c2b] text-white"
                      }`}
                    >
                      {selected.hasFeeAgreement
                        ? tr(lang, "Signée ✓", "موقعة ✓")
                        : tr(lang, "Marquer signée", "تأكيد التوقيع")}
                    </button>
                  </div>
                </div>

                {/* Right 5 cols: Suivi Mahakim.ma + Portail Client */}
                <div className="space-y-4 lg:col-span-5">
                  <div className="rounded-xl border border-[#1f5e4e]/25 bg-[#1f5e4e]/6 p-4">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1f5e4e]">
                        <Scale className="h-4 w-4" />
                        {tr(lang, "Suivi automatique mahakim.ma", "التتبع التلقائي عبر محاكم.ما")}
                      </span>
                      <span className="rounded-full bg-[#1f5e4e] px-2 py-0.5 text-[10px] font-bold text-white">
                        LIVE
                      </span>
                    </div>
                    <p className="mt-2 text-[11px] leading-relaxed text-[#3a4456]">
                      {tr(
                        lang,
                        "Synchronisation directe (ID juridiction " + selected.courtId + ") — vérification automatique 4x/jour (09h, 12h, 15h, 18h).",
                        "ربط مباشر (معرف المحكمة " + selected.courtId + ") — تحديث تلقائي 4 مرات يومياً."
                      )}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void handleSyncOne(selected.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#1f5e4e] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        {tr(lang, "Synchroniser maintenant", "تحديث الآن")}
                      </button>
                      <a
                        href="https://www.mahakim.ma/Ar/Services/SuiviAffaires_new/"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#141c2b]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#141c2b]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        mahakim.ma
                      </a>
                    </div>
                  </div>

                  {/* Portail client card */}
                  <div className="rounded-xl border border-[#141c2b]/12 bg-[#f8f9fb] p-4">
                    <div className="text-xs font-bold text-[#141c2b]">
                      {tr(lang, "Portail Client (lien direct sans connexion)", "بوابة الموكل (رابط مباشر)")}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(portalUrl);
                          showToast(tr(lang, "Lien portail dossier copié !", "تم نسخ رابط بوابة الملف!"));
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#141c2b]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#141c2b]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        {tr(lang, "Copier lien", "نسخ الرابط")}
                      </button>
                      <a
                        href={`/portal/${selected.portalToken}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-[#c9a24b] px-3 py-1.5 text-xs font-bold text-[#141c2b]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        {tr(lang, "Aperçu client", "معاينة الموكل")}
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {(activeTab === "audiences" || activeTab === "historique") && (
              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs">
                  <thead>
                    <tr className="border-b border-[#141c2b]/10 font-bold text-[#5b6577]">
                      <th className="py-2 pe-4 text-start">{tr(lang, "Date", "التاريخ")}</th>
                      <th className="py-2 pe-4 text-start">{tr(lang, "Décision / Étape Mahakim", "القرار / الإجراء")}</th>
                      <th className="py-2 text-start">{tr(lang, "Renvoi au", "الجلسة الموالية")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#141c2b]/8">
                    {selected.hearings.map((h) => (
                      <tr key={h.id} className={h.isJudgment ? "bg-[#c9a24b]/10" : ""}>
                        <td className="whitespace-nowrap py-3 pe-4 font-mono font-bold text-[#141c2b]">
                          {h.date} {h.time || ""}
                        </td>
                        <td className="py-3 pe-4 leading-relaxed text-[#141c2b]">
                          {h.judgmentNumber && (
                            <span className="me-1.5 rounded bg-[#9f2a2a] px-1.5 py-0.5 text-[10px] font-bold text-white">
                              N° {h.judgmentNumber}
                            </span>
                          )}
                          {lang === "ar" ? h.decisionAr : h.decisionFr}
                        </td>
                        <td className="whitespace-nowrap py-3 font-mono font-bold text-[#1f5e4e]">
                          {h.nextHearingDate || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === "parties" && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {selected.parties.map((pt, i) => (
                  <div key={i} className="rounded-xl border border-[#141c2b]/10 bg-[#f8f9fb] p-4">
                    <span className="rounded bg-[#141c2b] px-2 py-0.5 text-[11px] font-bold text-[#d4ae5c]">
                      {lang === "ar" ? pt.roleAr : pt.roleFr}
                    </span>
                    <div className="mt-2 text-sm font-bold text-[#141c2b]">
                      {lang === "ar" ? pt.fullNameAr : pt.fullNameFr}
                    </div>
                    <div className="mt-1 text-xs text-[#5b6577]">
                      {tr(lang, "Avocat :", "المحامي:")} {lang === "ar" ? pt.lawyerAr : pt.lawyerFr}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === "lies" && (
              <div className="space-y-2.5">
                {selected.notifications.length === 0 ? (
                  <p className="text-xs text-[#5b6577]">
                    {tr(lang, "Aucun dossier lié (appel / notification / exécution).", "لا توجد ملفات مرتبطة مسجلة.")}
                  </p>
                ) : (
                  selected.notifications.map((n, i) => (
                    <div key={i} className="flex items-center justify-between rounded-xl border border-[#141c2b]/10 bg-[#f8f9fb] p-3.5 text-xs">
                      <div>
                        <span dir="ltr" className="font-mono font-bold text-[#141c2b]">{n.reference}</span>
                        <div className="text-[#5b6577]">{lang === "ar" ? n.targetAr : n.targetFr}</div>
                      </div>
                      <span className="rounded-full bg-[#1f5e4e]/10 px-2.5 py-1 font-semibold text-[#1f5e4e]">
                        {lang === "ar" ? n.typeAr : n.typeFr}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Statutory Moroccan Legal Deadline Calculator (Observed on Massattir Dossier tab 13!) */}
            {activeTab === "delais" && (
              <div className="space-y-4">
                <div className="rounded-xl border border-[#141c2b]/12 bg-[#f8f9fb] p-4">
                  <h3 className="text-sm font-bold text-[#141c2b]">
                    {tr(lang, "Calculer un délai légal marocain", "حاسبة الآجال القانونية المغربية")}
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-[#5b6577]">
                        {tr(lang, "Nature du délai", "نوع الأجل القانوني")}
                      </label>
                      <select
                        value={deadlineDays}
                        onChange={(e) => setDeadlineDays(Number(e.target.value))}
                        className="w-full rounded-lg border border-[#141c2b]/15 bg-white px-3 py-2 text-xs font-semibold"
                      >
                        <option value={db.settings.deadlines.appelCpc}>
                          {tr(lang, `Appel civil CPC (${db.settings.deadlines.appelCpc}j)`, `استئناف مدني (${db.settings.deadlines.appelCpc} يوم)`)}
                        </option>
                        <option value={db.settings.deadlines.appelCommerce}>
                          {tr(lang, `Appel commercial Loi 53-95 (${db.settings.deadlines.appelCommerce}j)`, `استئناف تجاري (${db.settings.deadlines.appelCommerce} يوم)`)}
                        </option>
                        <option value={db.settings.deadlines.appelPenal}>
                          {tr(lang, `Appel pénal CPP (${db.settings.deadlines.appelPenal}j)`, `استئناف جنحي (${db.settings.deadlines.appelPenal} أيام)`)}
                        </option>
                        <option value={db.settings.deadlines.appelAdministratif}>
                          {tr(lang, `Appel administratif (${db.settings.deadlines.appelAdministratif}j)`, `استئناف إداري (${db.settings.deadlines.appelAdministratif} يوم)`)}
                        </option>
                        <option value={db.settings.deadlines.cassationCivile}>
                          {tr(lang, `Pourvoi en cassation (${db.settings.deadlines.cassationCivile}j)`, `الطعن بالنقض (${db.settings.deadlines.cassationCivile} يوم)`)}
                        </option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-[#5b6577]">
                        {tr(lang, "Point de départ (notification)", "تاريخ التبليغ (بداية الأجل)")}
                      </label>
                      <input
                        type="date"
                        value={deadlineStart}
                        onChange={(e) => setDeadlineStart(e.target.value)}
                        className="w-full rounded-lg border border-[#141c2b]/15 bg-white px-3 py-2 text-xs font-mono"
                      />
                    </div>
                    <div className="flex flex-col justify-between rounded-xl bg-[#141c2b] p-3 text-white">
                      <span className="text-[11px] text-[#d4ae5c]">
                        {tr(lang, "Date limite calculée", "آخر أجل للطعن")}
                      </span>
                      <span className="font-mono text-lg font-bold">{computedDue}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await onAction("createTask", {
                        title: `${tr(lang, "Échéance légale", "أجل قانوني")} (${deadlineDays}j) — ${selected.internalRef} (${selected.fullNumber})`,
                        dossierRef: selected.internalRef,
                        dossierId: selected.id,
                        dueDate: computedDue,
                        isLegalDeadline: true,
                      });
                      showToast(tr(lang, "Délai ajouté aux procédures du dossier !", "تمت إضافة الأجل إلى إجراءات الملف!"));
                    }}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#9f2a2a] px-3.5 py-2 text-xs font-bold text-white hover:opacity-90"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {tr(lang, "Ajouter aux délais du dossier", "إضافة إلى آجال الملف")}
                  </button>
                </div>
              </div>
            )}

            {activeTab === "comptabilite" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl bg-[#f5f7fa] p-3.5">
                    <div className="text-[11px] text-[#5b6577]">{tr(lang, "Frais & débours", "المصاريف")}</div>
                    <div className="mt-1 text-lg font-bold text-[#141c2b]">{formatMAD(totalFrais)}</div>
                  </div>
                  <div className="rounded-xl bg-[#f5f7fa] p-3.5">
                    <div className="text-[11px] text-[#5b6577]">{tr(lang, "Honoraires", "الأتعاب")}</div>
                    <div className="mt-1 text-lg font-bold text-[#1f5e4e]">{formatMAD(totalHonoraires)}</div>
                  </div>
                  <div className="rounded-xl bg-[#c9a24b]/12 p-3.5">
                    <div className="text-[11px] text-[#8a6a1f]">{tr(lang, "À facturer", "في انتظار الفوترة")}</div>
                    <div className="mt-1 text-lg font-bold text-[#141c2b]">{formatMAD(toBill)}</div>
                  </div>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!accDraft.label || !accDraft.amount) return;
                    await onAction("addDossierAccounting", {
                      dossierId: selected.id,
                      kind: accDraft.kind,
                      label: accDraft.label,
                      amount: Number(accDraft.amount),
                    });
                    setAccDraft({ kind: "frais", label: "", amount: "" });
                  }}
                  className="flex flex-wrap gap-2"
                >
                  <select
                    value={accDraft.kind}
                    onChange={(e) => setAccDraft({ ...accDraft, kind: e.target.value })}
                    className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
                  >
                    <option value="frais">{tr(lang, "Frais", "مصاريف")}</option>
                    <option value="honoraires">{tr(lang, "Honoraires", "أتعاب")}</option>
                  </select>
                  <input
                    placeholder={tr(lang, "Libellé de l'opération", "بيان العملية")}
                    value={accDraft.label}
                    onChange={(e) => setAccDraft({ ...accDraft, label: e.target.value })}
                    className="flex-1 rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
                  />
                  <input
                    type="number"
                    placeholder="DH"
                    value={accDraft.amount}
                    onChange={(e) => setAccDraft({ ...accDraft, amount: e.target.value })}
                    className="w-28 rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-[#141c2b] px-4 py-2 text-xs font-bold text-white"
                  >
                    {tr(lang, "Ajouter", "إضافة")}
                  </button>
                </form>

                <div className="space-y-2">
                  {selected.accounting.map((a) => (
                    <div key={a.id} className="flex items-center justify-between rounded-xl border border-[#141c2b]/10 bg-[#f8f9fb] px-4 py-2.5 text-xs">
                      <div>
                        <span className="font-bold text-[#141c2b]">{a.label}</span>
                        <div className="font-mono text-[11px] text-[#5b6577]">{a.date} · {a.kind}</div>
                      </div>
                      <span className="font-mono font-bold text-[#141c2b]">{formatMAD(a.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "notes" && (
              <div className="space-y-4">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!noteDraft.trim()) return;
                    await onAction("addDossierNote", { dossierId: selected.id, text: noteDraft });
                    setNoteDraft("");
                  }}
                  className="flex gap-2"
                >
                  <input
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder={tr(lang, "Ajouter une note interne sur le dossier…", "أضف ملاحظة داخلية حول الملف...")}
                    className="flex-1 rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
                  />
                  <button type="submit" className="rounded-lg bg-[#141c2b] px-4 py-2 text-xs font-bold text-white">
                    {tr(lang, "Enregistrer", "حفظ")}
                  </button>
                </form>
                <div className="space-y-2">
                  {selected.notes.map((n) => (
                    <div key={n.id} className="rounded-xl bg-[#f8f9fb] p-3 text-xs">
                      <p className="text-[#141c2b]">{n.text}</p>
                      <div className="mt-1 text-[10px] text-[#5b6577]">{n.author} · {n.createdAt.slice(0, 10)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "journal" && (
              <div className="space-y-4">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!journalDraft.trim()) return;
                    await onAction("addDossierJournal", {
                      dossierId: selected.id,
                      channel: journalChannel,
                      text: journalDraft,
                    });
                    setJournalDraft("");
                  }}
                  className="flex flex-wrap gap-2"
                >
                  <select
                    value={journalChannel}
                    onChange={(e) =>
                      setJournalChannel(e.target.value as CabinetDossier["journal"][number]["channel"])
                    }
                    className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
                  >
                    <option value="appel">Appel</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="email">E-mail</option>
                    <option value="reunion">Réunion</option>
                    <option value="courrier">Courrier</option>
                    <option value="note">Note</option>
                  </select>
                  <input
                    value={journalDraft}
                    onChange={(e) => setJournalDraft(e.target.value)}
                    placeholder={tr(lang, "Consigner un appel, WhatsApp ou échange…", "توثيق مكالمة أو تواصل واتساب...")}
                    className="flex-1 rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
                  />
                  <button type="submit" className="rounded-lg bg-[#141c2b] px-4 py-2 text-xs font-bold text-white">
                    {tr(lang, "Consigner", "توثيق")}
                  </button>
                </form>
                <div className="space-y-2">
                  {selected.journal.map((j) => (
                    <div key={j.id} className="flex items-start justify-between gap-2 rounded-xl bg-[#f8f9fb] p-3 text-xs">
                      <div>
                        <span className="me-2 rounded bg-[#141c2b]/10 px-2 py-0.5 text-[10px] font-bold uppercase text-[#141c2b]">
                          {j.channel}
                        </span>
                        <span className="text-[#141c2b]">{j.text}</span>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] text-[#5b6577]">{j.date.slice(0, 10)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // DOSSIERS LIST VIEW (Exact Massattir filters + 10-col table)
  // =========================================================================
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
            {tr(lang, "Dossiers", "الملفات")}{" "}
            <span className="font-mono text-base text-[#9a7a2e]">
              ({filtered.length} / {db.dossiers.length})
            </span>
          </h1>
          <p className="text-xs text-[#5b6577]">
            {tr(
              lang,
              "Suivi centralisé des dossiers synchronisés en temps réel avec Mahakim.ma.",
              "تدبير شامل لملفات المكتب مع التتبع المباشر عبر محاكم.ما."
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportDossiersCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#141c2b]/15 bg-white px-3 py-2 text-xs font-semibold text-[#141c2b] hover:bg-[#f5f7fa]"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => onNavigate("mahakim")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1f5e4e] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            <Scale className="h-3.5 w-3.5" />
            {tr(lang, "Importer Mahakim.ma", "استيراد من محاكم.ما")}
          </button>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#141c2b] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1f2a3d]"
          >
            <Plus className="h-4 w-4 text-[#d4ae5c]" />
            {tr(lang, "Nouveau dossier", "ملف جديد")}
          </button>
        </div>
      </div>

      {/* Stage Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setStageFilter("all")}
          className={`rounded-full px-3 py-1 text-xs font-bold transition ${
            stageFilter === "all"
              ? "bg-[#141c2b] text-white"
              : "bg-white text-[#5b6577] ring-1 ring-[#141c2b]/10 hover:text-[#141c2b]"
          }`}
        >
          {tr(lang, "Tous", "الكل")} ({db.dossiers.length})
        </button>
        {STAGES.map((st) => {
          const count = db.dossiers.filter((d) => d.stage === st.key).length;
          return (
            <button
              key={st.key}
              type="button"
              onClick={() => setStageFilter(st.key)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                stageFilter === st.key
                  ? "bg-[#c9a24b] text-[#141c2b]"
                  : "bg-white text-[#5b6577] ring-1 ring-[#141c2b]/10 hover:text-[#141c2b]"
              }`}
            >
              {lang === "ar" ? st.ar : st.fr} ({count})
            </button>
          );
        })}
      </div>

      {/* Ownership Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-[#141c2b]/10 bg-white p-1 text-xs font-semibold">
          {(
            [
              { k: "all", label: tr(lang, "Tous", "الكل") },
              { k: "personnel", label: tr(lang, "Dossiers personnels", "ملفات شخصية") },
              { k: "correspondance", label: tr(lang, "Correspondance", "إنابة / مراسلة") },
            ] as const
          ).map((o) => (
            <button
              key={o.k}
              type="button"
              onClick={() => setOwnershipFilter(o.k)}
              className={`rounded-lg px-3 py-1.5 transition ${
                ownershipFilter === o.k
                  ? "bg-[#141c2b] text-white"
                  : "text-[#5b6577] hover:text-[#141c2b]"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>

        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-[#8a93a3]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr(lang, "Filtrer dossiers, clients, n°…", "تصفية الملفات، الموكلين، الأرقام...")}
            className="w-full rounded-xl border border-[#141c2b]/12 bg-white py-2 pe-3 ps-9 text-xs"
          />
        </div>
      </div>

      {showCreate && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await onAction("createManualDossier", {
              ...newDossierForm,
              agreedFees: Number(newDossierForm.agreedFees || 0),
            });
            if (ok) {
              setShowCreate(false);
              showToast(tr(lang, "Nouveau dossier créé au cabinet.", "تم إنشاء الملف بنجاح."));
            }
          }}
          className="grid grid-cols-1 gap-3 rounded-2xl border border-[#c9a24b]/40 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4"
        >
          <input
            required
            placeholder={tr(lang, "Objet / Intitulé du dossier *", "موضوع الملف *")}
            value={newDossierForm.title}
            onChange={(e) => setNewDossierForm({ ...newDossierForm, title: e.target.value })}
            className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs sm:col-span-2"
          />
          <input
            required
            placeholder={tr(lang, "N° dossier (ex: 412)", "رقم الملف")}
            value={newDossierForm.caseNumber}
            onChange={(e) => setNewDossierForm({ ...newDossierForm, caseNumber: e.target.value })}
            className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
          />
          <input
            required
            placeholder={tr(lang, "Code (ex: 1201)", "رمز الملف (1201)")}
            value={newDossierForm.caseCode}
            onChange={(e) => setNewDossierForm({ ...newDossierForm, caseCode: e.target.value })}
            className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
          />
          <select
            value={newDossierForm.clientId}
            onChange={(e) => setNewDossierForm({ ...newDossierForm, clientId: e.target.value })}
            className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
          >
            <option value="">{tr(lang, "Sélectionner un client", "اختر الموكل")}</option>
            {db.clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.fullName}
              </option>
            ))}
          </select>
          <input
            placeholder={tr(lang, "Partie adverse", "الخصم")}
            value={newDossierForm.opposingParty}
            onChange={(e) => setNewDossierForm({ ...newDossierForm, opposingParty: e.target.value })}
            className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
          />
          <input
            placeholder={tr(lang, "Juridiction", "المحكمة")}
            value={newDossierForm.courtNameAr}
            onChange={(e) => setNewDossierForm({ ...newDossierForm, courtNameAr: e.target.value })}
            className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
          />
          <input
            type="number"
            placeholder={tr(lang, "Honoraires convenus (DH)", "الأتعاب المتفق عليها (درهم)")}
            value={newDossierForm.agreedFees}
            onChange={(e) => setNewDossierForm({ ...newDossierForm, agreedFees: e.target.value })}
            className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
          />
          <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-4">
            <button type="button" onClick={() => setShowCreate(false)} className="rounded-lg border px-3 py-1.5 text-xs">
              {tr(lang, "Annuler", "إلغاء")}
            </button>
            <button type="submit" className="rounded-lg bg-[#141c2b] px-4 py-1.5 text-xs font-bold text-white">
              {tr(lang, "Créer le dossier", "إنشاء الملف")}
            </button>
          </div>
        </form>
      )}

      {/* Massattir Dossiers Table */}
      <div className="overflow-hidden rounded-2xl border border-[#141c2b]/12 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-[#141c2b]/10 bg-[#f5f7fa] text-[11px] font-bold text-[#5b6577]">
              <tr>
                <th className="px-4 py-3 text-start">{tr(lang, "Réf.", "المرجع")}</th>
                <th className="px-4 py-3 text-start">{tr(lang, "N° Mahakim", "رقم محاكم")}</th>
                <th className="px-4 py-3 text-start">{tr(lang, "Client / Adversaire", "الموكل / الخصم")}</th>
                <th className="px-4 py-3 text-start">{tr(lang, "Juridiction", "المحكمة")}</th>
                <th className="px-4 py-3 text-start">{tr(lang, "Dernière décision", "آخر قرار")}</th>
                <th className="px-4 py-3 text-start">{tr(lang, "Prochaine audience", "الجلسة القادمة")}</th>
                <th className="px-4 py-3 text-start">{tr(lang, "Statut", "الوضعية")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141c2b]/8">
              {filtered.map((d) => {
                const stageMeta = STAGES.find((s) => s.key === d.stage);
                return (
                  <tr
                    key={d.id}
                    onClick={() => setSelectedId(d.id)}
                    className="cursor-pointer transition hover:bg-[#c9a24b]/8"
                  >
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono font-bold text-[#9a7a2e]">
                      {d.internalRef}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono font-bold text-[#141c2b]" dir="ltr">
                      {d.fullNumber}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-[#141c2b]">{d.clientName || "—"}</div>
                      <div className="text-[11px] text-[#5b6577]">c/ {d.opposingParty}</div>
                    </td>
                    <td className="px-4 py-3.5 text-[#3a4456]">
                      {lang === "ar" ? d.courtNameAr : d.courtNameFr}
                    </td>
                    <td className="max-w-[220px] truncate px-4 py-3.5 text-[#3a4456]">
                      {lang === "ar" ? d.statusAr : d.statusFr}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono font-bold text-[#1f5e4e]">
                      {d.nextHearingDate || "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#141c2b]/8 px-2.5 py-0.5 text-[11px] font-semibold text-[#141c2b]">
                        <CheckCircle2 className="h-3 w-3 text-[#c9a24b]" />
                        {stageMeta ? (lang === "ar" ? stageMeta.ar : stageMeta.fr) : d.stage}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
