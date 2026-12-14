"use client";

import React, { useState } from "react";
import {
  Calendar,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  Clock,
  Gavel,
  MessageSquareText,
  PenTool,
  Plus,
  Printer,
} from "lucide-react";
import { formatMAD } from "@/lib/moroccan-money";
import { ModuleProps, tr } from "./types";

/* ============================================================================
 * 1. AUDIENCES MODULE (Rôle des audiences + Calendrier + À venir)
 * ========================================================================== */
export function AudiencesModule({ lang, db, onAction, onNavigate, showToast }: ModuleProps) {
  const [tab, setTab] = useState<"role" | "agenda" | "avenir">("role");
  const [degreeFilter, setDegreeFilter] = useState<string>("all");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    dossierId: db.dossiers[0]?.id || "",
    date: new Date().toISOString().slice(0, 10),
    time: "09:30",
    decision: "",
  });

  const allUpcoming = db.dossiers
    .filter((d) => Boolean(d.nextHearingDate))
    .filter((d) => degreeFilter === "all" || d.degree === degreeFilter)
    .sort((a, b) => (a.nextHearingDate || "").localeCompare(b.nextHearingDate || ""));

  // Build simple current-month calendar days
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const calendarDays = Array.from({ length: daysInMonth }, (_, i) => {
    const dayStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
    const items = allUpcoming.filter((d) => d.nextHearingDate === dayStr);
    return { day: i + 1, date: dayStr, items };
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
            {tr(lang, "Audiences & Rôle du jour", "الجلسات وجدول المحاكم")}
          </h1>
          <p className="text-xs text-[#5b6577]">
            {tr(lang, "Alimenté automatiquement par vos dossiers synchronisés Mahakim.ma.", "مُحدّث تلقائياً من ملفاتكم المتصلة ببوابة محاكم.ما.")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#141c2b]/15 bg-white px-3 py-2 text-xs font-semibold text-[#141c2b] hover:bg-[#f5f7fa]"
          >
            <Printer className="h-3.5 w-3.5 text-[#9a7a2e]" />
            {tr(lang, "Imprimer le rôle", "طباعة الجدول")}
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#141c2b] px-3.5 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-4 w-4 text-[#d4ae5c]" />
            {tr(lang, "Ajouter une audience", "إضافة جلسة")}
          </button>
        </div>
      </div>

      {showAdd && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!form.dossierId || !form.date) return;
            await onAction("addHearing", {
              dossierId: form.dossierId,
              date: form.date,
              time: form.time,
              decision: form.decision || "Audience programmée",
              nextHearingDate: form.date,
            });
            setShowAdd(false);
            showToast(tr(lang, "Audience ajoutée au rôle.", "تمت إضافة الجلسة إلى الجدول."));
          }}
          className="grid grid-cols-1 gap-3 rounded-2xl border border-[#c9a24b]/40 bg-white p-4 sm:grid-cols-4"
        >
          <select
            value={form.dossierId}
            onChange={(e) => setForm({ ...form, dossierId: e.target.value })}
            className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
          >
            {db.dossiers.map((d) => (
              <option key={d.id} value={d.id}>
                {d.internalRef} — {d.fullNumber}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
          />
          <input
            type="time"
            value={form.time}
            onChange={(e) => setForm({ ...form, time: e.target.value })}
            className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
          />
          <input
            placeholder={tr(lang, "Objet / Étape prévue", "الإجراء المنتظر")}
            value={form.decision}
            onChange={(e) => setForm({ ...form, decision: e.target.value })}
            className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
          />
          <div className="flex justify-end gap-2 sm:col-span-4">
            <button type="button" onClick={() => setShowAdd(false)} className="rounded-lg border px-3 py-1.5 text-xs">
              {tr(lang, "Annuler", "إلغاء")}
            </button>
            <button type="submit" className="rounded-lg bg-[#141c2b] px-4 py-1.5 text-xs font-bold text-white">
              {tr(lang, "Enregistrer", "حفظ")}
            </button>
          </div>
        </form>
      )}

      {/* View Switcher + Degree Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-[#141c2b]/10 bg-white p-1 text-xs font-bold">
          {(
            [
              { k: "role", label: tr(lang, "Rôle des audiences", "جدول الجلسات") },
              { k: "agenda", label: tr(lang, "Agenda mensuel", "الأجندة الشهرية") },
              { k: "avenir", label: tr(lang, "À venir", "القادمة") },
            ] as const
          ).map((v) => (
            <button
              key={v.k}
              type="button"
              onClick={() => setTab(v.k)}
              className={`rounded-lg px-3.5 py-1.5 transition ${
                tab === v.k ? "bg-[#141c2b] text-white" : "text-[#5b6577]"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>

        <div className="flex gap-1.5 text-xs">
          {(
            [
              { k: "all", l: tr(lang, "Tous degrés", "جميع الدرجات") },
              { k: "1ere_instance", l: tr(lang, "1ère instance", "ابتدائي") },
              { k: "appel", l: tr(lang, "Appel", "استئناف") },
              { k: "cassation", l: tr(lang, "Cassation", "نقض") },
            ] as const
          ).map((deg) => (
            <button
              key={deg.k}
              type="button"
              onClick={() => setDegreeFilter(deg.k)}
              className={`rounded-full px-3 py-1 font-semibold ${
                degreeFilter === deg.k
                  ? "bg-[#c9a24b] text-[#141c2b]"
                  : "bg-white text-[#5b6577] ring-1 ring-[#141c2b]/10"
              }`}
            >
              {deg.l}
            </button>
          ))}
        </div>
      </div>

      {tab === "agenda" ? (
        <div className="rounded-2xl border border-[#141c2b]/12 bg-white p-5">
          <div className="mb-3 font-editorial text-lg font-semibold text-[#141c2b]">
            {now.toLocaleDateString(lang === "ar" ? "ar-MA" : "fr-MA", {
              month: "long",
              year: "numeric",
            })}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {calendarDays.map((c) => (
              <div
                key={c.date}
                className={`min-h-[82px] rounded-xl border p-2 text-xs ${
                  c.items.length > 0
                    ? "border-[#c9a24b] bg-[#c9a24b]/10"
                    : "border-[#141c2b]/8 bg-[#f8f9fb]"
                }`}
              >
                <div className="font-mono text-[11px] font-bold text-[#5b6577]">{c.day}</div>
                <div className="mt-1 space-y-1">
                  {c.items.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => onNavigate("dossiers", d.id)}
                      className="block w-full truncate rounded bg-[#141c2b] px-1.5 py-0.5 text-start font-mono text-[10px] font-bold text-[#d4ae5c]"
                    >
                      {d.internalRef} {d.fullNumber}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#141c2b]/12 bg-white shadow-2xs">
          <div className="gold-ruler-bar h-2 w-full">
            <div className="gold-ruler-ticks h-full w-full" />
          </div>
          <div className="divide-y divide-[#141c2b]/8">
            {allUpcoming.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#5b6577]">
                {tr(lang, "Aucune audience programmée.", "لا توجد جلسات مبرمجة.")}
              </div>
            ) : (
              allUpcoming.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onNavigate("dossiers", d.id)}
                  className="flex w-full flex-col justify-between gap-2 p-4 text-start transition hover:bg-[#f8f9fb] sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#141c2b] px-2 py-0.5 font-mono text-xs font-bold text-[#d4ae5c]">
                        {d.internalRef}
                      </span>
                      <span dir="ltr" className="font-mono text-xs font-bold text-[#141c2b]">
                        {d.fullNumber}
                      </span>
                      <span className="text-xs font-bold text-[#141c2b]">
                        {lang === "ar" ? d.courtNameAr : d.courtNameFr}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-[#5b6577]">
                      {d.clientName} c/ {d.opposingParty} — {lang === "ar" ? d.statusAr : d.statusFr}
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#141c2b] px-3 py-1.5 font-mono text-xs font-bold text-white">
                    <Gavel className="h-3.5 w-3.5 text-[#d4ae5c]" />
                    {d.nextHearingDate}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 2. AGENDA DE RÉDACTION (Massattir Pleading Countdown Queue)
 * ========================================================================== */
export function RedactionModule({ lang, db, onAction, onNavigate, showToast }: ModuleProps) {
  const [tab, setTab] = useState<"a_rediger" | "redige">("a_rediger");
  const items = db.dossiers.filter((d) =>
    tab === "a_rediger" ? d.redactionStatus === "a_rediger" : d.redactionStatus === "redige"
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
          {tr(lang, "Agenda de rédaction", "أجندة الكتابة والمذكرات")}
        </h1>
        <p className="text-xs text-[#5b6577]">
          {tr(
            lang,
            "Suivi des mémoires, répliques et conclusions à rédiger avant la prochaine audience Mahakim.ma.",
            "تتبع المذكرات الجوابية والتعقيبية المطلوب إعدادها قبل الجلسة القادمة."
          )}
        </p>
      </div>

      <div className="inline-flex rounded-xl border border-[#141c2b]/10 bg-white p-1 text-xs font-bold">
        <button
          type="button"
          onClick={() => setTab("a_rediger")}
          className={`rounded-lg px-4 py-2 ${tab === "a_rediger" ? "bg-[#141c2b] text-white" : "text-[#5b6577]"}`}
        >
          {tr(lang, "À rédiger", "للكتابة")} (
          {db.dossiers.filter((d) => d.redactionStatus === "a_rediger").length})
        </button>
        <button
          type="button"
          onClick={() => setTab("redige")}
          className={`rounded-lg px-4 py-2 ${tab === "redige" ? "bg-[#1f5e4e] text-white" : "text-[#5b6577]"}`}
        >
          {tr(lang, "Rédigé", "تم التحرير")} (
          {db.dossiers.filter((d) => d.redactionStatus === "redige").length})
        </button>
      </div>

      <div className="space-y-3">
        {items.length === 0 ? (
          <div className="rounded-2xl border border-[#141c2b]/10 bg-white p-8 text-center text-xs text-[#5b6577]">
            {tr(lang, "Aucun acte en attente dans cette catégorie.", "لا توجد مذكرات في هذه القائمة.")}
          </div>
        ) : (
          items.map((d) => (
            <div
              key={d.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-[#141c2b]/12 bg-white p-5 shadow-2xs sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-[#141c2b] px-2 py-0.5 font-mono text-xs font-bold text-[#d4ae5c]">
                    {d.internalRef}
                  </span>
                  <span dir="ltr" className="font-mono text-xs font-bold text-[#141c2b]">
                    {d.fullNumber}
                  </span>
                  {d.nextHearingDate && (
                    <span className="rounded-full bg-[#9f2a2a]/12 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#9f2a2a]">
                      {tr(lang, "Audience :", "الجلسة:")} {d.nextHearingDate}
                    </span>
                  )}
                </div>
                <div className="text-sm font-bold text-[#141c2b]">
                  {d.redactionNote || d.title}
                </div>
                <div className="text-xs text-[#5b6577]">
                  {lang === "ar" ? d.courtNameAr : d.courtNameFr} · {d.clientName}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate("dossiers", d.id)}
                  className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs font-semibold text-[#141c2b]"
                >
                  {tr(lang, "Ouvrir", "فتح")}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onAction("updateDossier", {
                      id: d.id,
                      redactionStatus: tab === "a_rediger" ? "redige" : "a_rediger",
                    });
                    showToast(tr(lang, "Statut de rédaction mis à jour.", "تم تحديث حالة التحرير."));
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1f5e4e] px-3.5 py-2 text-xs font-bold text-white"
                >
                  <PenTool className="h-3.5 w-3.5" />
                  {tab === "a_rediger"
                    ? tr(lang, "Marquer rédigé", "تم التحرير ✓")
                    : tr(lang, "Remettre à rédiger", "إعادة للكتابة")}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. PROCÉDURES & DÉLAIS MODULE
 * ========================================================================== */
export function ProceduresModule({ lang, db, onAction, showToast }: ModuleProps) {
  const [filter, setFilter] = useState<"all" | "open" | "done" | "legal">("all");
  const [form, setForm] = useState({
    title: "",
    dueDate: new Date().toISOString().slice(0, 10),
    isLegalDeadline: false,
  });

  const filtered = db.tasks.filter((t) => {
    if (filter === "open") return t.status !== "terminee";
    if (filter === "done") return t.status === "terminee";
    if (filter === "legal") return t.isLegalDeadline;
    return true;
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
          {tr(lang, "Procédures & Délais légaux", "الإجراءات والآجال القانونية")}
        </h1>
      </div>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!form.title.trim()) return;
          await onAction("createTask", form);
          setForm({ title: "", dueDate: new Date().toISOString().slice(0, 10), isLegalDeadline: false });
          showToast(tr(lang, "Procédure ajoutée.", "تمت إضافة الإجراء."));
        }}
        className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#141c2b]/12 bg-white p-4 shadow-2xs"
      >
        <input
          required
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder={tr(lang, "Nouvelle procédure, dépôt, notification ou délai…", "إجراء جديد، إيداع مذكرة، تبليغ أو أجل قانوني...")}
          className="min-w-[240px] flex-1 rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
        />
        <input
          type="date"
          value={form.dueDate}
          onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
          className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs font-mono"
        />
        <label className="flex items-center gap-1.5 text-xs font-semibold text-[#9f2a2a]">
          <input
            type="checkbox"
            checked={form.isLegalDeadline}
            onChange={(e) => setForm({ ...form, isLegalDeadline: e.target.checked })}
            className="h-4 w-4 accent-[#9f2a2a]"
          />
          {tr(lang, "Délai légal", "أجل قانوني")}
        </label>
        <button type="submit" className="rounded-lg bg-[#141c2b] px-4 py-2 text-xs font-bold text-white">
          <Plus className="inline h-3.5 w-3.5 text-[#d4ae5c]" /> {tr(lang, "Ajouter", "إضافة")}
        </button>
      </form>

      <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
        {(
          [
            { k: "all", l: `${tr(lang, "Tous", "الكل")} (${db.tasks.length})` },
            { k: "open", l: tr(lang, "En cours", "قيد الإنجاز") },
            { k: "legal", l: tr(lang, "Délais légaux", "الآجال القانونية") },
            { k: "done", l: tr(lang, "Terminées", "منجزة") },
          ] as const
        ).map((p) => (
          <button
            key={p.k}
            type="button"
            onClick={() => setFilter(p.k)}
            className={`rounded-full px-3 py-1 ${
              filter === p.k ? "bg-[#141c2b] text-white" : "bg-white text-[#5b6577] ring-1 ring-[#141c2b]/10"
            }`}
          >
            {p.l}
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        {filtered.map((task) => (
          <div
            key={task.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-[#141c2b]/10 bg-white p-4 shadow-2xs"
          >
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={task.status === "terminee"}
                onChange={() => void onAction("toggleTaskStatus", { id: task.id })}
                className="h-4 w-4 accent-[#1f5e4e]"
              />
              <div>
                <div className={`text-sm font-semibold ${task.status === "terminee" ? "line-through text-[#8a93a3]" : "text-[#141c2b]"}`}>
                  {task.title}
                </div>
                <div className="mt-0.5 text-xs text-[#5b6577]">
                  {task.assignee} · <span className="font-mono">{task.dueDate}</span>
                </div>
              </div>
            </label>
            <div className="flex items-center gap-2">
              {task.isLegalDeadline && (
                <span className="rounded-full bg-[#9f2a2a] px-2.5 py-0.5 text-[10px] font-bold text-white">
                  {tr(lang, "Délai légal", "أجل قانوني")}
                </span>
              )}
              {task.status === "terminee" && <CheckCircle2 className="h-4 w-4 text-[#1f5e4e]" />}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. RENDEZ-VOUS MODULE
 * ========================================================================== */
export function RendezVousModule({ lang, db, onAction, showToast }: ModuleProps) {
  const [form, setForm] = useState({
    title: "",
    clientName: "",
    date: new Date().toISOString().slice(0, 10),
    time: "10:00",
    location: `Cabinet — ${db.settings.city}`,
  });

  return (
    <div className="space-y-5">
      <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
        {tr(lang, "Rendez-vous", "المواعيد")}
      </h1>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!form.title.trim()) return;
          await onAction("createAppointment", form);
          setForm({ ...form, title: "", clientName: "" });
          showToast(tr(lang, "Rendez-vous enregistré.", "تم تسجيل الموعد."));
        }}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-[#141c2b]/12 bg-white p-4 sm:grid-cols-5"
      >
        <input
          required
          placeholder={tr(lang, "Objet du rendez-vous *", "موضوع الموعد *")}
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs sm:col-span-2"
        />
        <input
          placeholder={tr(lang, "Client", "الموكل")}
          value={form.clientName}
          onChange={(e) => setForm({ ...form, clientName: e.target.value })}
          className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
        />
        <input
          type="date"
          value={form.date}
          onChange={(e) => setForm({ ...form, date: e.target.value })}
          className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
        />
        <button type="submit" className="rounded-lg bg-[#141c2b] px-4 py-2 text-xs font-bold text-white">
          <Calendar className="me-1 inline h-3.5 w-3.5 text-[#d4ae5c]" />
          {tr(lang, "Planifier", "حجز")}
        </button>
      </form>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {db.appointments.map((apt) => (
          <div key={apt.id} className="rounded-2xl border border-[#141c2b]/10 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#c9a24b]/15 px-2.5 py-0.5 font-mono text-xs font-bold text-[#8a6a1f]">
                <CalendarDays className="h-3.5 w-3.5" />
                {apt.date} · {apt.time}
              </span>
              <span className="text-[11px] text-[#5b6577]">{apt.location}</span>
            </div>
            <div className="mt-2 text-sm font-bold text-[#141c2b]">{apt.title}</div>
            <div className="mt-1 text-xs text-[#5b6577]">{apt.clientName}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. CONSULTATIONS MODULE
 * ========================================================================== */
export function ConsultationsModule({ lang, db, onAction, showToast }: ModuleProps) {
  const [form, setForm] = useState({ clientName: "", subject: "", fee: "1500" });

  return (
    <div className="space-y-5">
      <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
        {tr(lang, "Consultations juridiques", "الاستشارات القانونية")}
      </h1>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!form.clientName || !form.subject) return;
          await onAction("createConsultation", {
            clientName: form.clientName,
            subject: form.subject,
            fee: Number(form.fee || 0),
          });
          setForm({ clientName: "", subject: "", fee: "1500" });
          showToast(tr(lang, "Consultation enregistrée.", "تمت إضافة الاستشارة."));
        }}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-[#141c2b]/12 bg-white p-4 sm:grid-cols-4"
      >
        <input
          required
          placeholder={tr(lang, "Nom du client *", "اسم المستشير *")}
          value={form.clientName}
          onChange={(e) => setForm({ ...form, clientName: e.target.value })}
          className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs"
        />
        <input
          required
          placeholder={tr(lang, "Objet de la consultation *", "موضوع الاستشارة *")}
          value={form.subject}
          onChange={(e) => setForm({ ...form, subject: e.target.value })}
          className="rounded-lg border border-[#141c2b]/15 px-3 py-2 text-xs sm:col-span-2"
        />
        <div className="flex gap-2">
          <input
            type="number"
            placeholder="DH"
            value={form.fee}
            onChange={(e) => setForm({ ...form, fee: e.target.value })}
            className="w-24 rounded-lg border border-[#141c2b]/15 px-2 py-2 text-xs"
          />
          <button type="submit" className="flex-1 rounded-lg bg-[#141c2b] px-3 py-2 text-xs font-bold text-white">
            <MessageSquareText className="me-1 inline h-3.5 w-3.5 text-[#d4ae5c]" />
            {tr(lang, "Créer", "إضافة")}
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {db.consultations.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#141c2b]/10 bg-white p-4 shadow-2xs">
            <div>
              <div className="text-sm font-bold text-[#141c2b]">{c.subject}</div>
              <div className="mt-0.5 text-xs text-[#5b6577]">
                {c.clientName} · <span className="font-mono">{c.date}</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-bold text-[#1f5e4e]">{formatMAD(c.fee)}</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#c9a24b]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#8a6a1f]">
                <Clock className="h-3 w-3" />
                {c.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
