import fs from "fs";
import path from "path";
import { TrackedDossier, lookupMahakimDossier } from "./mahakim-adapter";

interface CabinetStore {
  lastGlobalSyncAt: string;
  dossiers: TrackedDossier[];
}

const DATA_DIR = process.env.VERCEL
  ? path.join("/tmp", "massattir-data")
  : path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "cabinet-store.json");

async function createSeedStore(): Promise<CabinetStore> {
  const now = new Date().toISOString();
  // Seed with a real live Mahakim.ma dossier (2024/1201/1 @ TPI Meknès id 161) so the workspace starts with real live court data!
  const dossiers: TrackedDossier[] = [];

  try {
    const liveSeed = await lookupMahakimDossier({
      year: "2024",
      caseCode: "1201",
      caseNumber: "1",
      courtId: "161",
      appealCourtId: "160",
      courtNameAr: "المحكمة الابتدائية بمكناس",
      courtNameFr: "TPI de Meknès",
      courtLevel: "first_instance",
    });

    if (liveSeed.found && liveSeed.dossier) {
      dossiers.push({
        ...liveSeed.dossier,
        importedAt: now,
        lastSyncedAt: now,
        hasUnreadUpdate: false,
      });
    }
  } catch {
    // Start with empty tracked list if offline
  }

  return {
    lastGlobalSyncAt: now,
    dossiers,
  };
}

export async function readCabinetStore(): Promise<CabinetStore> {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf-8");
      const parsed = JSON.parse(raw) as CabinetStore;
      // Migrate old sandbox-seeded store if it has non-numeric courtIds
      if (
        Array.isArray(parsed.dossiers) &&
        parsed.dossiers.every((d) => /^\d+$/.test(String(d.courtId)))
      ) {
        return parsed;
      }
    }
  } catch {
    // Re-seed if corrupted
  }

  const seeded = await createSeedStore();
  writeCabinetStore(seeded);
  return seeded;
}

export function writeCabinetStore(store: CabinetStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), "utf-8");
}
