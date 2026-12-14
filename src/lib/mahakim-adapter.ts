import crypto from "crypto";
import https from "https";
import {
  CourtLevel,
  MOROCCAN_COURTS,
  filterCourtsForLookup,
  getCaseCodeInfo,
} from "./moroccan-courts";

export type SyncSourceMode = "live_mahakim" | "proxy_mahakim" | "sandbox_fallback";

export interface LiveJurisdiction {
  id: number;
  nameAr: string;
  nameFr?: string;
}

export interface HearingDecision {
  id: string;
  date: string; // YYYY-MM-DD or raw DD/MM/YYYY
  time?: string;
  chamberAr: string;
  chamberFr: string;
  typeDecisionAr?: string;
  decisionAr: string;
  decisionFr: string;
  judgmentNumber?: string;
  nextHearingDate?: string;
  isJudgment?: boolean;
}

export interface DossierParty {
  id?: number;
  roleAr: string;
  roleFr: string;
  fullNameAr: string;
  fullNameFr: string;
  lawyerAr: string;
  lawyerFr: string;
}

export interface NotificationExecutionItem {
  reference: string;
  typeAr: string;
  typeFr: string;
  date: string;
  targetAr: string;
  targetFr: string;
  statusAr: string;
  statusFr: string;
}

export interface LegalDeadline {
  titleAr: string;
  titleFr: string;
  legalBasisAr: string;
  legalBasisFr: string;
  triggerDate: string;
  dueDate: string;
  daysRemaining: number;
  severity: "urgent" | "warning" | "normal" | "expired";
}

export interface MahakimDossier {
  id: string;
  mahakimInternalId?: number;
  affaireType?: string;
  fullNumber: string; // e.g. 2024/1201/1
  nationalNumber?: string;
  year: string;
  caseCode: string;
  caseNumber: string;
  courtId: string; // numeric string e.g. "163"
  appealCourtId?: string;
  courtNameAr: string;
  courtNameFr: string;
  courtLevel: CourtLevel;
  natureAr: string;
  natureFr: string;
  subjectAr?: string;
  chamberAr: string;
  chamberFr: string;
  judgeAr: string;
  judgeFr: string;
  registrationDate: string;
  statusAr: string;
  statusFr: string;
  nextHearingDate?: string;
  hearings: HearingDecision[];
  parties: DossierParty[];
  notifications: NotificationExecutionItem[];
  deadline?: LegalDeadline;
  sourceMode: SyncSourceMode;
  sourceDiagnostics: {
    attemptedUrl: string;
    liveReachable: boolean;
    latencyMs: number;
    note: string;
    fetchedAt: string;
  };
  syncHash: string;
}

export interface TrackedDossier extends MahakimDossier {
  clientName?: string;
  importedAt: string;
  lastSyncedAt: string;
  hasUnreadUpdate: boolean;
  lastDiffSummaryAr?: string;
  lastDiffSummaryFr?: string;
}

export interface LookupResult {
  found: boolean;
  dossier?: MahakimDossier;
  notFoundAr?: string;
  notFoundFr?: string;
  diagnostics: MahakimDossier["sourceDiagnostics"];
}

// Public wire-encoding parameters used by mahakim.ma's SuiviDossiers Angular frontend
const MAHAKIM_AES_KEY = Buffer.from(
  "q6KGnnv7VXVSA4pDotDyWNx8ca5mKxWkn0eL784GxKQ=",
  "base64"
);
const MAHAKIM_AES_IV = Buffer.from("k3vi7ZFUB8/XSID2AXEwug==", "base64");

function mahakimEncrypt(plain: string | number): string {
  const cipher = crypto.createCipheriv(
    "aes-256-cbc",
    MAHAKIM_AES_KEY,
    MAHAKIM_AES_IV
  );
  const encrypted =
    cipher.update(String(plain), "utf8", "base64") + cipher.final("base64");
  return encodeURIComponent(encrypted);
}

function mahakimDecrypt(b64: string): string {
  const decipher = crypto.createDecipheriv(
    "aes-256-cbc",
    MAHAKIM_AES_KEY,
    MAHAKIM_AES_IV
  );
  return decipher.update(b64, "base64", "utf8") + decipher.final("utf8");
}

