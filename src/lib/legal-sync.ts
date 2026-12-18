import crypto from "crypto";
import fs from "fs";
import path from "path";
import {
  MoroccanLegalCategory,
  MoroccanLegalDocument,
  VERIFIED_MOROCCAN_CODES_SEED,
  classifyMoroccanLegalCategory,
} from "./moroccan-legal-library";
import {
  readSaasStateAsync,
  recordAuditLogAsync,
  savePlatformConfigAsync,
} from "./saas-db";
import { callAvocatProRpc, isSupabaseRpcConfigured } from "./supabase-rpc";

export interface LegalDocumentVersion {
  id: string;
  docId: string;
  versionNumber: number;
  contentHash: string;
  status: MoroccanLegalDocument["status"];
  titleFr: string;
  titleAr: string;
  sourceUrl: string;
  recordedAt: string;
  note: string;
}

export interface LegalSyncSourceReport {
  name: string;
  url: string;
  reachable: boolean;
  httpStatus?: number;
  latencyMs: number;
  extractedCount: number;
  upsertedCount: number;
  note: string;
  error?: string;
}

export interface LegalSyncLogEntry {
  id: string;
  trigger: "cron" | "manual" | "seed";
  triggeredBy: string;
  startedAt: string;
  finishedAt: string;
  status: "success" | "partial" | "error";
  totalDocuments: number;
  upsertedCount: number;
  versionsRecorded: number;
  sources: LegalSyncSourceReport[];
}

const DATA_DIR = process.env.VERCEL
  ? path.join("/tmp", "avocatpro-data")
  : path.join(process.cwd(), "data");
const LOCAL_LEGAL_PATH = path.join(DATA_DIR, "legal-library.json");
const LOCAL_LOGS_PATH = path.join(DATA_DIR, "legal-sync-logs.json");

function sha256(input: string): string {
  return crypto.createHash("sha256").update(input, "utf8").digest("hex");
}

function stripTags(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function makeSlugId(prefix: string, seed: string): string {
  const hash = sha256(seed).slice(0, 14);
  return `${prefix}-${hash}`;
}

async function fetchWithRetry(
  url: string,
  timeoutMs = 10000
): Promise<{ ok: boolean; status: number; html: string; latencyMs: number; error?: string }> {
  let lastErr = "";
  const start = Date.now();
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      const res = await fetch(url, {
        method: "GET",
        headers: {
          "User-Agent":
            "AvocatPro-LegalSync/1.0 (+https://avocat.2lamarketing.com; Moroccan Legal Indexing)",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "ar-MA,ar;q=0.9,fr-MA;q=0.8,fr;q=0.7",
        },
        cache: "no-store",
        signal: controller.signal,
      });
      clearTimeout(timer);
      const html = await res.text();
      return {
        ok: res.ok,
        status: res.status,
        html,
        latencyMs: Date.now() - start,
      };
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 350));
      }
    }
  }
  return {
    ok: false,
    status: 0,
    html: "",
    latencyMs: Date.now() - start,
    error: lastErr || "Source unreachable",
  };
}

function inferStatusFromTitle(title: string): MoroccanLegalDocument["status"] {
  if (/(نسخ|إلغاء|ملغى|abrog|supprim)/i.test(title)) return "abroge";
  if (/(تغيير|تتميم|تعديل|modifi|complétant)/i.test(title)) return "modifie";
  return "en_vigueur";
}

function extractDateFromUrlOrText(str: string): string {
  const m = str.match(/(20[12]\d)[/-](0[1-9]|1[0-2])(?:[/-]([0-2]\d|3[01]))?/);
  if (m) {
    return `${m[1]}-${m[2]}-${m[3] || "01"}`;
  }
  const yr = str.match(/\b(20[12]\d)\b/);
  return yr ? `${yr[1]}-01-01` : new Date().toISOString().slice(0, 10);
}

