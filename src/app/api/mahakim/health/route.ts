import { NextResponse } from "next/server";
import { checkMahakimConnectivity } from "@/lib/mahakim-adapter";

export const dynamic = "force-dynamic";

export async function GET() {
  const status = await checkMahakimConnectivity();
  return NextResponse.json(status);
}