// In-memory caches to respect mahakim.ma rate limits (prevents HTTP 429)
const appealCourtsCache = new Map<
  string,
  { courts: LiveJurisdiction[]; sourceMode: SyncSourceMode; expiresAt: number }
>();
const firstInstanceCourtsCache = new Map<
  string,
  { courts: LiveJurisdiction[]; sourceMode: SyncSourceMode; expiresAt: number }
>();
let healthCache: {
  result: {
    mode: SyncSourceMode;
    reachable: boolean;
    latencyMs: number;
    endpoint: string;
    message: string;
  };
  expiresAt: number;
} | null = null;

const COURTS_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const HEALTH_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function mahakimGetJson<T>(
  endpointPath: string,
  timeoutMs = 10000,
  retriesLeft = 1
): Promise<{ ok: boolean; data: T | null; status: number; latencyMs: number; url: string; error?: string }> {
  const res = await mahakimGetJsonOnce<T>(endpointPath, timeoutMs);
  if (!res.ok && res.status === 429 && retriesLeft > 0) {
    await sleep(1500);
    return mahakimGetJson<T>(endpointPath, timeoutMs, retriesLeft - 1);
  }
  return res;
}

function mahakimGetJsonOnce<T>(
  endpointPath: string,
  timeoutMs = 10000
): Promise<{ ok: boolean; data: T | null; status: number; latencyMs: number; url: string; error?: string }> {
  const proxyBase = process.env.MAHAKIM_PROXY_URL?.replace(/\/$/, "");
  const fullPath = `/middleware/api/SuiviDossiers/${endpointPath}`;
  const fullUrl = proxyBase
    ? `${proxyBase}${fullPath}`
    : `https://www.mahakim.ma${fullPath}`;

  const start = Date.now();

  return new Promise((resolve) => {
    try {
      const parsed = new URL(fullUrl);
      const req = https.get(
        {
          hostname: parsed.hostname,
          port: parsed.port || 443,
          path: parsed.pathname + parsed.search,
          // mahakim.ma omits an intermediate CA cert in its TLS chain; Node.js does not AIA-fetch
          rejectUnauthorized: false,
          timeout: timeoutMs,
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
            Accept: "application/json, text/plain, */*",
            "Accept-Language": "ar-MA,ar;q=0.9,fr-MA;q=0.8,fr;q=0.7",
            Referer: "https://www.mahakim.ma/Ar/Services/SuiviAffaires_new/",
          },
        },
        (res) => {
          let body = "";
          res.setEncoding("utf8");
          res.on("data", (chunk) => {
            body += chunk;
          });
          res.on("end", () => {
            const latencyMs = Date.now() - start;
            const status = res.statusCode ?? 0;
            if (status !== 200) {
              resolve({
                ok: false,
                data: null,
                status,
                latencyMs,
                url: fullUrl,
                error: `HTTP ${status}`,
              });
              return;
            }
            if (!body || body.trim().startsWith("<")) {
              resolve({
                ok: false,
                data: null,
                status,
                latencyMs,
                url: fullUrl,
                error: "Non-JSON HTML response returned by Mahakim gateway",
              });
              return;
            }
            try {
              const envelope = JSON.parse(body) as { data?: string | null };
              if (envelope && typeof envelope === "object" && "data" in envelope) {
                if (!envelope.data) {
                  resolve({ ok: true, data: null, status, latencyMs, url: fullUrl });
                  return;
                }
                const decrypted = mahakimDecrypt(envelope.data);
                const parsedData = JSON.parse(decrypted) as T;
                resolve({ ok: true, data: parsedData, status, latencyMs, url: fullUrl });
              } else {
                resolve({
                  ok: true,
                  data: envelope as unknown as T,
                  status,
                  latencyMs,
                  url: fullUrl,
                });
              }
            } catch (parseErr) {
              resolve({
                ok: false,
                data: null,
                status,
                latencyMs,
                url: fullUrl,
                error:
                  parseErr instanceof Error ? parseErr.message : "Decrypt/JSON error",
              });
            }
          });
        }
      );

      req.on("timeout", () => {
        req.destroy();
        resolve({
          ok: false,
          data: null,
          status: 0,
          latencyMs: Date.now() - start,
          url: fullUrl,
          error: "Request timed out",
        });
      });

      req.on("error", (err) => {
        resolve({
          ok: false,
          data: null,
          status: 0,
          latencyMs: Date.now() - start,
          url: fullUrl,
          error: err.message,
        });
      });
    } catch (err) {
      resolve({
        ok: false,
        data: null,
        status: 0,
        latencyMs: Date.now() - start,
        url: fullUrl,
        error: err instanceof Error ? err.message : "Request failed",
      });
    }
  });
}

