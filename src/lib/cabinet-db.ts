import fs from "fs";
import path from "path";
import crypto from "crypto";
import { TrackedDossier, lookupMahakimDossier } from "./mahakim-adapter";
import {
  DEFAULT_LEGAL_TEMPLATES,
  LegalTemplate,
} from "./moroccan-legal-library";
import {
  formatMadAmountInWordsAr,
  formatMadAmountInWordsFr,
} from "./moroccan-money";
import { SaasUser, isPartnerUser } from "./saas-db";
import { callAvocatProRpc, isSupabaseRpcConfigured } from "./supabase-rpc";

export type DossierStage =
  | "en_preparation"
  | "en_procedure"
  | "en_audience"
  | "en_notification"
  | "en_execution"
  | "juge"
  | "archive";

export type DossierDegree = "1ere_instance" | "appel" | "cassation";

export interface CabinetSettings {
  lawyerName: string;
  lawyerEmail: string;
  lawyerPhone: string;
  cabinetName: string;
  barreau: string;
  city: string;
  address: string;
  ice: string;
  tvaRate: number;
  invoicePrefix: string;
  barCardVerified: boolean;
  planTier: "essentiel" | "avance" | "complet";
  deadlines: {
    cassationCivile: number;
    cassationPenale: number;
    oppositionAppel: number;
    appelAdministratif: number;
    appelCpc: number;
    appelCommerce: number;
    appelPenal: number;
    opposition1ereInstance: number;
  };
  notifyPrefs: {
    audiences: boolean;
    echeances: boolean;
    factures: boolean;
    actualites: boolean;
  };
}

export interface CabinetClient {
  id: string;
  fullName: string;
  type: "personne_physique" | "personne_morale";
  cinOrRc: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  nationality: string;
  profession: string;
  hasFeeAgreement: boolean;
  portalToken: string;
  createdAt: string;
}

export interface DossierAccountingEntry {
  id: string;
  date: string;
  kind: "honoraires" | "frais";
  label: string;
  amount: number;
  billed: boolean;
}

export interface DossierJournalEntry {
  id: string;
  date: string;
  channel:
    | "appel"
    | "email"
    | "reunion"
    | "courrier"
    | "whatsapp"
    | "automatique"
    | "note";
  text: string;
  author: string;
}

export interface CabinetDossier extends TrackedDossier {
  internalRef: string;
  title: string;
  clientId?: string;
  opposingParty: string;
  stage: DossierStage;
  degree: DossierDegree;
  ownership: "personnel" | "correspondance";
  responsibleLawyer: string;
  agreedFees: number;
  hasFeeAgreement: boolean;
  portalToken: string;
  redactionStatus?: "a_rediger" | "redige" | "none";
  redactionNote?: string;
  notes: Array<{ id: string; text: string; createdAt: string; author: string }>;
  accounting: DossierAccountingEntry[];
  journal: DossierJournalEntry[];
}

export interface CabinetConsultation {
  id: string;
  clientName: string;
  subject: string;
  date: string;
  status: "en_attente" | "en_etude" | "livrable" | "livree" | "archivee";
  fee: number;
  notes: string;
}

export interface CabinetProcedureTask {
  id: string;
  title: string;
  dossierRef?: string;
  dossierId?: string;
  dueDate: string;
  status: "en_attente" | "en_cours" | "terminee" | "annulee";
  isLegalDeadline: boolean;
  assignee: string;
}

export interface CabinetAppointment {
  id: string;
  title: string;
  clientName: string;
  date: string;
  time: string;
  location: string;
  notes: string;
}

export interface CabinetInvoice {
  id: string;
  number: string;
  kind: "honoraires" | "frais";
  clientId?: string;
  clientName: string;
  dossierRef?: string;
  dossierId?: string;
  issueDate: string;
  dueDate: string;
  items: Array<{ description: string; amountHt: number }>;
  amountHt: number;
  tvaRate: number;
  amountTva: number;
  amountTtc: number;
  amountInWordsFr: string;
  amountInWordsAr: string;
  status: "brouillon" | "non_payee" | "payee" | "en_retard" | "annulee";
  paidAt?: string;
}

