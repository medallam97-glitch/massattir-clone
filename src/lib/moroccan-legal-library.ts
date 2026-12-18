export const MOROCCAN_LEGAL_CATEGORIES = [
  "Constitution marocaine",
  "Droit civil",
  "Droit pénal",
  "Droit commercial",
  "Droit des sociétés",
  "Droit du travail",
  "Droit immobilier",
  "Droit administratif",
  "Droit de la famille",
  "Droit fiscal",
  "Droit bancaire",
  "Droit des assurances",
  "Droit des affaires",
  "Procédure civile",
  "Procédure pénale",
  "Réglementation professionnelle",
  "Jurisprudence marocaine",
] as const;

export type MoroccanLegalCategory = (typeof MOROCCAN_LEGAL_CATEGORIES)[number];

export type LegalTextStatus =
  | "en_vigueur"
  | "modifie"
  | "abroge"
  | "jurisprudence"
  | "publication_bo";

export interface MoroccanLegalDocument {
  id: string;
  titleFr: string;
  titleAr: string;
  referenceNumber: string;
  publicationDate: string;
  effectiveDate?: string;
  category: MoroccanLegalCategory;
  sourceName: string;
  sourceUrl: string;
  documentReference: string;
  lastVerifiedAt: string;
  status: LegalTextStatus;
  summaryFr: string;
  summaryAr: string;
  keywords?: string[];
  versionNumber: number;
}

export interface LegalTemplate {
  id: string;
  titleFr: string;
  titleAr: string;
  categoryFr: string;
  categoryAr: string;
  lang: "fr" | "ar";
  descriptionFr: string;
  descriptionAr: string;
  body: string;
}

export interface LegalLibraryItem {
  id: string;
  category: "lois" | "jurisprudence" | "textes" | "delais";
  codeRef: string;
  titleFr: string;
  titleAr: string;
  summaryFr: string;
  summaryAr: string;
  source: string;
  days?: number;
}