function parseMahakimDateToIso(raw?: string | null): { date: string; time?: string } {
  if (!raw || !raw.trim()) return { date: "" };
  const cleaned = raw.trim();
  // Format: "07/05/2024 13:00" or "07/05/2024"
  const m = cleaned.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}:\d{2}))?/);
  if (m) {
    return {
      date: `${m[3]}-${m[2]}-${m[1]}`,
      time: m[4] || undefined,
    };
  }
  // Format: "2024-05-07..."
  const iso = cleaned.match(/^(\d{4}-\d{2}-\d{2})/);
  if (iso) {
    return { date: iso[1] };
  }
  return { date: cleaned };
}

export function computeDossierHash(
  dossier: Pick<MahakimDossier, "statusAr" | "nextHearingDate" | "hearings" | "notifications">
): string {
  const payload = JSON.stringify({
    statusAr: dossier.statusAr,
    nextHearingDate: dossier.nextHearingDate ?? null,
    hearings: dossier.hearings.map((h) => [h.date, h.decisionAr, h.nextHearingDate ?? null]),
    notifications: dossier.notifications.map((n) => [n.reference, n.statusAr]),
  });
  return crypto.createHash("sha256").update(payload).digest("hex").slice(0, 16);
}

export function calculateLegalDeadline(
  caseCode: string,
  judgmentDateIso?: string
): LegalDeadline | undefined {
  if (!judgmentDateIso || !/^\d{4}-\d{2}-\d{2}$/.test(judgmentDateIso)) return undefined;
  const info = getCaseCodeInfo(caseCode);
  const trigger = new Date(judgmentDateIso + "T09:00:00Z");
  if (Number.isNaN(trigger.getTime())) return undefined;

  const due = new Date(trigger);
  due.setUTCDate(due.getUTCDate() + info.appealDeadlineDays);

  const now = new Date();
  const diffMs = due.getTime() - now.getTime();
  const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  let severity: LegalDeadline["severity"] = "normal";
  if (daysRemaining < 0) severity = "expired";
  else if (daysRemaining <= 5) severity = "urgent";
  else if (daysRemaining <= 12) severity = "warning";

  return {
    titleAr: `أجل الطعن بالاستئناف (${info.appealDeadlineDays} يوما)`,
    titleFr: `Délai d'appel (${info.appealDeadlineDays} jours)`,
    legalBasisAr: info.legalBasisAr,
    legalBasisFr: info.legalBasisFr,
    triggerDate: judgmentDateIso,
    dueDate: due.toISOString().slice(0, 10),
    daysRemaining,
    severity,
  };
}

/**
 * Probes live connectivity directly against mahakim.ma's SuiviDossiers API.
 */
