import { NextRequest, NextResponse } from "next/server";
import { readFullCabinetDb } from "@/lib/cabinet-db";
import { MOROCCAN_LEGAL_LIBRARY } from "@/lib/moroccan-legal-library";

export const dynamic = "force-dynamic";

type AiMode = "jurisprudence" | "rediger" | "question" | "traduire" | "libre";

function buildLocalMoroccanLegalReply(params: {
  prompt: string;
  mode: AiMode;
  lang: "ar" | "fr";
  dossierContext?: string;
}): string {
  const { prompt, mode, lang, dossierContext } = params;
  const q = prompt.toLowerCase();

  // Check if user asks about specific deadlines or Moroccan laws
  const matches = MOROCCAN_LEGAL_LIBRARY.filter(
    (item) =>
      q.includes("appel") ||
      q.includes("استئناف") ||
      q.includes("commercial") ||
      q.includes("تجاري") ||
      q.includes("cassation") ||
      q.includes("نقض") ||
      q.includes("شياع") ||
      q.includes("indivision") ||
      q.includes("54") ||
      q.includes("honoraires")
      ? (q.includes("commercial") || q.includes("تجاري")) && item.id.includes("53-95") ||
        (q.includes("cassation") || q.includes("نقض")) && item.id.includes("358") ||
        (q.includes("شياع") || q.includes("indivision")) && item.id.includes("indivision") ||
        (q.includes("54") || q.includes("honoraires")) && item.id.includes("66-23") ||
        (q.includes("appel") || q.includes("استئناف")) && item.category === "delais"
      : false
  );

  if (mode === "traduire") {
    return lang === "ar"
      ? `### ترجمة قانونية (FR ↔ AR)\n\n${
          dossierContext ? `**سياق الملف:** ${dossierContext}\n\n` : ""
        }**النص الأصلي:**\n> ${prompt}\n\n**صياغة قانونية مقترحة:**\nيُوصى باستعمال المصطلحات القضائية المعتمدة في المحاكم المغربية (مقال افتتاحي / مذكرة جوابية / حكم قطعي حضوري / محضر التبليغ / الأجل القانوني للطعن).\n\n*ملاحظة: أضف مفتاح \`GEMINI_API_KEY\` في ملف \`.env.local\` لتفعيل الترجمة الفورية الكاملة عبر Gemini.*`
      : `### Traduction Juridique (FR ↔ AR)\n\n${
          dossierContext ? `**Contexte dossier :** ${dossierContext}\n\n` : ""
        }**Texte source :**\n> ${prompt}\n\n**Recommandation terminologique marocaine :**\nUtiliser les équivalences officielles du Ministère de la Justice (*Requête introductive = مقال افتتاحي*, *Jugement contradictoire = حكم حضوري*, *Mise en délibéré = إحالة على المداولة*, *Commissaire judiciaire = مفوض قضائي*).\n\n*Astuce : configurez \`GEMINI_API_KEY\` dans \`.env.local\` pour activer la génération IA Gemini complète.*`;
  }

  if (mode === "rediger") {
    return lang === "ar"
      ? `### مسودة محرر قضائي (القانون المغربي)\n\n${
          dossierContext ? `**الملف المرتبط:** ${dossierContext}\n\n` : ""
        }**الديباجة:**\nالمملكة المغربية — السلطة القضائية\nبناءً على مقتضيات قانون المسطرة المدنية وقانون الالتزامات والعقود، وبخصوص موضوع: *${prompt}*\n\n**العناصر الأساسية المقترحة:**\n1. **في الشكل:** التأكد من احترام الأجل القانوني للطعن (الفصل 134 ق.م.م أو المادة 18 من قانون 53.95) وأداء الرسم القضائي وإرفاق نسخة من محضر التبليغ.\n2. **في الموضوع:** عرض الوقائع بالتسلسل الزمني الموثق مع ربط كل واقعة بوسائل الإثبات المرفقة.\n3. **الملتمسات:** قبول الطلب شكلاً، والحكم في الموضوع وفق المطالب مع النفاذ المعجل وتحميل الخصم الصائر.\n\n*تنبيه مهني: يجب دائماً مراجعة المسودة من طرف المحامي قبل الإيداع.*`
      : `### Projet d'acte juridique (Droit marocain)\n\n${
          dossierContext ? `**Dossier lié :** ${dossierContext}\n\n` : ""
        }**Structure juridique proposée pour :** *${prompt}*\n\n1. **En la forme :** Vérification de la recevabilité, qualité et intérêt à agir (Art. 1 CPC), respect des délais légaux et justificatif de la taxe judiciaire.\n2. **Exposé des faits :** Chronologie factuelle appuyée par les pièces numérotées et décisions synchronisées depuis Mahakim.ma.\n3. **Discussion en droit :** Fondements tirés du DOC, du CPC, du Code de commerce (Loi 15-95 / Loi 53-95) et de la jurisprudence de la Cour de Cassation.\n4. **Par ces motifs :** Demandes principales, exécution provisoire et condamnation aux dépens.\n\n*Rappel : les réponses de l'IA doivent toujours être vérifiées par l'avocat.*`;
  }

  if (matches.length > 0) {
    const refs = matches
      .slice(0, 3)
      .map((m) =>
        lang === "ar"
          ? `- **${m.codeRef} — ${m.titleAr}**\n  ${m.summaryAr} *(المصدر: ${m.source})*`
          : `- **${m.codeRef} — ${m.titleFr}**\n  ${m.summaryFr} *(Source : ${m.source})*`
      )
      .join("\n\n");

    return lang === "ar"
      ? `### الجواب القانوني وفق التشريع المغربي\n\n${
          dossierContext ? `**سياق الملف:** ${dossierContext}\n\n` : ""
        }${refs}\n\n*ملاحظة: يجب دائماً التحقق من النصوص القانونية واجتهادات محكمة النقض من طرف المحامي.*`
      : `### Réponse juridique — Droit marocain\n\n${
          dossierContext ? `**Contexte dossier :** ${dossierContext}\n\n` : ""
        }${refs}\n\n*Rappel : les réponses de l'IA doivent toujours être vérifiées par l'avocat.*`;
  }

  return lang === "ar"
    ? `### تحليل قانوني مبدئي (${mode})\n\n${
        dossierContext ? `**الملف المرتبط:** ${dossierContext}\n\n` : ""
      }بخصوص سؤالكم: *«${prompt}»*\n\n- **المرجعية التشريعية المغربية:** يرجى الرجوع إلى قانون المسطرة المدنية (ق.م.م)، قانون الالتزامات والعقود (ق.ل.ع)، مدونة التجارة (القانون 15.95 و 53.95)، ومدونة الأسرة حسب طبيعة النزاع.\n- **الآجال الأساسية للتذكير:** 30 يوماً للاستئناف المدني والإداري، 15 يوماً للاستئناف التجاري والاستعجالي، 10 أيام للاستئناف الجنحي، و30 يوماً للنقض المدني.\n- **تفعيل الذكاء الاصطناعي الكامل:** يمكنك إضافة \`GEMINI_API_KEY\` في \`.env.local\` للحصول على إجابات معمقة وصياغة فورية كاملة عبر Gemini.`
    : `### Analyse juridique (Droit marocain · mode ${mode})\n\n${
        dossierContext ? `**Dossier lié :** ${dossierContext}\n\n` : ""
      }Concernant votre demande : *« ${prompt} »*\n\n- **Référentiel applicable :** Code de Procédure Civile (CPC), Dahir des Obligations et Contrats (DOC), Loi 53-95 (Juridictions de commerce), Code de la Famille (Moudawana) et Loi 66.23.\n- **Rappel des délais clés :** Appel civil/administratif = **30 j** (Art. 134 CPC), Appel commercial/référé = **15 j** (Art. 18 Loi 53-95), Appel correctionnel = **10 j** (Art. 400 CPP), Cassation civile = **30 j** (Art. 358 CPC).\n- **Mode Gemini Live :** Ajoutez \`GEMINI_API_KEY\` dans \`.env.local\` pour activer la génération juridique complète en temps réel.`;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      prompt?: string;
      mode?: AiMode;
      lang?: "ar" | "fr";
      dossierId?: string;
    };

    const prompt = String(body.prompt || "").trim();
    const mode: AiMode = body.mode || "question";
    const lang = body.lang === "ar" ? "ar" : "fr";

    if (!prompt) {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
    }

    let dossierContext = "";
    if (body.dossierId) {
      const db = await readFullCabinetDb();
      const d = db.dossiers.find((x) => x.id === body.dossierId);
      if (d) {
        dossierContext = `${d.internalRef} · ${d.fullNumber} (${d.courtNameFr} / ${d.courtNameAr}) — ${d.title} — Client: ${d.clientName || "—"} c/ ${d.opposingParty} — État: ${d.statusAr}`;
      }
    }

    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
      try {
        const systemPrompt =
          lang === "ar"
            ? `أنت مساعد قانوني متخصص في القانون المغربي (ق.ل.ع، ق.م.م، مدونة التجارة، القانون 53.95، مدونة الأسرة، مدونة الشغل، اجتهادات محكمة النقض). الوضع الحالي: ${mode}. أجب بدقة وباللغة العربية القانونية السليمة مع ذكر أرقام الفصول.`
            : `Tu es un assistant juridique expert en droit marocain (DOC, CPC, Code de commerce, Loi 53-95, Moudawana, Code du travail, jurisprudence de la Cour de Cassation du Maroc). Mode : ${mode}. Réponds avec précision en citant les articles de loi marocains.`;

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
            geminiKey
          )}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  role: "user",
                  parts: [
                    {
                      text: `${systemPrompt}\n${
                        dossierContext ? `\nContexte du dossier:\n${dossierContext}\n` : ""
                      }\nDemande de l'avocat:\n${prompt}`,
                    },
                  ],
                },
              ],
            }),
          }
        );

        if (res.ok) {
          const data = (await res.json()) as {
            candidates?: Array<{
              content?: { parts?: Array<{ text?: string }> };
            }>;
          };
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            return NextResponse.json({ answer: text, provider: "gemini_live" });
          }
        }
      } catch {
        // Fall through cleanly to local Moroccan legal engine
      }
    }

    const answer = buildLocalMoroccanLegalReply({
      prompt,
      mode,
      lang,
      dossierContext: dossierContext || undefined,
    });
    return NextResponse.json({ answer, provider: "moroccan_legal_engine" });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "AI Assistant error" },
      { status: 500 }
    );
  }
}
