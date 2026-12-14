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
    titleFr: "Convention d'honoraires (Art. 54 Loi 66.23)",
    titleAr: "اتفاقية أتعاب المحامي (المادة 54 من القانون 66.23)",
    categoryFr: "Cabinet",
    categoryAr: "المكتب",
    lang: "fr",
    descriptionFr: "Convention obligatoire encadrant les honoraires entre l'avocat et le client.",
    descriptionAr: "اتفاقية الأتعاب الإلزامية بين المحامي والموكل وفق القانون المنظم للمهنة.",
    body: `CONVENTION D'HONORAIRES (Art. 54 de la Loi 66.23)

Entre :
Maître {{avocat}}, Avocat au {{barreau}}, demeurant à {{adresse_cabinet}} ;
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
    descriptionFr: "Lettre recommandée ou notification par commissaire judiciaire avant assignation.",
    descriptionAr: "إنذار رسمي يبلغ عبر مفوض قضائي أو البريد المضمون قبل رفع الدعوى.",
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
    titleFr: "Requête introductive d'instance civile (AR)",
    titleAr: "مقال افتتاحي للدعوى المدنية (الفصل 31 و 32 ق.م.م)",
    categoryFr: "Procédure",
    categoryAr: "مساطر",
    lang: "ar",
    descriptionFr: "Modèle de requête civile conforme aux articles 31 et 32 du CPC marocain.",
    descriptionAr: "نموذج مقال افتتاحي للدعوى مطابق لمقتضيات الفصلين 31 و 32 من قانون المسطرة المدنية.",
    body: `بسم الله الرحمن الرحيم
المملكة المغربية — وزارة العدل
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
    descriptionFr: "Requête d'appel motivée devant la Cour d'Appel ou Cour d'Appel de Commerce.",
    descriptionAr: "نموذج مقال استئنافي أمام محكمة الاستئناف العادية أو التجارية.",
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
    descriptionFr: "Requête adressée au greffe pour ouvrir un dossier de notification ou d'exécution.",
    descriptionAr: "طلب موجه إلى رئيس كتابة الضبط لفتح ملف التبليغ أو التنفيذ.",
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
    descriptionFr: "Avis officiel de constitution auprès de la juridiction ou d'un confrère.",
    descriptionAr: "مراسلة رسمية بالإشعار بالنيابة أمام المحكمة أو للزميل.",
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
      "L'appel des jugements du tribunal de commerce est interjeté dans un délai de 15 jours à compter de la date de notification du jugement, conformément aux règles prévues au CPC.",
    summaryAr:
      "تستأنف أحكام المحكمة التجارية داخل أجل خمسة عشر يوما من تاريخ تبليغ الحكم وفقا للإجراءات المنصوص عليها في قانون المسطرة المدنية.",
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
      "يحدد أجل رفع طلب النقض أمام محكمة النقض في ثلاثين يوما من يوم تبليغ الحكم المطعون فيه إلى الشخص نفسه أو إلى موطنه الحقيقي.",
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
      "Le délai d'appel des jugements correctionnels est de 10 jours à compter du prononcé du jugement contradictoire ou de sa notification s'il est réputé contradictoire ou par défaut.",
    summaryAr:
      "أجل الاستئناف في القضايا الجنحية عشرة أيام تبتدئ من تاريخ النطق بالحكم إذا كان حضوريا، أو من تاريخ التبليغ في الحالات الأخرى.",
    source: "Code de Procédure Pénale (CPP)",
    days: 10,
  },
  {
    id: "lib-loi-66-23-54",
    category: "lois",
    codeRef: "Loi 66.23 — Art. 54",
    titleFr: "Convention d'honoraires écrite obligatoire",
    titleAr: "إلزامية إبرام اتفاقية الأتعاب المكتوبة (المادة 54)",
    summaryFr:
      "Encadre la transparence de la relation avocat-client en recommandant/exigeant la formalisation écrite des honoraires convenus et des modalités de règlement avant l'engagement des procédures.",
    summaryAr:
      "ينص على توثيق الاتفاق على الأتعاب كتابة بين المحامي وموكله لضمان الشفافية وتفادي النزاعات حول تحديد الأتعاب والمصاريف.",
    source: "Loi régissant la profession d'avocat au Maroc",
  },
  {
    id: "lib-doc-255",
    category: "lois",
    codeRef: "DOC — Art. 255 & 256",
    titleFr: "Mise en demeure du débiteur et effets juridiques",
    titleAr: "مطل المدين وآثاره القانونية (ق.ل.ع)",
    summaryFr:
      "Le débiteur est constitué en demeure par la seule échéance du terme établi par l'acte constitutif de l'obligation, ou par une interpellation formelle exprimant la requête du créancier.",
    summaryAr:
      "يصبح المدين في حالة مطل بمجرد حلول الأجل المقرر في السند المنشئ للالتزام، أو بتوجيه إنذار صريح من الدائن يطالبه فيه بالوفاء.",
    source: "Dahir des Obligations et Contrats (DOC)",
  },
  {
    id: "lib-cass-indivision",
    category: "jurisprudence",
    codeRef: "Cour de Cassation — Arrêt n° 412/1",
    titleFr: "Sortie de l'indivision (إنهاء حالة الشياع) et partage judiciaire",
    titleAr: "قرار محكمة النقض بشأن إنهاء حالة الشياع والقسمة القضائية",
    summaryFr:
      "Nul ne peut être contraint de demeurer dans l'indivision (Art. 978 DOC & Art. 27 Loi 39-08). Le tribunal ordonne une expertise préalable pour déterminer la divisibilité en nature avant toute licitation.",
    summaryAr:
      "لا يجبر أحد على البقاء في الشياع (الفصل 978 ق.ل.ع والمادة 27 من مدونة الحقوق العينية)، وتلزم المحكمة بإجراء خبرة تقنية للتحقق من قابلية العقار للقسمة العينية قبل اللجوء للبيع بالمزاد العلني.",
    source: "Cour de Cassation du Royaume du Maroc (CSPJ)",
  },
  {
    id: "lib-cass-commercial-interets",
    category: "jurisprudence",
    codeRef: "Cour de Cassation — Ch. Commerciale",
    titleFr: "Point de départ des intérêts légaux en matière commerciale",
    titleAr: "سريان الفوائد القانونية في المنازعات التجارية",
    summaryFr:
      "En matière de créances commerciales liquides et exigibles, les intérêts légaux courent à compter de la date de la mise en demeure ou de la demande en justice lorsque le contrat ne fixe pas d'échéance précise.",
    summaryAr:
      "تسري الفوائد القانونية في الديون التجارية الثابتة والمستحقة الأداء من تاريخ الإنذار أو من تاريخ المطالبة القضائية ما لم يتفق الأطراف على خلاف ذلك.",
    source: "Cour de Cassation — Chambre Commerciale",
  },
  {
    id: "lib-loi-80-03",
    category: "textes",
    codeRef: "Loi 80-03 — Art. 9",
    titleFr: "Cours d'Appel Administratives — Compétence & Délai (30j)",
    titleAr: "المحاكم الإدارية ومحاكم الاستئناف الإدارية (قانون 80.03)",
    summaryFr:
      "Les jugements rendus par les tribunaux administratifs sont susceptibles d'appel devant la Cour d'Appel Administrative dans un délai de 30 jours à compter de leur notification.",
    summaryAr:
      "تستأنف الأحكام الصادرة عن المحاكم الإدارية أمام محاكم الاستئناف الإدارية داخل أجل ثلاثين يوما من تاريخ تبليغ الحكم.",
    source: "Bulletin Officiel / Adala Justice",
    days: 30,
  },
];