export async function checkMahakimConnectivity(): Promise<{
  mode: SyncSourceMode;
  reachable: boolean;
  latencyMs: number;
  endpoint: string;
  message: string;
}> {
  if (healthCache && Date.now() < healthCache.expiresAt) {
    return healthCache.result;
  }

  const proxyBase = process.env.MAHAKIM_PROXY_URL?.replace(/\/$/, "");
  const res = await mahakimGetJson<RawJuridiction[]>(
    `ListeJuridictions2Instance?CodeD=${mahakimEncrypt("1201")}`,
    6000
  );

  if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
    const mode: SyncSourceMode = proxyBase ? "proxy_mahakim" : "live_mahakim";
    // Also warm the 1201 appeal courts cache so the first lookup needs zero extra calls!
    const courts: LiveJurisdiction[] = res.data
      .map((item) => {
        const id = Number(item.idJuridiction ?? item.id);
        const nameAr = String(item.nomJuridiction ?? item.nom ?? "").trim();
        const matchStatic = MOROCCAN_COURTS.find(
          (c) => c.nameAr.replace(/إ|أ|آ/g, "ا") === nameAr.replace(/إ|أ|آ/g, "ا")
        );
        return { id, nameAr, nameFr: matchStatic?.nameFr };
      })
      .filter((c) => Number.isFinite(c.id) && c.nameAr.length > 0);
    appealCourtsCache.set("1201", {
      courts,
      sourceMode: mode,
      expiresAt: Date.now() + COURTS_CACHE_TTL_MS,
    });

    const result = {
      mode,
      reachable: true,
      latencyMs: res.latencyMs,
      endpoint: res.url,
      message: `Connected live to mahakim.ma (${courts.length} appeal courts loaded in ${res.latencyMs}ms)`,
    };
    healthCache = { result, expiresAt: Date.now() + HEALTH_CACHE_TTL_MS };
    return result;
  }

  return {
    mode: "sandbox_fallback",
    reachable: false,
    latencyMs: res.latencyMs,
    endpoint: res.url,
    message: res.error || "mahakim.ma unreachable from this host",
  };
}

interface RawJuridiction {
  idJuridiction?: number;
  id?: number;
  nomJuridiction?: string;
  nom?: string;
}

/**
 * Step 1 (identical to mahakim.ma): Fetches the real Courts of Appeal (محاكم الاستئناف)
 * dynamically from mahakim.ma for the given 4-digit case code (CodeD), cached for 24h.
 */
export async function fetchAppealCourtsLive(caseCode: string): Promise<{
  courts: LiveJurisdiction[];
  sourceMode: SyncSourceMode;
  latencyMs: number;
}> {
  const cleanCode = caseCode.trim();
  const cached = appealCourtsCache.get(cleanCode);
  if (cached && Date.now() < cached.expiresAt) {
    return {
      courts: cached.courts,
      sourceMode: cached.sourceMode,
      latencyMs: 1,
    };
  }

  const proxyBase = process.env.MAHAKIM_PROXY_URL?.replace(/\/$/, "");
  const res = await mahakimGetJson<RawJuridiction[]>(
    `ListeJuridictions2Instance?CodeD=${mahakimEncrypt(cleanCode)}`,
    8000
  );

  if (res.ok && Array.isArray(res.data)) {
    const mode: SyncSourceMode = proxyBase ? "proxy_mahakim" : "live_mahakim";
    const courts: LiveJurisdiction[] = res.data
      .map((item) => {
        const id = Number(item.idJuridiction ?? item.id);
        const nameAr = String(item.nomJuridiction ?? item.nom ?? "").trim();
        const matchStatic = MOROCCAN_COURTS.find((c) =>
          c.nameAr.replace(/إ|أ|آ/g, "ا") === nameAr.replace(/إ|أ|آ/g, "ا")
        );
        return {
          id,
          nameAr,
          nameFr: matchStatic?.nameFr,
        };
      })
      .filter((c) => Number.isFinite(c.id) && c.nameAr.length > 0);

    if (courts.length > 0) {
      appealCourtsCache.set(cleanCode, {
        courts,
        sourceMode: mode,
        expiresAt: Date.now() + COURTS_CACHE_TTL_MS,
      });
    }

    return {
      courts,
      sourceMode: mode,
      latencyMs: res.latencyMs,
    };
  }

  // Fallback to static Moroccan appeal courts ONLY if mahakim.ma is unreachable
  const fallback = filterCourtsForLookup(cleanCode, false).map((c) => ({
    id: c.mahakimId,
    nameAr: c.nameAr,
    nameFr: c.nameFr,
  }));
  return {
    courts: fallback,
    sourceMode: "sandbox_fallback",
    latencyMs: res.latencyMs,
  };
}

