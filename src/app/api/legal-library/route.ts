import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedUserAsync } from "@/lib/api-auth";
import {
  getLegalDocumentWithVersionsAsync,
  listLegalSyncLogsAsync,
  queryLegalDocumentsAsync,
  runOfficialMoroccanLegalSync,
} from "@/lib/legal-sync";
import { MOROCCAN_LEGAL_CATEGORIES } from "@/lib/moroccan-legal-library";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAuthenticatedUserAsync();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const docId = searchParams.get("id");
    if (docId) {
      const detail = await getLegalDocumentWithVersionsAsync(docId);
      if (!detail.doc) {
        return NextResponse.json(
          { error: "Texte juridique introuvable." },
          { status: 404 }
        );
      }
      return NextResponse.json(detail);
    }

    const category = searchParams.get("category") || undefined;
    const status = searchParams.get("status") || undefined;
    const q = searchParams.get("q") || undefined;
    const limit = Math.min(Number(searchParams.get("limit") || 80), 200);
    const offset = Math.max(Number(searchParams.get("offset") || 0), 0);

    const [queryRes, logs] = await Promise.all([
      queryLegalDocumentsAsync({ category, status, q, limit, offset }),
      listLegalSyncLogsAsync(5),
    ]);

    return NextResponse.json({
      items: queryRes.items,
      total: queryRes.total,
      categories: MOROCCAN_LEGAL_CATEGORIES,
      categoryCounts: queryRes.categories,
      lastSync: logs[0] || null,
      recentSyncLogs: logs,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erreur Bibliothèque juridique" },
      { status: 500 }
    );
  }
}

export async function POST() {
  try {
    const auth = await requireAuthenticatedUserAsync();
    if (!auth.ok) return auth.response;

    if (auth.user.role !== "super_admin" && !auth.access.isPartner) {
      return NextResponse.json(
        {
          error:
            "La synchronisation manuelle globale est réservée au Super Admin ou Partenaire.",
        },
        { status: 403 }
      );
    }

    const log = await runOfficialMoroccanLegalSync("manual", auth.user.email);
    return NextResponse.json({ ok: true, log });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erreur synchronisation" },
      { status: 500 }
    );
  }
}
