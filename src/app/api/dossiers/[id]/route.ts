import { NextRequest, NextResponse } from "next/server";
import { readCabinetStore, writeCabinetStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const decodedId = decodeURIComponent(id);
  const body = (await request.json()) as {
    clientName?: string;
    hasUnreadUpdate?: boolean;
  };

  const store = await readCabinetStore();
  const idx = store.dossiers.findIndex((d) => d.id === decodedId);
  if (idx === -1) {
    return NextResponse.json({ error: "Dossier not found" }, { status: 404 });
  }

  if (typeof body.clientName === "string") {
    store.dossiers[idx].clientName = body.clientName.trim();
  }
  if (typeof body.hasUnreadUpdate === "boolean") {
    store.dossiers[idx].hasUnreadUpdate = body.hasUnreadUpdate;
  }

  writeCabinetStore(store);
  return NextResponse.json({ dossier: store.dossiers[idx], store });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const decodedId = decodeURIComponent(id);
  const store = await readCabinetStore();
  store.dossiers = store.dossiers.filter((d) => d.id !== decodedId);
  writeCabinetStore(store);
  return NextResponse.json({ store });
}
