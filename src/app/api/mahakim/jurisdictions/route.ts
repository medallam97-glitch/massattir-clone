import { NextRequest, NextResponse } from "next/server";
import {
  fetchAppealCourtsLive,
  fetchFirstInstanceCourtsLive,
} from "@/lib/mahakim-adapter";
import { getCaseCodeInfo } from "@/lib/moroccan-courts";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const caseCode = (searchParams.get("caseCode") || "").trim();
  const appealCourtIdRaw = (searchParams.get("appealCourtId") || "").trim();

  if (!caseCode) {
    return NextResponse.json({
      courts: [],
      caseInfo: null,
      level: appealCourtIdRaw ? "first_instance" : "appeal",
    });
  }

  const caseInfo = getCaseCodeInfo(caseCode);

  // Step 2: If appealCourtId is provided, fetch First Instance courts under that Court of Appeal LIVE from mahakim.ma
  if (appealCourtIdRaw) {
    const appealId = Number(appealCourtIdRaw);
    if (!Number.isFinite(appealId)) {
      return NextResponse.json(
        { error: "Invalid appealCourtId" },
        { status: 400 }
      );
    }
    const result = await fetchFirstInstanceCourtsLive(caseCode, appealId);
    return NextResponse.json({
      courts: result.courts,
      sourceMode: result.sourceMode,
      latencyMs: result.latencyMs,
      caseInfo,
      level: "first_instance",
    });
  }

  // Step 1: Fetch Courts of Appeal (محاكم الاستئناف) LIVE from mahakim.ma
  const result = await fetchAppealCourtsLive(caseCode);
  return NextResponse.json({
    courts: result.courts,
    sourceMode: result.sourceMode,
    latencyMs: result.latencyMs,
    caseInfo,
    level: "appeal",
  });
}