export interface CabinetDocument {
  id: string;
  title: string;
  category:
    | "piece"
    | "acte_redige"
    | "jugement"
    | "correspondance"
    | "partage_client"
    | "signe";
  dossierRef?: string;
  dossierId?: string;
  createdAt: string;
  contentPreview: string;
}

export interface JudicialProfessional {
  id: string;
  fullName: string;
  role:
    | "commissaire_judiciaire"
    | "expert_judiciaire"
    | "notaire"
    | "adoul"
    | "traducteur"
    | "confrere"
    | "greffe"
    | "autre";
  city: string;
  phone: string;
  email: string;
  specialty?: string;
}

export interface TeamMember {
  id: string;
  fullName: string;
  email: string;
  role: "avocat" | "collaborateur" | "stagiaire" | "secretaire";
  online: boolean;
  canBilling: boolean;
  joinedAt: string;
}

export interface TeamMessage {
  id: string;
  senderName: string;
  senderInitials: string;
  text: string;
  createdAt: string;
}

export interface CabinetNotification {
  id: string;
  type: "mahakim" | "audience" | "delai" | "facture" | "system";
  titleFr: string;
  titleAr: string;
  bodyFr: string;
  bodyAr: string;
  createdAt: string;
  read: boolean;
}

export interface FullCabinetData {
  ownerUserId?: string;
  settings: CabinetSettings;
  clients: CabinetClient[];
  dossiers: CabinetDossier[];
  consultations: CabinetConsultation[];
  tasks: CabinetProcedureTask[];
  appointments: CabinetAppointment[];
  invoices: CabinetInvoice[];
  documents: CabinetDocument[];
  templates: LegalTemplate[];
  professionals: JudicialProfessional[];
  team: TeamMember[];
  teamMessages: TeamMessage[];
  notifications: CabinetNotification[];
  lastGlobalSyncAt: string;
}

const DATA_DIR = process.env.VERCEL
  ? path.join("/tmp", "avocatpro-data")
  : path.join(process.cwd(), "data");
const CABINETS_DIR = path.join(DATA_DIR, "cabinets");

