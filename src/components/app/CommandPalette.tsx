"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckSquare,
  FileText,
  FolderKanban,
  Gavel,
  LayoutDashboard,
  Plus,
  Receipt,
  Scale,
  Search,
  Settings,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { Lang } from "@/lib/i18n";
import { NavKey, tr } from "./types";

interface CommandPaletteProps {
  open: boolean;
  lang: Lang;
  onClose: () => void;
  onNavigate: (nav: NavKey) => void;
}

export function CommandPalette({
  open,
  lang,
  onClose,
  onNavigate,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (open) {
      window.addEventListener("keydown", onKey);
    }
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const actions: Array<{ label: string; nav: NavKey; icon: React.ComponentType<{ className?: string }>; group: "create" | "nav" }> = [
    { label: tr(lang, "Rechercher sur Mahakim.ma (Live)", "بحث مباشر في محاكم.ما"), nav: "mahakim", icon: Scale, group: "create" },
    { label: tr(lang, "Nouveau dossier", "ملف جديد"), nav: "dossiers", icon: Plus, group: "create" },
    { label: tr(lang, "Nouveau client", "موكل جديد"), nav: "clients", icon: Plus, group: "create" },
    { label: tr(lang, "Ajouter une audience", "إضافة جلسة"), nav: "audiences", icon: Gavel, group: "create" },
    { label: tr(lang, "Nouvelle note d'honoraires", "مذكرة أتعاب جديدة"), nav: "facturation", icon: Receipt, group: "create" },
    { label: tr(lang, "Nouvelle procédure / délai", "إجراء / أجل قانوني جديد"), nav: "procedures", icon: CheckSquare, group: "create" },
    { label: tr(lang, "Nouveau rendez-vous", "موعد جديد"), nav: "rendezvous", icon: Calendar, group: "create" },
    { label: tr(lang, "→ Tableau de bord", "← لوحة القيادة"), nav: "dashboard", icon: LayoutDashboard, group: "nav" },
    { label: tr(lang, "→ Dossiers", "← الملفات"), nav: "dossiers", icon: FolderKanban, group: "nav" },
    { label: tr(lang, "→ Clients", "← الموكلون"), nav: "clients", icon: Users, group: "nav" },
    { label: tr(lang, "→ Facturation", "← الفوترة"), nav: "facturation", icon: Receipt, group: "nav" },
    { label: tr(lang, "→ Modèles d'actes", "← نماذج المحررات"), nav: "modeles", icon: FileText, group: "nav" },
    { label: tr(lang, "→ Bibliothèque juridique", "← المكتبة القانونية"), nav: "bibliotheque", icon: BookOpen, group: "nav" },
    { label: tr(lang, "→ Assistant IA", "← المساعد الذكي"), nav: "assistant", icon: Sparkles, group: "nav" },
    { label: tr(lang, "→ Paramètres", "← الإعدادات"), nav: "parametres", icon: Settings, group: "nav" },
  ];

  const q = query.trim().toLowerCase();
  const filtered = q
    ? actions.filter((a) => a.label.toLowerCase().includes(q))
    : actions;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#0f172a]/55 px-4 pt-20 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#141c2b]/15 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#141c2b]/10 px-4 py-3.5">
          <Search className="h-4 w-4 text-[#9a7a2e]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr(
              lang,
              "Actions rapides ou aller vers une page…",
              "إجراءات سريعة أو الانتقال إلى صفحة..."
            )}
            className="w-full bg-transparent text-sm text-[#141c2b] placeholder:text-[#8a93a3] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[#5b6577] hover:bg-[#eef1f5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2">
          {filtered.map((item, idx) => {
            const Icon = item.icon;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  onNavigate(item.nav);
                  onClose();
                  setQuery("");
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-start text-sm font-medium text-[#141c2b] transition hover:bg-[#f5f7fa]"
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                      item.group === "create"
                        ? "bg-[#c9a24b]/18 text-[#9a7a2e]"
                        : "bg-[#141c2b]/8 text-[#141c2b]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  {item.label}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[#8a93a3]" />
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-[#141c2b]/8 bg-[#f5f7fa] px-4 py-2 text-[11px] text-[#5b6577]">
          <span>{tr(lang, "Raccourci : Ctrl+K / ⌘K", "اختصار: Ctrl+K / ⌘K")}</span>
          <span>ESC</span>
        </div>
      </div>
    </div>
  );
}
