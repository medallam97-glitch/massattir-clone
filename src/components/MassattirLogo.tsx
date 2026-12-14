"use client";

import React from "react";
import { Lang } from "@/lib/i18n";

export function MassattirLogo({ lang }: { lang: Lang }) {
  return (
    <div className="flex items-center gap-3 select-none">
      {/* Dark navy rounded-square badge with Arabic م above gold ruler */}
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-[#141c2b] shadow-sm ring-1 ring-[#c9a24b]/40">
        <span
          className="text-xl font-bold leading-none text-white"
          style={{ marginTop: "-3px" }}
        >
          م
        </span>
        <span className="absolute bottom-1.5 left-2 right-2 h-[3px] rounded-full bg-[#d4ae5c]" />
      </div>
      <div className="flex flex-col leading-tight">
        <span className="text-xl font-bold tracking-tight text-[#141c2b]">
          {lang === "ar" ? "مساطير" : "Massattir"}
        </span>
        <span className="text-[11px] font-medium tracking-wide text-[#9a7a2e]">
          {lang === "ar" ? "Massattir · محاكم.ما" : "مساطير · Mahakim.ma"}
        </span>
      </div>
    </div>
  );
}
