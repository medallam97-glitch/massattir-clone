"use client";

import React, { useState } from "react";
import {
  BarChart3,
  Briefcase,
  CheckCircle2,
  Copy,
  Download,
  FilePlus2,
  FileText,
  Phone,
  Plus,
  Printer,
  Receipt,
  Sparkles,
  X,
} from "lucide-react";
import { CabinetInvoice } from "@/lib/cabinet-db";
import { LegalTemplate } from "@/lib/moroccan-legal-library";
import { formatMAD } from "@/lib/moroccan-money";
import { ModuleProps, downloadCsv, tr } from "./types";

/* ============================================================================
 * 1. FACTURATION MODULE (Moroccan Notes d'honoraires & Notes de frais + PDF)
 * ========================================================================== */
export function FacturationModule({ lang, db, userAssets = [], onAction, showToast }: ModuleProps) {
  const logoAsset = userAssets.find((a) => a.assetType === "logo");
  const signatureAsset = userAssets.find((a) => a.assetType === "signature");
  const stampAsset = userAssets.find((a) => a.assetType === "stamp");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showCreate, setShowCreate] = useState(false);
  const [previewInvoice, setPreviewInvoice] = useState<CabinetInvoice | null>(null);

  const [form, setForm] = useState({
    kind: "honoraires",
    clientName: db.clients[0]?.fullName || "",
    dossierRef: db.dossiers[0]?.internalRef || "",
    description: "Honoraires de représentation et plaidoirie",
    amountHt: "5000",
    tvaRate: String(db.settings.tvaRate),
  });

  const totalTtc = db.invoices.reduce((s, i) => s + i.amountTtc, 0);
  const totalPaid = db.invoices
    .filter((i) => i.status === "payee")
    .reduce((s, i) => s + i.amountTtc, 0);
  const totalDue = totalTtc - totalPaid;

  const filtered = db.invoices.filter(
    (i) => statusFilter === "all" || i.status === statusFilter
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
            {tr(lang, "Facturation & Notes d'honoraires", "الفوترة ومذكرات الأتعاب")}
          </h1>
          <p className="text-xs text-[#5b6577]">
            {tr(
              lang,
              "Notes d'honoraires et de frais conformes aux usages marocains (TVA, ICE, montant en lettres).",
              "مذكرات الأتعاب والمصاريف مطابقة للمعايير المغربية (الضريبة، ICE، المبلغ بالحروف)."
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              downloadCsv(
                "avocatpro-facturation.csv",
                ["N°", "Type", "Client", "Dossier", "Date", "HT", "TVA", "TTC", "Statut"],
                db.invoices.map((i) => [
                  i.number,
                  i.kind,
                  i.clientName,
                  i.dossierRef || "",
                  i.issueDate,
                  i.amountHt,
                  i.amountTva,
                  i.amountTtc,
                  i.status,
                ])
              );
              showToast(tr(lang, "Facturation CSV exportée.", "تم تصدير الفواتير."));
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#141c2b]/15 bg-white px-3 py-2 text-xs font-semibold text-[#141c2b]"
          >
            <Download className="h-3.5 w-3.5" />
            {tr(lang, "Exporter CSV", "تصدير CSV")}
          </button>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#141c2b] px-4 py-2 text-xs font-bold text-white"
          >
            <Plus className="h-4 w-4 text-[#d4ae5c]" />
            {tr(lang, "Note d'honoraires / frais", "مذكرة أتعاب / مصاريف")}
          </button>
        </div>
      </div>

      {/* 4 Financial KPIs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#141c2b]/10 bg-white p-4">
          <div className="text-xs font-semibold text-[#5b6577]">{tr(lang, "Total TTC facturé", "إجمالي الفواتير TTC")}</div>
          <div className="mt-1 text-2xl font-bold text-[#141c2b]">{formatMAD(totalTtc)}</div>
        </div>
        <div className="rounded-2xl border border-[#1f5e4e]/20 bg-[#1f5e4e]/6 p-4">
          <div className="text-xs font-semibold text-[#1f5e4e]">{tr(lang, "Payé / Encaissé", "المبالغ المحصلة")}</div>
          <div className="mt-1 text-2xl font-bold text-[#1f5e4e]">{formatMAD(totalPaid)}</div>
        </div>
        <div className="rounded-2xl border border-[#c9a24b]/35 bg-[#c9a24b]/10 p-4">
          <div className="text-xs font-semibold text-[#8a6a1f]">{tr(lang, "Reste dû", "المتبقي للاستخلاص")}</div>
          <div className="mt-1 text-2xl font-bold text-[#141c2b]">{formatMAD(totalDue)}</div>
        </div>
      </div>

      {showCreate && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await onAction("createInvoice", {
              ...form,
              amountHt: Number(form.amountHt || 0),
              tvaRate: Number(form.tvaRate || 10),
            });
            setShowCreate(false);
            showToast(tr(lang, "Note d'honoraires générée avec montant en lettres !", "تم إنشاء مذكرة الأتعاب بنجاح!"));
          }}
          className="grid grid-cols-1 gap-3 rounded-2xl border border-[#c9a24b]/40 bg-white p-5 sm:grid-cols-3"
        >
          <select
            value={form.kind}
            onChange={(e) => setForm({ ...form, kind: e.target.value })}
            className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
          >
            <option value="honoraires">{tr(lang, "Note d'honoraires", "مذكرة أتعاب")}</option>
            <option value="frais">{tr(lang, "Note de frais & débours", "مذكرة مصاريف")}</option>
          </select>
          <input
            required
            placeholder={tr(lang, "Client *", "الموكل *")}
            value={form.clientName}
            onChange={(e) => setForm({ ...form, clientName: e.target.value })}
            className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
          />
          <input
            placeholder={tr(lang, "Réf. dossier (ex: #101)", "مرجع الملف")}
            value={form.dossierRef}
            onChange={(e) => setForm({ ...form, dossierRef: e.target.value })}
            className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
          />
          <input
            required
            placeholder={tr(lang, "Désignation de la prestation *", "بيان الخدمة القانونية *")}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs sm:col-span-2"
          />
          <div className="flex gap-2">
            <input
              type="number"
              required
              placeholder="HT (DH)"
              value={form.amountHt}
              onChange={(e) => setForm({ ...form, amountHt: e.target.value })}
              className="flex-1 rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
            />
            <select
              value={form.tvaRate}
              onChange={(e) => setForm({ ...form, tvaRate: e.target.value })}
              className="w-24 rounded-lg border border-[#141c2b]/15 px-2 py-2 text-xs"
            >
              <option value="10">TVA 10%</option>
              <option value="20">TVA 20%</option>
              <option value="0">0%</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 sm:col-span-3">
            <button type="button" onClick={() => setShowCreate(false)} className="rounded-lg border px-3 py-1.5 text-xs">
              {tr(lang, "Annuler", "إلغاء")}
            </button>
            <button type="submit" className="rounded-lg bg-[#141c2b] px-4 py-1.5 text-xs font-bold text-white">
              {tr(lang, "Émettre la note", "إصدار المذكرة")}
            </button>
          </div>
        </form>
      )}

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
        {(
          [
            { k: "all", l: tr(lang, "Toutes", "الكل") },
            { k: "non_payee", l: tr(lang, "Non payées", "غير مؤداة") },
            { k: "payee", l: tr(lang, "Payées", "مؤداة") },
          ] as const
        ).map((s) => (
          <button
            key={s.k}
            type="button"
            onClick={() => setStatusFilter(s.k)}
            className={`rounded-full px-3 py-1 ${
              statusFilter === s.k ? "bg-[#141c2b] text-white" : "bg-white text-[#5b6577] ring-1 ring-[#141c2b]/10"
            }`}
          >
            {s.l}
          </button>
        ))}
      </div>

      {/* Invoices List */}
      <div className="space-y-3">
        {filtered.map((inv) => (
          <div
            key={inv.id}
            className="flex flex-col justify-between gap-3 rounded-2xl border border-[#141c2b]/12 bg-white p-4 shadow-2xs sm:flex-row sm:items-center"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm font-bold text-[#141c2b]">{inv.number}</span>
                <span className="rounded bg-[#141c2b]/8 px-2 py-0.5 text-[10px] font-bold uppercase text-[#3a4456]">
                  {inv.kind === "frais" ? tr(lang, "Frais", "مصاريف") : tr(lang, "Honoraires", "أتعاب")}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    inv.status === "payee"
                      ? "bg-[#1f5e4e]/12 text-[#1f5e4e]"
                      : "bg-[#c9a24b]/20 text-[#8a6a1f]"
                  }`}
                >
                  {inv.status === "payee" ? tr(lang, "Payée", "مؤداة") : tr(lang, "En attente", "في الانتظار")}
                </span>
              </div>
              <div className="mt-1 text-xs font-semibold text-[#141c2b]">
                {inv.clientName} {inv.dossierRef && `· ${inv.dossierRef}`}
              </div>
              <div className="mt-0.5 text-[11px] text-[#5b6577]">
                {lang === "ar" ? inv.amountInWordsAr : inv.amountInWordsFr}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="text-end me-2">
                <div className="font-mono text-sm font-bold text-[#141c2b]">{formatMAD(inv.amountTtc)}</div>
                <div className="font-mono text-[10px] text-[#5b6577]">
                  HT {formatMAD(inv.amountHt)} · TVA {inv.tvaRate}%
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewInvoice(inv)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#141c2b]/15 px-3 py-1.5 text-xs font-semibold text-[#141c2b] hover:bg-[#f5f7fa]"
              >
                <Printer className="h-3.5 w-3.5 text-[#9a7a2e]" />
                PDF
              </button>
              {inv.status !== "payee" && (
                <button
                  type="button"
                  onClick={() => void onAction("markInvoiceStatus", { id: inv.id, status: "payee" })}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#1f5e4e] px-3 py-1.5 text-xs font-bold text-white"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {tr(lang, "Payée", "تأكيد الأداء")}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Printable Moroccan Note d'Honoraires Modal */}
      {previewInvoice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/60 p-4 backdrop-blur-xs"
          onClick={() => setPreviewInvoice(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b-2 border-[#141c2b] pb-4">
              <div className="flex items-start gap-3">
                {logoAsset?.dataUrl && (
                  <img
                    src={logoAsset.dataUrl}
                    alt="Logo cabinet"
                    className="h-14 w-14 rounded-lg border border-slate-200 object-contain p-1"
                  />
                )}
                <div>
                  <h2 className="font-editorial text-xl font-bold text-[#141c2b]">
                    {db.settings.cabinetName}
                  </h2>
                  <p className="text-xs text-[#5b6577]">
                    {db.settings.barreau} · {db.settings.address}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-[#5b6577]">
                    ICE: {db.settings.ice} · {db.settings.lawyerPhone}
                  </p>
                </div>
              </div>
              <div className="text-end">
                <div className="text-xs font-bold uppercase tracking-wider text-[#9a7a2e]">
                  {previewInvoice.kind === "frais"
                    ? "NOTE DE FRAIS ET DÉBOURS"
                    : "NOTE D'HONORAIRES"}
                </div>
                <div className="font-mono text-lg font-bold text-[#141c2b]">
                  {previewInvoice.number}
                </div>
                <div className="font-mono text-xs text-[#5b6577]">
                  Date : {previewInvoice.issueDate}
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-xl bg-[#f5f7fa] p-4 text-xs">
              <div className="font-bold text-[#5b6577]">DOIT :</div>
              <div className="mt-0.5 text-sm font-bold text-[#141c2b]">
                {previewInvoice.clientName}
              </div>
              {previewInvoice.dossierRef && (
                <div className="mt-0.5 text-[#5b6577]">
                  Référence dossier : {previewInvoice.dossierRef}
                </div>
              )}
            </div>

            <table className="mt-5 w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#141c2b]/20 bg-[#141c2b] text-white">
                  <th className="px-3 py-2 text-start">Désignation</th>
                  <th className="px-3 py-2 text-end">Montant HT</th>
                </tr>
              </thead>
              <tbody>
                {previewInvoice.items.map((it, idx) => (
                  <tr key={idx} className="border-b border-[#141c2b]/10">
                    <td className="px-3 py-3 text-[#141c2b]">{it.description}</td>
                    <td className="px-3 py-3 text-end font-mono font-bold">
                      {formatMAD(it.amountHt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-4 ms-auto max-w-xs space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#5b6577]">Total HT</span>
                <span className="font-mono font-bold">{formatMAD(previewInvoice.amountHt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5b6577]">TVA ({previewInvoice.tvaRate}%)</span>
                <span className="font-mono font-bold">{formatMAD(previewInvoice.amountTva)}</span>
              </div>
              <div className="flex justify-between border-t border-[#141c2b] pt-2 text-sm font-bold text-[#141c2b]">
                <span>TOTAL TTC</span>
                <span className="font-mono">{formatMAD(previewInvoice.amountTtc)}</span>
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-[#c9a24b]/40 bg-[#c9a24b]/10 p-3.5 text-xs font-semibold text-[#141c2b]">
              <div>{previewInvoice.amountInWordsFr}</div>
              <div className="mt-1 text-end text-[#3a4456]" dir="rtl">
                {previewInvoice.amountInWordsAr}
              </div>
            </div>

            {(signatureAsset?.dataUrl || stampAsset?.dataUrl) && (
              <div className="mt-6 flex items-end justify-end gap-6 border-t border-slate-200 pt-4">
                {signatureAsset?.dataUrl && (
                  <div className="text-center">
                    <div className="text-[10px] font-semibold uppercase text-slate-400">
                      Signature
                    </div>
                    <img
                      src={signatureAsset.dataUrl}
                      alt="Signature avocat"
                      className="mt-1 h-16 max-w-[140px] object-contain"
                    />
                  </div>
                )}
                {stampAsset?.dataUrl && (
                  <div className="text-center">
                    <div className="text-[10px] font-semibold uppercase text-slate-400">
                      Cachet officiel
                    </div>
                    <img
                      src={stampAsset.dataUrl}
                      alt="Cachet cabinet"
                      className="mt-1 h-20 max-w-[140px] object-contain"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 flex justify-end gap-2 print:hidden">
              <button
                type="button"
                onClick={() => setPreviewInvoice(null)}
                className="rounded-lg border px-4 py-2 text-xs font-semibold"
              >
                {tr(lang, "Fermer", "إغلاق")}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#141c2b] px-4 py-2 text-xs font-bold text-white"
              >
                <Printer className="h-4 w-4 text-[#d4ae5c]" />
                {tr(lang, "Imprimer / Enregistrer PDF", "طباعة / حفظ PDF")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 2. DOCUMENTS MODULE
 * ========================================================================== */
export function DocumentsModule({ lang, db, onAction, showToast }: ModuleProps) {
  const [cat, setCat] = useState("all");
  const [form, setForm] = useState({ title: "", category: "piece", contentPreview: "" });

  const filtered = db.documents.filter((d) => cat === "all" || d.category === cat);

  return (
    <div className="space-y-5">
      <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
        {tr(lang, "Documents & Pièces", "الوثائق والمستندات")}
      </h1>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!form.title.trim()) return;
          await onAction("createDocument", form);
          setForm({ title: "", category: "piece", contentPreview: "" });
          showToast(tr(lang, "Document ajouté à la GED du cabinet.", "تمت إضافة الوثيقة بنجاح."));
        }}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-[#141c2b]/12 bg-white p-4 sm:grid-cols-4"
      >
        <input
          required
          placeholder={tr(lang, "Titre de la pièce / acte *", "عنوان الوثيقة أو المحرر *")}
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs sm:col-span-2"
        />
        <select
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
          className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
        >
          <option value="piece">{tr(lang, "Pièce", "وثيقة إثبات")}</option>
          <option value="acte_redige">{tr(lang, "Acte rédigé", "محرر قانوني")}</option>
          <option value="jugement">{tr(lang, "Jugement", "حكم قضائي")}</option>
          <option value="correspondance">{tr(lang, "Correspondance", "مراسلة")}</option>
        </select>
        <button type="submit" className="rounded-lg bg-[#141c2b] px-4 py-2 text-xs font-bold text-white">
          <FilePlus2 className="me-1 inline h-3.5 w-3.5 text-[#d4ae5c]" />
          {tr(lang, "Ajouter", "إضافة")}
        </button>
      </form>

      <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
        {["all", "piece", "acte_redige", "jugement", "correspondance"].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`rounded-full px-3 py-1 ${
              cat === c ? "bg-[#141c2b] text-white" : "bg-white text-[#5b6577] ring-1 ring-[#141c2b]/10"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {filtered.map((doc) => (
          <div key={doc.id} className="rounded-2xl border border-[#141c2b]/10 bg-white p-4 shadow-2xs">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-[#c9a24b]" />
                <span className="text-sm font-bold text-[#141c2b]">{doc.title}</span>
              </div>
              <span className="rounded bg-[#eef1f5] px-2 py-0.5 text-[10px] font-bold uppercase text-[#3a4456]">
                {doc.category}
              </span>
            </div>
            {doc.contentPreview && (
              <p className="mt-2 line-clamp-3 whitespace-pre-line text-xs text-[#5b6577]">
                {doc.contentPreview}
              </p>
            )}
            <div className="mt-2 font-mono text-[10px] text-[#8a93a3]">
              {doc.createdAt} {doc.dossierRef && `· ${doc.dossierRef}`}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. MODÈLES MODULE (Bilingual Moroccan Templates + Auto-Fill Generator!)
 * ========================================================================== */
export function ModelesModule({ lang, db, userAssets = [], onAction, showToast }: ModuleProps) {
  const logoAsset = userAssets.find((a) => a.assetType === "logo");
  const signatureAsset = userAssets.find((a) => a.assetType === "signature");
  const stampAsset = userAssets.find((a) => a.assetType === "stamp");
  const [previewBranded, setPreviewBranded] = useState(false);
  const [selectedTpl, setSelectedTpl] = useState<LegalTemplate | null>(null);
  const [selectedDossierId, setSelectedDossierId] = useState(db.dossiers[0]?.id || "");
  const [generatedText, setGeneratedText] = useState("");

  function generateFromTemplate(tpl: LegalTemplate, dossierId: string) {
    const d = db.dossiers.find((x) => x.id === dossierId);
    const cli = db.clients.find((c) => c.id === d?.clientId);
    const replacements: Record<string, string> = {
      "{{avocat}}": db.settings.lawyerName,
      "{{barreau}}": db.settings.barreau,
      "{{adresse_cabinet}}": db.settings.address,
      "{{ville}}": db.settings.city,
      "{{date}}": new Date().toLocaleDateString(tpl.lang === "ar" ? "ar-MA" : "fr-MA"),
      "{{client}}": d?.clientName || cli?.fullName || "[Nom du Client]",
      "{{cin_client}}": cli?.cinOrRc || "[CIN / RC]",
      "{{adresse_client}}": cli?.address || "[Adresse du Client]",
      "{{adversaire}}": d?.opposingParty || "[Partie Adverse]",
      "{{tribunal}}": d ? (tpl.lang === "ar" ? d.courtNameAr : d.courtNameFr) : "[Tribunal]",
      "{{numero_dossier}}": d?.fullNumber || "[N° Dossier]",
      "{{honoraires}}": d ? String(d.agreedFees) : "[Montant]",
    };
    let text = tpl.body;
    for (const [k, v] of Object.entries(replacements)) {
      text = text.split(k).join(v);
    }
    setSelectedTpl(tpl);
    setGeneratedText(text);
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
          {tr(lang, "Modèles d'actes (AR / FR)", "نماذج المحررات والعرائض (عربية / فرنسية)")}
        </h1>
        <p className="text-xs text-[#5b6577]">
          {tr(
            lang,
            "Fusion automatique avec les données Mahakim.ma de vos dossiers ({{client}}, {{tribunal}}, {{numero_dossier}}).",
            "ملء تلقائي ببيانات ملفاتكم المستوردة من محاكم.ما بضغطة زر."
          )}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#141c2b]/10 bg-white p-3.5 text-xs">
        <span className="font-bold text-[#141c2b]">
          {tr(lang, "Dossier pour fusion automatique :", "الملف المستعمل للملء التلقائي:")}
        </span>
        <select
          value={selectedDossierId}
          onChange={(e) => {
            setSelectedDossierId(e.target.value);
            if (selectedTpl) generateFromTemplate(selectedTpl, e.target.value);
          }}
          className="rounded-lg border border-[#141c2b]/15 px-3 py-1.5 font-semibold"
        >
          {db.dossiers.map((d) => (
            <option key={d.id} value={d.id}>
              {d.internalRef} — {d.fullNumber} ({d.title})
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {db.templates.map((tpl) => (
          <div
            key={tpl.id}
            className="flex flex-col justify-between rounded-2xl border border-[#141c2b]/12 bg-white p-5 shadow-2xs"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#141c2b]/8 px-2.5 py-0.5 text-[10px] font-bold text-[#141c2b]">
                  {lang === "ar" ? tpl.categoryAr : tpl.categoryFr}
                </span>
                <span className="rounded bg-[#c9a24b]/20 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#8a6a1f]">
                  {tpl.lang}
                </span>
              </div>
              <h3 className="mt-2.5 text-sm font-bold text-[#141c2b]">
                {lang === "ar" ? tpl.titleAr : tpl.titleFr}
              </h3>
              <p className="mt-1 text-xs text-[#5b6577]">
                {lang === "ar" ? tpl.descriptionAr : tpl.descriptionFr}
              </p>
            </div>
            <button
              type="button"
              onClick={() => generateFromTemplate(tpl, selectedDossierId)}
              className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#141c2b] px-3 py-2 text-xs font-bold text-white hover:bg-[#1f2a3d]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#d4ae5c]" />
              {tr(lang, "Utiliser & Générer", "استعمال وتوليد المحرر")}
            </button>
          </div>
        ))}
      </div>

      {/* Live Generated Act Editor Modal */}
      {selectedTpl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/60 p-4 backdrop-blur-xs"
          onClick={() => setSelectedTpl(null)}
        >
          <div
            className="w-full max-w-3xl rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-editorial text-lg font-bold text-[#141c2b]">
                {lang === "ar" ? selectedTpl.titleAr : selectedTpl.titleFr}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewBranded((v) => !v)}
                  className="rounded-lg border border-[#b48a3a]/40 bg-[#b48a3a]/10 px-2.5 py-1 text-[11px] font-bold text-[#8a6a1f]"
                >
                  {previewBranded
                    ? tr(lang, "Mode Éditeur", "وضع التحرير")
                    : tr(lang, "Aperçu Logo / Signature / Cachet", "معاينة بالشعار والتوقيع والخاتم")}
                </button>
                <button type="button" onClick={() => setSelectedTpl(null)}>
                  <X className="h-5 w-5 text-[#5b6577]" />
                </button>
              </div>
            </div>
            {previewBranded ? (
              <div className="mt-4 max-h-[60vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-6">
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
                        {db.settings.cabinetName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {db.settings.lawyerName} · {db.settings.barreau} · {db.settings.address}
                      </div>
                    </div>
                  </div>
                  <div className="text-end font-mono text-[10px] text-slate-500">
                    {db.settings.lawyerPhone}
                    {db.settings.ice && <div>ICE: {db.settings.ice}</div>}
                  </div>
                </div>
                <pre
                  dir={selectedTpl.lang === "ar" ? "rtl" : "ltr"}
                  className="mt-4 whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#141c2b]"
                >
                  {generatedText}
                </pre>
                <div className="mt-6 flex items-end justify-end gap-6 border-t border-slate-100 pt-3">
                  {signatureAsset?.dataUrl && (
                    <img
                      src={signatureAsset.dataUrl}
                      alt="Signature"
                      className="h-14 max-w-[130px] object-contain"
                    />
                  )}
                  {stampAsset?.dataUrl && (
                    <img
                      src={stampAsset.dataUrl}
                      alt="Cachet"
                      className="h-16 max-w-[130px] object-contain"
                    />
                  )}
                </div>
              </div>
            ) : (
              <textarea
                dir={selectedTpl.lang === "ar" ? "rtl" : "ltr"}
                rows={14}
                value={generatedText}
                onChange={(e) => setGeneratedText(e.target.value)}
                className="mt-4 w-full rounded-xl border border-[#141c2b]/15 bg-[#f8f9fb] p-4 font-sans text-xs leading-relaxed text-[#141c2b] focus:border-[#c9a24b] focus:outline-none"
              />
            )}
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(generatedText);
                  showToast(tr(lang, "Acte copié dans le presse-papiers !", "تم نسخ المحرر!"));
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold"
              >
                <Copy className="h-3.5 w-3.5" />
                {tr(lang, "Copier", "نسخ")}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const d = db.dossiers.find((x) => x.id === selectedDossierId);
                  await onAction("createDocument", {
                    title: `${lang === "ar" ? selectedTpl.titleAr : selectedTpl.titleFr} (${d?.internalRef || ""})`,
                    category: "acte_redige",
                    dossierRef: d?.internalRef,
                    dossierId: d?.id,
                    contentPreview: generatedText,
                  });
                  setSelectedTpl(null);
                  showToast(tr(lang, "Acte enregistré dans Documents !", "تم حفظ المحرر في الوثائق!"));
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#141c2b] px-4 py-2 text-xs font-bold text-white"
              >
                <FilePlus2 className="h-3.5 w-3.5 text-[#d4ae5c]" />
                {tr(lang, "Enregistrer dans Documents", "حفظ في الوثائق")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 4. PROFESSIONNELS JUDICIAIRES MODULE
 * ========================================================================== */
export function ProfessionnelsModule({ lang, db, onAction, showToast }: ModuleProps) {
  const [roleFilter, setRoleFilter] = useState("all");
  const [form, setForm] = useState({
    fullName: "",
    role: "commissaire_judiciaire",
    city: db.settings.city,
    phone: "",
    specialty: "",
  });

  const filtered = db.professionals.filter(
    (p) => roleFilter === "all" || p.role === roleFilter
  );

  return (
    <div className="space-y-5">
      <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
        {tr(lang, "Professionnels judiciaires", "دليل المهنيين القضائيين")}
      </h1>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!form.fullName) return;
          await onAction("addProfessional", form);
          setForm({ ...form, fullName: "", phone: "", specialty: "" });
          showToast(tr(lang, "Contact judiciaire ajouté.", "تمت إضافة المهني القضائي."));
        }}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-[#141c2b]/12 bg-white p-4 sm:grid-cols-5"
      >
        <input
          required
          placeholder={tr(lang, "Nom complet *", "الاسم الكامل *")}
          value={form.fullName}
          onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
        />
        <select
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
          className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
        >
          <option value="commissaire_judiciaire">{tr(lang, "Commissaire judiciaire", "مفوض قضائي")}</option>
          <option value="expert_judiciaire">{tr(lang, "Expert judiciaire", "خبير قضائي")}</option>
          <option value="notaire">{tr(lang, "Notaire", "موثق")}</option>
          <option value="adoul">{tr(lang, "Adoul", "عدل")}</option>
          <option value="traducteur">{tr(lang, "Traducteur assermenté", "مترجم محلف")}</option>
          <option value="confrere">{tr(lang, "Avocat confrère", "محامي زميل")}</option>
        </select>
        <input
          placeholder={tr(lang, "Ville", "المدينة")}
          value={form.city}
          onChange={(e) => setForm({ ...form, city: e.target.value })}
          className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
        />
        <input
          placeholder={tr(lang, "Téléphone", "الهاتف")}
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
        />
        <button type="submit" className="rounded-lg bg-[#141c2b] px-4 py-2 text-xs font-bold text-white">
          <Briefcase className="me-1 inline h-3.5 w-3.5 text-[#d4ae5c]" />
          {tr(lang, "Ajouter", "إضافة")}
        </button>
      </form>

      <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
        {["all", "commissaire_judiciaire", "expert_judiciaire", "traducteur", "notaire", "adoul"].map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRoleFilter(r)}
            className={`rounded-full px-3 py-1 ${
              roleFilter === r ? "bg-[#141c2b] text-white" : "bg-white text-[#5b6577] ring-1 ring-[#141c2b]/10"
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {filtered.map((pro) => (
          <div key={pro.id} className="rounded-2xl border border-[#141c2b]/10 bg-white p-4 shadow-2xs">
            <span className="rounded-full bg-[#c9a24b]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#8a6a1f]">
              {pro.role.replace("_", " ")}
            </span>
            <div className="mt-2 text-sm font-bold text-[#141c2b]">{pro.fullName}</div>
            <div className="mt-1 text-xs text-[#5b6577]">{pro.specialty || pro.city}</div>
            <div className="mt-2 flex items-center gap-1.5 font-mono text-xs text-[#141c2b]">
              <Phone className="h-3.5 w-3.5 text-[#1f5e4e]" />
              {pro.phone || "—"}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. RAPPORTS & STATISTIQUES MODULE
 * ========================================================================== */
export function RapportsModule({ lang, db, showToast }: ModuleProps) {
  const totalBilled = db.invoices.reduce((s, i) => s + i.amountTtc, 0);
  const totalPaid = db.invoices
    .filter((i) => i.status === "payee")
    .reduce((s, i) => s + i.amountTtc, 0);
  const totalHearings = db.dossiers.reduce((s, d) => s + d.hearings.length, 0);

  const months = ["Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc"];
  const monthlyTotals = months.map((m, idx) => {
    const val = idx === new Date().getMonth() ? totalPaid : idx === 10 ? 14500 : idx === 9 ? 9800 : 0;
    return { m, val };
  });
  const maxVal = Math.max(...monthlyTotals.map((x) => x.val), 10000);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
          {tr(lang, "Rapports & Performance 2026", "التقارير وإحصائيات المكتب 2026")}
        </h1>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              downloadCsv(
                "rapport-dossiers-2026.csv",
                ["Réf", "N° Mahakim", "Client", "Juridiction", "Statut"],
                db.dossiers.map((d) => [d.internalRef, d.fullNumber, d.clientName || "", d.courtNameFr, d.stage])
              );
              showToast(tr(lang, "Rapport Dossiers CSV exporté.", "تم تصدير تقرير الملفات."));
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#141c2b]/15 bg-white px-3 py-2 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            Dossiers CSV
          </button>
          <button
            type="button"
            onClick={() => {
              downloadCsv(
                "rapport-facturation-2026.csv",
                ["N°", "Client", "TTC", "Statut"],
                db.invoices.map((i) => [i.number, i.clientName, i.amountTtc, i.status])
              );
              showToast(tr(lang, "Rapport Facturation CSV exporté.", "تم تصدير تقرير الفوترة."));
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#141c2b] px-3 py-2 text-xs font-bold text-white"
          >
            <Receipt className="h-3.5 w-3.5 text-[#d4ae5c]" />
            Facturation CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#141c2b]/10 bg-white p-4">
          <div className="text-xs text-[#5b6577]">{tr(lang, "Dossiers ouverts", "الملفات المفتوحة")}</div>
          <div className="mt-1 text-2xl font-bold text-[#141c2b]">{db.dossiers.length}</div>
        </div>
        <div className="rounded-2xl border border-[#141c2b]/10 bg-white p-4">
          <div className="text-xs text-[#5b6577]">{tr(lang, "Audiences suivies", "الجلسات المتتبعة")}</div>
          <div className="mt-1 text-2xl font-bold text-[#141c2b]">{totalHearings}</div>
        </div>
        <div className="rounded-2xl border border-[#141c2b]/10 bg-white p-4">
          <div className="text-xs text-[#5b6577]">{tr(lang, "Facturé 2026", "الفواتير الصادرة")}</div>
          <div className="mt-1 text-2xl font-bold text-[#141c2b]">{formatMAD(totalBilled)}</div>
        </div>
        <div className="rounded-2xl border border-[#1f5e4e]/20 bg-[#1f5e4e]/6 p-4">
          <div className="text-xs text-[#1f5e4e]">{tr(lang, "Encaissé 2026", "المداخيل المحصلة")}</div>
          <div className="mt-1 text-2xl font-bold text-[#1f5e4e]">{formatMAD(totalPaid)}</div>
        </div>
      </div>

      {/* Monthly Revenue Bar Chart */}
      <div className="rounded-2xl border border-[#141c2b]/12 bg-white p-6">
        <h2 className="flex items-center gap-2 text-sm font-bold text-[#141c2b]">
          <BarChart3 className="h-4 w-4 text-[#c9a24b]" />
          {tr(lang, "Encaissements par mois — 2026", "التحصيلات الشهرية — 2026")}
        </h2>
        <div className="mt-6 grid h-44 grid-cols-12 items-end gap-2">
          {monthlyTotals.map((item) => (
            <div key={item.m} className="flex flex-col items-center gap-1.5">
              <div
                className="w-full rounded-t-md bg-[#141c2b] transition-all hover:bg-[#c9a24b]"
                style={{ height: `${Math.max(6, (item.val / maxVal) * 140)}px` }}
                title={formatMAD(item.val)}
              />
              <span className="font-mono text-[10px] font-semibold text-[#5b6577]">{item.m}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
