import { NextRequest, NextResponse } from "next/server";
import { requireActiveAccessUserAsync } from "@/lib/api-auth";
import { readCabinetForUserAsync } from "@/lib/cabinet-db";
import { searchLegalLibraryForAiAsync } from "@/lib/legal-sync";
import {
  MoroccanLegalDocument,
  classifyMoroccanLegalCategory,
} from "@/lib/moroccan-legal-library";
import { saveUserAsync } from "@/lib/saas-db";

export const dynamic = "force-dynamic";

type AiMode =
  | "jurisprudence"
  | "rediger"
  | "question"
  | "traduire"
  | "analyse_document"
  | "rapport"
  | "libre";

function formatVerifiedLibraryFallback(params: {
  prompt: string;
  lang: "fr" | "ar" | "en";
  domain: string;
  dossierContext: string;
  documentName?: string;
  refs: MoroccanLegalDocument[];
  aiNote: string;
}): string {
  const { prompt, lang, domain, dossierContext, documentName, refs, aiNote } =
    params;

  const sourcesLines = refs
    .map(
      (r) =>
        `- **${r.referenceNumber}** — ${lang === "ar" ? r.titleAr : r.titleFr} (${
          r.sourceName
        } · Statut: \`${r.status}\` · Dernière vérif.: ${r.lastVerifiedAt.slice(
          0,
          10
        )}) — ${r.sourceUrl}`
    )
    .join("\n");

  const basisLines = refs
    .map((r) =>
      lang === "ar"
        ? `- **${r.referenceNumber} (${r.titleAr})**: ${r.summaryAr}`
        : `- **${r.referenceNumber} (${r.titleFr})**: ${r.summaryFr}`
    )
    .join("\n");

  if (lang === "ar") {
    return `> ${aiNote}

### 1. Analyse juridique (التحليل القانوني)
- **المجال القانوني المحدد:** ${domain}
- **موضوع البحث:** ${prompt}
${dossierContext ? `- **سياق الملف المرتبط:** ${dossierContext}\n` : ""}${
      documentName ? `- **الوثيقة المرفقة للتحليل:** ${documentName}\n` : ""
    }تم الرجوع حصرياً إلى النصوص الموثقة داخل **المكتبة القانونية المغربية (AvocatPro)** دون اختلاق أي فصول أو أحكام غير موثقة.

### 2. Fondement juridique (الأساس القانوني الموثق)
${basisLines || "- لم يتم العثور على نص مطابق مباشرة في الفهرس الحالي — يُرجى مراجعة الجريدة الرسمية (SGG) أو بوابة عدالة."}

### 3. Jurisprudence applicable (الاجتهاد القضائي)
- يجب التحقق من القرارات الصادرة عن محكمة النقض عبر البوابة الرسمية **Juriscassation (juriscassation.cspj.ma)** والمحكمة الدستورية (**cour-constitutionnelle.ma**) وفق رقم القرار وسنته، ولا يتم اختلاق أي رقم قرار غير مؤكد.

### 4. Analyse et interprétation (التحليل والتأويل)
- يميز النظام بين القوانين السارية المفعول (\`en_vigueur\`) والنصوص المعدلة (\`modifie\`) أو المنسوخة (\`abroge\`). يرجى التحقق من حالة سريان كل مرجع أعلاه قبل تقديم المذكرة.

### 5. Procédure à suivre (المسطرة الواجب اتباعها)
- التحقق من الاختصاص النوعي والمحلي للمحكمة المغربية المختصة (محكمة ابتدائية، تجارية، إدارية، أو محكمة استئناف) ومراقبة الآجال المسطرية القانونية على بوابة **Mahakim.ma** (إلا بعد التحقق من تاريخ التبليغ الفعلي).

### 6. Risques juridiques (المخاطر القانونية)
- خطر سقوط الأجل أو عدم قبول الدعوى شكلاً في حال عدم استيفاء البيانات الإلزامية أو عدم التوفر على اتفاقية أتعاب موقعة.
- ضرورة التحقق البشري من طرف المحامي المرخص قبل أي إيداع قضائي.

### 7. Sources officielles (المصادر الرسمية)
${sourcesLines || "- الأمانة العامة للحكومة (sgg.gov.ma) · بوابة عدالة وزارة العدل (adala.justice.gov.ma) · محكمة النقض (juriscassation.cspj.ma)"}`;
  }

  return `> ${aiNote}

### 1. Analyse juridique
- **Domaine identifié :** ${domain}
- **Question posée :** ${prompt}
${dossierContext ? `- **Dossier lié :** ${dossierContext}\n` : ""}${
    documentName ? `- **Document soumis à l'analyse :** ${documentName}\n` : ""
  }Cette synthèse s'appuie exclusivement sur les textes vérifiés indexés dans la **Bibliothèque juridique marocaine AvocatPro**, sans aucune invention d'articles ou d'arrêts.