export const DEFAULT_LEGAL_TEMPLATES: LegalTemplate[] = [
  {
    id: "tpl-convention-art54",
    titleFr: "Convention d'honoraires écrite",
    titleAr: "اتفاقية أتعاب المحامي المكتوبة",
    categoryFr: "Cabinet",
    categoryAr: "المكتب",
    lang: "fr",
    descriptionFr:
      "Convention encadrant les honoraires entre l'avocat et le client conformément au droit professionnel marocain.",
    descriptionAr:
      "اتفاقية الأتعاب المكتوبة بين المحامي والموكل لضمان شفافية الأتعاب والمصاريف.",
    body: `CONVENTION D'HONORAIRES

Entre :
Maître {{avocat}}, Avocat au {{barreau}}, exerçant à {{adresse_cabinet}} ;
Et :
{{client}}, CIN/RC : {{cin_client}}, demeurant à {{adresse_client}}.

OBJET : Représentation et défense dans le dossier N° {{numero_dossier}} devant {{tribunal}}, opposant {{client}} à {{adversaire}}.

HONORAIRES : Les honoraires convenus pour la présente instance sont fixés à {{honoraires}} DH HT, hors frais judiciaires, taxes judiciaires et honoraires d'huissier ou d'expert.

Fait à {{ville}}, le {{date}}.
Signature du Client                                    Signature & Cachet de l'Avocat`,
  },
  {
    id: "tpl-mise-en-demeure",
    titleFr: "Mise en demeure avant poursuites (DOC Art. 255)",
    titleAr: "إنذار بالأداء قبل المتابعة القضائية (ف. 255 ق.ل.ع)",
    categoryFr: "Correspondance",
    categoryAr: "مراسلات",
    lang: "fr",
    descriptionFr:
      "Lettre recommandée ou notification par commissaire judiciaire avant assignation.",
    descriptionAr:
      "إنذار رسمي يبلغ عبر مفوض قضائي أو البريد المضمون قبل رفع الدعوى.",
    body: `MISE EN DEMEURE (Art. 255 du Dahir des Obligations et Contrats)

Maître {{avocat}} — {{barreau}}
À l'attention de : {{adversaire}}
Objet : Mise en demeure de règlement — Dossier {{numero_dossier}}

Monsieur / Madame,
Agissant au nom et pour le compte de mon mandant {{client}}, je vous mets formellement en demeure de procéder, dans un délai impératif de quinze (15) jours à compter de la réception de la présente, au règlement intégral des sommes dues au titre de notre litige.

À défaut d'exécution dans le délai précité, mon client se verra contraint de saisir {{tribunal}} afin d'obtenir condamnation au principal, dommages-intérêts et dépens.

Fait à {{ville}}, le {{date}}.
Maître {{avocat}}`,
  },
  {
    id: "tpl-requete-ar",
    titleFr: "Requête introductive d'instance civile (CPC Art. 31-32)",
    titleAr: "مقال افتتاحي للدعوى المدنية (الفصل 31 و 32 ق.م.م)",
    categoryFr: "Procédure",
    categoryAr: "مساطر",
    lang: "ar",
    descriptionFr:
      "Modèle de requête civile conforme aux articles 31 et 32 du Code de Procédure Civile marocain.",
    descriptionAr:
      "نموذج مقال افتتاحي للدعوى مطابق لمقتضيات الفصلين 31 و 32 من قانون المسطرة المدنية.",
    body: `بسم الله الرحمن الرحيم
المملكة المغربية — السلطة القضائية
{{tribunal}}

مقال افتتاحي للدعوى

لفائدة: {{client}}، الساكن بـ {{adresse_client}}، ينوب عنه الأستاذ {{avocat}}، المحامي بـ {{barreau}}.
ضد: {{adversaire}}.

المرجع / رقم الملف: {{numero_dossier}}

السيد الرئيس،
يتشرف العارض أن يرفع إلى سيادتكم هذا المقال الافتتاحي ويعرض فيه الوقائع والأسباب القانونية التالية:
1. الوقائع: ...
2. من حيث القانون: بناءً على مقتضيات قانون الالتزامات والعقود وقانون المسطرة المدنية...

لهذه الأسباب، يلتمس العارض من المحكمة الموقرة:
- في الشكل: قبول الدعوى لتوفرها على كافة الشروط الشكلية.
- في الموضوع: الحكم لفائدة المدعي بطلباته مع شمول الحكم بالنفاذ المعجل وتحميل المدعى عليه الصائر.

تحت جميع التحفظات — وحرر بـ {{ville}} بتاريخ {{date}}.
الأستاذ {{avocat}}`,
  },
  {
    id: "tpl-appel-ar",
    titleFr: "Mémoire d'appel civil / commercial (AR)",
    titleAr: "مقال استئنافي (الفصل 134 ق.م.م / م. 18 ق. 53.95)",
    categoryFr: "Recours",
    categoryAr: "طعون",
    lang: "ar",
    descriptionFr:
      "Requête d'appel motivée devant la Cour d'Appel ou la Cour d'Appel de Commerce.",
    descriptionAr:
      "نموذج مقال استئنافي أمام محكمة الاستئناف العادية أو التجارية.",
    body: `المملكة المغربية — السلطة القضائية
إلى السيد الرئيس الأول لدى {{tribunal}}

مقال استئنافي

لفائدة المستأنف: {{client}} — ينوب عنه الأستاذ {{avocat}} ({{barreau}}).
ضد المستأنف عليه: {{adversaire}}.
المرجع: الملف عدد {{numero_dossier}}.

السيد الرئيس الأول، السادة المستشارون،
يعرض المستأنف أنه يطعن بالاستئناف داخل الأجل القانوني في الحكم الابتدائي الصادر في الملف أعلاه، وذلك لأسباب تتعلق بفساد التعليل وخرق القانون وسوء تقدير وسائل الإثبات.

لهذه الأسباب يلتمس المستأنف:
- قبول الاستئناف شكلاً لتقديمه داخل الأجل القانوني.
- وفي الموضوع: إلغاء الحكم المستأنف وتصدياً الحكم وفق ملتمسات المستأنف مع الصائر.

وحرر بـ {{ville}} بتاريخ {{date}}.
الأستاذ {{avocat}}`,
  },
  {
    id: "tpl-notification-execution",
    titleFr: "Demande de notification et d'exécution (AR)",
    titleAr: "طلب تبليغ وتنفيذ حكم قضائي",
    categoryFr: "Exécution",
    categoryAr: "تنفيذ",
    lang: "ar",
    descriptionFr:
      "Requête adressée au greffe pour ouvrir un dossier de notification ou d'exécution.",
    descriptionAr:
      "طلب موجه إلى رئيس كتابة الضبط لفتح ملف التبليغ أو التنفيذ.",
    body: `إلى السيد رئيس مصلحة كتابة الضبط لدى {{tribunal}}

الموضوع: طلب تبليغ وتنفيذ حكم في الملف عدد {{numero_dossier}}
لفائدة: {{client}} — ينوب عنه الأستاذ {{avocat}} ({{barreau}}).
ضد: {{adversaire}}.

سلام تام بوجود مولانا الإمام،
وبعد، يلتمس العارض من سيادتكم التفضل بفتح ملف التبليغ / التنفيذ للحكم الصادر في الملف المشار إلى مراجعه أعلاه، وتسليم النسخة التنفيذية وتوجيهها للمفوض القضائي المختص لمباشرة الإجراءات القانونية.

وتفضلوا بقبول فائق التقدير والاحترام.
وحرر بـ {{ville}} بتاريخ {{date}}.`,
  },
  {
    id: "tpl-constit-avocat",
    titleFr: "Lettre de constitution d'avocat (FR)",
    titleAr: "إعلام بالنيابة والتنصيب في ملف (فرنسية)",
    categoryFr: "Procédure",
    categoryAr: "مساطر",
    lang: "fr",
    descriptionFr:
      "Avis officiel de constitution auprès de la juridiction ou d'un confrère.",
    descriptionAr:
      "مراسلة رسمية بالإشعار بالنيابة أمام المحكمة أو للزميل.",
    body: `Cabinet de Maître {{avocat}}
Avocat au {{barreau}}

À Monsieur le Président de {{tribunal}}
Objet : Constitution — Dossier N° {{numero_dossier}}
Client : {{client}} c/ {{adversaire}}

Monsieur le Président,
J'ai l'honneur de vous informer que je me constitue pour la défense des intérêts de {{client}} dans le cadre de la procédure référencée en objet, et vous prie de bien vouloir m'adresser toute convocation ou communication à mon cabinet sis à {{adresse_cabinet}}.

Veuillez agréer, Monsieur le Président, l'expression de ma haute considération.
Fait à {{ville}}, le {{date}}.`,
  },
];

