"use client";

import React from "react";
import { Scale } from "lucide-react";
import { Lang } from "@/lib/i18n";

export function AvocatProLogo({
  lang = "fr",
  dark = false,
}: {
  lang?: Lang;
  dark?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`relative flex h-10 w-10 items-center justify-center rounded-xl border shadow-sm ${
          dark
            ? "border-[#d4ae5c]/40 bg-white/10 text-[#d4ae5c]"
            : "border-[#b48a3a]/30 bg-gradient-to-br from-[#0e1a2d] to-[#1a2c4a] text-[#d4ae5c]"
        }`}
      >
        <Scale className="h-5 w-5" />
        <span className="absolute -bottom-1 -right-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#1e6a46]" />
      </div>
      <div className="leading-tight">
        <div
          className={`font-editorial flex items-baseline gap-1.5 text-lg font-bold tracking-tight ${
            dark ? "text-white" : "text-[#0e1a2d]"
          }`}
        >
          <span>Avocat</span>
          <span className="text-[#b48a3a]">Pro</span>
          {lang === "ar" && (
            <span className="text-xs font-semibold text-[#d4ae5c]">· الذكاء القانوني</span>
          )}
        </div>
        <p
          className={`text-[10px] font-semibold uppercase tracking-[0.14em] ${
            dark ? "text-white/65" : "text-slate-500"
          }`}
        >
          {lang === "ar"
            ? "محاكم.ما · الذكاء القانوني المغربي"
            : "Moroccan Legal Intelligence SaaS"}
        </p>
      </div>
    </div>
  );
}
