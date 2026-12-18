import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedUserAsync } from "@/lib/api-auth";
import {
  AssetType,
  UserAsset,
  deleteUserAssetAsync,
  listUserAssetsAsync,
  recordAuditLogAsync,
  upsertUserAssetAsync,
} from "@/lib/saas-db";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES: AssetType[] = ["logo", "signature", "stamp"];
const DATA_URL_RE = /^data:(image\/(?:png|jpeg|jpg|webp));base64,[A-Za-z0-9+/=]+$/i;
const MAX_DATA_URL_LENGTH = 900_000; // ~650 KB binary image

export async function GET() {
  const auth = await requireAuthenticatedUserAsync();
  if (!auth.ok) return auth.response;

  const assets = await listUserAssetsAsync(auth.user.id);
  return NextResponse.json({ assets });
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuthenticatedUserAsync();
    if (!auth.ok) return auth.response;

    const body = (await request.json()) as {
      assetType?: string;
      fileName?: string;
      dataUrl?: string;
    };

    const assetType = body.assetType as AssetType;
    if (!ALLOWED_TYPES.includes(assetType)) {
      return NextResponse.json(
        { error: "Type d'actif invalide (logo, signature ou stamp uniquement)." },
        { status: 400 }
      );
    }

    const dataUrl = String(body.dataUrl || "").trim();
    const match = DATA_URL_RE.exec(dataUrl);
    if (!match) {
      return NextResponse.json(
        {
          error:
            "Format image non autorisé. Utilisez PNG, JPG ou WebP uniquement.",
        },
        { status: 400 }
      );
    }

    if (dataUrl.length > MAX_DATA_URL_LENGTH) {
      return NextResponse.json(
        { error: "Image trop volumineuse (maximum 650 Ko)." },
        { status: 400 }
      );
    }

    const asset: UserAsset = {
      id: `ast-${auth.user.id}-${assetType}`,
      userId: auth.user.id,
      assetType,
      fileName: String(body.fileName || `${assetType}.png`).slice(0, 120),
      mimeType: match[1].toLowerCase(),
      dataUrl,
      updatedAt: new Date().toISOString(),
    };

    await upsertUserAssetAsync(asset);
    await recordAuditLogAsync({
      actorEmail: auth.user.email,
      action: "USER_ASSET_UPLOADED",
      target: `${auth.user.email}:${assetType}`,
      details: `Actif professionnel (${assetType}) téléversé (${asset.fileName}).`,
    });

    const assets = await listUserAssetsAsync(auth.user.id);
    return NextResponse.json({ ok: true, asset, assets });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erreur téléversement actif" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireAuthenticatedUserAsync();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const assetType = searchParams.get("assetType") as AssetType;
    if (!ALLOWED_TYPES.includes(assetType)) {
      return NextResponse.json(
        { error: "Paramètre assetType invalide." },
        { status: 400 }
      );
    }

    await deleteUserAssetAsync(auth.user.id, assetType);
    const assets = await listUserAssetsAsync(auth.user.id);
    return NextResponse.json({ ok: true, assets });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erreur suppression actif" },
      { status: 500 }
    );
  }
}