// Used by Délais & Barèmes quick drawer
export const MOROCCAN_LEGAL_LIBRARY: LegalLibraryItem[] = [
  {
    id: "lib-cpc-134",
    category: "delais",
    codeRef: "CPC — Art. 134",
    titleFr: "Délai d'appel en matière civile (30 jours)",
    titleAr: "أجل الاستئناف في القضايا المدنية (30 يوما)",
    summaryFr:
      "L'appel des jugements des tribunaux de première instance doit être formé dans le délai de 30 jours à compter de la notification à personne ou à domicile réel ou élu (15 jours pour les affaires de la famille selon l'art. 134 al. 2).",
    summaryAr:
      "يحدد أجل استئناف أحكام المحاكم الابتدائية في ثلاثين يوما تبتدئ من تاريخ التبليغ إلى الشخص نفسه أو في موطنه الحقيقي أو المختار، ويخفض إلى خمسة عشر يوما في قضايا الأسرة.",
    source: "Code de Procédure Civile (CPC)",
    days: 30,
  },
  {
    id: "lib-loi-53-95-18",
    category: "delais",
    codeRef: "Loi 53-95 — Art. 18",
    titleFr: "Délai d'appel devant la Cour d'Appel de Commerce (15 jours)",
    titleAr: "أجل الاستئناف أمام محكمة الاستئناف التجارية (15 يوما)",
    summaryFr:
      "L'appel des jugements du tribunal de commerce est interjeté dans un délai de 15 jours à compter de la date de notification du jugement.",
    summaryAr:
      "تستأنف أحكام المحكمة التجارية داخل أجل خمسة عشر يوما من تاريخ تبليغ الحكم.",
    source: "Loi 53-95 instituant les juridictions de commerce",
    days: 15,
  },
  {
    id: "lib-cpc-358",
    category: "delais",
    codeRef: "CPC — Art. 358",
    titleFr: "Délai de pourvoi en cassation civile (30 jours)",
    titleAr: "أجل الطعن بالنقض في المادة المدنية (30 يوما)",
    summaryFr:
      "Sauf dispositions particulières, le délai pour saisir la Cour de Cassation est de 30 jours à compter du jour de la notification de la décision déférée à personne ou à domicile réel.",
    summaryAr:
      "يحدد أجل رفع طلب النقض أمام محكمة النقض في ثلاثين يوما من يوم تبليغ الحكم المطعون فيه.",
    source: "Code de Procédure Civile (CPC)",
    days: 30,
  },
  {
    id: "lib-cpp-400",
    category: "delais",
    codeRef: "CPP — Art. 400",
    titleFr: "Délai d'appel en matière correctionnelle / pénale (10 jours)",
    titleAr: "أجل الاستئناف في القضايا الجنحية (10 أيام)",
    summaryFr:
      "Le délai d'appel des jugements correctionnels est de 10 jours à compter du prononcé du jugement contradictoire ou de sa notification dans les autres cas.",
    summaryAr:
      "أجل الاستئناف في القضايا الجنحية عشرة أيام تبتدئ من تاريخ النطق بالحكم الحضوري أو من تاريخ التبليغ في الحالات الأخرى.",
    source: "Code de Procédure Pénale (CPP)",
    days: 10,
  },
  {
    id: "lib-loi-80-03",
    category: "delais",
    codeRef: "Loi 80-03 — Art. 9",
    titleFr: "Cours d'Appel Administratives — Délai d'appel (30 jours)",
    titleAr: "محاكم الاستئناف الإدارية — أجل الاستئناف (30 يوما)",
    summaryFr:
      "Les jugements rendus par les tribunaux administratifs sont susceptibles d'appel devant la Cour d'Appel Administrative dans un délai de 30 jours à compter de leur notification.",
    summaryAr:
      "تستأنف الأحكام الصادرة عن المحاكم الإدارية أمام محاكم الاستئناف الإدارية داخل أجل ثلاثين يوما من تاريخ التبليغ.",
    source: "Loi 80-03 — Bulletin Officiel",
    days: 30,
  },
];