### 2. Fondement juridique
${basisLines || "- Aucun texte correspondant directement n'a été remonté dans l'index courant ; vérification manuelle requise sur SGG / Adala Justice."}

### 3. Jurisprudence applicable
- Vérifier les arrêts publiés sur le portail officiel de la Cour de Cassation (**https://juriscassation.cspj.ma/**) et les décisions de la Cour Constitutionnelle (**https://www.cour-constitutionnelle.ma/**). Aucun numéro d'arrêt non vérifié n'est fabriqué par le système.

### 4. Analyse et interprétation
- Statut juridique distingué par document : **en vigueur**, **modifié**, **abrogé** ou **jurisprudence**. Tout document marqué *modifié* ou *abrogé* doit être recoupé avec la dernière édition du Bulletin Officiel (SGG).

### 5. Procédure à suivre
- Identifier la juridiction marocaine compétente (1ère Instance, Commerce, Administratif, Appel) et vérifier les délais impératifs à compter de la date de notification effective (sans tenir un délai pour acquis sans acte de notification).

### 6. Risques juridiques
- Risque d'irrecevabilité formelle, de forclusion d'un recours ou de prescription si les dates exactes de notification ne sont pas vérifiées.
- L'assistant opère comme outil d'aide à la recherche juridique et ne remplace pas le jugement professionnel de l'avocat inscrit au Barreau.

### 7. Sources officielles
${sourcesLines || "- SGG (https://www.sgg.gov.ma/) · Portail Adala (https://adala.justice.gov.ma/) · CSPJ (https://juriscassation.cspj.ma/)"}`;
}

async function callConfiguredLlm(params: {
  systemPrompt: string;
  userPrompt: string;
  oidcToken?: string;
}): Promise<{ text: string; provider: string; model: string } | null> {
  const gatewayKey =
    (process.env.AI_GATEWAY_API_KEY || "").trim() ||
    (params.oidcToken || "").trim();
  const geminiKey = (process.env.GEMINI_API_KEY || "").trim();

  if (gatewayKey) {
    const model =
      (process.env.AI_GATEWAY_MODEL || "").trim() || "google/gemini-2.5-flash";
    const res = await fetch(
      "https://ai-gateway.vercel.sh/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${gatewayKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          messages: [
            { role: "system", content: params.systemPrompt },
            { role: "user", content: params.userPrompt },
          ],
        }),
      }
    );
    if (res.ok) {
      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = json.choices?.[0]?.message?.content?.trim();
      if (text) {
        return {
          text,
          provider: process.env.AI_GATEWAY_API_KEY
            ? "vercel_ai_gateway"
            : "vercel_ai_gateway_oidc",
          model,
        };
      }
    }
  }

  if (geminiKey) {
    const model =
      (process.env.GEMINI_MODEL || "").trim() || "gemini-2.5-flash";
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: params.systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: params.userPrompt }] }],
          generationConfig: { temperature: 0.2 },
        }),
      }
    );
    if (res.ok) {
      const json = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (text) return { text, provider: "gemini_api", model };
    }
  }

  return null;
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireActiveAccessUserAsync();
    if (!auth.ok) return auth.response;

    if (
      !auth.access.aiUnlimited &&
      auth.user.aiQuotaLimit >= 0 &&
      auth.user.aiQuotaUsed >= auth.user.aiQuotaLimit
    ) {
      return NextResponse.json(
        {
          error: `Quota IA mensuel atteint (${auth.user.aiQuotaUsed}/${auth.user.aiQuotaLimit}). Passez au plan Complet pour un accès illimité.`,
          code: "ai_quota_exceeded",
        },
        { status: 429 }
      );
    }

    const body = (await request.json()) as {
      prompt?: string;
      mode?: AiMode;
      lang?: "ar" | "fr" | "en";
      dossierId?: string;
      documentName?: string;
      documentText?: string;
    };

    const prompt = String(body.prompt || "").trim();
    const mode: AiMode = body.mode || "question";
    const lang = body.lang === "ar" ? "ar" : body.lang === "en" ? "en" : "fr";
    const documentName = body.documentName
      ? String(body.documentName).slice(0, 140)
      : undefined;
    const documentText = body.documentText
      ? String(body.documentText).slice(0, 16000)
      : undefined;

    if (!prompt && !documentText) {
      return NextResponse.json(
        { error: "Veuillez saisir une question ou fournir un document à analyser." },
        { status: 400 }
      );
    }

    // Load dossier context strictly from the authenticated user's isolated cabinet
    let dossierContext = "";
    if (body.dossierId) {
      const cab = await readCabinetForUserAsync(auth.user);
      const d = cab.dossiers.find((x) => x.id === body.dossierId);
      if (d) {
        dossierContext = `${d.internalRef} · ${d.fullNumber} (${d.courtNameFr} / ${d.courtNameAr}) — ${d.title} — Client: ${d.clientName || "—"} c/ ${d.opposingParty} — État: ${d.statusAr}`;
      }
    }

    const searchQuery = `${prompt} ${documentText ? documentText.slice(0, 400) : ""}`.trim();
    const domain = classifyMoroccanLegalCategory(searchQuery);
    const verifiedRefs = await searchLegalLibraryForAiAsync(searchQuery, 6);

    const refsContext = verifiedRefs
      .map(
        (r, i) =>
          `[${i + 1}] ${r.referenceNumber} | ${r.titleFr} / ${r.titleAr} | Catégorie: ${
            r.category
          } | Statut: ${r.status} | Publié: ${r.publicationDate} | Source: ${
            r.sourceName
          } (${r.sourceUrl}) | Résumé FR: ${r.summaryFr} | Résumé AR: ${
            r.summaryAr
          }`
      )
      .join("\n");

    const systemPrompt = `Tu es l'Assistant Juridique IA AvocatPro, un chercheur juridique marocain de haut niveau assistant des avocats inscrits au Barreau au Maroc.
RÈGLES IMPÉRATIVES DE RIGUEUR :
1. PRIORITÉ ABSOLUE AU DROIT MAROCAIN (Constitution 2011, DOC, CPC, Code Pénal, CPP, Code de Commerce, Code du Travail, Code de la Famille, Code des Droits Réels, CGI, Loi 49-16, Loi 28-08, etc.). Ne confonds JAMAIS le droit marocain avec le droit français.
2. INTERDICTION STRICTE D'INVENTER : N'invente JAMAIS un numéro d'article, un arrêt de la Cour de Cassation, une référence de décision ou un délai non vérifié. Si un point précis n'est pas certain ou vérifiable, écris explicitement : "Non vérifié — vérification requise sur le Bulletin Officiel (SGG) ou Juriscassation".
3. DISTINCTION OBLIGATOIRE : Distingue clairement entre : législation en vigueur, législation modifiée/abrogée, jurisprudence établie et analyse doctrinale/non contraignante.
4. FORMAT OBLIGATOIRE EN 7 SECTIONS NUMÉROTÉES EXACTES (quelle que soit la langue de réponse FR/AR/EN, conserve ces 7 titres) :
1. Analyse juridique
2. Fondement juridique
3. Jurisprudence applicable
4. Analyse et interprétation
5. Procédure à suivre
6. Risques juridiques
7. Sources officielles
5. Tu assistes un avocat professionnel et ne remplaces pas son jugement professionnel.

Langue demandée : ${lang === "ar" ? "Arabe juridique clair (avec intitulés des 7 sections conservés)" : lang === "en" ? "English (keeping the 7 numbered section headers)" : "Français juridique précis"}.
Mode d'assistance : ${mode}.`;

    const userPrompt = `Domaine détecté : ${domain}
${dossierContext ? `Contexte dossier cabinet : ${dossierContext}\n` : ""}${
      documentText
        ? `Document joint (${documentName || "Document"}) :\n"""\n${documentText}\n"""\n\n`
        : ""
    }Demande de l'avocat : ${prompt || "Analyser le document joint selon le droit marocain."}

Sources vérifiées extraites de la Bibliothèque juridique marocaine AvocatPro :
${refsContext || "Aucun texte spécifique trouvé dans l'index local — s'appuyer uniquement sur les codes marocains avérés et signaler toute limite de vérification."}`;

    const oidcToken =
      request.headers.get("x-vercel-oidc-token") ||
      process.env.VERCEL_OIDC_TOKEN ||
      "";
    const llmRes = await callConfiguredLlm({
      systemPrompt,
      userPrompt,
      oidcToken,
    });

    if (llmRes) {
      if (!auth.access.aiUnlimited) {
        await saveUserAsync({
          ...auth.user,
          aiQuotaUsed: auth.user.aiQuotaUsed + 1,
        });
      }

      return NextResponse.json({
        reply: llmRes.text,
        provider: llmRes.provider,
        model: llmRes.model,
        aiEngine: "live_llm",
        domain,
        references: verifiedRefs,
        dossierLinked: Boolean(dossierContext),
        quota: {
          used: auth.access.aiUnlimited
            ? auth.user.aiQuotaUsed
            : auth.user.aiQuotaUsed + 1,
          limit: auth.user.aiQuotaLimit,
          unlimited: auth.access.aiUnlimited,
        },
      });
    }

    // Honest non-LLM verified-library report (never simulates an LLM or fabricates articles)
    const fallbackReply = formatVerifiedLibraryFallback({
      prompt: prompt || "Analyse documentaire",
      lang,
      domain,
      dossierContext,
      documentName,
      refs: verifiedRefs,
      aiNote:
        lang === "ar"
          ? "تنبيه تقني: المحرك اللغوي (AI_GATEWAY_API_KEY / GEMINI_API_KEY) غير مفعّل حالياً على الخادم. التقرير التالي مُستخرج حصرياً من النصوص الرسمية الموثقة في المكتبة القانونية المغربية AvocatPro."
          : "Information système : aucune clé LLM (AI_GATEWAY_API_KEY ou GEMINI_API_KEY) n'est actuellement configurée sur le serveur de production. Ce rapport structuré est généré exclusivement à partir des textes officiels vérifiés de la Bibliothèque juridique AvocatPro (aucun article ni arrêt inventé).",
    });

    return NextResponse.json({
      reply: fallbackReply,
      provider: "verified_legal_library",
      model: "postgres-verified-index",
      aiEngine: "library_fallback",
      domain,
      references: verifiedRefs,
      dossierLinked: Boolean(dossierContext),
      quota: {
        used: auth.user.aiQuotaUsed,
        limit: auth.user.aiQuotaLimit,
        unlimited: auth.access.aiUnlimited,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Assistant IA error" },
      { status: 500 }
    );
  }
}
