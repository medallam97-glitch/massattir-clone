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
  channel: "appel" | "email" | "reunion" | "courrier" | "whatsapp" | "automatique" | "note";
  text: string;
  author: string;
}

export interface CabinetDossier extends TrackedDossier {
  internalRef: string; // e.g. #101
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
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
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

// Vercel's filesystem is read-only except /tmp (ephemeral per instance)
const DATA_DIR = process.env.VERCEL
  ? path.join("/tmp", "massattir-data")
  : path.join(process.cwd(), "data");
const FULL_DB_PATH = path.join(DATA_DIR, "cabinet-full.json");

function offsetDate(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function makeToken(): string {
  return crypto.randomBytes(8).toString("hex");
}

async function buildInitialCabinetData(): Promise<FullCabinetData> {
  const now = new Date().toISOString();

  const client1: CabinetClient = {
    id: "cli-1",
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
    portalToken: "demo-client-meknes",
    createdAt: offsetDate(-30),
  };

  const client2: CabinetClient = {
    id: "cli-2",
    fullName: "Sté Atlas Négoce & Services SARL",
    type: "personne_morale",
    cinOrRc: "RC 418920 — Casablanca",
    phone: "+212 5 22 94 11 08",
    whatsapp: "212661904412",
    email: "direction@atlasnegoce.ma",
    address: "Bd d'Anfa, Résidence Al Amal, Casablanca",
    nationality: "Marocaine",
    profession: "Import / Distribution",
    hasFeeAgreement: true,
    portalToken: "demo-client-atlas",
    createdAt: offsetDate(-18),
  };

  // Fetch REAL live dossier from mahakim.ma (2024/1201/1 @ TPI Meknès) for seed #1!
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
        title: live.dossier.subjectAr || "اداء تعويض — مدني متنوع",
        clientId: client1.id,
        clientName: client1.fullName,
        opposingParty: live.dossier.parties[1]?.fullNameAr || "بلبشير عبد الاله",
        stage: "juge",
        degree: "1ere_instance",
        ownership: "personnel",
        responsibleLawyer: "Me Otmane Bourzah",
        agreedFees: 12000,
        hasFeeAgreement: false,
        portalToken: "dossier-101-live",
        redactionStatus: "a_rediger",
        redactionNote: "Préparer les conclusions récapitulatives et vérifier le délai d'appel (Art. 134 CPC)",
        importedAt: now,
        lastSyncedAt: now,
        hasUnreadUpdate: false,
        notes: [
          {
            id: "n-1",
            text: "Dossier synchronisé en direct depuis le portail mahakim.ma (ID interne vérifié).",
            createdAt: now,
            author: "Me Otmane Bourzah",
          },
        ],
        accounting: [
          {
            id: "acc-1",
            date: offsetDate(-20),
            kind: "frais",
            label: "Taxe judiciaire & timbres d'enregistrement",
            amount: 850,
            billed: true,
          },
          {
            id: "acc-2",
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
            text: "Synchronisation live réussie avec mahakim.ma — audiences, parties et avocats récupérés.",
            author: "Système Mahakim",
          },
        ],
      };
    }
  } catch {
    // fallback below if offline
  }

  const dossiers: CabinetDossier[] = [];
  if (realDossier1) {
    dossiers.push(realDossier1);
  }

  // Add second active dossier (with upcoming hearing for Rôle du Jour & Agenda de Rédaction!)
  dossiers.push({
    id: "mahakim-163-2025-1401-159",
    fullNumber: "2025/1401/159",
    year: "2025",
    caseCode: "1401",
    caseNumber: "159",
    courtId: "163",
    appealCourtId: "160",
    courtNameAr: "المحكمة الابتدائية بالحاجب",
    courtNameFr: "TPI d'El Hajeb",
    courtLevel: "first_instance",
    natureAr: "عقاري (إنهاء حالة الشياع)",
    natureFr: "Immobilier (Sortie d'indivision)",
    subjectAr: "إنهاء حالة الشياع والقسمة القضائية",
    chamberAr: "الغرفة العقارية 1",
    chamberFr: "1ère Chambre Immobilière",
    judgeAr: "ذ. رشيد الإدريسي",
    judgeFr: "M. Rachid El Idrissi",
    registrationDate: offsetDate(-52),
    statusAr: "في طور الجلسات — تأخير لإعداد مذكرة التعقيب",
    statusFr: "En audience — Renvoi pour mémoire en réplique",
    nextHearingDate: offsetDate(3),
    hearings: [
      {
        id: "h-159-1",
        date: offsetDate(-14),
        time: "09:30",
        chamberAr: "الغرفة العقارية 1",
        chamberFr: "1ère Chambre Immobilière",
        decisionAr: "إدلاء بالخبرة العقارية وتأخير الملف للتعقيب وتقديم المستنتجات",
        decisionFr: "Dépôt du rapport d'expertise foncière — renvoi pour réplique et conclusions",
        nextHearingDate: offsetDate(3),
      },
      {
        id: "h-159-2",
        date: offsetDate(-38),
        time: "09:00",
        chamberAr: "الغرفة العقارية 1",
        chamberFr: "1ère Chambre Immobilière",
        decisionAr: "حكم تمهيدي بإجراء خبرة عقارية لتحديد قابلية العقار للقسمة العينية",
        decisionFr: "Jugement avant-dire-droit ordonnant une expertise de divisibilité",
        nextHearingDate: offsetDate(-14),
      },
    ],
    parties: [
      {
        roleAr: "مدعي",
        roleFr: "Demandeur",
        fullNameAr: client2.fullName,
        fullNameFr: client2.fullName,
        lawyerAr: "الأستاذ عثمان بورزاح (هيئة مكناس)",
        lawyerFr: "Me Otmane Bourzah (Barreau de Meknès)",
      },
      {
        roleAr: "مدعى عليه",
        roleFr: "Défendeur",
        fullNameAr: "شركة النور العقارية ومن معها",
        fullNameFr: "Sté Ennour Immobilier et consorts",
        lawyerAr: "الأستاذ حسن بوعزة",
        lawyerFr: "Me Hassan Bouazza",
      },
    ],
    notifications: [],
    sourceMode: "live_mahakim",
    sourceDiagnostics: {
      attemptedUrl: "https://www.mahakim.ma/middleware/api/SuiviDossiers/CarteDossier",
      liveReachable: true,
      latencyMs: 210,
      note: "Dossier actif du cabinet rattaché à TPI El Hajeb (idJuridiction=163).",
      fetchedAt: now,
    },
    syncHash: "seed-159-elhajeb",
    internalRef: "#102",
    title: "إنهاء حالة الشياع — عقار الحاجب",
    clientId: client2.id,
    clientName: client2.fullName,
    opposingParty: "شركة النور العقارية ومن معها",
    stage: "en_audience",
    degree: "1ere_instance",
    ownership: "personnel",
    responsibleLawyer: "Me Otmane Bourzah",
    agreedFees: 18000,
    hasFeeAgreement: true,
    portalToken: "dossier-102-elhajeb",
    redactionStatus: "a_rediger",
    redactionNote: "Rédiger le mémoire après expertise foncière avant l'audience",
    importedAt: now,
    lastSyncedAt: now,
    hasUnreadUpdate: true,
    lastDiffSummaryAr: "تم تحديد جلسة قادمة بعد إيداع تقرير الخبرة العقارية",
    lastDiffSummaryFr: "Prochaine audience fixée suite au dépôt du rapport d'expertise",
    notes: [],
    accounting: [
      {
        id: "acc-3",
        date: offsetDate(-10),
        kind: "frais",
        label: "Consignation frais d'expertise foncière",
        amount: 3500,
        billed: false,
      },
    ],
    journal: [
      {
        id: "j-2",
        date: offsetDate(-2),
        channel: "whatsapp",
        text: "Rappel d'audience envoyé au client via WhatsApp.",
        author: "Me Otmane Bourzah",
      },
    ],
  });

  const invHt = 10000;
  const invTva = invHt * 0.1; // 10% TVA avocats au Maroc (ou 20% configurable)
  const invTtc = invHt + invTva;

  const inv2Ht = 6000;
  const inv2Tva = inv2Ht * 0.1;
  const inv2Ttc = inv2Ht + inv2Tva;

  return {
    settings: {
      lawyerName: "Me Otmane Bourzah",
      lawyerEmail: "contact@cabinet-exemple.ma",
      lawyerPhone: "+212 6 61 00 00 00",
      cabinetName: "Cabinet Me Otmane Bourzah",
      barreau: "Barreau de Meknès",
      city: "Meknès",
      address: "Avenue Hassan II, Immeuble Al Fath, Meknès",
      ice: "002849103000047",
      tvaRate: 10,
      invoicePrefix: "NH-2026-",
      barCardVerified: true,
      planTier: "complet",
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
    clients: [client1, client2],
    dossiers,
    consultations: [
      {
        id: "cons-1",
        clientName: "M. Karim Tazi",
        subject: "Analyse d'un bail commercial (Loi 49-16) & indemnité d'éviction",
        date: offsetDate(1),
        status: "en_etude",
        fee: 1500,
        notes: "Contrat de bail reçu — avis écrit à livrer sous 48h.",
      },
    ],
    tasks: [
      {
        id: "tsk-1",
        title: "Déposer mémoire après expertise — TPI El Hajeb (#102)",
        dossierRef: "#102",
        dossierId: "mahakim-163-2025-1401-159",
        dueDate: offsetDate(2),
        status: "en_cours",
        isLegalDeadline: true,
        assignee: "Me Otmane Bourzah",
      },
      {
        id: "tsk-2",
        title: "Faire signer la convention d'honoraires (Art. 54 Loi 66.23) — #101",
        dossierRef: "#101",
        dossierId: realDossier1?.id,
        dueDate: offsetDate(4),
        status: "en_attente",
        isLegalDeadline: false,
        assignee: "Me Otmane Bourzah",
      },
    ],
    appointments: [
      {
        id: "apt-1",
        title: "Réunion préparation plaidoirie — Sté Atlas Négoce",
        clientName: client2.fullName,
        date: offsetDate(0),
        time: "15:30",
        location: "Cabinet — Meknès",
        notes: "Vérification des pièces originales et calcul des dépens.",
      },
      {
        id: "apt-2",
        title: "Signature convention d'honoraires — M. Driss Harraz",
        clientName: client1.fullName,
        date: offsetDate(2),
        time: "11:00",
        location: "Cabinet — Meknès",
        notes: "Conformité Art. 54 Loi 66.23",
      },
    ],
    invoices: [
      {
        id: "inv-1",
        number: "NH-2026-001",
        kind: "honoraires",
        clientId: client2.id,
        clientName: client2.fullName,
        dossierRef: "#102",
        dossierId: "mahakim-163-2025-1401-159",
        issueDate: offsetDate(-12),
        dueDate: offsetDate(18),
        items: [
          {
            description: "Honoraires 1ère instance — Procédure immobilière TPI El Hajeb",
            amountHt: 10000,
          },
        ],
        amountHt: invHt,
        tvaRate: 10,
        amountTva: invTva,
        amountTtc: invTtc,
        amountInWordsFr: formatMadAmountInWordsFr(invTtc),
        amountInWordsAr: formatMadAmountInWordsAr(invTtc),
        status: "payee",
        paidAt: offsetDate(-5),
      },
      {
        id: "inv-2",
        number: "NH-2026-002",
        kind: "honoraires",
        clientId: client1.id,
        clientName: client1.fullName,
        dossierRef: "#101",
        dossierId: realDossier1?.id,
        issueDate: offsetDate(-8),
        dueDate: offsetDate(7),
        items: [
          {
            description: "Provision d'honoraires — Affaire civile TPI Meknès (2024/1201/1)",
            amountHt: 6000,
          },
        ],
        amountHt: inv2Ht,
        tvaRate: 10,
        amountTva: inv2Tva,
        amountTtc: inv2Ttc,
        amountInWordsFr: formatMadAmountInWordsFr(inv2Ttc),
        amountInWordsAr: formatMadAmountInWordsAr(inv2Ttc),
        status: "non_payee",
      },
    ],
    documents: [
      {
        id: "doc-1",
        title: "Rapport d'expertise foncière — Dossier 2025/1401/159",
        category: "piece",
        dossierRef: "#102",
        dossierId: "mahakim-163-2025-1401-159",
        createdAt: offsetDate(-5),
        contentPreview: "Rapport technique déposé au greffe du TPI d'El Hajeb concluant à la divisibilité du titre foncier.",
      },
      {
        id: "doc-2",
        title: "Jugement N° 757 — TPI Meknès (2024/1201/1)",
        category: "jugement",
        dossierRef: "#101",
        dossierId: realDossier1?.id,
        createdAt: offsetDate(-2),
        contentPreview: "Extrait synchronisé depuis Mahakim.ma : حكم قطعي رقم 757.",
      },
    ],
    templates: DEFAULT_LEGAL_TEMPLATES,
    professionals: [
      {
        id: "pro-1",
        fullName: "Me Abdelkrim Benjelloun",
        role: "commissaire_judiciaire",
        city: "Meknès / El Hajeb",
        phone: "+212 6 62 11 45 70",
        email: "huissier.benjelloun@exemple.ma",
        specialty: "Notifications & Constats immobiliers",
      },
      {
        id: "pro-2",
        fullName: "M. Said El Alaoui",
        role: "expert_judiciaire",
        city: "Meknès",
        phone: "+212 6 61 73 20 15",
        email: "expert.alaoui@exemple.ma",
        specialty: "Expertise foncière & topographique assermentée",
      },
      {
        id: "pro-3",
        fullName: "Mme Salma Berrada",
        role: "traducteur",
        city: "Rabat",
        phone: "+212 6 63 88 12 90",
        email: "traduction.berrada@exemple.ma",
        specialty: "Traduction assermentée AR / FR / EN",
      },
    ],
    team: [
      {
        id: "tm-1",
        fullName: "Me Otmane Bourzah",
        email: "contact@cabinet-exemple.ma",
        role: "avocat",
        online: true,
        canBilling: true,
        joinedAt: offsetDate(-60),
      },
      {
        id: "tm-2",
        fullName: "Me Sara El Amrani",
        email: "s.elamrani@cabinet-bourzah.ma",
        role: "collaborateur",
        online: false,
        canBilling: false,
        joinedAt: offsetDate(-25),
      },
    ],
    teamMessages: [
      {
        id: "msg-1",
        senderName: "Me Otmane Bourzah",
        senderInitials: "OB",
        text: "Bienvenue dans l'espace collaboratif Massattir — les synchronisations Mahakim.ma sont actives.",
        createdAt: now,
      },
    ],
    notifications: [
      {
        id: "notif-1",
        type: "mahakim",
        titleFr: "Nouvelle audience détectée sur Mahakim.ma (#102)",
        titleAr: "تم رصد جلسة جديدة على محاكم.ما (#102)",
        bodyFr: "TPI d'El Hajeb · Dossier 2025/1401/159 renvoyé pour mémoire en réplique.",
        bodyAr: "المحكمة الابتدائية بالحاجب · تأخير الملف 2025/1401/159 لإعداد مذكرة التعقيب.",
        createdAt: now,
        read: false,
      },
      {
        id: "notif-2",
        type: "delai",
        titleFr: "Convention d'honoraires manquante (Art. 54 Loi 66.23)",
        titleAr: "اتفاقية أتعاب غير موقعة (المادة 54 من القانون 66.23)",
        bodyFr: "Le dossier #101 ne dispose pas encore d'une convention d'honoraires signée.",
        bodyAr: "الملف رقم #101 لم يتم إرفاق اتفاقية الأتعاب الموقعة به بعد.",
        createdAt: now,
        read: false,
      },
    ],
    lastGlobalSyncAt: now,
  };
}

export async function readFullCabinetDb(): Promise<FullCabinetData> {
  try {
    if (fs.existsSync(FULL_DB_PATH)) {
      const raw = fs.readFileSync(FULL_DB_PATH, "utf-8");
      const parsed = JSON.parse(raw) as FullCabinetData;
      if (parsed && parsed.settings && Array.isArray(parsed.dossiers)) {
        return parsed;
      }
    }
  } catch {
    // re-seed if unreadable
  }

  const seeded = await buildInitialCabinetData();
  writeFullCabinetDb(seeded);
  return seeded;
}

export function writeFullCabinetDb(data: FullCabinetData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(FULL_DB_PATH, JSON.stringify(data, null, 2), "utf-8");
}

export function generatePortalToken(): string {
  return makeToken();
}