// Baseline verified Moroccan primary legislation across all 17 categories
export const VERIFIED_MOROCCAN_CODES_SEED: MoroccanLegalDocument[] = [
  {
    id: "seed-constitution-2011",
    titleFr: "Constitution du Royaume du Maroc (2011)",
    titleAr: "دستور المملكة المغربية لسنة 2011",
    referenceNumber: "Dahir n° 1-11-91 du 27 chaabane 1432 (29 juillet 2011)",
    publicationDate: "2011-07-30",
    effectiveDate: "2011-07-30",
    category: "Constitution marocaine",
    sourceName: "Secrétariat Général du Gouvernement (SGG)",
    sourceUrl: "https://www.sgg.gov.ma/",
    documentReference: "Bulletin Officiel n° 5964 bis",
    lastVerifiedAt: "2026-12-01T00:00:00Z",
    status: "en_vigueur",
    summaryFr:
      "Loi suprême du Royaume consacrant l'indépendance du pouvoir judiciaire (Titre VII), les droits fondamentaux, la Cour Constitutionnelle et les garanties du procès équitable (Art. 117 à 128).",
    summaryAr:
      "أسمى قانون في المملكة يكرس استقلال السلطة القضائية (الباب السابع)، الحقوق والحريات الأساسية، المحكمة الدستورية وضمانات المحاكمة العادلة (الفصول 117 إلى 128).",
    keywords: ["constitution", "pouvoir judiciaire", "procès équitable", "دستور"],
    versionNumber: 1,
  },
  {
    id: "seed-doc-1913",
    titleFr: "Dahir formant Code des Obligations et des Contrats (DOC)",
    titleAr: "ظهير الالتزامات والعقود المغربي",
    referenceNumber: "Dahir du 9 ramadan 1331 (12 août 1913)",
    publicationDate: "1913-09-12",
    effectiveDate: "1913-09-12",
    category: "Droit civil",
    sourceName: "Portail Adala — Ministère de la Justice",
    sourceUrl: "https://adala.justice.gov.ma/",
    documentReference: "Code des Obligations et Contrats consolidé",
    lastVerifiedAt: "2026-12-01T00:00:00Z",
    status: "en_vigueur",
    summaryFr:
      "Texte fondamental régissant les obligations, la formation et nullité des contrats, la responsabilité civile délictuelle (Art. 77-85), la mise en demeure (Art. 255) et la prescription civile (Art. 371 et s.).",
    summaryAr:
      "النص الأساسي المنظم للالتزامات والعقود، المسؤولية التقصيرية (الفصول 77-85)، مطل المدين والإنذار (الفصل 255) والتقادم المدني.",
    keywords: ["doc", "contrat", "responsabilité", "mise en demeure", "الالتزامات والعقود"],
    versionNumber: 1,
  },
  {
    id: "seed-code-penal",
    titleFr: "Code Pénal Marocain",
    titleAr: "مجموعة القانون الجنائي المغربي",
    referenceNumber: "Dahir n° 1-59-413 du 28 joumada II 1382 (26 nov. 1962)",
    publicationDate: "1963-06-05",
    effectiveDate: "1963-06-17",
    category: "Droit pénal",
    sourceName: "Portail Adala — Ministère de la Justice",
    sourceUrl: "https://adala.justice.gov.ma/",
    documentReference: "BO n° 2640 bis (version consolidée)",
    lastVerifiedAt: "2026-12-01T00:00:00Z",
    status: "en_vigueur",
    summaryFr:
      "Définit les crimes, délits et contraventions, les peines applicables, la légitime défense, les circonstances atténuantes et la responsabilité pénale.",
    summaryAr:
      "يحدد الجنايات والجنح والمخالفات، العقوبات المقررة، الدفاع الشرعي، ظروف التخفيف والمسؤولية الجنائية.",
    keywords: ["code pénal", "délit", "crime", "القانون الجنائي"],
    versionNumber: 1,
  },
  {
    id: "seed-code-commerce",
    titleFr: "Code de Commerce — Loi n° 15-95",
    titleAr: "مدونة التجارة — القانون رقم 15.95",
    referenceNumber: "Loi n° 15-95 (Dahir n° 1-96-83 du 1er août 1996)",
    publicationDate: "1996-10-03",
    effectiveDate: "1996-10-03",
    category: "Droit commercial",
    sourceName: "Portail Adala — Ministère de la Justice",
    sourceUrl: "https://adala.justice.gov.ma/",
    documentReference: "BO n° 4418",
    lastVerifiedAt: "2026-12-01T00:00:00Z",
    status: "en_vigueur",
    summaryFr:
      "Régit le commerçant, le fonds de commerce, les effets de commerce (lettre de change, billet à ordre, chèque), les contrats commerciaux et les difficultés de l'entreprise (Livre V amendé par Loi 73-17).",
    summaryAr:
      "تنظم التاجر، الأصل التجاري، الأوراق التجارية (الكمبيالة، السند لأمر، الشيك)، العقود التجارية ومساطر صعوبات المقاولة (الكتاب الخامس المعدل بالقانون 73.17).",
    keywords: ["commerce", "chèque", "difficultés entreprise", "مدونة التجارة", "15.95"],
    versionNumber: 1,
  },
  {
    id: "seed-societes-sa-sarl",
    titleFr: "Droit des Sociétés Commerciales — Lois n° 17-95 (SA) et 5-96 (SARL/SNC)",
    titleAr: "قانون الشركات التجارية — القانون 17.95 والقانون 5.96",
    referenceNumber: "Loi 17-95 & Loi 5-96",
    publicationDate: "1997-05-01",
    effectiveDate: "1997-05-01",
    category: "Droit des sociétés",
    sourceName: "Secrétariat Général du Gouvernement (SGG)",
    sourceUrl: "https://www.sgg.gov.ma/",
    documentReference: "BO n° 4422 & BO n° 4478",
    lastVerifiedAt: "2026-12-01T00:00:00Z",
    status: "en_vigueur",
    summaryFr:
      "Encadre la constitution, la gouvernance, les assemblées, les cessions de parts/actions, la responsabilité des dirigeants et la dissolution des SA, SAS, SARL, SNC et SCS au Maroc.",
    summaryAr:
      "ينظم تأسيس وتسيير الشركات التجارية (شركة المساهمة، الشركة ذات المسؤولية المحدودة)، الجموع العامة، مسؤولية المسيرين وحل الشركات.",
    keywords: ["société", "sarl", "sa", "شركات", "17.95", "5.96"],
    versionNumber: 1,
  },
  {
    id: "seed-code-travail",
    titleFr: "Code du Travail Marocain — Loi n° 65-99",
    titleAr: "مدونة الشغل المغربية — القانون رقم 65.99",
    referenceNumber: "Loi n° 65-99 (Dahir n° 1-03-194 du 11 sept. 2003)",
    publicationDate: "2003-12-08",
    effectiveDate: "2004-06-08",
    category: "Droit du travail",
    sourceName: "Portail Adala — Ministère de la Justice",
    sourceUrl: "https://adala.justice.gov.ma/",
    documentReference: "BO n° 5167 / 5210",
    lastVerifiedAt: "2026-12-01T00:00:00Z",
    status: "en_vigueur",
    summaryFr:
      "Régit les contrats de travail (CDI, CDD), la période d'essai, le licenciement abusif et la procédure disciplinaire (Art. 39, 41, 62), le préavis, l'indemnité de licenciement (Art. 53) et la conciliation préliminaire.",
    summaryAr:
      "تنظم عقود الشغل، فترة الاختبار، الفصل التعسفي والمسطرة التأديبية (المواد 39 و41 و62)، أجل الإخطار وتعويضات الفصل (المادة 53).",
    keywords: ["travail", "licenciement", "préavis", "مدونة الشغل", "65.99"],
    versionNumber: 1,
  },
  {
    id: "seed-code-droits-reels",
    titleFr: "Code des Droits Réels (Loi n° 39-08) & Immatriculation Foncière (Loi 14-07)",
    titleAr: "مدونة الحقوق العينية (قانون 39.08) والتحفيظ العقاري (قانون 14.07)",
    referenceNumber: "Loi n° 39-08 & Dahir du 12 août 1913 modifié par Loi 14-07",
    publicationDate: "2011-11-24",
    effectiveDate: "2012-05-24",
    category: "Droit immobilier",
    sourceName: "Portail Adala — Ministère de la Justice",
    sourceUrl: "https://adala.justice.gov.ma/",
    documentReference: "BO n° 5998",
    lastVerifiedAt: "2026-12-01T00:00:00Z",
    status: "en_vigueur",
    summaryFr:
      "Régit la propriété immobilière, les droits réels principaux et accessoires, l'authenticité des actes (Art. 4), la préemption (Chefâa), la sortie de l'indivision (Art. 27) et l'effet purgatif du titre foncier.",
    summaryAr:
      "تنظم الملكية العقارية والحقوق العينية، رسمية العقود (المادة 4)، الشفعة، إنهاء حالة الشياع (المادة 27) وآثار الرسم العقاري.",
    keywords: ["immobilier", "titre foncier", "indivision", "الحقوق العينية", "39.08"],
    versionNumber: 1,
  },
  {
    id: "seed-juridictions-admin",
    titleFr: "Tribunaux Administratifs (Loi 41-90) & Cours d'Appel Administratives (Loi 80-03)",
    titleAr: "المحاكم الإدارية (قانون 41.90) ومحاكم الاستئناف الإدارية (قانون 80.03)",
    referenceNumber: "Loi n° 41-90 & Loi n° 80-03",
    publicationDate: "1993-11-03",
    effectiveDate: "1994-03-01",
    category: "Droit administratif",
    sourceName: "Portail Adala — Ministère de la Justice",
    sourceUrl: "https://adala.justice.gov.ma/",
    documentReference: "BO n° 4227 & BO n° 5398",
    lastVerifiedAt: "2026-12-01T00:00:00Z",
    status: "en_vigueur",
    summaryFr:
      "Compétence administrative pour les recours en annulation pour excès de pouvoir (délai de 60 jours, Art. 23 Loi 41-90), plein contentieux, marchés publics, expropriation et responsabilité de l'administration.",
    summaryAr:
      "الاختصاص الإداري لدعاوى الإلغاء بسبب تجاوز السلطة (أجل 60 يوما)، القضاء الشامل، الصفقات العمومية ونزع الملكية.",
    keywords: ["administratif", "excès de pouvoir", "41.90", "80.03", "إدارية"],
    versionNumber: 1,
  },
  {
    id: "seed-code-famille",
    titleFr: "Code de la Famille Marocain (Moudawana — Loi n° 70-03)",
    titleAr: "مدونة الأسرة المغربية — القانون رقم 70.03",
    referenceNumber: "Loi n° 70-03 (Dahir n° 1-04-22 du 3 fév. 2004)",
    publicationDate: "2004-02-05",
    effectiveDate: "2004-02-05",
    category: "Droit de la famille",
    sourceName: "Portail Adala — Ministère de la Justice",
    sourceUrl: "https://adala.justice.gov.ma/",
    documentReference: "BO n° 5184",
    lastVerifiedAt: "2026-12-01T00:00:00Z",
    status: "en_vigueur",
    summaryFr:
      "Régit le mariage, les régimes patrimoniaux des époux (Art. 49), le divorce judiciaire et pour discorde (Chiqaq Art. 94-97), la pension alimentaire (Nafaqa), la garde (Hadana) et les successions.",
    summaryAr:
      "تنظم الزواج، تدبير الأموال المكتسبة (المادة 49)، التطليق للشقاق (المواد 94-97)، النفقة، الحضانة والميراث.",
    keywords: ["famille", "moudawana", "divorce", "chiqaq", "مدونة الأسرة", "70.03"],
    versionNumber: 1,
  },
  {
    id: "seed-cgi-fiscal",
    titleFr: "Code Général des Impôts (CGI)",
    titleAr: "المدونة العامة للضرائب",
    referenceNumber: "Art. 5 de la Loi de Finances 2007 (mis à jour annuellement)",
    publicationDate: "2025-12-31",
    effectiveDate: "2026-01-01",
    category: "Droit fiscal",
    sourceName: "Secrétariat Général du Gouvernement (SGG)",
    sourceUrl: "https://www.sgg.gov.ma/",
    documentReference: "CGI — Direction Générale des Impôts / BO Lois de Finances",
    lastVerifiedAt: "2026-12-01T00:00:00Z",
    status: "en_vigueur",
    summaryFr:
      "Régit l'IS, l'IR, la TVA (y compris le taux applicable aux avocats), les droits d'enregistrement et de timbre, ainsi que les procédures de contrôle et de contentieux fiscal.",
    summaryAr:
      "تنظم الضريبة على الشركات، الضريبة على الدخل، الضريبة على القيمة المضافة، حقوق التسجيل والتنبر ومسطرة المنازعات الجبائية.",
    keywords: ["fiscal", "cgi", "tva", "impôts", "الضرائب"],
    versionNumber: 1,
  },
  {
    id: "seed-loi-bancaire",
    titleFr: "Loi relative aux établissements de crédit et organismes assimilés — Loi 103-12",
    titleAr: "القانون المتعلق بمؤسسات الائتمان والهيئات المعتبرة في حكمها — قانون 103.12",
    referenceNumber: "Loi n° 103-12 (Dahir n° 1-14-193 du 24 déc. 2014)",
    publicationDate: "2015-01-22",
    effectiveDate: "2015-01-22",
    category: "Droit bancaire",
    sourceName: "Secrétariat Général du Gouvernement (SGG)",
    sourceUrl: "https://www.sgg.gov.ma/",
    documentReference: "BO n° 6328",
    lastVerifiedAt: "2026-12-01T00:00:00Z",
    status: "en_vigueur",
    summaryFr:
      "Encadre l'activité bancaire, les banques participatives, le secret professionnel bancaire, le recouvrement des créances bancaires et la protection de la clientèle.",
    summaryAr:
      "يؤطر النشاط البنكي، الأبناك التشاركية، السر المهني البنكي وتحصيل الديون البنكية وحماية الزبناء.",
    keywords: ["bancaire", "crédit", "banque", "103.12", "بنكي"],
    versionNumber: 1,
  },
  {
    id: "seed-code-assurances",
    titleFr: "Code des Assurances — Loi n° 17-99",
    titleAr: "مدونة التأمينات — القانون رقم 17.99",
    referenceNumber: "Loi n° 17-99 (Dahir n° 1-02-238 du 3 oct. 2002)",
    publicationDate: "2002-11-07",
    effectiveDate: "2002-11-07",
    category: "Droit des assurances",
    sourceName: "Portail Adala — Ministère de la Justice",
    sourceUrl: "https://adala.justice.gov.ma/",
    documentReference: "BO n° 5054",
    lastVerifiedAt: "2026-12-01T00:00:00Z",
    status: "en_vigueur",
    summaryFr:
      "Régit les contrats d'assurance, l'assurance automobile obligatoire, la prescription biennale (Art. 36), l'indemnisation des victimes d'accidents de la circulation (Dahir 1984) et le contrôle ACAPS.",
    summaryAr:
      "تنظم عقود التأمين، التأمين الإجباري عن السيارات، التقادم السنتي (المادة 36) وتعويض ضحايا حوادث السير.",
    keywords: ["assurance", "accident", "indemnisation", "التأمينات", "17.99"],
    versionNumber: 1,
  },
  {
    id: "seed-bail-commercial-49-16",
    titleFr: "Baux d'immeubles ou locaux à usage commercial — Loi n° 49-16",
    titleAr: "كراء العقارات أو المحلات المخصصة للاستعمال التجاري — القانون 49.16",
    referenceNumber: "Loi n° 49-16 (Dahir n° 1-16-99 du 18 juil. 2016)",
    publicationDate: "2016-08-11",
    effectiveDate: "2017-02-11",
    category: "Droit des affaires",
    sourceName: "Secrétariat Général du Gouvernement (SGG)",
    sourceUrl: "https://www.sgg.gov.ma/",
    documentReference: "BO n° 6490",
    lastVerifiedAt: "2026-12-01T00:00:00Z",
    status: "en_vigueur",
    summaryFr:
      "Remplace le Dahir du 24 mai 1955. Exige l'écrit à date certaine, encadre le droit au renouvellement, l'indemnité d'éviction (Art. 7) et les motifs d'expulsion (Art. 8 & 26).",
    summaryAr:
      "نسخ ظهير 24 ماي 1955، يشترط الكتابة ثابتة التاريخ، وينظم الحق في التجديد، التعويض عن الإفراغ ومساطر استرجاع المحل التجاري.",
    keywords: ["bail commercial", "affaires", "éviction", "49.16", "الكراء التجاري"],
    versionNumber: 1,
  },
  {
    id: "seed-cpc-maroc",
    titleFr: "Code de Procédure Civile (CPC)",
    titleAr: "قانون المسطرة المدنية المغربي",
    referenceNumber: "Dahir portant loi n° 1-74-447 du 28 septembre 1974",
    publicationDate: "1974-09-30",
    effectiveDate: "1974-10-01",
    category: "Procédure civile",
    sourceName: "Portail Adala — Ministère de la Justice",
    sourceUrl: "https://adala.justice.gov.ma/",
    documentReference: "BO n° 3230 bis (version consolidée)",
    lastVerifiedAt: "2026-12-01T00:00:00Z",
    status: "en_vigueur",
    summaryFr:
      "Organise l'action en justice (Art. 1), les mentions de la requête (Art. 31-32), la compétence territoriale (Art. 27-30), les notifications, les délais d'appel (Art. 134), de cassation (Art. 358) et l'exécution.",
    summaryAr:
      "ينظم الدعوى، شروط المقال الافتتاحي (الفصلان 31-32)، الاختصاص، التبليغ، آجال الاستئناف (الفصل 134) والنقض (الفصل 358) والتنفيذ.",
    keywords: ["cpc", "procédure civile", "appel", "cassation", "المسطرة المدنية"],
    versionNumber: 1,
  },
  {
    id: "seed-cpp-maroc",
    titleFr: "Code de Procédure Pénale — Loi n° 22-01",
    titleAr: "قانون المسطرة الجنائية — القانون رقم 22.01",
    referenceNumber: "Loi n° 22-01 (Dahir n° 1-02-255 du 3 octobre 2002)",
    publicationDate: "2003-01-30",
    effectiveDate: "2003-10-01",
    category: "Procédure pénale",
    sourceName: "Portail Adala — Ministère de la Justice",
    sourceUrl: "https://adala.justice.gov.ma/",
    documentReference: "BO n° 5078",
    lastVerifiedAt: "2026-12-01T00:00:00Z",
    status: "en_vigueur",
    summaryFr:
      "Régit l'enquête préliminaire, la garde à vue et l'assistance de l'avocat, l'instruction préparatoire, la détention préventive, l'audience correctionnelle/criminelle et les délais d'appel pénal (Art. 400).",
    summaryAr:
      "ينظم البحث التمهيدي، الحراسة النظرية ومؤازرة المحامي، التحقيق الإعدادي، الاعتقال الاحتياطي، الجلسات وآجال الطعن الجنائية (المادة 400).",
    keywords: ["cpp", "procédure pénale", "garde à vue", "22.01", "المسطرة الجنائية"],
    versionNumber: 1,
  },
  {
    id: "seed-profession-avocat",
    titleFr: "Loi organisant la profession d'avocat au Maroc (Loi n° 28-08)",
    titleAr: "القانون المنظم لمهنة المحاماة بالمغرب — القانون رقم 28.08",
    referenceNumber: "Loi n° 28-08 (Dahir n° 1-08-101 du 20 oct. 2008)",
    publicationDate: "2008-11-06",
    effectiveDate: "2008-11-06",
    category: "Réglementation professionnelle",
    sourceName: "Portail Adala — Ministère de la Justice",
    sourceUrl: "https://adala.justice.gov.ma/",
    documentReference: "BO n° 5680",
    lastVerifiedAt: "2026-12-01T00:00:00Z",
    status: "en_vigueur",
    summaryFr:
      "Définit les conditions d'accès au Barreau, les droits et devoirs de l'avocat, le secret professionnel, le monopole de représentation, les honoraires et la discipline ordinale.",
    summaryAr:
      "يحدد شروط الولوج لمهنة المحاماة، حقوق وواجبات المحامي، السر المهني، الأتعاب، الحصانة والمسطرة التأديبية أمام مجلس الهيئة.",
    keywords: ["avocat", "barreau", "déontologie", "28.08", "المحاماة"],
    versionNumber: 1,
  },
  {
    id: "seed-jurisp-cassation-cspj",
    titleFr: "Recueil officiel des arrêts de la Cour de Cassation (Portail CSPJ)",
    titleAr: "بوابة قرارات محكمة النقض — المجلس الأعلى للسلطة القضائية",
    referenceNumber: "Juriscassation CSPJ",
    publicationDate: "2026-01-01",
    effectiveDate: "2026-01-01",
    category: "Jurisprudence marocaine",
    sourceName: "Cour de Cassation / Conseil Supérieur du Pouvoir Judiciaire (CSPJ)",
    sourceUrl: "https://juriscassation.cspj.ma/",
    documentReference: "Portail officiel Juriscassation CSPJ",
    lastVerifiedAt: "2026-12-01T00:00:00Z",
    status: "jurisprudence",
    summaryFr:
      "Portail officiel publiant les arrêts et principes jurisprudentiels de la Cour de Cassation (Chambres civile, commerciale, sociale, pénale, administrative et statut personnel).",
    summaryAr:
      "البوابة الرسمية لنشر قرارات ومبادئ محكمة النقض في الغرف المدنية والتجارية والاجتماعية والجنائية والإدارية والأحوال الشخصية.",
    keywords: ["jurisprudence", "cour de cassation", "cspj", "محكمة النقض"],
    versionNumber: 1,
  },
];