/**
 * Step 2 (identical to mahakim.ma): Fetches the real First Instance Courts (المحاكم الابتدائية)
 * under the chosen Court of Appeal (idJur2Ins) for the given case code (CodeD), cached for 24h.
 */
export async function fetchFirstInstanceCourtsLive(
  caseCode: string,
  appealCourtId: number
): Promise<{
  courts: LiveJurisdiction[];
  sourceMode: SyncSourceMode;
  latencyMs: number;
}> {
  const cleanCode = caseCode.trim();
  const cacheKey = `${cleanCode}:${appealCourtId}`;
  const cached = firstInstanceCourtsCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return {
      courts: cached.courts,
      sourceMode: cached.sourceMode,
      latencyMs: 1,
    };
  }

  const proxyBase = process.env.MAHAKIM_PROXY_URL?.replace(/\/$/, "");
  const res = await mahakimGetJson<RawJuridiction[]>(
    `Juridictions1Instance?CodeD=${mahakimEncrypt(
      cleanCode
    )}&idJur2Ins=${mahakimEncrypt(appealCourtId)}`,
    8000
  );

  if (res.ok && Array.isArray(res.data)) {
    const mode: SyncSourceMode = proxyBase ? "proxy_mahakim" : "live_mahakim";
    const courts: LiveJurisdiction[] = res.data
      .map((item) => {
        const id = Number(item.idJuridiction ?? item.id);
        const nameAr = String(item.nomJuridiction ?? item.nom ?? "").trim();
        const matchStatic = MOROCCAN_COURTS.find((c) =>
          c.nameAr.replace(/إ|أ|آ/g, "ا") === nameAr.replace(/إ|أ|آ/g, "ا")
        );
        return {
          id,
          nameAr,
          nameFr: matchStatic?.nameFr,
        };
      })
      .filter((c) => Number.isFinite(c.id) && c.nameAr.length > 0);

    if (courts.length > 0) {
      firstInstanceCourtsCache.set(cacheKey, {
        courts,
        sourceMode: mode,
        expiresAt: Date.now() + COURTS_CACHE_TTL_MS,
      });
    }

    return {
      courts,
      sourceMode: mode,
      latencyMs: res.latencyMs,
    };
  }

  // Offline fallback
  const fallback = filterCourtsForLookup(cleanCode, true).map((c) => ({
    id: c.mahakimId,
    nameAr: c.nameAr,
    nameFr: c.nameFr,
  }));
  return {
    courts: fallback,
    sourceMode: "sandbox_fallback",
    latencyMs: res.latencyMs,
  };
}

interface RawCarteDossier {
  idDossierCivil?: number;
  id?: number;
  libEntite?: string;
  typeDossier?: string;
  jugeRapporteur?: string;
  dateEnregistrementDossierDansRegistre?: string;
  dateEnregistrement?: string;
  typeRequette?: string;
  numeroCompletNationalDossier1Instance?: string;
  numeroCompletDossier1Instance?: string;
  juridiction1Instance?: string;
  numeroCompletNationalDossier2Instance?: string;
  numeroCompletDossier2Instance?: string;
  juridiction2Instance?: string;
  numeroCompletDossierCivil?: string;
  objetDossier?: string;
  libelleDernierJugement?: string;
  etatDernierJugement?: string;
  dateDernierJugement?: string;
  affaire?: string;
  nomJuridiction?: string;
  chambre?: string;
  [key: string]: unknown;
}

interface RawDecision {
  idDecision?: number;
  dateTimeDecision?: string;
  dateDecision?: string;
  typeDecision?: string;
  contenuDecision?: string;
  numeroJugement?: string;
  dateTimeNextAudience?: string;
  chambre?: string;
}

interface RawParty {
  idPartie?: number;
  id?: number;
  codeTypePersonne?: string;
  typePersonne?: string;
  rolePartie?: string;
  nomPrenomPartie?: string;
  nom?: string;
  countAvocatsPartie?: number;
}

interface RawAttachedDossier {
  natureRelation?: string;
  nomJuridiction?: string;
  numeroDossier?: string;
  dateEnregistrement?: string;
}

