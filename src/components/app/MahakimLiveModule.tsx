"use client";

import React, { useState } from "react";
import { DICTIONARIES } from "@/lib/i18n";
import { MahakimDossier } from "@/lib/mahakim-adapter";
import { MahakimLookupCard } from "@/components/MahakimLookupCard";
import { DossierDetailView } from "@/components/DossierDetailView";
import { ModuleProps, tr } from "./types";

export function MahakimLiveModule({
  lang,
  db,
  onAction,
  showToast,
}: ModuleProps) {
  const t = DICTIONARIES[lang];
  const [selected, setSelected] = useState<MahakimDossier | null>(
    db.dossiers[0] || null
  );

  const isTracked = Boolean(
    selected && db.dossiers.some((d) => d.id === selected.id)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-2xl font-semibold text-[#141c2b]">
          {tr(
            lang,
            "Recherche & Synchronisation Live — Mahakim.ma",
            "البحث والمزامنة المباشرة — بوابة محاكم.ما"
          )}
        </h1>
        <p className="mt-1 text-xs text-[#5b6577]">
          {tr(
            lang,
            "Choisissez d'abord la Cour d'Appel puis le Tribunal de 1ère Instance exactement comme sur mahakim.ma, puis importez directement le dossier dans votre cabinet.",
            "اختر محكمة الاستئناف أولاً ثم المحكمة الابتدائية تماماً مثل بوابة محاكم.ما، واستورد الملف مباشرة إلى مكتبك مع الجلسات والأطراف."
          )}
        </p>
      </div>

      <MahakimLookupCard
        lang={lang}
        t={t}
        onDossierFetched={(dossier) => {
          const existing = db.dossiers.find((d) => d.id === dossier.id);
          setSelected(existing ? { ...existing, ...dossier } : dossier);
        }}
      />

      <DossierDetailView
        lang={lang}
        t={t}
        dossier={selected}
        isTracked={isTracked}
        onImport={async (dossier, clientName) => {
          const ok = await onAction("importMahakimDossier", {
            dossier,
            clientName,
          });
          if (ok) {
            showToast(
              tr(
                lang,
                `Dossier ${dossier.fullNumber} importé dans votre cabinet AvocatPro !`,
                `تم استيراد الملف ${dossier.fullNumber} إلى مكتبك بنجاح!`
              )
            );
          }
        }}
        onForceSync={async (dossierId) => {
          const ok = await onAction("syncDossiers", { dossierId });
          if (ok) {
            showToast(
              tr(
                lang,
                "Dossier actualisé depuis Mahakim.ma.",
                "تم تحديث بيانات الملف من محاكم.ما."
              )
            );
          }
        }}
        onUpdateClient={async (dossierId, clientName) => {
          const ok = await onAction("updateDossier", { id: dossierId, clientName });
          if (ok) {
            showToast(
              tr(lang, "Client rattaché au dossier.", "تم ربط الموكل بالملف.")
            );
          }
        }}
      />
    </div>
  );
}