function offsetDate(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function makeToken(): string {
  return crypto.randomBytes(8).toString("hex");
}

function buildInitials(name: string): string {
  const parts = name
    .replace(/^Me\s+/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "AV";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function buildEmptyUserCabinetData(user: SaasUser): FullCabinetData {
  const now = new Date().toISOString();
  return {
    ownerUserId: user.id,
    settings: {
      lawyerName: user.fullName,
      lawyerEmail: user.email,
      lawyerPhone: user.phone || "",
      cabinetName: user.cabinetName || `Cabinet ${user.fullName}`,
      barreau: user.barreau || "Barreau du Maroc",
      city: user.city || "Casablanca",
      address: user.address || "",
      ice: user.ice || "",
      tvaRate: 10,
      invoicePrefix: "AVP-2026-",
      barCardVerified: Boolean(user.barCardVerified),
      planTier: user.planTier || "essentiel",
      deadlines: {
        cassationCivile: 30,
        cassationPenale: 10,
        oppositionAppel: 10,
        appelAdministratif: 30,
        appelCpc: 30,
        appelCommerce: 15,
        appelPenal: 10,
        opposition1ereInstance: 10,
      },
      notifyPrefs: {
        audiences: true,
        echeances: true,
        factures: true,
        actualites: true,
      },
    },
    clients: [],
    dossiers: [],
    consultations: [],
    tasks: [],
    appointments: [],
    invoices: [],
    documents: [],
    templates: DEFAULT_LEGAL_TEMPLATES,
    professionals: [],
    team: [
      {
        id: `tm-${user.id}`,
        fullName: user.fullName,
        email: user.email,
        role: "avocat",
        online: true,
        canBilling: true,
        joinedAt: user.createdAt || offsetDate(0),
      },
    ],
    teamMessages: [
      {
        id: `msg-welcome-${Date.now()}`,
        senderName: "AvocatPro",
        senderInitials: "AP",
        text: `Bienvenue ${user.fullName} sur votre espace AvocatPro. Importez un dossier depuis Mahakim.ma ou configurez votre entête, signature et cachet dans Paramètres.`,
        createdAt: now,
      },
    ],
    notifications: [
      {
        id: `notif-welcome-${Date.now()}`,
        type: "system",
        titleFr: "Espace AvocatPro initialisé",
        titleAr: "تم تهيئة فضاء AvocatPro الخاص بكم",
        bodyFr:
          "Votre cabinet privé est isolé et prêt. Vous pouvez personnaliser votre logo, signature et cachet dans Paramètres.",
        bodyAr:
          "مكتبكم الخاص جاهز ومعزول بالكامل. يمكنكم إضافة شعار المكتب والتوقيع والخاتم من الإعدادات.",
        createdAt: now,
        read: false,
      },
    ],
    lastGlobalSyncAt: now,
  };
}

async function buildPartnerStarterCabinetData(
  user: SaasUser
): Promise<FullCabinetData> {
  const now = new Date().toISOString();
  const base = buildEmptyUserCabinetData(user);

  const client1: CabinetClient = {
    id: "cli-partner-1",
    fullName: "حراز ادريس (M. Driss Harraz)",
    type: "personne_physique",
    cinOrRc: "D482910",
    phone: "+212 6 61 24 88 19",
    whatsapp: "212661248819",
    email: "d.harraz@exemple.ma",
    address: "Avenue Mohammed V, Meknès",
    nationality: "Marocaine",
    profession: "Commerçant",
    hasFeeAgreement: false,
    portalToken: `cli-${user.id.slice(0, 6)}-harraz`,
    createdAt: offsetDate(-30),
  };

  let realDossier1: CabinetDossier | null = null;
  try {
    const live = await lookupMahakimDossier({
      year: "2024",
      caseCode: "1201",
      caseNumber: "1",
      courtId: "161",
      appealCourtId: "160",
      courtNameAr: "المحكمة الابتدائية بمكناس",
      courtNameFr: "TPI de Meknès",
      courtLevel: "first_instance",
    });
    if (live.found && live.dossier) {
      realDossier1 = {
        ...live.dossier,
        internalRef: "#101",
        title: live.dossier.subjectAr || "أداء تعويض — مدني متنوع",
        clientId: client1.id,
        clientName: client1.fullName,
        opposingParty: live.dossier.parties[1]?.fullNameAr || "الطرف المدعى عليه",
        stage: "juge",
        degree: "1ere_instance",
        ownership: "personnel",
        responsibleLawyer: user.fullName,
        agreedFees: 12000,
        hasFeeAgreement: false,
        portalToken: `dos-${user.id.slice(0, 6)}-101`,
        redactionStatus: "a_rediger",
        redactionNote:
          "Vérifier le délai d'appel (Art. 134 CPC) et préparer la note de synthèse",
        importedAt: now,
        lastSyncedAt: now,
        hasUnreadUpdate: false,
        notes: [
          {
            id: "n-1",
            text: "Dossier synchronisé en direct depuis le portail mahakim.ma.",
            createdAt: now,
            author: user.fullName,
          },
        ],
        accounting: [
          {
            id: "acc-1",
            date: offsetDate(-15),
            kind: "honoraires",
            label: "Provision initiale d'honoraires (1ère instance)",
            amount: 6000,
            billed: true,
          },
        ],
        journal: [
          {
            id: "j-1",
            date: now,
            channel: "automatique",
            text: "Synchronisation live réussie avec mahakim.ma.",
            author: "Système Mahakim",
          },
        ],
      };
    }
  } catch {
    // non-fatal if mahakim timeout during cold start
  }

  const invHt = 6000;
  const invTva = 600;
  const invTtc = 6600;

  base.clients = [client1];
  base.dossiers = realDossier1 ? [realDossier1] : [];
  base.invoices = [
    {
      id: "inv-partner-1",
      number: "AVP-2026-001",
      kind: "honoraires",
      clientId: client1.id,
      clientName: client1.fullName,
      dossierRef: realDossier1?.internalRef || "#101",
      dossierId: realDossier1?.id,
      issueDate: offsetDate(-8),
      dueDate: offsetDate(7),
      items: [
        {
          description: "Provision d'honoraires — Affaire civile TPI Meknès (2024/1201/1)",
          amountHt: invHt,
        },
      ],
      amountHt: invHt,
      tvaRate: 10,
      amountTva: invTva,
      amountTtc: invTtc,
      amountInWordsFr: formatMadAmountInWordsFr(invTtc),
      amountInWordsAr: formatMadAmountInWordsAr(invTtc),
      status: "non_payee",
    },
  ];
  base.teamMessages = [
    {
      id: "msg-partner-init",
      senderName: user.fullName,
      senderInitials: buildInitials(user.fullName),
      text: "Bienvenue dans AvocatPro — votre espace Partenaire Permanent est connecté à Mahakim.ma et à la Bibliothèque Juridique Marocaine.",
      createdAt: now,
    },
  ];
  return base;
}

export async function readCabinetForUserAsync(
  user: SaasUser
): Promise<FullCabinetData> {
  const userId = user.id;

  if (!isSupabaseRpcConfigured()) {
    const filePath = path.join(CABINETS_DIR, `${userId}.json`);
    try {
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(
          fs.readFileSync(filePath, "utf-8")
        ) as FullCabinetData;
        if (parsed && parsed.settings && Array.isArray(parsed.dossiers)) {
          return parsed;
        }
      }
    } catch {
      // re-seed
    }

    const seeded = isPartnerUser(user)
      ? await buildPartnerStarterCabinetData(user)
      : buildEmptyUserCabinetData(user);
    await writeCabinetForUserAsync(userId, seeded);
    return seeded;
  }

  const res = await callAvocatProRpc<{
    found: boolean;
    data?: FullCabinetData | null;
  }>("get_cabinet", { userId });

  if (res.found && res.data && res.data.settings) {
    return {
      ...res.data,
      ownerUserId: userId,
      templates:
        Array.isArray(res.data.templates) && res.data.templates.length > 0
          ? res.data.templates
          : DEFAULT_LEGAL_TEMPLATES,
    };
  }

  const seeded = isPartnerUser(user)
    ? await buildPartnerStarterCabinetData(user)
    : buildEmptyUserCabinetData(user);
  await writeCabinetForUserAsync(userId, seeded);
  return seeded;
}

export async function writeCabinetForUserAsync(
  userId: string,
  data: FullCabinetData
): Promise<void> {
  const payload: FullCabinetData = { ...data, ownerUserId: userId };
  if (!isSupabaseRpcConfigured()) {
    if (!fs.existsSync(CABINETS_DIR)) {
      fs.mkdirSync(CABINETS_DIR, { recursive: true });
    }
    fs.writeFileSync(
      path.join(CABINETS_DIR, `${userId}.json`),
      JSON.stringify(payload, null, 2),
      "utf-8"
    );
    return;
  }

  await callAvocatProRpc("set_cabinet", { userId, data: payload });
}

export function generatePortalToken(): string {
  return makeToken();
}

export async function findCabinetByPortalTokenAsync(
  token: string
): Promise<FullCabinetData | null> {
  if (!token || token.length < 6) return null;

  if (!isSupabaseRpcConfigured()) {
    if (!fs.existsSync(CABINETS_DIR)) return null;
    for (const file of fs.readdirSync(CABINETS_DIR)) {
      if (!file.endsWith(".json")) continue;
      try {
        const parsed = JSON.parse(
          fs.readFileSync(path.join(CABINETS_DIR, file), "utf-8")
        ) as FullCabinetData;
        if (
          parsed.clients?.some((c) => c.portalToken === token) ||
          parsed.dossiers?.some((d) => d.portalToken === token)
        ) {
          return parsed;
        }
      } catch {
        // skip
      }
    }
    return null;
  }

  const url = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "");
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ""
  ).trim();
  const secret = (process.env.AVOCATPRO_DB_SECRET || "").trim();
  if (!url || !key || !secret) return null;

  try {
    const res = await fetch(`${url}/rest/v1/rpc/avocatpro_portal_lookup`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({ p_secret: secret, p_token: token }),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      found?: boolean;
      data?: FullCabinetData;
    };
    return json.found && json.data ? json.data : null;
  } catch {
    return null;
  }
}