export function classifyMoroccanLegalCategory(text: string): MoroccanLegalCategory {
  const lower = text.toLowerCase();
  if (/(دستور|constitution|محكمة دستورية|cour constitutionnelle)/i.test(lower)) {
    return "Constitution marocaine";
  }
  if (/(جنائي|جنائية|عقوبات|pénal|penal|crime|délit)/i.test(lower)) {
    if (/(مسطرة جنائية|procédure pénale|garde à vue)/i.test(lower)) {
      return "Procédure pénale";
    }
    return "Droit pénal";
  }
  if (/(مسطرة مدنية|procédure civile|تبليغ|تنفيذ|استئناف|نقض)/i.test(lower)) {
    return "Procédure civile";
  }
  if (/(شغل|عمل|أجير|travail|social|salarié|cnss)/i.test(lower)) {
    return "Droit du travail";
  }
  if (/(ضريبة|ضرائب|جباي|مالية|fiscal|impôt|tva|douane)/i.test(lower)) {
    return "Droit fiscal";
  }
  if (/(شركات|مساهمة|محدودة|société|sarl|sas)/i.test(lower)) {
    return "Droit des sociétés";
  }
  if (/(بنك|ائتمان|بنكي|bancaire|crédit|bank al-maghrib)/i.test(lower)) {
    return "Droit bancaire";
  }
  if (/(تأمين|حوادث السير|assurance|acaps)/i.test(lower)) {
    return "Droit des assurances";
  }
  if (/(تجاري|تجارة|شيك|commercial|commerce)/i.test(lower)) {
    return "Droit commercial";
  }
  if (/(مقاولة|استثمار|منافسة|صفقات|affaires|bail commercial|49-16)/i.test(lower)) {
    return "Droit des affaires";
  }
  if (/(عقار|تحفيظ|ملكية|عينية|immobilier|foncier|copropriété)/i.test(lower)) {
    return "Droit immobilier";
  }
  if (/(إداري|إدارية|جماعات|وظيفة عمومية|administratif|collectivités)/i.test(lower)) {
    return "Droit administratif";
  }
  if (/(أسرة|زواج|طلاق|نفقة|حضانة|famille|moudawana)/i.test(lower)) {
    return "Droit de la famille";
  }
  if (/(محاماة|موثق|عدول|مفوض|قضائي|مهنة|avocat|barreau|déontologie)/i.test(lower)) {
    return "Réglementation professionnelle";
  }
  if (/(قرار عدد|محكمة النقض|اجتهاد|arrêt|jurisprudence|cassation)/i.test(lower)) {
    return "Jurisprudence marocaine";
  }
  return "Droit civil";
}
