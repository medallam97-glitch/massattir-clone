import { NextRequest, NextResponse } from "next/server";
import { lookupMahakimDossier } from "@/lib/mahakim-adapter";
import { CourtLevel } from "@/lib/moroccan-courts";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      year?: string;
      caseCode?: string;
      caseNumber?: string;
      courtId?: string | number;
      courtNameAr?: string;
      courtNameFr?: string;
      courtLevel?: CourtLevel;
      appealCourtId?: string | number;
    };

    const year = String(body.year || "").trim();
    const caseCode = String(body.caseCode || "").trim();
    const caseNumber = String(body.caseNumber || "").trim();
    const courtId = String(body.courtId ?? "").trim();

    if (!year || !caseCode || !caseNumber || !courtId) {
      return NextResponse.json(
        { error: "Missing required fields: year, caseCode, caseNumber, courtId" },
        { status: 400 }
      );
    }

    const result = await lookupMahakimDossier({
      year,
      caseCode,
      caseNumber,
      courtId,
      courtNameAr: body.courtNameAr,
      courtNameFr: body.courtNameFr,
      courtLevel: body.courtLevel,
      appealCourtId: body.appealCourtId ? String(body.appealCourtId) : undefined,
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      {
        found: false,
        error: err instanceof Error ? err.message : "Lookup failed",
      },
      { status: 500 }
    );
  }
}
