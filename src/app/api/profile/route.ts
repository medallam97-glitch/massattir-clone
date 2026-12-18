import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedUserAsync } from "@/lib/api-auth";
import {
  readCabinetForUserAsync,
  writeCabinetForUserAsync,
} from "@/lib/cabinet-db";
import {
  listUserAssetsAsync,
  normalizePhone,
  recordAuditLogAsync,
  sanitizeUser,
  saveUserAsync,
} from "@/lib/saas-db";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAuthenticatedUserAsync();
  if (!auth.ok) return auth.response;

  const assets = await listUserAssetsAsync(auth.user.id);
  return NextResponse.json({
    user: sanitizeUser(auth.user),
    access: auth.access,
    assets,
  });
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireAuthenticatedUserAsync();
    if (!auth.ok) return auth.response;

    const body = (await request.json()) as {
      fullName?: string;
      cabinetName?: string;
      barreau?: string;
      city?: string;
      phone?: string;
      address?: string;
      ice?: string;
    };

    const fullName =
      body.fullName !== undefined
        ? String(body.fullName).trim()
        : auth.user.fullName;
    const cabinetName =
      body.cabinetName !== undefined
        ? String(body.cabinetName).trim()
        : auth.user.cabinetName;
    const barreau =
      body.barreau !== undefined ? String(body.barreau).trim() : auth.user.barreau;
    const city =
      body.city !== undefined ? String(body.city).trim() : auth.user.city;
    const phone =
      body.phone !== undefined ? String(body.phone).trim() : auth.user.phone;
    const address =
      body.address !== undefined
        ? String(body.address).trim()
        : auth.user.address || "";
    const ice =
      body.ice !== undefined ? String(body.ice).trim() : auth.user.ice || "";

    if (!fullName || !cabinetName) {
      return NextResponse.json(
        { error: "Le nom complet et le nom du cabinet sont requis." },
        { status: 400 }
      );
    }

    const updatedUser = await saveUserAsync({
      ...auth.user,
      fullName,
      cabinetName,
      barreau,
      city,
      phone,
      phoneNormalized: normalizePhone(phone),
      address,
      ice,
    });

    // Sync profile fields into the user's private cabinet settings
    const cab = await readCabinetForUserAsync(updatedUser);
    cab.settings = {
      ...cab.settings,
      lawyerName: fullName,
      lawyerPhone: phone,
      cabinetName,
      barreau,
      city,
      address,
      ice,
    };
    await writeCabinetForUserAsync(updatedUser.id, cab);

    await recordAuditLogAsync({
      actorEmail: updatedUser.email,
      action: "USER_UPDATED_PROFILE",
      target: updatedUser.email,
      details: `Profil professionnel mis à jour (${cabinetName} · ${barreau}).`,
    });

    return NextResponse.json({
      ok: true,
      user: sanitizeUser(updatedUser),
      settings: cab.settings,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erreur mise à jour profil" },
      { status: 500 }
    );
  }
}
