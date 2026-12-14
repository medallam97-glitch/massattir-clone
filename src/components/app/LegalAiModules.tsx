"use client";

import React, { useState } from "react";
import {
  Bell,
  BookOpen,
  CheckCircle2,
  CreditCard,
  Download,
  Info,
  LifeBuoy,
  Loader2,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import { MOROCCAN_LEGAL_LIBRARY } from "@/lib/moroccan-legal-library";
import { ModuleProps, downloadCsv, tr } from "./types";

/* ============================================================================
 * 1. BIBLIOTHÈQUE JURIDIQUE MODULE (Moroccan Laws, Jurisprudence, Deadlines)
 * ========================================================================== */
export function BibliothequeModule({ lang }: ModuleProps) {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<"all" | "lois" | "jurisprudence" | "textes" | "delais">("all");

  const filtered = MOROCCAN_LEGAL_LIBRARY.filter((item) => {
    if (cat !== "all" && item.category !== cat) return false;
    if (!query.trim()) return true;
    return `${item.codeRef} ${item.titleFr} ${item.titleAr} ${item.summaryFr} ${item.summaryAr}`
      .toLowerCase()
      .includes(query.toLowerCase());
  });

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
            {tr(lang, "Bibliothèque juridique marocaine", "المكتبة القانونية المغربية")}
          </h1>
          <span className="rounded-full bg-[#c9a24b]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#8a6a1f]">
            {tr(lang, "Nouveau", "جديد")}
          </span>
        </div>
        <p className="mt-1 text-xs text-[#5b6577]">
          {tr(
            lang,
            "Recherche instantanée dans les codes marocains (CPC, DOC, Loi 53-95, CPP, Loi 66.23) et arrêts de la Cour de Cassation.",
            "بحث فوري في القوانين المغربية (ق.م.م، ق.ل.ع، القانون 53.95، ق.م.ج، القانون 66.23) واجتهادات محكمة النقض."
          )}
        </p>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute start-3.5 top-3 h-4 w-4 text-[#8a93a3]" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tr(lang, "Rechercher un article, délai d'appel, indivision, art. 54…", "ابحث عن فصل، أجل استئناف، الشياع، المادة 54...")}
          className="w-full rounded-xl border border-[#141c2b]/15 bg-white py-2.5 pe-4 ps-10 text-sm focus:border-[#c9a24b] focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
        {(
          [
            { k: "all", l: tr(lang, "Tout", "الكل") },
            { k: "delais", l: tr(lang, "Délais & procédures", "الآجال والمساطر") },
            { k: "lois", l: tr(lang, "Lois et articles", "القوانين والفصول") },
            { k: "jurisprudence", l: tr(lang, "Jurisprudence", "اجتهاد محكمة النقض") },
            { k: "textes", l: tr(lang, "Textes & B.O.", "النصوص والجريدة الرسمية") },
          ] as const
        ).map((tab) => (
          <button
            key={tab.k}
            type="button"
            onClick={() => setCat(tab.k)}
            className={`rounded-full px-3 py-1 ${
              cat === tab.k ? "bg-[#141c2b] text-white" : "bg-white text-[#5b6577] ring-1 ring-[#141c2b]/10"
            }`}
          >
            {tab.l}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((item) => (
          <div key={item.id} className="rounded-2xl border border-[#141c2b]/12 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-[#141c2b] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#d4ae5c]">
                <BookOpen className="h-3 w-3" />
                {item.codeRef}
              </span>
              {item.days && (
                <span className="rounded-full bg-[#9f2a2a] px-2.5 py-0.5 text-[10px] font-bold text-white">
                  {item.days} {tr(lang, "jours", "يوم")}
                </span>
              )}
            </div>
            <h3 className="mt-2.5 text-sm font-bold text-[#141c2b]">
              {lang === "ar" ? item.titleAr : item.titleFr}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#3a4456]">
              {lang === "ar" ? item.summaryAr : item.summaryFr}
            </p>
            <div className="mt-3 text-[11px] font-semibold text-[#9a7a2e]">{item.source}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. ASSISTANT JURIDIQUE IA MODULE (5 Massattir Modes + Dossier Context)
 * ========================================================================== */
export function AssistantAiModule({ lang, db }: ModuleProps) {
  const [mode, setMode] = useState<"jurisprudence" | "rediger" | "question" | "traduire" | "libre">("question");
  const [dossierId, setDossierId] = useState("");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Array<{ role: "user" | "assistant"; text: string }>>([
    {
      role: "assistant",
      text: tr(
        lang,
        "Bonjour Maître. Je suis votre assistant juridique entraîné sur le droit marocain (DOC, CPC, Loi 53-95, Moudawana, Cour de Cassation). Choisissez un mode ou liez un dossier ci-dessus.",
        "مرحباً أستاذ. أنا مساعدك القانوني المتخصص في التشريع المغربي (ق.ل.ع، ق.م.م، القانون 53.95، مدونة الأسرة، محكمة النقض). اختر الوضع المناسب أو اربط ملفاً من القائمة أعلاه."
      ),
    },
  ]);

  const suggestions = [
    tr(lang, "Quel est le délai d'appel devant la Cour d'Appel de Commerce ?", "ما هو أجل الاستئناف أمام محكمة الاستئناف التجارية؟"),
    tr(lang, "Jurisprudence Cour de Cassation sur la sortie de l'indivision", "اجتهاد محكمة النقض حول إنهاء حالة الشياع"),
    tr(lang, "Rédiger un projet de mise en demeure (Art. 255 DOC)", "صياغة إنذار بالأداء وفق الفصل 255 ق.ل.ع"),
    tr(lang, "Exigences de l'art. 54 de la loi 66.23 sur les honoraires", "مقتضيات المادة 54 من القانون 66.23 حول اتفاقية الأتعاب"),
  ];

  async function sendPrompt(textToSend?: string) {
    const prompt = (textToSend ?? input).trim();
    if (!prompt || loading) return;
    setMessages((prev) => [...prev, { role: "user", text: prompt }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, mode, lang, dossierId: dossierId || undefined }),
      });
      const json = (await res.json()) as { answer?: string; error?: string };
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: json.answer || json.error || "Erreur" },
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
            {tr(lang, "Assistant juridique IA", "المساعد القانوني الذكي")}
          </h1>
          <p className="text-xs text-[#9f2a2a]">
            {tr(
              lang,
              "Les réponses de l'IA doivent toujours être vérifiées par l'avocat.",
              "يجب دائماً مراجعة والتحقق من إجابات الذكاء الاصطناعي من طرف المحامي."
            )}
          </p>
        </div>

        <select
          value={dossierId}
          onChange={(e) => setDossierId(e.target.value)}
          className="rounded-lg border border-[#141c2b]/15 bg-white px-3 py-2 text-xs font-semibold"
        >
          <option value="">{tr(lang, "Lier à un dossier (optionnel)", "ربط بملف (اختياري)")}</option>
          {db.dossiers.map((d) => (
            <option key={d.id} value={d.id}>
              {d.internalRef} — {d.fullNumber} ({d.title})
            </option>
          ))}
        </select>
      </div>

      {/* 5 Massattir AI Mode Pills */}
      <div className="flex flex-wrap gap-1.5 text-xs font-bold">
        {(
          [
            { k: "jurisprudence", l: tr(lang, "Jurisprudence (Cassation)", "اجتهاد محكمة النقض") },
            { k: "rediger", l: tr(lang, "Rédiger un acte", "صياغة محرر") },
            { k: "question", l: tr(lang, "Question juridique", "سؤال قانوني") },
            { k: "traduire", l: tr(lang, "Traduire FR ↔ AR", "ترجمة FR ↔ AR") },
            { k: "libre", l: tr(lang, "Discussion libre", "محادثة حرة") },
          ] as const
        ).map((m) => (
          <button
            key={m.k}
            type="button"
            onClick={() => setMode(m.k)}
            className={`rounded-full px-3.5 py-1.5 transition ${
              mode === m.k
                ? "bg-[#141c2b] text-[#d4ae5c]"
                : "bg-white text-[#5b6577] ring-1 ring-[#141c2b]/10"
            }`}
          >
            {m.l}
          </button>
        ))}
      </div>

      {/* Chat Box */}
      <div className="flex h-[460px] flex-col overflow-hidden rounded-2xl border border-[#141c2b]/12 bg-white shadow-sm">
        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                m.role === "user"
                  ? "ms-auto bg-[#141c2b] text-white"
                  : "bg-[#f5f7fa] text-[#141c2b] ring-1 ring-[#141c2b]/8"
              }`}
            >
              {m.text}
            </div>
          ))}
          {loading && (
            <div className="inline-flex items-center gap-2 rounded-xl bg-[#f5f7fa] px-3 py-2 text-xs text-[#5b6577]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#c9a24b]" />
              {tr(lang, "Analyse juridique en cours…", "جاري التحليل القانوني...")}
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
              placeholder={tr(lang, "Posez votre question de droit marocain…", "اطرح سؤالك في القانون المغربي...")}
              className="flex-1 rounded-xl border border-[#141c2b]/15 bg-white px-3.5 py-2.5 text-xs focus:border-[#c9a24b] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#141c2b] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5 text-[#d4ae5c]" />
              {tr(lang, "Envoyer", "إرسال")}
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
  const [form, setForm] = useState({ fullName: "", email: "", role: "collaborateur" });

  return (
    <div className="space-y-5">
      <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
        {tr(lang, "Équipe du cabinet", "فريق العمل")} ({db.team.length} / 6)
      </h1>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!form.fullName || !form.email) return;
          await onAction("inviteTeamMember", form);
          setForm({ fullName: "", email: "", role: "collaborateur" });
          showToast(tr(lang, "Collaborateur invité au cabinet.", "تمت دعوة العضو الجديد."));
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
          <option value="collaborateur">{tr(lang, "Collaborateur", "محامي متعاون")}</option>
          <option value="stagiaire">{tr(lang, "Stagiaire", "متمرن")}</option>
          <option value="secretaire">{tr(lang, "Secrétaire", "كاتب(ة) المكتب")}</option>
        </select>
        <button type="submit" className="rounded-lg bg-[#141c2b] px-4 py-2 text-xs font-bold text-white">
          <UserPlus className="me-1 inline h-3.5 w-3.5 text-[#d4ae5c]" />
          {tr(lang, "Inviter", "دعوة")}
        </button>
      </form>

      <div className="space-y-2.5">
        {db.team.map((m) => (
          <div key={m.id} className="flex items-center justify-between rounded-2xl border border-[#141c2b]/10 bg-white p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#141c2b] text-xs font-bold text-[#d4ae5c]">
                <Users className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-[#141c2b]">{m.fullName}</div>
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
      title: tr(lang, "Synchronisation directe Mahakim.ma (2 étapes Appel → 1ère Instance)", "الربط المباشر مع محاكم.ما (استئناف ← ابتدائي)"),
      body: tr(
        lang,
        "Les juridictions de 1ère instance (dont TPI El Hajeb) sont chargées directement depuis Mahakim.ma avec cache 24h anti-429.",
        "يتم تحميل جميع المحاكم الابتدائية (بما فيها المحكمة الابتدائية بالحاجب) مباشرة من محاكم.ما مع تخزين مؤقت 24 ساعة."
      ),
    },
    {
      tag: tr(lang, "Circulaires du barreau", "دوريات الهيئة"),
      title: tr(lang, "Rappel Loi 66.23 — Art. 54 : Convention d'honoraires écrite", "تذكير بالمادة 54 من القانون 66.23 — اتفاقية الأتعاب"),
      body: tr(
        lang,
        "Utilisez le modèle pré-rempli dans l'onglet Modèles pour générer automatiquement vos conventions d'honoraires conformes.",
        "استعمل النموذج الجاهز في قسم النماذج لتوليد اتفاقيات الأتعاب القانونية تلقائياً."
      ),
    },
  ];
  return (
    <div className="space-y-4">
      <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
        {tr(lang, "Informations & Circulaires", "الإخبارات والدوريات")}
      </h1>
      {items.map((it, i) => (
        <div key={i} className="rounded-2xl border border-[#141c2b]/12 bg-white p-5">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#c9a24b]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#8a6a1f]">
            <Info className="h-3 w-3" />
            {it.tag}
          </span>
          <h3 className="mt-2 text-sm font-bold text-[#141c2b]">{it.title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-[#5b6577]">{it.body}</p>
        </div>
      ))}
    </div>
  );
}

/* ============================================================================
 * 5. PARAMÈTRES MODULE (Cabinet + 8 Moroccan Statutory Deadlines + 8 CSV Exports)
 * ========================================================================== */
export function ParametresModule({ lang, db, onAction, showToast }: ModuleProps) {
  const [settings, setSettings] = useState(db.settings);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const ok = await onAction("updateSettings", { settings });
    if (ok) {
      showToast(tr(lang, "Paramètres du cabinet enregistrés.", "تم حفظ إعدادات المكتب."));
    }
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
          {tr(lang, "Paramètres du cabinet", "إعدادات المكتب")}
        </h1>
        <button type="submit" className="rounded-lg bg-[#141c2b] px-4 py-2 text-xs font-bold text-white">
          <Settings className="me-1 inline h-3.5 w-3.5 text-[#d4ae5c]" />
          {tr(lang, "Enregistrer tout", "حفظ التغييرات")}
        </button>
      </div>

      {/* Cabinet Info */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#141c2b]/12 bg-white p-5 sm:grid-cols-2 lg:grid-cols-3">
        <h2 className="text-sm font-bold text-[#141c2b] sm:col-span-2 lg:col-span-3">
          {tr(lang, "Profil & Coordonnées du Cabinet", "بيانات المكتب والمحامي")}
        </h2>
        <input
          value={settings.lawyerName}
          onChange={(e) => setSettings({ ...settings, lawyerName: e.target.value })}
          placeholder="Nom de l'avocat"
          className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
        />
        <input
          value={settings.cabinetName}
          onChange={(e) => setSettings({ ...settings, cabinetName: e.target.value })}
          placeholder="Nom du cabinet"
          className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
        />
        <input
          value={settings.barreau}
          onChange={(e) => setSettings({ ...settings, barreau: e.target.value })}
          placeholder="Barreau"
          className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
        />
        <input
          value={settings.ice}
          onChange={(e) => setSettings({ ...settings, ice: e.target.value })}
          placeholder="ICE"
          className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs font-mono"
        />
        <input
          type="number"
          value={settings.tvaRate}
          onChange={(e) => setSettings({ ...settings, tvaRate: Number(e.target.value) })}
          placeholder="TVA (%)"
          className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
        />
        <input
          value={settings.invoicePrefix}
          onChange={(e) => setSettings({ ...settings, invoicePrefix: e.target.value })}
          placeholder="Préfixe factures"
          className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs font-mono"
        />
      </div>

      {/* 8 Configurable Moroccan Legal Deadlines (Exact Massattir Settings section!) */}
      <div className="rounded-2xl border border-[#141c2b]/12 bg-white p-5">
        <h2 className="text-sm font-bold text-[#141c2b]">
          {tr(lang, "Délais légaux marocains (en jours)", "الآجال القانونية الافتراضية (بالأيام)")}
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
              ["opposition1ereInstance", tr(lang, "Opposition 1ère Inst.", "التعرض ابتدائي")],
              ["oppositionAppel", tr(lang, "Opposition Appel", "التعرض استئناف")],
            ] as const
          ).map(([key, label]) => (
            <div key={key}>
              <label className="mb-1 block text-[11px] font-semibold text-[#5b6577]">{label}</label>
              <input
                type="number"
                value={settings.deadlines[key]}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    deadlines: { ...settings.deadlines, [key]: Number(e.target.value) },
                  })
                }
                className="w-full rounded-lg border border-[#141c2b]/15 px-3 py-1.5 font-mono text-xs font-bold"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Data CSV Export Suite (Massattir Settings) */}
      <div className="rounded-2xl border border-[#141c2b]/12 bg-white p-5">
        <h2 className="text-sm font-bold text-[#141c2b]">
          {tr(lang, "Exporter les données du cabinet (CSV)", "تصدير بيانات المكتب (CSV)")}
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                "clients.csv",
                ["Nom", "Type", "CIN/RC", "Téléphone", "Email"],
                db.clients.map((c) => [c.fullName, c.type, c.cinOrRc, c.phone, c.email])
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
                "dossiers.csv",
                ["Réf", "N° Mahakim", "Client", "Juridiction", "Statut"],
                db.dossiers.map((d) => [d.internalRef, d.fullNumber, d.clientName || "", d.courtNameFr, d.stage])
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
                "facturation.csv",
                ["N°", "Client", "HT", "TVA", "TTC", "Statut"],
                db.invoices.map((i) => [i.number, i.clientName, i.amountHt, i.amountTva, i.amountTtc, i.status])
              )
            }
            className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold hover:bg-[#f5f7fa]"
          >
            <Download className="h-3.5 w-3.5" /> Facturation
          </button>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                "procedures.csv",
                ["Titre", "Échéance", "Délai légal", "Statut"],
                db.tasks.map((t) => [t.title, t.dueDate, t.isLegalDeadline ? "Oui" : "Non", t.status])
              )
            }
            className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold hover:bg-[#f5f7fa]"
          >
            <Download className="h-3.5 w-3.5" /> Procédures
          </button>
        </div>
      </div>
    </form>
  );
}

/* ============================================================================
 * 6. ABONNEMENT & SUPPORT MODULES
 * ========================================================================== */
export function AbonnementModule({ lang }: ModuleProps) {
  const [annual, setAnnual] = useState(true);
  const plans = [
    {
      name: "Essentiel",
      price: annual ? "2 500 DH / an" : "250 DH / mois",
      users: "1 utilisateur",
      features: ["Suivi Mahakim.ma illimité", "Gestion dossiers & clients", "Facturation marocaine TVA", "Portail client"],
    },
    {
      name: "Avancé",
      recommended: true,
      price: annual ? "4 000 DH / an" : "400 DH / mois",
      users: "Jusqu'à 3 utilisateurs",
      features: ["Tout Essentiel +", "Assistant IA rédaction & FR↔AR (200 req/mois)", "Messagerie équipe", "Support WhatsApp"],
    },
    {
      name: "Complet",
      price: annual ? "8 000 DH / an" : "800 DH / mois",
      users: "Jusqu'à 6 utilisateurs",
      features: ["Tout Avancé +", "IA juridique complète + Cour de Cassation", "Import massif Mahakim.ma", "Support prioritaire 24/7"],
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
            {tr(lang, "Abonnement & Formules", "الاشتراك والباقات")}
          </h1>
          <p className="text-xs text-[#1f5e4e] font-semibold">
            <ShieldCheck className="me-1 inline h-4 w-4" />
            {tr(lang, "Votre espace local Massattir Clone dispose de toutes les fonctionnalités Complet débloquées.", "نسختك المحلية تتضمن جميع خصائص الباقة الكاملة مفتوحة بالكامل.")}
          </p>
        </div>
        <div className="inline-flex rounded-xl border bg-white p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setAnnual(true)}
            className={`rounded-lg px-3 py-1.5 ${annual ? "bg-[#141c2b] text-white" : "text-[#5b6577]"}`}
          >
            {tr(lang, "Annuel (2 mois offerts)", "سنوي (شهران مجاناً)")}
          </button>
          <button
            type="button"
            onClick={() => setAnnual(false)}
            className={`rounded-lg px-3 py-1.5 ${!annual ? "bg-[#141c2b] text-white" : "text-[#5b6577]"}`}
          >
            {tr(lang, "Mensuel", "شهري")}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {plans.map((p) => (
          <div
            key={p.name}
            className={`rounded-2xl border bg-white p-6 ${
              p.recommended ? "border-2 border-[#c9a24b] shadow-md" : "border-[#141c2b]/12"
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-xl font-bold text-[#141c2b]">{p.name}</h3>
              {p.recommended && (
                <span className="rounded-full bg-[#c9a24b] px-2.5 py-0.5 text-[10px] font-bold text-[#141c2b]">
                  Recommandé
                </span>
              )}
            </div>
            <div className="mt-3 font-mono text-2xl font-bold text-[#141c2b]">{p.price}</div>
            <div className="text-xs text-[#5b6577]">{p.users} · HT (+20% TVA)</div>
            <ul className="mt-4 space-y-2 text-xs text-[#3a4456]">
              {p.features.map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#1f5e4e]" />
                  {f}
                </li>
              ))}
            </ul>
            <div className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#141c2b]/8 py-2 text-xs font-bold text-[#141c2b]">
              <CreditCard className="h-3.5 w-3.5" />
              {tr(lang, "Inclus dans votre instance", "متاح في نسختك")}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SupportModule({ lang, showToast }: ModuleProps) {
  const [msg, setMsg] = useState("");
  return (
    <div className="space-y-5">
      <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
        {tr(lang, "Aide & Support", "المساعدة والدعم")}
      </h1>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          { t: tr(lang, "Une idée / fonctionnalité", "فكرة أو ميزة جديدة"), d: tr(lang, "Proposez une amélioration pour le cabinet.", "اقترح تطويراً جديداً.") },
          { t: tr(lang, "Signaler un souci Mahakim", "الإبلاغ عن مشكل محاكم.ما"), d: tr(lang, "Diagnostic rapide de synchronisation.", "فحص سريع للربط.") },
          { t: tr(lang, "Question d'utilisation", "سؤال حول الاستخدام"), d: tr(lang, "Accompagnement de votre équipe.", "مواكبة فريق العمل.") },
        ].map((c, i) => (
          <div key={i} className="rounded-2xl border border-[#141c2b]/12 bg-white p-5">
            <LifeBuoy className="h-5 w-5 text-[#c9a24b]" />
            <h3 className="mt-2 text-sm font-bold text-[#141c2b]">{c.t}</h3>
            <p className="mt-1 text-xs text-[#5b6577]">{c.d}</p>
          </div>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!msg.trim()) return;
          setMsg("");
          showToast(tr(lang, "Message envoyé au support technique.", "تم إرسال رسالتك إلى فريق الدعم."));
        }}
        className="rounded-2xl border border-[#141c2b]/12 bg-white p-5"
      >
        <label className="mb-2 block text-xs font-bold text-[#141c2b]">
          <Bell className="me-1 inline h-3.5 w-3.5 text-[#c9a24b]" />
          {tr(lang, "Écrire au support", "مراسلة الدعم")}
        </label>
        <textarea
          rows={3}
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
          className="w-full rounded-xl border border-[#141c2b]/15 p-3 text-xs"
          placeholder={tr(lang, "Décrivez votre besoin…", "اشرح طلبك هنا...")}
        />
        <button type="submit" className="mt-3 rounded-lg bg-[#141c2b] px-4 py-2 text-xs font-bold text-white">
          {tr(lang, "Envoyer", "إرسال")}
        </button>
      </form>
    </div>
  );
}
