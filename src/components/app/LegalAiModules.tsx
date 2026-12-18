"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  History,
  ImagePlus,
  Info,
  KeyRound,
  LifeBuoy,
  Loader2,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { LegalDocumentVersion, LegalSyncLogEntry } from "@/lib/legal-sync";
import {
  MOROCCAN_LEGAL_CATEGORIES,
  MoroccanLegalDocument,
} from "@/lib/moroccan-legal-library";
import type { AssetType, UserAsset } from "@/lib/saas-types";
import { ModuleProps, downloadCsv, tr } from "./types";

/* ============================================================================
 * 1. BIBLIOTHÈQUE JURIDIQUE MAROCAINE (PostgreSQL + Daily Official Sync + Versions)
 * ========================================================================== */
export function BibliothequeModule({
  lang,
  authUser,
  authAccess,
  showToast,
}: ModuleProps) {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [items, setItems] = useState<MoroccanLegalDocument[]>([]);
  const [total, setTotal] = useState(0);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({});
  const [lastSync, setLastSync] = useState<LegalSyncLogEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const [detailDoc, setDetailDoc] = useState<MoroccanLegalDocument | null>(null);
  const [detailVersions, setDetailVersions] = useState<LegalDocumentVersion[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const canManualSync =
    authUser?.role === "super_admin" || Boolean(authAccess?.isPartner);

  async function loadLibrary() {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (cat) qs.set("category", cat);
      if (statusFilter) qs.set("status", statusFilter);
      if (query.trim()) qs.set("q", query.trim());
      qs.set("limit", "100");
      const res = await fetch(`/api/legal-library?${qs.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as {
          items: MoroccanLegalDocument[];
          total: number;
          categoryCounts: Record<string, number>;
          lastSync: LegalSyncLogEntry | null;
        };
        setItems(json.items || []);
        setTotal(json.total || 0);
        setCategoryCounts(json.categoryCounts || {});
        setLastSync(json.lastSync || null);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadLibrary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat, statusFilter]);

  async function openVersions(doc: MoroccanLegalDocument) {
    setDetailDoc(doc);
    setDetailVersions([]);
    setLoadingDetail(true);
    try {
      const res = await fetch(
        `/api/legal-library?id=${encodeURIComponent(doc.id)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const json = (await res.json()) as {
          doc: MoroccanLegalDocument;
          versions: LegalDocumentVersion[];
        };
        setDetailDoc(json.doc);
        setDetailVersions(json.versions || []);
      }
    } finally {
      setLoadingDetail(false);
    }
  }

  async function triggerSync() {
    setSyncing(true);
    try {
      const res = await fetch("/api/legal-library", { method: "POST" });
      const json = (await res.json()) as {
        ok?: boolean;
        log?: LegalSyncLogEntry;
        error?: string;
      };
      if (res.ok && json.ok) {
        showToast(
          tr(
            lang,
            `Synchronisation officielle terminée (${json.log?.upsertedCount ?? 0} textes vérifiés).`,
            `تم التحديث من المصادر الرسمية (${json.log?.upsertedCount ?? 0} وثيقة).`
          )
        );
        await loadLibrary();
      } else {
        showToast(json.error || "Erreur synchronisation");
      }
    } finally {
      setSyncing(false);
    }
  }

  const statusBadge = (s: MoroccanLegalDocument["status"]) => {
    switch (s) {
      case "en_vigueur":
        return "bg-[#1f5e4e]/15 text-[#1f5e4e]";
      case "modifie":
        return "bg-amber-500/15 text-amber-800";
      case "abroge":
        return "bg-[#9f2a2a]/15 text-[#9f2a2a]";
      case "jurisprudence":
        return "bg-indigo-500/15 text-indigo-800";
      default:
        return "bg-slate-200 text-slate-700";
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
              {tr(
                lang,
                "Bibliothèque juridique marocaine",
                "المكتبة القانونية المغربية"
              )}
            </h1>
            <span className="rounded-full bg-[#1f5e4e]/12 px-2.5 py-0.5 text-[10px] font-bold text-[#1f5e4e]">
              {total} {tr(lang, "textes officiels indexés", "نص رسمي مفهرس")}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#5b6577]">
            {tr(
              lang,
              "Référentiel synchronisé quotidiennement depuis SGG (Bulletin Officiel), Portail Adala (Ministère de la Justice), Cour Constitutionnelle et CSPJ / Cour de Cassation.",
              "مرجع قانوني محدّث يومياً من الأمانة العامة للحكومة (الجريدة الرسمية)، بوابة عدالة، المحكمة الدستورية ومحكمة النقض."
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {lastSync && (
            <div className="rounded-lg border border-[#141c2b]/10 bg-white px-3 py-1.5 text-[11px] text-[#5b6577]">
              {tr(lang, "Dernière synchro :", "آخر تحديث:")}{" "}
              <span className="font-mono font-bold text-[#141c2b]">
                {lastSync.finishedAt.slice(0, 16).replace("T", " ")} UTC
              </span>
            </div>
          )}
          {canManualSync && (
            <button
              type="button"
              disabled={syncing}
              onClick={() => void triggerSync()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#141c2b] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1e2c42] disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[#d4ae5c] ${
                  syncing ? "animate-spin" : ""
                }`}
              />
              {tr(lang, "Synchroniser SGG / Adala", "تحديث المصادر الرسمية")}
            </button>
          )}
        </div>
      </div>

      {/* Search & Status Filter */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void loadLibrary();
        }}
        className="flex flex-wrap gap-2"
      >
        <div className="relative flex-1 min-w-[240px]">
          <Search className="pointer-events-none absolute start-3.5 top-3 h-4 w-4 text-[#8a93a3]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr(
              lang,
              "Rechercher par loi, dahir, BO, mot-clé juridique (AR / FR)…",
              "ابحث برقم القانون، الظهير، الجريدة الرسمية، أو الكلمة المفتاحية..."
            )}
            className="w-full rounded-xl border border-[#141c2b]/15 bg-white py-2.5 pe-4 ps-10 text-xs focus:border-[#c9a24b] focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-[#141c2b]/15 bg-white px-3 py-2 text-xs font-semibold"
        >
          <option value="">{tr(lang, "Tous statuts", "كل الحالات")}</option>
          <option value="en_vigueur">en_vigueur</option>
          <option value="modifie">modifie</option>
          <option value="abroge">abroge</option>
          <option value="jurisprudence">jurisprudence</option>
          <option value="publication_bo">publication_bo</option>
        </select>
        <button
          type="submit"
          className="rounded-xl bg-[#141c2b] px-4 py-2 text-xs font-bold text-white"
        >
          {tr(lang, "Rechercher", "بحث")}
        </button>
      </form>

      {/* 17 Moroccan Legal Categories */}
      <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
        <button
          type="button"
          onClick={() => setCat("")}
          className={`rounded-full px-3 py-1 ${
            cat === ""
              ? "bg-[#141c2b] text-white"
              : "bg-white text-[#5b6577] ring-1 ring-[#141c2b]/10"
          }`}
        >
          {tr(lang, "Toutes catégories (17)", "جميع الفئات (17)")}
        </button>
        {MOROCCAN_LEGAL_CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`rounded-full px-3 py-1 ${
              cat === c
                ? "bg-[#141c2b] text-[#d4ae5c]"
                : "bg-white text-[#5b6577] ring-1 ring-[#141c2b]/10 hover:bg-[#f5f7fa]"
            }`}
          >
            {c}
            {categoryCounts[c] ? ` (${categoryCounts[c]})` : ""}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 rounded-2xl border bg-white p-8 text-xs text-[#5b6577]">
          <Loader2 className="h-4 w-4 animate-spin text-[#c9a24b]" />
          {tr(
            lang,
            "Chargement des textes officiels depuis PostgreSQL…",
            "جاري تحميل النصوص الرسمية من قاعدة البيانات..."
          )}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#141c2b]/20 bg-white p-8 text-center text-xs text-[#5b6577]">
          {tr(
            lang,
            "Aucun texte trouvé pour ces critères.",
            "لم يتم العثور على نصوص مطابقة."
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-[#141c2b]/12 bg-white p-5 shadow-2xs"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#141c2b] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#d4ae5c]">
                    <BookOpen className="h-3 w-3" />
                    {item.referenceNumber}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-[#eef1f5] px-2 py-0.5 text-[10px] font-semibold text-[#3a4456]">
                      {item.category}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${statusBadge(
                        item.status
                      )}`}
                    >
                      {item.status}
                    </span>
                  </div>
                </div>
                <h3 className="mt-2.5 text-sm font-bold text-[#141c2b]">
                  {lang === "ar" ? item.titleAr : item.titleFr}
                </h3>
                {item.titleAr !== item.titleFr && (
                  <div className="mt-0.5 text-xs font-medium text-[#5b6577]" dir="rtl">
                    {lang === "ar" ? item.titleFr : item.titleAr}
                  </div>
                )}
                <p className="mt-2 text-xs leading-relaxed text-[#3a4456]">
                  {lang === "ar" ? item.summaryAr : item.summaryFr}
                </p>
              </div>

              <div className="mt-4 space-y-1.5 border-t border-[#141c2b]/8 pt-3 text-[11px]">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[#5b6577]">
                  <span className="font-semibold text-[#9a7a2e]">
                    {item.sourceName}
                  </span>
                  <span className="font-mono text-[10px]">
                    Pub: {item.publicationDate} · Vérif:{" "}
                    {item.lastVerifiedAt.slice(0, 10)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-[#8a93a3]">
                    Réf: {item.documentReference}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void openVersions(item)}
                      className="inline-flex items-center gap-1 rounded border border-[#141c2b]/15 px-2 py-0.5 text-[10px] font-semibold text-[#141c2b] hover:bg-[#f5f7fa]"
                    >
                      <History className="h-3 w-3" />
                      {tr(lang, "Versions", "الإصدارات")}
                    </button>
                    {item.sourceUrl && (
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded bg-[#c9a24b]/15 px-2 py-0.5 text-[10px] font-bold text-[#8a6a1f] hover:bg-[#c9a24b]/25"
                      >
                        <ExternalLink className="h-3 w-3" />
                        {tr(lang, "Source officielle", "المصدر الرسمي")}
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Version History Modal */}
      {detailDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/60 p-4 backdrop-blur-xs"
          onClick={() => setDetailDoc(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b pb-3">
              <div>
                <div className="font-mono text-xs font-bold text-[#9a7a2e]">
                  {detailDoc.referenceNumber} · {detailDoc.category}
                </div>
                <h3 className="font-editorial text-lg font-bold text-[#141c2b]">
                  {lang === "ar" ? detailDoc.titleAr : detailDoc.titleFr}
                </h3>
              </div>
              <button type="button" onClick={() => setDetailDoc(null)}>
                <X className="h-5 w-5 text-[#5b6577]" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="text-xs font-bold text-[#141c2b]">
                {tr(lang, "Historique des versions enregistrées", "سجل التعديلات والإصدارات")}
              </div>
              {loadingDetail ? (
                <div className="flex items-center gap-2 text-xs text-[#5b6577]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Chargement…
                </div>
              ) : detailVersions.length === 0 ? (
                <p className="text-xs text-[#5b6577]">
                  Version initiale v{detailDoc.versionNumber} vérifiée le{" "}
                  {detailDoc.lastVerifiedAt.slice(0, 10)}.
                </p>
              ) : (
                detailVersions.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-xl border border-[#141c2b]/10 bg-[#f8f9fb] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className="font-bold text-[#141c2b]">
                        Hash: {v.contentHash.slice(0, 12)} · Statut: {v.status}
                      </span>
                      <span className="text-[#5b6577]">
                        {v.recordedAt.slice(0, 16).replace("T", " ")} UTC
                      </span>
                    </div>
                    <div className="mt-1 font-semibold text-[#141c2b]">
                      {v.note}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 2. ASSISTANT JURIDIQUE IA AVANCÉ (7-Section Moroccan Legal Intelligence)
 * ========================================================================== */
export function AssistantAiModule({
  lang,
  db,
  authUser,
  authAccess,
}: ModuleProps) {
  const [mode, setMode] = useState<
    | "question"
    | "jurisprudence"
    | "rediger"
    | "analyse_document"
    | "traduire"
    | "rapport"
  >("question");
  const [aiLang, setAiLang] = useState<"fr" | "ar" | "en">(
    lang === "ar" ? "ar" : "fr"
  );
  const [dossierId, setDossierId] = useState("");
  const [docName, setDocName] = useState("");
  const [docText, setDocText] = useState("");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<
    Array<{
      role: "user" | "assistant";
      text: string;
      engine?: string;
      refs?: MoroccanLegalDocument[];
    }>
  >([
    {
      role: "assistant",
      text: tr(
        lang,
        "Bonjour Maître. Je suis votre assistant de recherche juridique marocaine AvocatPro. Chaque analyse suit une structure rigoureuse en 7 points avec traçabilité sur la Bibliothèque juridique marocaine, sans aucune invention d'articles ni d'arrêts.",
        "مرحباً أستاذ. أنا مساعد البحث القانوني المغربي المتقدم AvocatPro. تعتمد كل إجابة هيكلة دقيقة من 7 محاور موثقة بالمكتبة القانونية المغربية دون اختلاق أي فصول أو قرارات."
      ),
    },
  ]);

  const suggestions = [
    tr(
      lang,
      "Délai d'appel devant la Cour d'Appel de Commerce et point de départ",
      "أجل الاستئناف أمام محكمة الاستئناف التجارية وبداية سريانه"
    ),
    tr(
      lang,
      "Sortie d'indivision immobilière (Art. 27 Loi 39-08 & jurisprudence)",
      "مسطرة إنهاء حالة الشياع العقاري (المادة 27 من القانون 39.08)"
    ),
    tr(
      lang,
      "Licenciement disciplinaire et procédure obligatoire (Art. 62 Code du Travail)",
      "مسطرة الفصل التأديبي الإلزامية وفق المادة 62 من مدونة الشغل"
    ),
    tr(
      lang,
      "Conditions d'indemnité d'éviction en bail commercial (Loi 49-16)",
      "شروط التعويض عن الإفراغ في الكراء التجاري (القانون 49.16)"
    ),
  ];

  async function handleDocUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 400_000) {
      alert("Fichier texte trop volumineux (max 400 Ko).");
      return;
    }
    const text = await file.text();
    setDocName(file.name);
    setDocText(text.slice(0, 15000));
    setMode("analyse_document");
  }

  async function sendPrompt(textToSend?: string) {
    const prompt = (textToSend ?? input).trim();
    if ((!prompt && !docText.trim()) || loading) return;

    const displayUser = docName
      ? `${prompt || "Analyser le document"} [Document: ${docName}]`
      : prompt;
    setMessages((prev) => [...prev, { role: "user", text: displayUser }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: prompt || "Analyser le document joint selon le droit marocain.",
          mode,
          lang: aiLang,
          dossierId: dossierId || undefined,
          documentName: docName || undefined,
          documentText: docText || undefined,
        }),
      });
      const json = (await res.json()) as {
        reply?: string;
        error?: string;
        aiEngine?: string;
        references?: MoroccanLegalDocument[];
      };
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: json.reply || json.error || "Erreur serveur",
          engine: json.aiEngine,
          refs: json.references,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
            {tr(
              lang,
              "Assistant Juridique IA Marocain",
              "المساعد القانوني الذكي المتقدم"
            )}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#9f2a2a]">
              {tr(
                lang,
                "Outil d'aide à la recherche — ne remplace pas le jugement professionnel de l'avocat.",
                "أداة مساعدة للبحث والتحرير — ولا تغني عن الرأي المهني للمحامي."
              )}
            </span>
            {authAccess?.isPartner ? (
              <span className="rounded-full bg-[#1f5e4e]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#1f5e4e]">
                Partenaire Permanent · Requêtes IA Illimitées
              </span>
            ) : authUser ? (
              <span className="rounded-full bg-[#141c2b]/8 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#141c2b]">
                Quota IA : {authUser.aiQuotaUsed} /{" "}
                {authUser.aiQuotaLimit < 0 ? "∞" : authUser.aiQuotaLimit}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={aiLang}
            onChange={(e) => setAiLang(e.target.value as "fr" | "ar" | "en")}
            className="rounded-lg border border-[#141c2b]/15 bg-white px-2.5 py-2 text-xs font-bold"
          >
            <option value="fr">Réponse : Français</option>
            <option value="ar">الجواب : العربية</option>
            <option value="en">Response: English</option>
          </select>
          <select
            value={dossierId}
            onChange={(e) => setDossierId(e.target.value)}
            className="rounded-lg border border-[#141c2b]/15 bg-white px-3 py-2 text-xs font-semibold"
          >
            <option value="">
              {tr(lang, "Lier à un dossier (optionnel)", "ربط بملف (اختياري)")}
            </option>
            {db.dossiers.map((d) => (
              <option key={d.id} value={d.id}>
                {d.internalRef} — {d.fullNumber} ({d.title})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Mode Pills + Document Upload */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5 text-xs font-bold">
          {(
            [
              { k: "question", l: tr(lang, "Analyse juridique", "تحليل قانوني") },
              {
                k: "jurisprudence",
                l: tr(lang, "Jurisprudence", "اجتهاد قضائي"),
              },
              {
                k: "analyse_document",
                l: tr(lang, "Analyser un document", "تحليل وثيقة"),
              },
              { k: "rediger", l: tr(lang, "Rédiger un acte", "صياغة محرر") },
              { k: "rapport", l: tr(lang, "Rapport structuré", "تقرير بحث"), },
              { k: "traduire", l: tr(lang, "Traduire FR↔AR", "ترجمة قانونية") },
            ] as const
          ).map((m) => (
            <button
              key={m.k}
              type="button"
              onClick={() => setMode(m.k)}
              className={`rounded-full px-3 py-1.5 transition ${
                mode === m.k
                  ? "bg-[#141c2b] text-[#d4ae5c]"
                  : "bg-white text-[#5b6577] ring-1 ring-[#141c2b]/10"
              }`}
            >
              {m.l}
            </button>
          ))}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#c9a24b]/50 bg-[#c9a24b]/10 px-3 py-1.5 text-xs font-bold text-[#8a6a1f] hover:bg-[#c9a24b]/20">
          <Upload className="h-3.5 w-3.5" />
          {docName ? docName : tr(lang, "Joindre texte/contrat (.txt)", "إرفاق نص أو عقد")}
          <input
            type="file"
            accept=".txt,.md,.csv,.json"
            onChange={(e) => void handleDocUpload(e)}
            className="hidden"
          />
        </label>
      </div>

      {docName && (
        <div className="flex items-center justify-between rounded-xl border border-[#c9a24b]/40 bg-[#c9a24b]/10 px-3 py-2 text-xs">
          <span>
            <strong>Document chargé :</strong> {docName} ({docText.length} caractères)
          </span>
          <button
            type="button"
            onClick={() => {
              setDocName("");
              setDocText("");
            }}
            className="font-bold text-[#9f2a2a]"
          >
            Retirer
          </button>
        </div>
      )}

      {/* Chat Box */}
      <div className="flex h-[500px] flex-col overflow-hidden rounded-2xl border border-[#141c2b]/12 bg-white shadow-sm">
        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`max-w-[90%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                m.role === "user"
                  ? "ms-auto bg-[#141c2b] text-white"
                  : "bg-[#f5f7fa] text-[#141c2b] ring-1 ring-[#141c2b]/8"
              }`}
            >
              <div className="whitespace-pre-line">{m.text}</div>
              {m.refs && m.refs.length > 0 && (
                <div className="mt-3 border-t border-[#141c2b]/10 pt-2">
                  <div className="mb-1 font-bold text-[#8a6a1f]">
                    Sources vérifiées citées ({m.refs.length}) :
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {m.refs.map((r) => (
                      <a
                        key={r.id}
                        href={r.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#141c2b] ring-1 ring-[#141c2b]/10 hover:text-[#9a7a2e]"
                      >
                        <ExternalLink className="h-2.5 w-2.5" />
                        {r.referenceNumber}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="inline-flex items-center gap-2 rounded-xl bg-[#f5f7fa] px-3 py-2 text-xs text-[#5b6577]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#c9a24b]" />
              {tr(
                lang,
                "Recherche dans la Bibliothèque juridique marocaine et analyse 7 points…",
                "جاري البحث في المكتبة القانونية المغربية وتحرير الجواب..."
              )}
            </div>
          )}
        </div>

        <div className="border-t border-[#141c2b]/10 bg-[#f8f9fb] p-3">
          <div className="mb-2 flex flex-wrap gap-1.5">
            {suggestions.map((s, i) => (
              <button
                key={i}
                type="button"
                onClick={() => void sendPrompt(s)}
                className="rounded-full border border-[#c9a24b]/40 bg-white px-2.5 py-1 text-[11px] font-medium text-[#141c2b] hover:bg-[#c9a24b]/15"
              >
                <Sparkles className="me-1 inline h-3 w-3 text-[#c9a24b]" />
                {s}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendPrompt();
            }}
            className="flex gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={tr(
                lang,
                "Posez une question juridique complexe en droit marocain…",
                "اطرح سؤالاً قانونياً معمقاً في القانون المغربي..."
              )}
              className="flex-1 rounded-xl border border-[#141c2b]/15 bg-white px-3.5 py-2.5 text-xs focus:border-[#c9a24b] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || (!input.trim() && !docText.trim())}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#141c2b] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5 text-[#d4ae5c]" />
              {tr(lang, "Analyser", "تحليل")}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. ÉQUIPE & RBAC MODULE
 * ========================================================================== */
export function EquipeModule({ lang, db, onAction, showToast }: ModuleProps) {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    role: "collaborateur",
  });

  return (
    <div className="space-y-5">
      <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
        {tr(lang, "Équipe du cabinet", "فريق العمل")} ({db.team.length})
      </h1>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!form.fullName || !form.email) return;
          await onAction("inviteTeamMember", form);
          setForm({ fullName: "", email: "", role: "collaborateur" });
          showToast(
            tr(lang, "Collaborateur invité au cabinet.", "تمت دعوة العضو الجديد.")
          );
        }}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-[#141c2b]/12 bg-white p-4 sm:grid-cols-4"
      >
        <input
          required
          placeholder={tr(lang, "Nom complet *", "الاسم الكامل *")}
          value={form.fullName}
          onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
        />
        <input
          required
          type="email"
          placeholder="E-mail *"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
        />
        <select
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
          className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
        >
          <option value="avocat">{tr(lang, "Avocat titulaire", "محامي")}</option>
          <option value="collaborateur">
            {tr(lang, "Collaborateur", "محامي متعاون")}
          </option>
          <option value="stagiaire">{tr(lang, "Stagiaire", "متمرن")}</option>
          <option value="secretaire">
            {tr(lang, "Secrétaire", "كاتب(ة) المكتب")}
          </option>
        </select>
        <button
          type="submit"
          className="rounded-lg bg-[#141c2b] px-4 py-2 text-xs font-bold text-white"
        >
          <UserPlus className="me-1 inline h-3.5 w-3.5 text-[#d4ae5c]" />
          {tr(lang, "Inviter", "دعوة")}
        </button>
      </form>

      <div className="space-y-2.5">
        {db.team.map((m) => (
          <div
            key={m.id}
            className="flex items-center justify-between rounded-2xl border border-[#141c2b]/10 bg-white p-4"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#141c2b] text-xs font-bold text-[#d4ae5c]">
                <Users className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-[#141c2b]">
                  {m.fullName}
                </div>
                <div className="text-xs text-[#5b6577]">{m.email}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#141c2b]/8 px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#141c2b]">
                {m.role}
              </span>
              {m.online && (
                <span className="rounded-full bg-[#1f5e4e]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#1f5e4e]">
                  {tr(lang, "En ligne", "متصل")}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. INFORMATIONS MODULE
 * ========================================================================== */
export function InformationsModule({ lang }: ModuleProps) {
  const items = [
    {
      tag: tr(lang, "Mises à jour", "تحديثات"),
      title: tr(
        lang,
        "Synchronisation directe Mahakim.ma & Bibliothèque Juridique AvocatPro",
        "الربط المباشر مع محاكم.ما والمكتبة القانونية AvocatPro"
      ),
      body: tr(
        lang,
        "Toutes les juridictions marocaines (Cours d'Appel et TPI) et les publications SGG / Adala / Cour Constitutionnelle sont indexées quotidiennement.",
        "يتم تحديث جميع المحاكم المغربية ونشرات الجريدة الرسمية وبوابة عدالة يومياً."
      ),
    },
    {
      tag: tr(lang, "Déontologie & Honoraires", "أخلاقيات المهنة"),
      title: tr(
        lang,
        "Convention d'honoraires écrite & personnalisation des actes",
        "اتفاقية الأتعاب المكتوبة وتخصيص الوثائق الرسمية"
      ),
      body: tr(
        lang,
        "Ajoutez votre logo, signature et cachet dans Paramètres pour signer automatiquement vos notes d'honoraires et actes générés.",
        "أضف شعار المكتب والتوقيع والخاتم من الإعدادات لإدراجها تلقائياً في المذكرات والمحررات."
      ),
    },
  ];
  return (
    <div className="space-y-4">
      <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
        {tr(lang, "Informations & Circulaires", "الإخبارات والدوريات")}
      </h1>
      {items.map((it, i) => (
        <div
          key={i}
          className="rounded-2xl border border-[#141c2b]/12 bg-white p-5"
        >
          <span className="inline-flex items-center gap-1 rounded-full bg-[#c9a24b]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#8a6a1f]">
            <Info className="h-3 w-3" />
            {it.tag}
          </span>
          <h3 className="mt-2 text-sm font-bold text-[#141c2b]">{it.title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-[#5b6577]">
            {it.body}
          </p>
        </div>
      ))}
    </div>
  );
}

/* ============================================================================
 * 5. PARAMÈTRES MODULE (Profile + Password + Logo/Signature/Stamp + Deadlines)
 * ========================================================================== */
export function ParametresModule({
  lang,
  db,
  userAssets = [],
  onAssetsUpdated,
  onAction,
  onRefreshSession,
  showToast,
}: ModuleProps) {
  const [settings, setSettings] = useState(db.settings);
  const [assets, setAssets] = useState<UserAsset[]>(userAssets);
  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [pwLoading, setPwLoading] = useState(false);
  const [uploadingType, setUploadingType] = useState<AssetType | null>(null);

  useEffect(() => {
    setAssets(userAssets);
  }, [userAssets]);

  const logoAsset = assets.find((a) => a.assetType === "logo");
  const signatureAsset = assets.find((a) => a.assetType === "signature");
  const stampAsset = assets.find((a) => a.assetType === "stamp");

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    const ok = await onAction("updateSettings", { settings });
    if (ok) {
      await onRefreshSession?.();
      showToast(
        tr(
          lang,
          "Profil et paramètres du cabinet enregistrés.",
          "تم حفظ بيانات وإعدادات المكتب بنجاح."
        )
      );
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      showToast(
        tr(
          lang,
          "Les nouveaux mots de passe ne correspondent pas.",
          "كلمتا المرور غير متطابقتين."
        )
      );
      return;
    }
    setPwLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (!res.ok) {
        showToast(json.error || "Erreur modification mot de passe.");
        return;
      }
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      showToast(
        json.message ||
          tr(lang, "Mot de passe modifié avec succès.", "تم تغيير كلمة المرور.")
      );
    } finally {
      setPwLoading(false);
    }
  }

  async function handleAssetFile(assetType: AssetType, file: File) {
    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      showToast("Format requis : PNG, JPG ou WebP.");
      return;
    }
    if (file.size > 600_000) {
      showToast("Fichier trop volumineux (max 600 Ko).");
      return;
    }
    setUploadingType(assetType);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Lecture fichier impossible"));
        reader.readAsDataURL(file);
      });
      const res = await fetch("/api/assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assetType, fileName: file.name, dataUrl }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        assets?: UserAsset[];
        error?: string;
      };
      if (!res.ok || !json.assets) {
        showToast(json.error || "Erreur téléversement.");
        return;
      }
      setAssets(json.assets);
      onAssetsUpdated?.(json.assets);
      showToast(
        tr(
          lang,
          `${assetType.toUpperCase()} enregistré sur votre compte.`,
          `تم حفظ ${assetType} بنجاح.`
        )
      );
    } finally {
      setUploadingType(null);
    }
  }

  async function handleRemoveAsset(assetType: AssetType) {
    const res = await fetch(`/api/assets?assetType=${assetType}`, {
      method: "DELETE",
    });
    const json = (await res.json()) as { assets?: UserAsset[] };
    if (res.ok && json.assets) {
      setAssets(json.assets);
      onAssetsUpdated?.(json.assets);
      showToast(tr(lang, "Actif supprimé.", "تم حذف الصورة."));
    }
  }

  return (
    <div className="space-y-6">
      {/* 1. Personal & Professional Info + Deadlines */}
      <form onSubmit={saveSettings} className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
              {tr(
                lang,
                "Mon Compte, Branding & Paramètres",
                "حسابي، الهوية البصرية وإعدادات المكتب"
              )}
            </h1>
            <p className="text-xs text-[#5b6577]">
              {tr(
                lang,
                "Personnalisez vos informations, mot de passe, logo, signature et cachet officiel.",
                "تخصيص البيانات الشخصية والمهنية، كلمة المرور، شعار المكتب، التوقيع والخاتم."
              )}
            </p>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#141c2b] px-4 py-2 text-xs font-bold text-white"
          >
            <Settings className="me-1 inline h-3.5 w-3.5 text-[#d4ae5c]" />
            {tr(lang, "Enregistrer le profil", "حفظ الإعدادات")}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#141c2b]/12 bg-white p-5 sm:grid-cols-2 lg:grid-cols-3">
          <h2 className="text-sm font-bold text-[#141c2b] sm:col-span-2 lg:col-span-3">
            {tr(lang, "Informations personnelles & professionnelles", "المعلومات الشخصية والمهنية")}
          </h2>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#5b6577]">
              Nom de l&apos;avocat
            </label>
            <input
              value={settings.lawyerName}
              onChange={(e) =>
                setSettings({ ...settings, lawyerName: e.target.value })
              }
              className="w-full rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#5b6577]">
              Nom du cabinet
            </label>
            <input
              value={settings.cabinetName}
              onChange={(e) =>
                setSettings({ ...settings, cabinetName: e.target.value })
              }
              className="w-full rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#5b6577]">
              Barreau d&apos;inscription
            </label>
            <input
              value={settings.barreau}
              onChange={(e) =>
                setSettings({ ...settings, barreau: e.target.value })
              }
              className="w-full rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#5b6577]">
              Ville & Adresse
            </label>
            <input
              value={settings.address}
              onChange={(e) =>
                setSettings({ ...settings, address: e.target.value })
              }
              placeholder="Adresse du cabinet"
              className="w-full rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#5b6577]">
              Téléphone
            </label>
            <input
              value={settings.lawyerPhone}
              onChange={(e) =>
                setSettings({ ...settings, lawyerPhone: e.target.value })
              }
              className="w-full rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#5b6577]">
                ICE
              </label>
              <input
                value={settings.ice}
                onChange={(e) =>
                  setSettings({ ...settings, ice: e.target.value })
                }
                className="w-full rounded-lg border border-[#141c2b]/15 px-2 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#5b6577]">
                TVA %
              </label>
              <input
                type="number"
                value={settings.tvaRate}
                onChange={(e) =>
                  setSettings({ ...settings, tvaRate: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-[#141c2b]/15 px-2 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#5b6577]">
                Préfixe
              </label>
              <input
                value={settings.invoicePrefix}
                onChange={(e) =>
                  setSettings({ ...settings, invoicePrefix: e.target.value })
                }
                className="w-full rounded-lg border border-[#141c2b]/15 px-2 py-2 font-mono text-xs"
              />
            </div>
          </div>
        </div>

        {/* 8 Statutory Deadlines */}
        <div className="rounded-2xl border border-[#141c2b]/12 bg-white p-5">
          <h2 className="text-sm font-bold text-[#141c2b]">
            {tr(
              lang,
              "Délais légaux marocains (en jours)",
              "الآجال القانونية الافتراضية (بالأيام)"
            )}
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(
              [
                ["appelCpc", tr(lang, "Appel CPC", "استئناف مدني")],
                ["appelCommerce", tr(lang, "Appel Commerce", "استئناف تجاري")],
                ["appelPenal", tr(lang, "Appel Pénal", "استئناف جنحي")],
                ["appelAdministratif", tr(lang, "Appel Admin.", "استئناف إداري")],
                ["cassationCivile", tr(lang, "Cassation Civile", "نقض مدني")],
                ["cassationPenale", tr(lang, "Cassation Pénale", "نقض جنائي")],
                [
                  "opposition1ereInstance",
                  tr(lang, "Opposition 1ère Inst.", "التعرض ابتدائي"),
                ],
                ["oppositionAppel", tr(lang, "Opposition Appel", "التعرض استئناف")],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className="mb-1 block text-[11px] font-semibold text-[#5b6577]">
                  {label}
                </label>
                <input
                  type="number"
                  value={settings.deadlines[key]}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      deadlines: {
                        ...settings.deadlines,
                        [key]: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full rounded-lg border border-[#141c2b]/15 px-3 py-1.5 font-mono text-xs font-bold"
                />
              </div>
            ))}
          </div>
        </div>
      </form>

      {/* 2. Logo, Signature & Official Stamp Upload + Live Branded Document Preview */}
      <div className="rounded-2xl border border-[#141c2b]/12 bg-white p-5 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-[#141c2b]">
            {tr(
              lang,
              "Personnalisation des documents (Logo, Signature & Cachet officiel)",
              "تخصيص الوثائق الرسمية (الشعار، التوقيع والخاتم)"
            )}
          </h2>
          <p className="text-xs text-[#5b6577]">
            {tr(
              lang,
              "Vos fichiers sont isolés sur votre compte et insérés automatiquement sur vos notes d'honoraires PDF et actes générés.",
              "تُحفظ ملفاتك بشكل خاص في حسابك وتُدرج تلقائياً في مذكرات الأتعاب والمحررات."
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {(
            [
              {
                type: "logo" as AssetType,
                title: tr(lang, "Logo du cabinet", "شعار المكتب"),
                asset: logoAsset,
              },
              {
                type: "signature" as AssetType,
                title: tr(lang, "Signature personnelle", "التوقيع الشخصي"),
                asset: signatureAsset,
              },
              {
                type: "stamp" as AssetType,
                title: tr(lang, "Cachet officiel du cabinet", "خاتم المكتب الرسمي"),
                asset: stampAsset,
              },
            ] as const
          ).map((slot) => (
            <div
              key={slot.type}
              className="flex flex-col justify-between rounded-xl border border-dashed border-[#141c2b]/20 bg-[#f8f9fb] p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#141c2b]">
                  {slot.title}
                </span>
                {slot.asset && (
                  <button
                    type="button"
                    onClick={() => void handleRemoveAsset(slot.type)}
                    className="text-[#9f2a2a] hover:opacity-75"
                    title="Supprimer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="my-3 flex h-24 items-center justify-center rounded-lg bg-white p-2 border border-slate-200">
                {slot.asset?.dataUrl ? (
                  <img
                    src={slot.asset.dataUrl}
                    alt={slot.title}
                    className="max-h-20 max-w-full object-contain"
                  />
                ) : (
                  <span className="text-[11px] text-slate-400">
                    {tr(lang, "Aucune image", "لا توجد صورة")}
                  </span>
                )}
              </div>

              <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#141c2b] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#1e2c42]">
                <ImagePlus className="h-3.5 w-3.5 text-[#d4ae5c]" />
                {uploadingType === slot.type
                  ? "Envoi..."
                  : tr(lang, "Importer PNG/JPG", "رفع صورة")}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleAssetFile(slot.type, f);
                  }}
                  className="hidden"
                />
              </label>
            </div>
          ))}
        </div>

        {/* Live Document Preview */}
        <div className="rounded-xl border border-[#c9a24b]/40 bg-white p-5">
          <div className="mb-3 text-[11px] font-bold uppercase tracking-wider text-[#8a6a1f]">
            {tr(
              lang,
              "Aperçu en direct sur vos documents générés",
              "معاينة حية لظهور هويتكم على الوثائق والمحررات"
            )}
          </div>
          <div className="flex items-center justify-between border-b-2 border-[#0e1a2d] pb-3">
            <div className="flex items-center gap-3">
              {logoAsset?.dataUrl && (
                <img
                  src={logoAsset.dataUrl}
                  alt="Logo"
                  className="h-12 w-12 rounded border object-contain p-0.5"
                />
              )}
              <div>
                <div className="font-editorial text-base font-bold text-[#0e1a2d]">
                  {settings.cabinetName}
                </div>
                <div className="text-[11px] text-[#5b6577]">
                  {settings.lawyerName} · {settings.barreau}
                </div>
              </div>
            </div>
            <div className="text-end font-mono text-[10px] text-[#5b6577]">
              {settings.address}
              {settings.ice && <div>ICE: {settings.ice}</div>}
            </div>
          </div>
          <div className="py-4 text-xs text-slate-500 italic">
            {tr(
              lang,
              "Corps de la requête juridique, conclusions ou note d'honoraires générés automatiquement via AvocatPro…",
              "مضمون المقال أو المذكرة أو فاتورة الأتعاب المولدة تلقائياً عبر AvocatPro..."
            )}
          </div>
          <div className="flex items-end justify-end gap-6 border-t border-slate-100 pt-3">
            {signatureAsset?.dataUrl ? (
              <img
                src={signatureAsset.dataUrl}
                alt="Signature"
                className="h-12 max-w-[120px] object-contain"
              />
            ) : (
              <span className="text-[10px] text-slate-300">[Signature]</span>
            )}
            {stampAsset?.dataUrl ? (
              <img
                src={stampAsset.dataUrl}
                alt="Cachet"
                className="h-14 max-w-[120px] object-contain"
              />
            ) : (
              <span className="text-[10px] text-slate-300">[Cachet]</span>
            )}
          </div>
        </div>
      </div>

      {/* 3. Change Password Directly from Dashboard */}
      <form
        onSubmit={handleChangePassword}
        className="rounded-2xl border border-[#141c2b]/12 bg-white p-5 space-y-3"
      >
        <h2 className="flex items-center gap-2 text-sm font-bold text-[#141c2b]">
          <KeyRound className="h-4 w-4 text-[#c9a24b]" />
          {tr(lang, "Sécurité — Changer mon mot de passe", "الأمان — تغيير كلمة المرور")}
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            type="password"
            required
            placeholder={tr(lang, "Mot de passe actuel *", "كلمة المرور الحالية *")}
            value={pwForm.currentPassword}
            onChange={(e) =>
              setPwForm({ ...pwForm, currentPassword: e.target.value })
            }
            className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder={tr(
              lang,
              "Nouveau mot de passe (min. 8 car.) *",
              "كلمة المرور الجديدة (8 أحرف+) *"
            )}
            value={pwForm.newPassword}
            onChange={(e) =>
              setPwForm({ ...pwForm, newPassword: e.target.value })
            }
            className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder={tr(lang, "Confirmer le nouveau *", "تأكيد كلمة المرور *")}
            value={pwForm.confirmPassword}
            onChange={(e) =>
              setPwForm({ ...pwForm, confirmPassword: e.target.value })
            }
            className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
          />
        </div>
        <button
          type="submit"
          disabled={pwLoading}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#141c2b] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
        >
          {pwLoading ? "Mise à jour..." : tr(lang, "Mettre à jour le mot de passe", "تحديث كلمة المرور")}
        </button>
      </form>

      {/* 4. Data CSV Export */}
      <div className="rounded-2xl border border-[#141c2b]/12 bg-white p-5">
        <h2 className="text-sm font-bold text-[#141c2b]">
          {tr(
            lang,
            "Exporter les données du cabinet (CSV)",
            "تصدير بيانات المكتب (CSV)"
          )}
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                "avocatpro-clients.csv",
                ["Nom", "Type", "CIN/RC", "Téléphone", "Email"],
                db.clients.map((c) => [
                  c.fullName,
                  c.type,
                  c.cinOrRc,
                  c.phone,
                  c.email,
                ])
              )
            }
            className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold hover:bg-[#f5f7fa]"
          >
            <Download className="h-3.5 w-3.5" /> Clients
          </button>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                "avocatpro-dossiers.csv",
                ["Réf", "N° Mahakim", "Client", "Juridiction", "Statut"],
                db.dossiers.map((d) => [
                  d.internalRef,
                  d.fullNumber,
                  d.clientName || "",
                  d.courtNameFr,
                  d.stage,
                ])
              )
            }
            className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold hover:bg-[#f5f7fa]"
          >
            <Download className="h-3.5 w-3.5" /> Dossiers
          </button>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                "avocatpro-facturation.csv",
                ["N°", "Client", "HT", "TVA", "TTC", "Statut"],
                db.invoices.map((i) => [
                  i.number,
                  i.clientName,
                  i.amountHt,
                  i.amountTva,
                  i.amountTtc,
                  i.status,
                ])
              )
            }
            className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold hover:bg-[#f5f7fa]"
          >
            <Download className="h-3.5 w-3.5" /> Facturation
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. ABONNEMENT & SUPPORT MODULES
 * ========================================================================== */
export function AbonnementModule({
  lang,
  authUser,
  authAccess,
  plans = [],
}: ModuleProps) {
  const [annual, setAnnual] = useState(true);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
            {tr(lang, "Mon Abonnement AvocatPro", "اشتراكي في AvocatPro")}
          </h1>
          {authAccess?.isPartner ? (
            <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-[#1f5e4e]/15 px-3 py-1 text-xs font-bold text-[#1f5e4e]">
              <ShieldCheck className="h-4 w-4" />
              Compte Partenaire Permanent ({authUser?.email}) — Accès complet, IA
              illimitée, sans expiration ni facturation.
            </p>
          ) : authAccess?.effectiveStatus === "trial" ? (
            <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-800">
              <AlertTriangle className="h-4 w-4" />
              Essai gratuit de 15 jours — {authAccess.trialDaysRemaining ?? 0}{" "}
              jour(s) restant(s) (expire le {authUser?.trialEndsAt}).
            </p>
          ) : (
            <p className="mt-1 text-xs font-semibold text-[#5b6577]">
              Plan actuel :{" "}
              <span className="font-bold uppercase text-[#141c2b]">
                {authUser?.planId || "essentiel"}
              </span>{" "}
              · Statut : {authAccess?.effectiveStatus || authUser?.status}
              {authUser?.subscriptionEndsAt &&
                ` · Valide jusqu'au ${authUser.subscriptionEndsAt}`}
            </p>
          )}
        </div>

        <div className="inline-flex rounded-xl border bg-white p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setAnnual(true)}
            className={`rounded-lg px-3 py-1.5 ${
              annual ? "bg-[#141c2b] text-white" : "text-[#5b6577]"
            }`}
          >
            {tr(lang, "Annuel", "سنوي")}
          </button>
          <button
            type="button"
            onClick={() => setAnnual(false)}
            className={`rounded-lg px-3 py-1.5 ${
              !annual ? "bg-[#141c2b] text-white" : "text-[#5b6577]"
            }`}
          >
            {tr(lang, "Mensuel", "شهري")}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {plans.map((p) => {
          const isCurrent = authUser?.planId === p.id;
          return (
            <div
              key={p.id}
              className={`rounded-2xl border bg-white p-6 ${
                p.highlighted
                  ? "border-2 border-[#c9a24b] shadow-md"
                  : "border-[#141c2b]/12"
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-editorial text-xl font-bold text-[#141c2b]">
                  {lang === "ar" ? p.nameAr : p.nameFr}
                </h3>
                {isCurrent && (
                  <span className="rounded-full bg-[#1f5e4e]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#1f5e4e]">
                    {tr(lang, "Actuel", "الباقة الحالية")}
                  </span>
                )}
              </div>
              <div className="mt-3 font-mono text-2xl font-bold text-[#141c2b]">
                {annual
                  ? `${p.annualMad.toLocaleString("fr-FR")} DH / an`
                  : `${p.monthlyMad.toLocaleString("fr-FR")} DH / mois`}
              </div>
              <div className="text-xs text-[#5b6577]">
                {p.maxUsers} utilisateur(s) ·{" "}
                {p.aiQuotaLimit < 0 ? "IA Illimitée" : `${p.aiQuotaLimit} req IA/mois`}
              </div>
              <ul className="mt-4 space-y-2 text-xs text-[#3a4456]">
                {(lang === "ar" ? p.featuresAr : p.featuresFr).map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#1f5e4e]" />
                    {f}
                  </li>
                ))}
              </ul>
              <div className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#141c2b]/8 py-2 text-xs font-bold text-[#141c2b]">
                <CreditCard className="h-3.5 w-3.5" />
                {authAccess?.isPartner
                  ? tr(lang, "Inclus (Partenaire)", "مشمول (شريك دائم)")
                  : tr(
                      lang,
                      "Activation via Administration AvocatPro",
                      "التفعيل عبر إدارة AvocatPro"
                    )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SupportModule({ lang, showToast }: ModuleProps) {
  const [msg, setMsg] = useState("");
  return (
    <div className="space-y-5">
      <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
        {tr(lang, "Aide & Support AvocatPro", "المساعدة والدعم التقني")}
      </h1>
      <div className="rounded-2xl border border-[#141c2b]/12 bg-white p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#141c2b] text-[#d4ae5c]">
            <LifeBuoy className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-[#141c2b]">
              Support dédié Barreaux du Maroc — avocat.2lamarketing.com
            </div>
            <div className="text-xs text-[#5b6577]">
              Assistance Mahakim.ma, Bibliothèque juridique & activation d&apos;abonnements.
            </div>
          </div>
        </div>
        <textarea
          rows={4}
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
          placeholder={tr(
            lang,
            "Décrivez votre question technique ou demande…",
            "اشرح طلبك أو استفسارك التقني..."
          )}
          className="w-full rounded-xl border border-[#141c2b]/15 p-3 text-xs"
        />
        <button
          type="button"
          onClick={() => {
            if (!msg.trim()) return;
            setMsg("");
            showToast(
              tr(
                lang,
                "Demande envoyée au support AvocatPro.",
                "تم إرسال رسالتك إلى فريق دعم AvocatPro."
              )
            );
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#141c2b] px-4 py-2 text-xs font-bold text-white"
        >
          <Send className="h-3.5 w-3.5 text-[#d4ae5c]" />
          {tr(lang, "Envoyer", "إرسال")}
        </button>
      </div>
    </div>
  );
}
