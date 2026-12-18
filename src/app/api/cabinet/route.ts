import { NextRequest, NextResponse } from "next/server";
import {
  requireActiveAccessUserAsync,
  requireAuthenticatedUserAsync,
} from "@/lib/api-auth";
import {
  CabinetAppointment,
  CabinetClient,
  CabinetConsultation,
  CabinetDocument,
  CabinetDossier,
  CabinetInvoice,
  CabinetProcedureTask,
  DossierDegree,
  DossierStage,
  JudicialProfessional,
  generatePortalToken,
  readCabinetForUserAsync,
  writeCabinetForUserAsync,
} from "@/lib/cabinet-db";
import { MahakimDossier, lookupMahakimDossier } from "@/lib/mahakim-adapter";
import {
  formatMadAmountInWordsAr,
  formatMadAmountInWordsFr,
} from "@/lib/moroccan-money";
import { listUserAssetsAsync, saveUserAsync } from "@/lib/saas-db";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAuthenticatedUserAsync();
  if (!auth.ok) return auth.response;

  const [db, assets] = await Promise.all([
    readCabinetForUserAsync(auth.user),
    listUserAssetsAsync(auth.user.id),
  ]);
  return NextResponse.json({
    ...db,
    userAssets: assets,
  });
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireActiveAccessUserAsync();
    if (!auth.ok) return auth.response;

    const body = (await request.json()) as {
      action: string;
      payload?: Record<string, unknown>;
    };
    const db = await readCabinetForUserAsync(auth.user);
    const p = (body.payload || {}) as Record<string, unknown>;
    const now = new Date().toISOString();

    switch (body.action) {
      case "createClient": {
        const client: CabinetClient = {
          id: `cli-${Date.now()}`,
          fullName: String(p.fullName || "").trim(),
          type:
            p.type === "personne_morale" ? "personne_morale" : "personne_physique",
          cinOrRc: String(p.cinOrRc || "").trim(),
          phone: String(p.phone || "").trim(),
          whatsapp: String(p.whatsapp || p.phone || "").replace(/\D/g, ""),
          email: String(p.email || "").trim(),
          address: String(p.address || "").trim(),
          nationality: String(p.nationality || "Marocaine").trim(),
          profession: String(p.profession || "").trim(),
          hasFeeAgreement: Boolean(p.hasFeeAgreement),
          portalToken: generatePortalToken(),
          createdAt: now.slice(0, 10),
        };
        if (!client.fullName) {
          return NextResponse.json({ error: "Client name required" }, { status: 400 });
        }
        db.clients.unshift(client);
        break;
      }

      case "deleteClient": {
        const id = String(p.id || "");
        db.clients = db.clients.filter((c) => c.id !== id);
        break;
      }

      case "importMahakimDossier": {
        const m = p.dossier as MahakimDossier;
        if (!m?.id) {
          return NextResponse.json({ error: "Invalid dossier" }, { status: 400 });
        }
        const existingIdx = db.dossiers.findIndex((d) => d.id === m.id);
        const clientId = p.clientId ? String(p.clientId) : undefined;
        const linkedClient = db.clients.find((c) => c.id === clientId);
        const clientName =
          linkedClient?.fullName ||
          (p.clientName ? String(p.clientName) : undefined) ||
          m.parties[0]?.fullNameAr;

        if (existingIdx >= 0) {
          db.dossiers[existingIdx] = {
            ...db.dossiers[existingIdx],
            ...m,
            clientId: clientId ?? db.dossiers[existingIdx].clientId,
            clientName: clientName ?? db.dossiers[existingIdx].clientName,
            lastSyncedAt: now,
            hasUnreadUpdate: false,
          };
        } else {
          const nextNum = 101 + db.dossiers.length;
          const newDossier: CabinetDossier = {
            ...m,
            internalRef: `#${nextNum}`,
            title: String(p.title || m.subjectAr || m.natureAr || m.fullNumber),
            clientId,
            clientName,
            opposingParty: m.parties[1]?.fullNameAr || "—",
            stage: m.nextHearingDate ? "en_audience" : "en_procedure",
            degree: m.courtLevel === "appeal" ? "appel" : "1ere_instance",
            ownership: "personnel",
            responsibleLawyer: db.settings.lawyerName,
            agreedFees: Number(p.agreedFees || 0),
            hasFeeAgreement: Boolean(p.hasFeeAgreement),
            portalToken: generatePortalToken(),
            redactionStatus: m.nextHearingDate ? "a_rediger" : "none",
            redactionNote: m.nextHearingDate
              ? "Préparer les conclusions avant la prochaine audience Mahakim.ma"
              : undefined,
            importedAt: now,
            lastSyncedAt: now,
            hasUnreadUpdate: false,
            notes: [],
            accounting: [],
            journal: [
              {
                id: `j-${Date.now()}`,
                date: now,
                channel: "automatique",
                text: `Importé en direct depuis Mahakim.ma (${m.fullNumber} — ${m.courtNameAr}).`,
                author: db.settings.lawyerName,
              },
            ],
          };
          db.dossiers.unshift(newDossier);
        }
        break;
      }

      case "createManualDossier": {
        const nextNum = 101 + db.dossiers.length;
        const year = String(p.year || new Date().getFullYear());
        const caseCode = String(p.caseCode || "1201");
        const caseNumber = String(p.caseNumber || nextNum);
        const courtId = String(p.courtId || "161");
        const clientId = p.clientId ? String(p.clientId) : undefined;
        const client = db.clients.find((c) => c.id === clientId);
        const newDossier: CabinetDossier = {
          id: `cab-${Date.now()}`,
          fullNumber: `${year}/${caseCode}/${caseNumber}`,
          year,
          caseCode,
          caseNumber,
          courtId,
          courtNameAr: String(p.courtNameAr || "المحكمة الابتدائية بمكناس"),
          courtNameFr: String(p.courtNameFr || p.courtNameAr || "TPI"),
          courtLevel: p.degree === "appel" ? "appeal" : "first_instance",
          natureAr: String(p.nature || "مدني متنوع"),
          natureFr: String(p.nature || "Civil"),
          chamberAr: String(p.chamber || "الغرفة الأولى"),
          chamberFr: String(p.chamber || "1ère Chambre"),
          judgeAr: String(p.judge || "غير محدد"),
          judgeFr: String(p.judge || "Non renseigné"),
          registrationDate: now.slice(0, 10),
          statusAr: "ملف جديد قيد التحضير",
          statusFr: "Nouveau dossier en préparation",
          nextHearingDate: p.nextHearingDate
            ? String(p.nextHearingDate)
            : undefined,
          hearings: [],
          parties: [
            {
              roleAr: "مدعي",
              roleFr: "Demandeur",
              fullNameAr: client?.fullName || String(p.clientName || "—"),
              fullNameFr: client?.fullName || String(p.clientName || "—"),
              lawyerAr: db.settings.lawyerName,
              lawyerFr: db.settings.lawyerName,
            },
            {
              roleAr: "مدعى عليه",
              roleFr: "Défendeur",
              fullNameAr: String(p.opposingParty || "—"),
              fullNameFr: String(p.opposingParty || "—"),
              lawyerAr: "—",
              lawyerFr: "—",
            },
          ],
          notifications: [],
          sourceMode: "live_mahakim",
          sourceDiagnostics: {
            attemptedUrl: "manual",
            liveReachable: true,
            latencyMs: 0,
            note: "Créé au cabinet — prêt pour synchronisation Mahakim.ma",
            fetchedAt: now,
          },
          syncHash: `manual-${Date.now()}`,
          internalRef: `#${nextNum}`,
          title: String(p.title || `Dossier ${year}/${caseCode}/${caseNumber}`),
          clientId,
          clientName: client?.fullName || String(p.clientName || ""),
          opposingParty: String(p.opposingParty || "—"),
          stage: (p.stage as DossierStage) || "en_preparation",
          degree: (p.degree as DossierDegree) || "1ere_instance",
          ownership:
            p.ownership === "correspondance" ? "correspondance" : "personnel",
          responsibleLawyer: String(
            p.responsibleLawyer || db.settings.lawyerName
          ),
          agreedFees: Number(p.agreedFees || 0),
          hasFeeAgreement: Boolean(p.hasFeeAgreement),
          portalToken: generatePortalToken(),
          redactionStatus: "none",
          importedAt: now,
          lastSyncedAt: now,
          hasUnreadUpdate: false,
          notes: [],
          accounting: [],
          journal: [
            {
              id: `j-${Date.now()}`,
              date: now,
              channel: "automatique",
              text: "Ouverture du dossier au cabinet.",
              author: db.settings.lawyerName,
            },
          ],
        };
        db.dossiers.unshift(newDossier);
        break;
      }

      case "updateDossier": {
        const id = String(p.id || "");
        const idx = db.dossiers.findIndex((d) => d.id === id);
        if (idx >= 0) {
          const cur = db.dossiers[idx];
          db.dossiers[idx] = {
            ...cur,
            stage: (p.stage as DossierStage) ?? cur.stage,
            degree: (p.degree as DossierDegree) ?? cur.degree,
            hasFeeAgreement:
              typeof p.hasFeeAgreement === "boolean"
                ? p.hasFeeAgreement
                : cur.hasFeeAgreement,
            agreedFees:
              typeof p.agreedFees === "number" ? p.agreedFees : cur.agreedFees,
            redactionStatus:
              (p.redactionStatus as CabinetDossier["redactionStatus"]) ??
              cur.redactionStatus,
            hasUnreadUpdate:
              typeof p.hasUnreadUpdate === "boolean"
                ? p.hasUnreadUpdate
                : cur.hasUnreadUpdate,
            clientName:
              typeof p.clientName === "string" ? p.clientName : cur.clientName,
          };
        }
        break;
      }

      case "deleteDossier": {
        const id = String(p.id || "");
        db.dossiers = db.dossiers.filter((d) => d.id !== id);
        break;
      }

      case "syncDossiers": {
        const targetId = p.dossierId ? String(p.dossierId) : null;
        let updatedCount = 0;
        for (let i = 0; i < db.dossiers.length; i++) {
          const cur = db.dossiers[i];
          if (targetId && cur.id !== targetId) continue;
          if (!/^\d+$/.test(String(cur.courtId))) continue;

          const res = await lookupMahakimDossier({
            year: cur.year,
            caseCode: cur.caseCode,
            caseNumber: cur.caseNumber,
            courtId: cur.courtId,
            courtNameAr: cur.courtNameAr,
            courtNameFr: cur.courtNameFr,
            courtLevel: cur.courtLevel,
            appealCourtId: cur.appealCourtId,
          });
          if (res.found && res.dossier) {
            const changed = res.dossier.syncHash !== cur.syncHash;
            if (changed) updatedCount++;
            db.dossiers[i] = {
              ...cur,
              ...res.dossier,
              id: cur.id,
              internalRef: cur.internalRef,
              title: cur.title,
              clientId: cur.clientId,
              clientName: cur.clientName,
              opposingParty: cur.opposingParty,
              stage: cur.stage,
              degree: cur.degree,
              ownership: cur.ownership,
              responsibleLawyer: cur.responsibleLawyer,
              agreedFees: cur.agreedFees,
              hasFeeAgreement: cur.hasFeeAgreement,
              portalToken: cur.portalToken,
              redactionStatus: cur.redactionStatus,
              redactionNote: cur.redactionNote,
              notes: cur.notes,
              accounting: cur.accounting,
              journal: changed
                ? [
                    {
                      id: `j-${Date.now()}`,
                      date: now,
                      channel: "automatique",
                      text: `Mise à jour détectée sur Mahakim.ma : ${res.dossier.statusAr}`,
                      author: "Système Mahakim",
                    },
                    ...cur.journal,
                  ]
                : cur.journal,
              lastSyncedAt: now,
              hasUnreadUpdate: changed ? true : cur.hasUnreadUpdate,
            };
          }
        }
        if (!targetId) db.lastGlobalSyncAt = now;
        await writeCabinetForUserAsync(auth.user.id, db);
        return NextResponse.json({ db, updatedCount });
      }

      case "addDossierNote": {
        const d = db.dossiers.find((x) => x.id === String(p.dossierId || ""));
        if (d && String(p.text || "").trim()) {
          d.notes.unshift({
            id: `n-${Date.now()}`,
            text: String(p.text).trim(),
            createdAt: now,
            author: db.settings.lawyerName,
          });
        }
        break;
      }

      case "addDossierAccounting": {
        const d = db.dossiers.find((x) => x.id === String(p.dossierId || ""));
        if (d) {
          d.accounting.unshift({
            id: `acc-${Date.now()}`,
            date: String(p.date || now.slice(0, 10)),
            kind: p.kind === "frais" ? "frais" : "honoraires",
            label: String(p.label || "Opération"),
            amount: Number(p.amount || 0),
            billed: Boolean(p.billed),
          });
        }
        break;
      }

      case "addDossierJournal": {
        const d = db.dossiers.find((x) => x.id === String(p.dossierId || ""));
        if (d && String(p.text || "").trim()) {
          d.journal.unshift({
            id: `j-${Date.now()}`,
            date: now,
            channel:
              (p.channel as CabinetDossier["journal"][number]["channel"]) ||
              "note",
            text: String(p.text).trim(),
            author: db.settings.lawyerName,
          });
        }
        break;
      }

      case "addHearing": {
        const d = db.dossiers.find((x) => x.id === String(p.dossierId || ""));
        if (d && String(p.date || "").trim()) {
          const date = String(p.date);
          d.hearings.unshift({
            id: `h-${Date.now()}`,
            date,
            time: String(p.time || "09:00"),
            chamberAr: String(p.chamber || d.chamberAr),
            chamberFr: String(p.chamber || d.chamberFr),
            decisionAr: String(p.decision || "جلسة مبرمجة"),
            decisionFr: String(p.decision || "Audience programmée"),
            nextHearingDate: p.nextHearingDate
              ? String(p.nextHearingDate)
              : undefined,
          });
          d.nextHearingDate = p.nextHearingDate ? String(p.nextHearingDate) : date;
          d.stage = "en_audience";
        }
        break;
      }

      case "createConsultation": {
        const item: CabinetConsultation = {
          id: `cons-${Date.now()}`,
          clientName: String(p.clientName || "").trim(),
          subject: String(p.subject || "").trim(),
          date: String(p.date || now.slice(0, 10)),
          status: (p.status as CabinetConsultation["status"]) || "en_attente",
          fee: Number(p.fee || 0),
          notes: String(p.notes || ""),
        };
        if (item.clientName && item.subject) {
          db.consultations.unshift(item);
        }
        break;
      }

      case "createTask": {
        const task: CabinetProcedureTask = {
          id: `tsk-${Date.now()}`,
          title: String(p.title || "").trim(),
          dossierRef: p.dossierRef ? String(p.dossierRef) : undefined,
          dossierId: p.dossierId ? String(p.dossierId) : undefined,
          dueDate: String(p.dueDate || now.slice(0, 10)),
          status: "en_attente",
          isLegalDeadline: Boolean(p.isLegalDeadline),
          assignee: String(p.assignee || db.settings.lawyerName),
        };
        if (task.title) db.tasks.unshift(task);
        break;
      }

      case "toggleTaskStatus": {
        const t = db.tasks.find((x) => x.id === String(p.id || ""));
        if (t) {
          t.status = t.status === "terminee" ? "en_cours" : "terminee";
        }
        break;
      }

      case "createAppointment": {
        const apt: CabinetAppointment = {
          id: `apt-${Date.now()}`,
          title: String(p.title || "").trim(),
          clientName: String(p.clientName || "").trim(),
          date: String(p.date || now.slice(0, 10)),
          time: String(p.time || "10:00"),
          location: String(p.location || `Cabinet — ${db.settings.city}`),
          notes: String(p.notes || ""),
        };
        if (apt.title) db.appointments.unshift(apt);
        break;
      }

      case "createInvoice": {
        const amountHt = Number(p.amountHt || 0);
        const tvaRate =
          p.kind === "frais"
            ? 0
            : Number(p.tvaRate ?? db.settings.tvaRate ?? 10);
        const amountTva = Number(((amountHt * tvaRate) / 100).toFixed(2));
        const amountTtc = Number((amountHt + amountTva).toFixed(2));
        const seq = String(db.invoices.length + 1).padStart(3, "0");
        const prefix =
          p.kind === "frais" ? "NF-2026-" : db.settings.invoicePrefix;

        const inv: CabinetInvoice = {
          id: `inv-${Date.now()}`,
          number: `${prefix}${seq}`,
          kind: p.kind === "frais" ? "frais" : "honoraires",
          clientId: p.clientId ? String(p.clientId) : undefined,
          clientName: String(p.clientName || "Client").trim(),
          dossierRef: p.dossierRef ? String(p.dossierRef) : undefined,
          dossierId: p.dossierId ? String(p.dossierId) : undefined,
          issueDate: String(p.issueDate || now.slice(0, 10)),
          dueDate: String(p.dueDate || now.slice(0, 10)),
          items: [
            {
              description: String(
                p.description || "Honoraires de représentation et plaidoirie"
              ),
              amountHt,
            },
          ],
          amountHt,
          tvaRate,
          amountTva,
          amountTtc,
          amountInWordsFr: formatMadAmountInWordsFr(amountTtc),
          amountInWordsAr: formatMadAmountInWordsAr(amountTtc),
          status: "non_payee",
        };
        db.invoices.unshift(inv);
        break;
      }

      case "markInvoiceStatus": {
        const inv = db.invoices.find((x) => x.id === String(p.id || ""));
        if (inv) {
          inv.status = (p.status as CabinetInvoice["status"]) || "payee";
          if (inv.status === "payee") inv.paidAt = now.slice(0, 10);
        }
        break;
      }

      case "createDocument": {
        const doc: CabinetDocument = {
          id: `doc-${Date.now()}`,
          title: String(p.title || "Acte juridique").trim(),
          category:
            (p.category as CabinetDocument["category"]) || "acte_redige",
          dossierRef: p.dossierRef ? String(p.dossierRef) : undefined,
          dossierId: p.dossierId ? String(p.dossierId) : undefined,
          createdAt: now.slice(0, 10),
          contentPreview: String(p.contentPreview || ""),
        };
        db.documents.unshift(doc);
        break;
      }

      case "addProfessional": {
        const pro: JudicialProfessional = {
          id: `pro-${Date.now()}`,
          fullName: String(p.fullName || "").trim(),
          role:
            (p.role as JudicialProfessional["role"]) ||
            "commissaire_judiciaire",
          city: String(p.city || db.settings.city),
          phone: String(p.phone || ""),
          email: String(p.email || ""),
          specialty: String(p.specialty || ""),
        };
        if (pro.fullName) db.professionals.unshift(pro);
        break;
      }

      case "inviteTeamMember": {
        const fullName = String(p.fullName || "").trim();
        const email = String(p.email || "").trim();
        if (fullName && email) {
          db.team.push({
            id: `tm-${Date.now()}`,
            fullName,
            email,
            role:
              (p.role as
                | "avocat"
                | "collaborateur"
                | "stagiaire"
                | "secretaire") || "collaborateur",
            online: false,
            canBilling: p.role === "avocat",
            joinedAt: now.slice(0, 10),
          });
        }
        break;
      }

      case "sendTeamMessage": {
        const text = String(p.text || "").trim();
        if (text) {
          const initials = db.settings.lawyerName
            .split(" ")
            .filter((w) => !w.startsWith("Me"))
            .map((w) => w[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();
          db.teamMessages.push({
            id: `msg-${Date.now()}`,
            senderName: db.settings.lawyerName,
            senderInitials: initials || "AV",
            text,
            createdAt: now,
          });
        }
        break;
      }

      case "markNotificationsRead": {
        db.notifications = db.notifications.map((n) => ({ ...n, read: true }));
        break;
      }

      case "updateSettings": {
        const incoming = (p.settings || {}) as Partial<typeof db.settings>;
        // Never allow client-side escalation of barCardVerified or planTier via cabinet settings
        db.settings = {
          ...db.settings,
          ...incoming,
          barCardVerified: db.settings.barCardVerified,
          planTier: db.settings.planTier,
        };
        await saveUserAsync({
          ...auth.user,
          fullName: db.settings.lawyerName || auth.user.fullName,
          cabinetName: db.settings.cabinetName || auth.user.cabinetName,
          barreau: db.settings.barreau || auth.user.barreau,
          city: db.settings.city || auth.user.city,
          phone: db.settings.lawyerPhone ?? auth.user.phone,
          address: db.settings.address ?? auth.user.address,
          ice: db.settings.ice ?? auth.user.ice,
        });
        break;
      }

      default:
        return NextResponse.json(
          { error: `Action inconnue : ${body.action}` },
          { status: 400 }
        );
    }

    await writeCabinetForUserAsync(auth.user.id, db);
    return NextResponse.json({ db });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Cabinet update error" },
      { status: 500 }
    );
  }
}