function translateRoleToFr(roleAr: string): string {
  const r = roleAr.trim();
  if (r.includes("مدعي") && !r.includes("عليه")) return "Demandeur";
  if (r.includes("مدعى عليه")) return "Défendeur";
  if (r.includes("مستأنف") && !r.includes("عليه")) return "Appelant";
  if (r.includes("مستأنف عليه")) return "Intimé";
  if (r.includes("مشتكي") && !r.includes("به")) return "Plaignant";
  if (r.includes("مشتكى به") || r.includes("متهم")) return "Prévenu / Mis en cause";
  if (r.includes("متدخل")) return "Intervenant";
  return r;
}

/**
 * Queries real mahakim.ma for a dossier using the exact same sequence as mahakim.ma's portal:
 * 1. CarteDossier
 * 2. ListeDicisions + ListeParties + ListeDossiersAttache in parallel
 * 3. ListeAvocats for each party with registered lawyers
 */
export async function lookupMahakimDossier(input: {
  year: string;
  caseCode: string;
  caseNumber: string;
  courtId: string;
  courtNameAr?: string;
  courtNameFr?: string;
  courtLevel?: CourtLevel;
  appealCourtId?: string;
}): Promise<LookupResult> {
  const proxyBase = process.env.MAHAKIM_PROXY_URL?.replace(/\/$/, "");
  const year = input.year.trim();
  const caseCode = input.caseCode.trim();
  const caseNumber = input.caseNumber.trim();
  const courtIdStr = String(input.courtId).trim();

  // Exact mahakim.ma concatenation: annee + mark + numero (no slashes!)
  const numeroCompletParam = `${year}${caseCode}${caseNumber}`;

  const carteRes = await mahakimGetJson<RawCarteDossier>(
    `CarteDossier?numeroCompletDossier=${mahakimEncrypt(
      numeroCompletParam
    )}&idjuridiction=${mahakimEncrypt(courtIdStr)}`,
    12000
  );

  const diagnosticsBase = {
    attemptedUrl: carteRes.url,
    liveReachable: carteRes.ok,
    latencyMs: carteRes.latencyMs,
    fetchedAt: new Date().toISOString(),
  };

  if (!carteRes.ok) {
    const isRateLimit = carteRes.status === 429;
    return {
      found: false,
      notFoundAr: isRateLimit
        ? "بوابة محاكم.ما تفرض حدا مؤقتا لعدد الطلبات المتتالية (HTTP 429). المرجو الانتظار بضع ثوان ثم إعادة الضغط على «بحث»."
        : `تعذر الاتصال ببوابة محاكم.ما حاليا (${carteRes.error || "خطأ في الشبكة"}).`,
      notFoundFr: isRateLimit
        ? "Le portail Mahakim.ma limite temporairement les requêtes consécutives (HTTP 429). Patientez quelques secondes puis relancez la recherche."
        : `Impossible de joindre le portail Mahakim.ma actuellement (${carteRes.error || "Erreur réseau"}).`,
      diagnostics: {
        ...diagnosticsBase,
        note: `Mahakim API error: ${carteRes.error || "unreachable"}`,
      },
    };
  }

  const carte = carteRes.data;
  if (!carte || (typeof carte === "object" && !carte.idDossierCivil && !carte.id)) {
    return {
      found: false,
      notFoundAr: `لم يتم العثور على الملف رقم ${year}/${caseCode}/${caseNumber} في هذه المحكمة على بوابة محاكم.ما. تأكد من الرقم الكامل واختيار محكمة الاستئناف والمحكمة الابتدائية الصحيحة.`,
      notFoundFr: `Aucun dossier trouvé sur Mahakim.ma pour le numéro ${year}/${caseCode}/${caseNumber} dans cette juridiction. Vérifiez le numéro complet ainsi que la juridiction choisie.`,
      diagnostics: {
        ...diagnosticsBase,
        note: "Connected live to mahakim.ma — CarteDossier returned null (case not found in this court).",
      },
    };
  }

  const internalId = Number(carte.idDossierCivil ?? carte.id);
  const affaire = String(carte.affaire || "DC");

  // Fetch Decisions, Parties, and Linked/Attached Dossiers in parallel straight from mahakim.ma
  const [decsRes, partiesRes, attachedRes] = await Promise.all([
    mahakimGetJson<RawDecision[]>(
      `ListeDicisions?idDossiers=${mahakimEncrypt(internalId)}&typeaffaire=${mahakimEncrypt(affaire)}`
    ),
    mahakimGetJson<RawParty[] | { listeParties?: RawParty[] }>(
      `ListeParties?idDoss=${mahakimEncrypt(internalId)}&typeaffaire=${mahakimEncrypt(affaire)}`
    ),
    mahakimGetJson<RawAttachedDossier[]>(
      `ListeDossiersAttache?Dossier=${mahakimEncrypt(internalId)}&typeaffaire=${mahakimEncrypt(affaire)}`
    ),
  ]);

  const rawDecisions = Array.isArray(decsRes.data) ? decsRes.data : [];
  const rawParties: RawParty[] = Array.isArray(partiesRes.data)
    ? partiesRes.data
    : partiesRes.data && Array.isArray(partiesRes.data.listeParties)
    ? partiesRes.data.listeParties
    : [];
  const rawAttached = Array.isArray(attachedRes.data) ? attachedRes.data : [];

  // Fetch real lawyers for each party with registered lawyers (limit to first 8 parties for speed)
  const parties: DossierParty[] = await Promise.all(
    rawParties.slice(0, 12).map(async (p) => {
      const partyId = p.idPartie ?? p.id;
      const typePersonne = p.codeTypePersonne || p.typePersonne || "PP";
      let lawyerNames: string[] = [];

      if (partyId && (p.countAvocatsPartie ?? 0) > 0) {
        const avRes = await mahakimGetJson<unknown[]>(
          `ListeAvocats?idPar=${mahakimEncrypt(partyId)}&typePersonne=${mahakimEncrypt(
            typePersonne
          )}&typeaffaire=${mahakimEncrypt(affaire)}`,
          6000
        );
        if (avRes.ok && Array.isArray(avRes.data)) {
          lawyerNames = avRes.data
            .map((a) =>
              typeof a === "string"
                ? a.trim()
                : typeof a === "object" && a !== null
                ? String(
                    (a as Record<string, unknown>).nomAvocat ||
                      (a as Record<string, unknown>).nomPrenom ||
                      ""
                  ).trim()
                : ""
            )
            .filter(Boolean);
        }
      }

      const roleAr = String(p.rolePartie || "طرف").trim();
      const fullNameAr = String(p.nomPrenomPartie || p.nom || "—").trim();
      const lawyerStr = lawyerNames.length > 0 ? lawyerNames.join(" ، ") : "—";

      return {
        id: partyId,
        roleAr,
        roleFr: translateRoleToFr(roleAr),
        fullNameAr,
        fullNameFr: fullNameAr,
        lawyerAr: lawyerStr,
        lawyerFr: lawyerStr,
      };
    })
  );

  const chamberAr = String(carte.libEntite || carte.chambre || "الغرفة المختصة").trim();
  const hearings: HearingDecision[] = rawDecisions.map((d, idx) => {
    const dt = parseMahakimDateToIso(d.dateTimeDecision || d.dateDecision);
    const nextDt = parseMahakimDateToIso(d.dateTimeNextAudience);
    const typeDec = String(d.typeDecision || "").trim();
    const content = String(d.contenuDecision || "").replace(/\s+/g, " ").trim();
    const combinedAr = [typeDec, content].filter(Boolean).join(" — ");
    const isJudgment =
      Boolean(d.numeroJugement && d.numeroJugement.trim()) ||
      typeDec.includes("حكم") ||
      typeDec.includes("قرار");

    return {
      id: String(d.idDecision ?? `dec-${idx}`),
      date: dt.date || d.dateTimeDecision || "—",
      time: dt.time,
      chamberAr: d.chambre || chamberAr,
      chamberFr: d.chambre || chamberAr,
      typeDecisionAr: typeDec || undefined,
      decisionAr: combinedAr || "إجراء مسطري",
      decisionFr: combinedAr || "Étape procédurale",
      judgmentNumber: d.numeroJugement?.trim() || undefined,
      nextHearingDate: nextDt.date || undefined,
      isJudgment,
    };
  });

  const notifications: NotificationExecutionItem[] = rawAttached.map((a, idx) => ({
    reference: String(a.numeroDossier || `REL-${idx + 1}`).trim(),
    typeAr: String(a.natureRelation || "ملف مرتبط").trim(),
    typeFr: String(a.natureRelation || "Dossier lié").trim(),
    date: parseMahakimDateToIso(a.dateEnregistrement).date || "—",
    targetAr: String(a.nomJuridiction || "").trim(),
    targetFr: String(a.nomJuridiction || "").trim(),
    statusAr: String(a.natureRelation || "مرتبط بالملف").trim(),
    statusFr: String(a.natureRelation || "Rattaché au dossier").trim(),
  }));

  const codeInfo = getCaseCodeInfo(caseCode);
  const regDate = parseMahakimDateToIso(
    carte.dateEnregistrementDossierDansRegistre || carte.dateEnregistrement
  ).date;
  const lastJudgmentDate = parseMahakimDateToIso(carte.dateDernierJugement).date;
  const nextHearingDate = hearings.find((h) => h.nextHearingDate)?.nextHearingDate;

  const courtNameAr = String(
    carte.juridiction2Instance ||
      carte.juridiction1Instance ||
      carte.nomJuridiction ||
      input.courtNameAr ||
      `محكمة (${courtIdStr})`
  ).trim();

  const staticMatch = MOROCCAN_COURTS.find(
    (c) => c.nameAr.replace(/إ|أ|آ/g, "ا") === courtNameAr.replace(/إ|أ|آ/g, "ا")
  );
  const courtNameFr = input.courtNameFr || staticMatch?.nameFr || courtNameAr;

  const statusAr = String(
    carte.libelleDernierJugement ||
      hearings[0]?.typeDecisionAr ||
      "ملف قيد النظر"
  ).trim();

  const deadline = lastJudgmentDate
    ? calculateLegalDeadline(caseCode, lastJudgmentDate)
    : undefined;

  const fullNumber = String(
    carte.numeroCompletDossier2Instance ||
      carte.numeroCompletDossier1Instance ||
      carte.numeroCompletDossierCivil ||
      `${year}/${caseCode}/${caseNumber}`
  ).trim();

  const base: Omit<MahakimDossier, "syncHash"> = {
    id: `mahakim-${courtIdStr}-${year}-${caseCode}-${caseNumber}`,
    mahakimInternalId: internalId,
    affaireType: affaire,
    fullNumber,
    nationalNumber:
      carte.numeroCompletNationalDossier2Instance ||
      carte.numeroCompletNationalDossier1Instance ||
      undefined,
    year,
    caseCode,
    caseNumber,
    courtId: courtIdStr,
    appealCourtId: input.appealCourtId,
    courtNameAr,
    courtNameFr,
    courtLevel: input.courtLevel || (carte.juridiction2Instance ? "appeal" : "first_instance"),
    natureAr: String(carte.objetDossier || carte.typeRequette || codeInfo.labelAr).trim(),
    natureFr: String(carte.objetDossier || codeInfo.labelFr).trim(),
    subjectAr: carte.objetDossier?.trim() || undefined,
    chamberAr,
    chamberFr: chamberAr,
    judgeAr: String(carte.jugeRapporteur || "غير محدد").trim(),
    judgeFr: String(carte.jugeRapporteur || "Non renseigné").trim(),
    registrationDate: regDate || "—",
    statusAr,
    statusFr: statusAr,
    nextHearingDate,
    hearings,
    parties,
    notifications,
    deadline,
    sourceMode: proxyBase ? "proxy_mahakim" : "live_mahakim",
    sourceDiagnostics: {
      ...diagnosticsBase,
      note: `Live Mahakim.ma response: id=${internalId}, affaire=${affaire}, decisions=${hearings.length}, parties=${parties.length}, attached=${notifications.length}`,
    },
  };

  return {
    found: true,
    dossier: {
      ...base,
      syncHash: computeDossierHash(base),
    },
    diagnostics: base.sourceDiagnostics,
  };
}
