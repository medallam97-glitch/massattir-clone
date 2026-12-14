import { NextRequest, NextResponse } from "next/server";
import { MahakimDossier, TrackedDossier } from "@/lib/mahakim-adapter";
import { readCabinetStore, writeCabinetStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const store = await readCabinetStore();
  return NextResponse.json(store);
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      dossier: MahakimDossier;
      clientName?: string;
    };

    if (!body?.dossier?.id) {
      return NextResponse.json({ error: "Invalid dossier payload" }, { status: 400 });
    }

    const store = await readCabinetStore();
    const now = new Date().toISOString();
    const existingIndex = store.dossiers.findIndex((d) => d.id === body.dossier.id);

    const tracked: TrackedDossier = {
      ...body.dossier,
      clientName:
        body.clientName ||
        (existingIndex >= 0 ? store.dossiers[existingIndex].clientName : undefined),
      importedAt: existingIndex >= 0 ? store.dossiers[existingIndex].importedAt : now,
      lastSyncedAt: now,
      hasUnreadUpdate: false,
    };

    if (existingIndex >= 0) {
      store.dossiers[existingIndex] = tracked;
    } else {
      store.dossiers.unshift(tracked);
    }

    writeCabinetStore(store);
    return NextResponse.json({ dossier: tracked, store });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save dossier" },
      { status: 500 }
    );
  }
}
