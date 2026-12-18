"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Copy,
  ExternalLink,
  FolderKanban,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Trash2,
  User,
  Users,
} from "lucide-react";
import { CabinetClient } from "@/lib/cabinet-db";
import { ModuleProps, tr } from "./types";

export function ClientsModule({
  lang,
  db,
  onAction,
  onNavigate,
  showToast,
}: ModuleProps) {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const [form, setForm] = useState({
    fullName: "",
    type: "personne_physique",
    cinOrRc: "",
    phone: "",
    email: "",
    address: "",
    profession: "",
    hasFeeAgreement: false,
  });

  const filtered = db.clients.filter((c) =>
    `${c.fullName} ${c.cinOrRc} ${c.phone} ${c.email}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const selectedClient: CabinetClient | null =
    db.clients.find((c) => c.id === selectedId) || null;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.fullName.trim()) return;
    const ok = await onAction("createClient", form);
    if (ok) {
      setShowCreate(false);
      setForm({
        fullName: "",
        type: "personne_physique",
        cinOrRc: "",
        phone: "",
        email: "",
        address: "",
        profession: "",
        hasFeeAgreement: false,
      });
      showToast(tr(lang, "Nouveau client ajouté au cabinet.", "تمت إضافة الموكل بنجاح."));
    }
  }

  function buildWhatsAppUrl(client: CabinetClient) {
    const num = client.whatsapp || client.phone.replace(/\D/g, "");
    const origin = typeof window !== "undefined" ? window.location.origin : "https://avocat.2lamarketing.com";
    const portalUrl = `${origin}/portal/${client.portalToken}`;
    const msg =
      lang === "ar"
        ? `السلام عليكم ${client.fullName}، يمكنكم تتبع مآل ملفاتكم وجلساتكم عبر بوابة الموكل الخاصة بـ ${db.settings.cabinetName}: ${portalUrl}`
        : `Bonjour ${client.fullName}, suivez l'avancement de vos dossiers et audiences sur le portail client de ${db.settings.cabinetName} : ${portalUrl}`;
    return `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
  }

  if (selectedClient) {
    const clientDossiers = db.dossiers.filter(
      (d) =>
        d.clientId === selectedClient.id ||
        d.clientName?.toLowerCase() === selectedClient.fullName.toLowerCase()
    );
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const portalLink = `${origin}/portal/${selectedClient.portalToken}`;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5b6577] hover:text-[#141c2b]"
          >
            <ArrowLeft className="h-4 w-4" />
            {tr(lang, "Retour aux clients", "العودة إلى لائحة الموكلين")}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={buildWhatsAppUrl(selectedClient)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1f5e4e] px-3.5 py-2 text-xs font-semibold text-white transition hover:opacity-90"
            >
              <MessageCircle className="h-4 w-4" />
              {tr(lang, "Partager accès WhatsApp", "إرسال عبر واتساب")}
            </a>
            <button
              type="button"
              onClick={() => onNavigate("dossiers")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#141c2b] px-3.5 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5 text-[#d4ae5c]" />
              {tr(lang, "Nouveau dossier", "ملف جديد")}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="rounded-2xl border border-[#141c2b]/12 bg-white p-6 shadow-2xs">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#141c2b]/8 px-2.5 py-0.5 text-[11px] font-semibold text-[#141c2b]">
                    {selectedClient.type === "personne_morale" ? (
                      <Building2 className="h-3 w-3 text-[#c9a24b]" />
                    ) : (
                      <User className="h-3 w-3 text-[#c9a24b]" />
                    )}
                    {selectedClient.type === "personne_morale"
                      ? tr(lang, "Personne morale", "شخص معنوي / شركة")
                      : tr(lang, "Personne physique", "شخص ذاتي")}
                  </span>
                  <h2 className="font-editorial mt-2 text-2xl font-semibold text-[#141c2b]">
                    {selectedClient.fullName}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await onAction("deleteClient", { id: selectedClient.id });
                    setSelectedId(null);
                  }}
                  className="rounded-lg border border-[#9f2a2a]/20 p-2 text-[#9f2a2a] hover:bg-[#9f2a2a]/10"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 border-t border-[#141c2b]/8 pt-4 text-xs sm:grid-cols-2">
                <div>
                  <span className="text-[#5b6577]">{tr(lang, "CIN / RC", "ر.ب.و / السجل التجاري")}</span>
                  <div className="mt-0.5 font-mono font-bold text-[#141c2b]">
                    {selectedClient.cinOrRc || "—"}
                  </div>
                </div>
                <div>
                  <span className="text-[#5b6577]">{tr(lang, "Profession / Activité", "المهنة / النشاط")}</span>
                  <div className="mt-0.5 font-semibold text-[#141c2b]">
                    {selectedClient.profession || "—"}
                  </div>
                </div>
                <div className="flex items-center gap-2 text-[#141c2b]">
                  <Phone className="h-3.5 w-3.5 text-[#c9a24b]" />
                  <span>{selectedClient.phone || "—"}</span>
                </div>
                <div className="flex items-center gap-2 text-[#141c2b]">
                  <Mail className="h-3.5 w-3.5 text-[#c9a24b]" />
                  <span>{selectedClient.email || "—"}</span>
                </div>
                <div className="flex items-center gap-2 text-[#141c2b] sm:col-span-2">
                  <MapPin className="h-3.5 w-3.5 text-[#c9a24b]" />
                  <span>{selectedClient.address || "—"}</span>
                </div>
              </div>
            </div>

            {/* Client Dossiers */}
            <div className="rounded-2xl border border-[#141c2b]/12 bg-white p-6 shadow-2xs">
              <h3 className="flex items-center gap-2 text-sm font-bold text-[#141c2b]">
                <FolderKanban className="h-4 w-4 text-[#c9a24b]" />
                {tr(lang, `Dossiers rattachés (${clientDossiers.length})`, `الملفات المرتبطة (${clientDossiers.length})`)}
              </h3>
              <div className="mt-3 space-y-2.5">
                {clientDossiers.length === 0 ? (
                  <p className="text-xs text-[#5b6577]">
                    {tr(lang, "Aucun dossier associé.", "لا توجد ملفات مرتبطة بهذا الموكل.")}
                  </p>
                ) : (
                  clientDossiers.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => onNavigate("dossiers", d.id)}
                      className="flex w-full items-center justify-between rounded-xl border border-[#141c2b]/10 bg-[#f8f9fb] p-3 text-start hover:border-[#c9a24b]"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#9a7a2e]">{d.internalRef}</span>
                          <span dir="ltr" className="font-mono text-xs font-bold text-[#141c2b]">
                            {d.fullNumber}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs text-[#5b6577]">
                          {lang === "ar" ? d.courtNameAr : d.courtNameFr} — {d.title}
                        </div>
                      </div>
                      <span className="rounded-full bg-[#141c2b]/8 px-2.5 py-0.5 text-[11px] font-semibold text-[#141c2b]">
                        {d.nextHearingDate || d.stage}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Right 5 cols: Espace Portail Client (live shareable link!) */}
          <div className="space-y-5 lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-[#141c2b]/12 bg-white shadow-2xs">
              <div className="ruled-paper-dark p-5 text-white">
                <h3 className="font-editorial text-lg font-semibold">
                  {tr(lang, "Portail Client — Espace en ligne", "بوابة الموكل — الفضاء الإلكتروني")}
                </h3>
                <p className="mt-1 text-xs text-white/75">
                  {tr(
                    lang,
                    "Lien sécurisé sans mot de passe permettant au client de suivre ses audiences Mahakim.ma et factures.",
                    "رابط آمن يمكّن الموكل من تتبع مآل ملفاته وجلساته وفواتيره مباشرة."
                  )}
                </p>
              </div>
              <div className="space-y-3 p-5">
                <div className="flex items-center gap-2 rounded-lg border border-[#141c2b]/12 bg-[#f5f7fa] p-2.5 font-mono text-xs text-[#141c2b]" dir="ltr">
                  <span className="truncate">/portal/{selectedClient.portalToken}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(portalLink);
                      showToast(tr(lang, "Lien du portail client copié !", "تم نسخ رابط بوابة الموكل!"));
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#141c2b]/15 bg-white px-3 py-2 text-xs font-semibold text-[#141c2b] hover:bg-[#f5f7fa]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {tr(lang, "Copier le lien", "نسخ الرابط")}
                  </button>
                  <a
                    href={`/portal/${selectedClient.portalToken}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#c9a24b] px-3 py-2 text-xs font-bold text-[#141c2b] hover:bg-[#d4ae5c]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    {tr(lang, "Ouvrir le portail", "فتح البوابة")}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
            {tr(lang, "Clients", "الموكلون")}{" "}
            <span className="font-mono text-base text-[#9a7a2e]">({db.clients.length})</span>
          </h1>
          <p className="text-xs text-[#5b6577]">
            {tr(
              lang,
              "Répertoire clients, conventions Art. 54 et portails d'accès sécurisés.",
              "دليل الموكلين، اتفاقيات الأتعاب وبوابة تتبع الملفات للموكل."
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#141c2b] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#1f2a3d]"
        >
          <Plus className="h-4 w-4 text-[#d4ae5c]" />
          {tr(lang, "Nouveau client", "موكل جديد")}
        </button>
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="grid grid-cols-1 gap-3 rounded-2xl border border-[#c9a24b]/40 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-3"
        >
          <input
            required
            placeholder={tr(lang, "Nom complet / Raison sociale *", "الاسم الكامل / اسم الشركة *")}
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
          />
          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
          >
            <option value="personne_physique">{tr(lang, "Personne physique", "شخص ذاتي")}</option>
            <option value="personne_morale">{tr(lang, "Personne morale", "شخص معنوي / شركة")}</option>
          </select>
          <input
            placeholder={tr(lang, "CIN ou RC", "ر.ب.و أو السجل التجاري")}
            value={form.cinOrRc}
            onChange={(e) => setForm({ ...form, cinOrRc: e.target.value })}
            className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
          />
          <input
            placeholder={tr(lang, "Téléphone / WhatsApp", "الهاتف / واتساب")}
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
          />
          <input
            placeholder="E-mail"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
          />
          <input
            placeholder={tr(lang, "Adresse", "العنوان")}
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
          />
          <div className="flex items-center justify-between gap-2 sm:col-span-2 lg:col-span-3">
            <label className="flex items-center gap-2 text-xs font-medium text-[#3a4456]">
              <input
                type="checkbox"
                checked={form.hasFeeAgreement}
                onChange={(e) => setForm({ ...form, hasFeeAgreement: e.target.checked })}
                className="h-4 w-4 accent-[#141c2b]"
              />
              {tr(lang, "Convention d'honoraires (Art. 54) signée", "اتفاقية الأتعاب (المادة 54) موقعة")}
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg border border-[#141c2b]/15 px-3 py-1.5 text-xs font-semibold text-[#5b6577]"
              >
                {tr(lang, "Annuler", "إلغاء")}
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#141c2b] px-4 py-1.5 text-xs font-semibold text-white"
              >
                {tr(lang, "Enregistrer", "حفظ")}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-[#8a93a3]" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={tr(lang, "Rechercher un client par nom, CIN, téléphone…", "ابحث عن موكل بالاسم أو رقم البطاقة...")}
          className="w-full rounded-xl border border-[#141c2b]/12 bg-white py-2 pe-3 ps-9 text-xs text-[#141c2b] focus:border-[#c9a24b] focus:outline-none"
        />
      </div>

      {/* Client Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((client) => {
          const count = db.dossiers.filter(
            (d) => d.clientId === client.id || d.clientName === client.fullName
          ).length;
          return (
            <button
              key={client.id}
              type="button"
              onClick={() => setSelectedId(client.id)}
              className="group rounded-2xl border border-[#141c2b]/10 bg-white p-5 text-start shadow-2xs transition hover:border-[#c9a24b]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#141c2b] text-sm font-bold text-[#d4ae5c]">
                  <Users className="h-5 w-5" />
                </div>
                <span className="rounded-full bg-[#eef1f5] px-2.5 py-0.5 text-[11px] font-bold text-[#141c2b]">
                  {count} {tr(lang, "dossier(s)", "ملف")}
                </span>
              </div>
              <div className="mt-3 text-sm font-bold text-[#141c2b] group-hover:text-[#9a7a2e]">
                {client.fullName}
              </div>
              <div className="mt-1 font-mono text-[11px] text-[#5b6577]">
                {client.cinOrRc || "—"} · {client.phone || "—"}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[#141c2b]/8 pt-2.5 text-[11px]">
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${
                    client.hasFeeAgreement ? "text-[#1f5e4e]" : "text-[#9a7a2e]"
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {client.hasFeeAgreement
                    ? tr(lang, "Convention Art. 54 OK", "اتفاقية م.54 موقعة")
                    : tr(lang, "Convention à signer", "اتفاقية في الانتظار")}
                </span>
                <span className="font-semibold text-[#141c2b]">
                  {tr(lang, "Ouvrir →", "فتح ←")}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
