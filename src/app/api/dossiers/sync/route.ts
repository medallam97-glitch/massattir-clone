import { NextRequest, NextResponse } from "next/server";
import { lookupMahakimDossier } from "@/lib/mahakim-adapter";
import { readCabinetStore, writeCabinetStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      dossierId?: string;
    };

    const store = await readCabinetStore();
    const now = new Date().toISOString();
    let updatedCount = 0;

    for (let i = 0; i < store.dossiers.length; i++) {
      const current = store.dossiers[i];
      if (body.dossierId && current.id !== body.dossierId) {
        continue;
      }

      const freshResult = await lookupMahakimDossier({
        year: current.year,
        caseCode: current.caseCode,
        caseNumber: current.caseNumber,
        courtId: current.courtId,
        courtNameAr: current.courtNameAr,
        courtNameFr: current.courtNameFr,
        courtLevel: current.courtLevel,
        appealCourtId: current.appealCourtId,
      });

      if (!freshResult.found || !freshResult.dossier) {
        continue;
      }

      const fresh = freshResult.dossier;
      const changed = fresh.syncHash !== current.syncHash;
      if (changed) {
        updatedCount++;
      }

      store.dossiers[i] = {
        ...fresh,
        clientName: current.clientName,
        importedAt: current.importedAt,
        lastSyncedAt: now,
        hasUnreadUpdate: changed ? true : current.hasUnreadUpdate,
        lastDiffSummaryAr: changed
          ? `تم رصد تحديث جديد في محاكم.ما: ${fresh.statusAr}`
          : current.lastDiffSummaryAr,
        lastDiffSummaryFr: changed
          ? `Nouvelle mise à jour Mahakim détectée : ${fresh.statusFr}`
          : current.lastDiffSummaryFr,
      };
    }

    if (!body.dossierId) {
      store.lastGlobalSyncAt = now;
    }

    writeCabinetStore(store);

    return NextResponse.json({
      updatedCount,
      syncedAt: now,
      store,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sync failed" },
      { status: 500 }
    );
  }
}