// 1. Portail Adala (Ministère de la Justice) parser
function parseAdalaDocuments(html: string, nowIso: string): MoroccanLegalDocument[] {
  const docs: MoroccanLegalDocument[] = [];
  const seen = new Set<string>();
  const linkRe =
    /<a\b[^>]*href=["']([^"']*\/api\/uploads\/[^"']+\.pdf)["'][^>]*>([\s\S]*?)<\/a>/gi;

  let m: RegExpExecArray | null;
  while ((m = linkRe.exec(html)) !== null && docs.length < 30) {
    const rawHref = m[1].trim();
    const fullUrl = rawHref.startsWith("http")
      ? rawHref
      : `https://adala.justice.gov.ma${rawHref.startsWith("/") ? "" : "/"}${rawHref}`;
    if (seen.has(fullUrl)) continue;
    seen.add(fullUrl);

    const anchorText = stripTags(m[2]);
    const fileTitle = decodeURIComponent(rawHref.split("/").pop() || "")
      .replace(/\.pdf$/i, "")
      .replace(/[-_]+/g, " ")
      .trim();
    const title = anchorText.length >= 8 ? anchorText : fileTitle || "Texte Adala Justice";
    const pubDate = extractDateFromUrlOrText(rawHref);
    const refMatch = title.match(/(?:رقم|n°|N°)\s*([0-9]+(?:[.-][0-9]+)+)/i);

    docs.push({
      id: makeSlugId("adala", fullUrl),
      titleFr: title,
      titleAr: title,
      referenceNumber: refMatch ? refMatch[1] : `Adala ${pubDate}`,
      publicationDate: pubDate,
      category: classifyMoroccanLegalCategory(title),
      sourceName: "Portail Adala — Ministère de la Justice",
      sourceUrl: fullUrl,
      documentReference: fullUrl.split("/").pop() || fullUrl,
      lastVerifiedAt: nowIso,
      status: inferStatusFromTitle(title),
      summaryFr: `Publication officielle collectée depuis le portail Adala du Ministère de la Justice (${pubDate}).`,
      summaryAr: `وثيقة رسمية منشورة على بوابة عدالة لوزارة العدل المغربية (${pubDate}).`,
      keywords: ["adala", "ministère justice", title.slice(0, 40)],
      versionNumber: 1,
    });
  }
  return docs;
}

// 2. SGG Bulletin Officiel parser
function parseSggBulletins(html: string, baseUrl: string, nowIso: string): MoroccanLegalDocument[] {
  const docs: MoroccanLegalDocument[] = [];
  const seen = new Set<string>();
  const linkRe =
    /<a\b[^>]*href=["']([^"']*\/BO\/[^"']+\.pdf)["'][^>]*>([\s\S]*?)<\/a>/gi;

  let m: RegExpExecArray | null;
  while ((m = linkRe.exec(html)) !== null && docs.length < 30) {
    const rawHref = m[1].trim();
    const fullUrl = rawHref.startsWith("http")
      ? rawHref
      : `https://www.sgg.gov.ma${rawHref.startsWith("/") ? "" : "/"}${rawHref}`;
    if (seen.has(fullUrl)) continue;
    seen.add(fullUrl);

    const anchorText = stripTags(m[2]);
    const filename = rawHref.split("/").pop() || "";
    const boNumMatch = filename.match(/BO[_-]?([0-9A-Za-z-]+)/i);
    const editionLabel = boNumMatch ? boNumMatch[1].replace(/_/g, " ") : filename;
    const isArabic = /\/AR\/|_Ar/i.test(rawHref);
    const isAnnexe = /BOACF|BOAL/i.test(filename);
    const titleFr = isAnnexe
      ? `Bulletin Officiel SGG — Édition ${editionLabel}`
      : `Bulletin Officiel du Royaume du Maroc N° ${editionLabel}${
          anchorText ? ` (${anchorText})` : ""
        }`;
    const titleAr = isArabic
      ? `الجريدة الرسمية للمملكة المغربية — عدد ${editionLabel}`
      : `النشرة الرسمية SGG — ${editionLabel}`;
    const pubDate = extractDateFromUrlOrText(rawHref);

    docs.push({
      id: makeSlugId("sgg-bo", fullUrl),
      titleFr,
      titleAr,
      referenceNumber: `BO N° ${editionLabel}`,
      publicationDate: pubDate,
      category: "Constitution marocaine",
      sourceName: "Secrétariat Général du Gouvernement (SGG)",
      sourceUrl: fullUrl,
      documentReference: filename,
      lastVerifiedAt: nowIso,
      status: "publication_bo",
      summaryFr: `Édition officielle du Bulletin Officiel publiée sur sgg.gov.ma (${filename}).`,
      summaryAr: `عدد رسمي من الجريدة الرسمية منشور على موقع الأمانة العامة للحكومة (${filename}).`,
      keywords: ["bulletin officiel", "sgg", editionLabel, "الجريدة الرسمية"],
      versionNumber: 1,
    });
  }
  void baseUrl;
  return docs;
}

