import React from "react";
import Link from "next/link";
import { Building2, CalendarClock, CheckCircle2, Gavel, Receipt, Scale } from "lucide-react";
import { findCabinetByPortalTokenAsync } from "@/lib/cabinet-db";
import { formatMAD } from "@/lib/moroccan-money";

export const dynamic = "force-dynamic";

export default async function ClientPortalPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const db = await findCabinetByPortalTokenAsync(token);

  if (!db) {
    return (
      <div className="min-h-screen ruled-paper flex items-center justify-center p-6">
        <div className="legal-card max-w-md w-full p-8 text-center">
          <Scale className="mx-auto h-10 w-10 text-[#b48a3a]" />
          <h1 className="font-editorial mt-3 text-2xl font-bold text-[#0e1a2d]">
            AvocatPro — Portail Client
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Ce lien de suivi client est invalide ou a expiré. Veuillez contacter votre cabinet d&apos;avocats.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#0e1a2d] px-4 py-2 text-xs font-semibold text-white"
          >
            Accéder à AvocatPro →
          </Link>
        </div>
      </div>
    );
  }

  const client = db.clients.find((c) => c.portalToken === token);
  const directDossier = db.dossiers.find((d) => d.portalToken === token);

  const dossiers = directDossier
    ? [directDossier]
    : client
    ? db.dossiers.filter(
        (d) =>
          d.clientId === client.id ||
          d.clientName?.toLowerCase() === client.fullName.toLowerCase()
      )
    : [];

  const invoices = client
    ? db.invoices.filter((i) => i.clientId === client.id || i.clientName === client.fullName)
    : directDossier
    ? db.invoices.filter((i) => i.dossierId === directDossier.id || i.dossierRef === directDossier.internalRef)
    : [];

  const displayName = client?.fullName || directDossier?.clientName || "Portail Client";

  return (
    <div className="min-h-screen ruled-paper pb-16">
      <div className="ruled-paper-dark px-4 py-8 text-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#d4ae5c]">
              <Scale className="h-3.5 w-3.5" />
              Portail Client Sécurisé · {db.settings.cabinetName}
            </div>
            <h1 className="font-editorial mt-2 text-2xl font-semibold sm:text-3xl">
              {displayName}
            </h1>
            <p className="mt-1 text-xs text-white/75">
              {db.settings.lawyerName} — {db.settings.barreau} · {db.settings.lawyerPhone}
            </p>
          </div>
          <Link
            href="/"
            className="rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
          >
            Espace Avocat →
          </Link>
        </div>
      </div>

      <main className="mx-auto max-w-4xl space-y-6 px-4 pt-6">
        {dossiers.length === 0 ? (
          <div className="rounded-2xl border border-[#141c2b]/12 bg-white p-8 text-center text-sm text-[#5b6577]">
            Lien de portail invalide ou aucun dossier partagé.
          </div>
        ) : (
          <>
            {dossiers.map((d) => (
              <section
                key={d.id}
                className="overflow-hidden rounded-2xl border border-[#141c2b]/12 bg-white shadow-sm"
              >
                <div className="gold-ruler-bar h-2 w-full">
                  <div className="gold-ruler-ticks h-full w-full" />
                </div>
                <div className="p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span dir="ltr" className="rounded bg-[#141c2b] px-2.5 py-0.5 font-mono text-xs font-bold text-[#d4ae5c]">
                        {d.fullNumber}
                      </span>
                      <h2 className="font-editorial mt-2 text-xl font-semibold text-[#141c2b]">
                        {d.title}
                      </h2>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-[#5b6577]">
                        <Building2 className="h-3.5 w-3.5 text-[#c9a24b]" />
                        {d.courtNameFr} / {d.courtNameAr}
                      </p>
                    </div>
                    {d.nextHearingDate && (
                      <div className="rounded-xl bg-[#1f5e4e]/10 px-4 py-2.5 text-end">
                        <div className="text-[11px] font-semibold text-[#1f5e4e]">
                          Prochaine audience (Mahakim.ma)
                        </div>
                        <div className="mt-0.5 flex items-center justify-end gap-1.5 font-mono text-base font-bold text-[#141c2b]">
                          <CalendarClock className="h-4 w-4 text-[#1f5e4e]" />
                          {d.nextHearingDate}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-5 border-t border-[#141c2b]/10 pt-4">
                    <h3 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase text-[#5b6577]">
                      <Gavel className="h-3.5 w-3.5 text-[#c9a24b]" />
                      Dernières étapes & décisions judiciaires
                    </h3>
                    <div className="space-y-2">
                      {d.hearings.slice(0, 6).map((h) => (
                        <div
                          key={h.id}
                          className="flex flex-col justify-between gap-2 rounded-xl bg-[#f8f9fb] px-4 py-3 text-xs sm:flex-row sm:items-center"
                        >
                          <div className="font-medium text-[#141c2b]">
                            <span className="me-2 font-mono font-bold text-[#9a7a2e]">{h.date}</span>
                            {h.decisionAr}
                          </div>
                          {h.nextHearingDate && (
                            <span className="shrink-0 font-mono font-bold text-[#1f5e4e]">
                              → {h.nextHearingDate}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            ))}

            {invoices.length > 0 && (
              <section className="rounded-2xl border border-[#141c2b]/12 bg-white p-6 shadow-sm">
                <h3 className="flex items-center gap-2 text-sm font-bold text-[#141c2b]">
                  <Receipt className="h-4 w-4 text-[#c9a24b]" />
                  Notes d&apos;honoraires & règlements
                </h3>
                <div className="mt-3 space-y-2">
                  {invoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="flex items-center justify-between rounded-xl bg-[#f8f9fb] px-4 py-3 text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold text-[#141c2b]">{inv.number}</span>
                        <span className="ms-2 text-[#5b6577]">{inv.issueDate}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-bold text-[#141c2b]">
                          {formatMAD(inv.amountTtc)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            inv.status === "payee"
                              ? "bg-[#1f5e4e]/15 text-[#1f5e4e]"
                              : "bg-[#c9a24b]/20 text-[#8a6a1f]"
                          }`}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          {inv.status === "payee" ? "Payée" : "À régler"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