// 3. Cour Constitutionnelle parser
function parseCourConstitutionnelle(html: string, nowIso: string): MoroccanLegalDocument[] {
  const docs: MoroccanLegalDocument[] = [];
  const seen = new Set<string>();
  const linkRe =
    /<a\b[^>]*href=["']([^"']*Decision\?id=[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;

  let m: RegExpExecArray | null;
  while ((m = linkRe.exec(html)) !== null && docs.length < 25) {
    const rawHref = m[1].replace(/^\.\//, "/").replace(/&amp;/g, "&").trim();
    const fullUrl = rawHref.startsWith("http")
      ? rawHref
      : `https://www.cour-constitutionnelle.ma${rawHref.startsWith("/") ? "" : "/"}${rawHref}`;
    if (seen.has(fullUrl)) continue;
    seen.add(fullUrl);

    const anchorText = stripTags(m[2]);
    const idMatch = fullUrl.match(/id=(\d+)/i);
    const decId = idMatch ? idMatch[1] : "";
    const title =
      anchorText.length >= 6
        ? anchorText
        : `Décision Cour Constitutionnelle #${decId}`;

    docs.push({
      id: makeSlugId("cc", fullUrl),
      titleFr: title.includes("Décision") ? title : `Décision Cour Constitutionnelle — ${title}`,
      titleAr: title,
      referenceNumber: decId ? `CC Décision ID ${decId}` : "Cour Constitutionnelle",
      publicationDate: extractDateFromUrlOrText(title),
      category: "Jurisprudence marocaine",
      sourceName: "Cour Constitutionnelle du Royaume du Maroc",
      sourceUrl: fullUrl,
      documentReference: `Decision?id=${decId}`,
      lastVerifiedAt: nowIso,
      status: "jurisprudence",
      summaryFr:
        "Décision officielle publiée par la Cour Constitutionnelle du Royaume du Maroc.",
      summaryAr: "قرار رسمي صادر ومنشور عن المحكمة الدستورية للمملكة المغربية.",
      keywords: ["cour constitutionnelle", "المحكمة الدستورية", title.slice(0, 40)],
      versionNumber: 1,
    });
  }
  return docs;
}

// ---------- Persistence Helpers ----------
async function upsertLegalDocumentAsync(
  doc: MoroccanLegalDocument,
  note: string
): Promise<{ versionRecorded: boolean }> {
  const payloadStr = JSON.stringify({
    titleFr: doc.titleFr,
    titleAr: doc.titleAr,
    referenceNumber: doc.referenceNumber,
    publicationDate: doc.publicationDate,
    status: doc.status,
    sourceUrl: doc.sourceUrl,
    summaryFr: doc.summaryFr,
    summaryAr: doc.summaryAr,
  });
  const contentHash = sha256(payloadStr);
  const searchText = [
    doc.titleFr,
    doc.titleAr,
    doc.referenceNumber,
    doc.category,
    doc.sourceName,
    doc.documentReference,
    doc.summaryFr,
    doc.summaryAr,
    ...(doc.keywords || []),
  ].join(" ");

  if (!isSupabaseRpcConfigured()) {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    const existing = fs.existsSync(LOCAL_LEGAL_PATH)
      ? (JSON.parse(fs.readFileSync(LOCAL_LEGAL_PATH, "utf-8")) as {
          docs: MoroccanLegalDocument[];
          versions: LegalDocumentVersion[];
        })
      : { docs: [], versions: [] };

    const idx = existing.docs.findIndex((d) => d.id === doc.id);
    const lastVer = existing.versions.find((v) => v.docId === doc.id);
    const changed = !lastVer || lastVer.contentHash !== contentHash;
    const versionNumber = changed ? (lastVer ? lastVer.versionNumber + 1 : 1) : lastVer.versionNumber;
    const toSave = { ...doc, versionNumber };

    if (idx >= 0) existing.docs[idx] = toSave;
    else existing.docs.unshift(toSave);

    if (changed) {
      existing.versions.unshift({
        id: `lver-${doc.id}-${versionNumber}`,
        docId: doc.id,
        versionNumber,
        contentHash,
        status: doc.status,
        titleFr: doc.titleFr,
        titleAr: doc.titleAr,
        sourceUrl: doc.sourceUrl,
        recordedAt: doc.lastVerifiedAt,
        note,
      });
    }
    fs.writeFileSync(LOCAL_LEGAL_PATH, JSON.stringify(existing, null, 2), "utf-8");
    return { versionRecorded: changed };
  }

  const versionId = `lver-${doc.id}-${contentHash.slice(0, 10)}`;
  const versionData: LegalDocumentVersion = {
    id: versionId,
    docId: doc.id,
    versionNumber: doc.versionNumber,
    contentHash,
    status: doc.status,
    titleFr: doc.titleFr,
    titleAr: doc.titleAr,
    sourceUrl: doc.sourceUrl,
    recordedAt: doc.lastVerifiedAt,
    note,
  };

  const res = await callAvocatProRpc<{ versionRecorded?: boolean }>(
    "upsert_legal_doc",
    {
      id: doc.id,
      category: doc.category,
      status: doc.status,
      sourceName: doc.sourceName,
      referenceNumber: doc.referenceNumber,
      publishedAt: doc.publicationDate,
      title: doc.titleFr,
      searchText,
      data: doc,
      contentHash,
      versionId,
      versionData,
    }
  );
  return { versionRecorded: Boolean(res?.versionRecorded) };
}

export async function queryLegalDocumentsAsync(params?: {
  category?: string;
  status?: string;
  q?: string;
  limit?: number;
  offset?: number;
}): Promise<{
  items: MoroccanLegalDocument[];
  total: number;
  categories: Record<string, number>;
}> {
  if (!isSupabaseRpcConfigured()) {
    if (!fs.existsSync(LOCAL_LEGAL_PATH)) {
      await ensureLegalLibrarySeededAsync();
    }
    const store = fs.existsSync(LOCAL_LEGAL_PATH)
      ? (JSON.parse(fs.readFileSync(LOCAL_LEGAL_PATH, "utf-8")) as {
          docs: MoroccanLegalDocument[];
        })
      : { docs: VERIFIED_MOROCCAN_CODES_SEED };

    const catCounts: Record<string, number> = {};
    for (const d of store.docs) {
      catCounts[d.category] = (catCounts[d.category] || 0) + 1;
    }

    const q = (params?.q || "").trim().toLowerCase();
    const filtered = store.docs.filter((d) => {
      if (params?.category && d.category !== params.category) return false;
      if (params?.status && d.status !== params.status) return false;
      if (q) {
        const hay =
          `${d.titleFr} ${d.titleAr} ${d.referenceNumber} ${d.summaryFr} ${d.summaryAr} ${d.sourceName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const offset = params?.offset || 0;
    const limit = params?.limit || 60;
    return {
      items: filtered.slice(offset, offset + limit),
      total: filtered.length,
      categories: catCounts,
    };
  }

  let res = await callAvocatProRpc<{
    items?: MoroccanLegalDocument[];
    total?: number;
    categories?: Record<string, number>;
  }>("query_legal_docs", {
    category: params?.category || "",
    status: params?.status || "",
    q: params?.q || "",
    limit: params?.limit || 60,
    offset: params?.offset || 0,
  });

  // Auto-seed verified primary legislation on first read if database is still empty
  if (
    (!res.total || res.total === 0) &&
    !params?.category &&
    !params?.status &&
    !params?.q
  ) {
    await ensureLegalLibrarySeededAsync();
    res = await callAvocatProRpc<{
      items?: MoroccanLegalDocument[];
      total?: number;
      categories?: Record<string, number>;
    }>("query_legal_docs", {
      category: "",
      status: "",
      q: "",
      limit: params?.limit || 60,
      offset: params?.offset || 0,
    });
  }

  return {
    items: Array.isArray(res.items) ? res.items : [],
    total: typeof res.total === "number" ? res.total : 0,
    categories: res.categories || {},
  };
}

export async function getLegalDocumentWithVersionsAsync(id: string): Promise<{
  doc: MoroccanLegalDocument | null;
  versions: LegalDocumentVersion[];
}> {
  if (!isSupabaseRpcConfigured()) {
    if (!fs.existsSync(LOCAL_LEGAL_PATH)) return { doc: null, versions: [] };
    const store = JSON.parse(fs.readFileSync(LOCAL_LEGAL_PATH, "utf-8")) as {
      docs: MoroccanLegalDocument[];
      versions: LegalDocumentVersion[];
    };
    return {
      doc: store.docs.find((d) => d.id === id) || null,
      versions: store.versions.filter((v) => v.docId === id),
    };
  }
  const res = await callAvocatProRpc<{
    found: boolean;
    doc?: MoroccanLegalDocument;
    versions?: LegalDocumentVersion[];
  }>("get_legal_doc", { id });
  return {
    doc: res.found && res.doc ? res.doc : null,
    versions: Array.isArray(res.versions) ? res.versions : [],
  };
}

export async function listLegalSyncLogsAsync(
  limit = 20
): Promise<LegalSyncLogEntry[]> {
  if (!isSupabaseRpcConfigured()) {
    if (!fs.existsSync(LOCAL_LOGS_PATH)) return [];
    const logs = JSON.parse(
      fs.readFileSync(LOCAL_LOGS_PATH, "utf-8")
    ) as LegalSyncLogEntry[];
    return logs.slice(0, limit);
  }
  const res = await callAvocatProRpc<{ logs?: LegalSyncLogEntry[] }>(
    "list_legal_sync_logs",
    { limit }
  );
  return Array.isArray(res.logs) ? res.logs : [];
}

export async function ensureLegalLibrarySeededAsync(): Promise<number> {
  const nowIso = new Date().toISOString();
  let count = 0;
  for (const seed of VERIFIED_MOROCCAN_CODES_SEED) {
    await upsertLegalDocumentAsync(
      { ...seed, lastVerifiedAt: nowIso },
      "Référentiel primaire vérifié (Législation fondamentale du Royaume du Maroc)"
    );
    count++;
  }
  return count;
}

export async function runOfficialMoroccanLegalSync(
  trigger: "cron" | "manual" | "seed" = "manual",
  triggeredBy = "system@avocatpro"
): Promise<LegalSyncLogEntry> {
  const startedAt = new Date().toISOString();
  let upsertedCount = 0;
  let versionsRecorded = 0;
  const sources: LegalSyncSourceReport[] = [];

  // Step 1: Ensure core verified codes are indexed
  for (const seed of VERIFIED_MOROCCAN_CODES_SEED) {
    const r = await upsertLegalDocumentAsync(
      { ...seed, lastVerifiedAt: startedAt },
      "Vérification référentiel primaire"
    );
    upsertedCount++;
    if (r.versionRecorded) versionsRecorded++;
  }

  // Step 2: Live fetch Portail Adala — Ministère de la Justice
  {
    const url = "https://adala.justice.gov.ma/";
    const res = await fetchWithRetry(url);
    if (res.ok) {
      const parsed = parseAdalaDocuments(res.html, new Date().toISOString());
      let inserted = 0;
      for (const doc of parsed) {
        const u = await upsertLegalDocumentAsync(doc, `Collecte automatique Adala (${startedAt.slice(0, 10)})`);
        inserted++;
        upsertedCount++;
        if (u.versionRecorded) versionsRecorded++;
      }
      sources.push({
        name: "Portail Adala — Ministère de la Justice",
        url,
        reachable: true,
        httpStatus: res.status,
        latencyMs: res.latencyMs,
        extractedCount: parsed.length,
        upsertedCount: inserted,
        note:
          parsed.length > 0
            ? `${parsed.length} textes officiels PDF extraits et indexés.`
            : "Portail accessible, aucun lien PDF /api/uploads détecté sur la page d'accueil.",
      });
    } else {
      sources.push({
        name: "Portail Adala — Ministère de la Justice",
        url,
        reachable: false,
        httpStatus: res.status,
        latencyMs: res.latencyMs,
        extractedCount: 0,
        upsertedCount: 0,
        note: "Source temporairement inaccessible.",
        error: res.error || `HTTP ${res.status}`,
      });
    }
  }

  // Step 3: Live fetch SGG — Bulletin Officiel
  {
    const sggUrls = [
      "https://www.sgg.gov.ma/",
      "https://www.sgg.gov.ma/arabe/BulletinOfficiel.aspx",
    ];
    let combinedDocs: MoroccanLegalDocument[] = [];
    let bestStatus = 0;
    let totalLatency = 0;
    let anyReachable = false;
    const errors: string[] = [];

    for (const sUrl of sggUrls) {
      const res = await fetchWithRetry(sUrl);
      totalLatency += res.latencyMs;
      if (res.ok) {
        anyReachable = true;
        bestStatus = res.status;
        combinedDocs = combinedDocs.concat(
          parseSggBulletins(res.html, sUrl, new Date().toISOString())
        );
      } else {
        errors.push(`${sUrl}: ${res.error || `HTTP ${res.status}`}`);
      }
    }

    // Deduplicate by doc id
    const dedup = new Map<string, MoroccanLegalDocument>();
    for (const d of combinedDocs) dedup.set(d.id, d);
    const finalSgg = Array.from(dedup.values());
    let inserted = 0;
    for (const doc of finalSgg) {
      const u = await upsertLegalDocumentAsync(
        doc,
        `Synchronisation Bulletin Officiel SGG (${startedAt.slice(0, 10)})`
      );
      inserted++;
      upsertedCount++;
      if (u.versionRecorded) versionsRecorded++;
    }

    sources.push({
      name: "Secrétariat Général du Gouvernement (SGG — BO)",
      url: "https://www.sgg.gov.ma/",
      reachable: anyReachable,
      httpStatus: bestStatus,
      latencyMs: totalLatency,
      extractedCount: finalSgg.length,
      upsertedCount: inserted,
      note: anyReachable
        ? `${finalSgg.length} numéros du Bulletin Officiel vérifiés.`
        : "Impossible de joindre SGG.",
      error: errors.length > 0 && !anyReachable ? errors.join(" | ") : undefined,
    });
  }

  // Step 4: Live fetch Cour Constitutionnelle
  {
    const url = "https://www.cour-constitutionnelle.ma/";
    const res = await fetchWithRetry(url);
    if (res.ok) {
      const parsed = parseCourConstitutionnelle(res.html, new Date().toISOString());
      let inserted = 0;
      for (const doc of parsed) {
        const u = await upsertLegalDocumentAsync(
          doc,
          `Collecte décisions Cour Constitutionnelle (${startedAt.slice(0, 10)})`
        );
        inserted++;
        upsertedCount++;
        if (u.versionRecorded) versionsRecorded++;
      }
      sources.push({
        name: "Cour Constitutionnelle du Royaume du Maroc",
        url,
        reachable: true,
        httpStatus: res.status,
        latencyMs: res.latencyMs,
        extractedCount: parsed.length,
        upsertedCount: inserted,
        note: `${parsed.length} décisions constitutionnelles vérifiées.`,
      });
    } else {
      sources.push({
        name: "Cour Constitutionnelle du Royaume du Maroc",
        url,
        reachable: false,
        httpStatus: res.status,
        latencyMs: res.latencyMs,
        extractedCount: 0,
        upsertedCount: 0,
        note: "Portail Cour Constitutionnelle inaccessible.",
        error: res.error || `HTTP ${res.status}`,
      });
    }
  }

  // Step 5: Probe Ministère de la Justice & CSPJ / Juriscassation availability
  {
    const probes = [
      {
        name: "Ministère de la Justice (Portail institutionnel)",
        url: "https://www.justice.gov.ma/",
      },
      {
        name: "CSPJ — Cour de Cassation (Juriscassation)",
        url: "https://juriscassation.cspj.ma/",
      },
    ];
    for (const p of probes) {
      const res = await fetchWithRetry(p.url, 8000);
      const isSpa =
        p.url.includes("juriscassation") &&
        res.ok &&
        !/قرار\s+عدد/i.test(res.html);
      sources.push({
        name: p.name,
        url: p.url,
        reachable: res.ok,
        httpStatus: res.status,
        latencyMs: res.latencyMs,
        extractedCount: 0,
        upsertedCount: 0,
        note: res.ok
          ? isSpa
            ? "Portail actif (application dynamique SPA — lien officiel référencé sans fabrication d'arrêts)."
            : "Portail officiel vérifié et accessible."
          : "Source temporairement inaccessible.",
        error: res.ok ? undefined : res.error || `HTTP ${res.status}`,
      });
    }
  }

  const reachableCount = sources.filter((s) => s.reachable).length;
  const logStatus: LegalSyncLogEntry["status"] =
    reachableCount === 0
      ? "error"
      : reachableCount < sources.length
      ? "partial"
      : "success";

  const { total } = await queryLegalDocumentsAsync({ limit: 1 });
  const finishedAt = new Date().toISOString();
  const logEntry: LegalSyncLogEntry = {
    id: `lsync-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    trigger,
    triggeredBy,
    startedAt,
    finishedAt,
    status: logStatus,
    totalDocuments: total,
    upsertedCount,
    versionsRecorded,
    sources,
  };

  if (!isSupabaseRpcConfigured()) {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    const prev = fs.existsSync(LOCAL_LOGS_PATH)
      ? (JSON.parse(fs.readFileSync(LOCAL_LOGS_PATH, "utf-8")) as LegalSyncLogEntry[])
      : [];
    prev.unshift(logEntry);
    fs.writeFileSync(
      LOCAL_LOGS_PATH,
      JSON.stringify(prev.slice(0, 40), null, 2),
      "utf-8"
    );
  } else {
    await callAvocatProRpc("add_legal_sync_log", {
      id: logEntry.id,
      status: logEntry.status,
      data: logEntry,
    });
  }

  // Update platformConfig.legalLibraryLastSyncAt
  try {
    const saas = await readSaasStateAsync();
    saas.platformConfig.legalLibraryLastSyncAt = finishedAt;
    await savePlatformConfigAsync(saas.platformConfig);
    await recordAuditLogAsync({
      actorEmail: triggeredBy,
      action: "LEGAL_LIBRARY_SYNC",
      target: "Bibliothèque Juridique Marocaine",
      details: `${upsertedCount} textes vérifiés, ${versionsRecorded} nouvelle(s) version(s), ${reachableCount}/${sources.length} sources officielles joignables.`,
    });
  } catch {
    // non-fatal
  }

  return logEntry;
}

export async function searchLegalLibraryForAiAsync(
  query: string,
  limit = 6
): Promise<MoroccanLegalDocument[]> {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9\u0600-\u06FF.-]+/i)
    .filter((t) => t.length >= 3)
    .slice(0, 6);

  const { items: all } = await queryLegalDocumentsAsync({ limit: 150 });
  if (tokens.length === 0) return all.slice(0, limit);

  const scored = all
    .map((doc) => {
      const hay = `${doc.titleFr} ${doc.titleAr} ${doc.referenceNumber} ${doc.category} ${doc.summaryFr} ${doc.summaryAr} ${(doc.keywords || []).join(" ")}`.toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += tok.length >= 5 ? 3 : 2;
      }
      const detectedCat: MoroccanLegalCategory = classifyMoroccanLegalCategory(query);
      if (doc.category === detectedCat) score += 3;
      return { doc, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    return all.slice(0, Math.min(4, limit));
  }
  return scored.slice(0, limit).map((x) => x.doc);
}
