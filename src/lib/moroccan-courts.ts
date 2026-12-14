export type CourtSpecialty = "normal" | "commercial" | "administrative";
export type CourtLevel = "appeal" | "first_instance";

export interface MoroccanCourt {
  id: string;
  mahakimId: number;
  nameAr: string;
  nameFr: string;
  city: string;
  aliases?: string[];
  level: CourtLevel;
  specialty: CourtSpecialty;
  parentAppealId?: string;
}

export interface MoroccanCaseCode {
  code: string;
  labelAr: string;
  labelFr: string;
  category:
    | "civil"
    | "commercial"
    | "administrative"
    | "family"
    | "penal"
    | "notification"
    | "execution";
  specialty: CourtSpecialty;
  appealDeadlineDays: number;
  legalBasisFr: string;
  legalBasisAr: string;
}

export const MOROCCAN_CASE_CODES: MoroccanCaseCode[] = [
  {
    code: "1201",
    labelAr: "مدني متنوع (ابتدائي / استئنافي)",
    labelFr: "Civil divers",
    category: "civil",
    specialty: "normal",
    appealDeadlineDays: 30,
    legalBasisFr: "Art. 134 CPC (Délai d'appel civil : 30 jours)",
    legalBasisAr: "الفصل 134 من ق.م.م (أجل الاستئناف المدني: 30 يوما)",
  },
  {
    code: "1101",
    labelAr: "استعجالي مدني",
    labelFr: "Référé civil",
    category: "civil",
    specialty: "normal",
    appealDeadlineDays: 15,
    legalBasisFr: "Art. 153 CPC (Appel des ordonnances de référé : 15 jours)",
    legalBasisAr: "الفصل 153 من ق.م.م (أجل استئناف الأوامر الاستعجالية: 15 يوما)",
  },
  {
    code: "1401",
    labelAr: "عقاري (التحفيظ والمنازعات العقارية)",
    labelFr: "Immobilier & Immatriculation foncière",
    category: "civil",
    specialty: "normal",
    appealDeadlineDays: 30,
    legalBasisFr: "Art. 134 CPC / Dahir 1913 (Appel immobilier : 30 jours)",
    legalBasisAr: "الفصل 134 من ق.م.م / ظهير التحفيظ العقاري (30 يوما)",
  },
  {
    code: "1501",
    labelAr: "اجتماعي (نزاعات الشغل)",
    labelFr: "Social (Conflits du travail)",
    category: "civil",
    specialty: "normal",
    appealDeadlineDays: 30,
    legalBasisFr: "Art. 134 & 287 CPC (Appel social : 30 jours)",
    legalBasisAr: "الفصل 134 و 287 من ق.م.م (أجل الاستئناف الاجتماعي: 30 يوما)",
  },
  {
    code: "1601",
    labelAr: "قضاء الأسرة (مدونة الأسرة)",
    labelFr: "Affaires de la famille (Moudawana)",
    category: "family",
    specialty: "normal",
    appealDeadlineDays: 30,
    legalBasisFr: "Code de la Famille & Art. 134 CPC (30 jours)",
    legalBasisAr: "مدونة الأسرة والفصل 134 من ق.م.م (30 يوما)",
  },
  {
    code: "8201",
    labelAr: "تجاري (المنازعات التجارية)",
    labelFr: "Commercial (Litiges commerciaux)",
    category: "commercial",
    specialty: "commercial",
    appealDeadlineDays: 15,
    legalBasisFr: "Art. 18 Loi 53-95 (Appel commercial : 15 jours)",
    legalBasisAr: "المادة 18 من القانون 53.95 (أجل الاستئناف التجاري: 15 يوما)",
  },
  {
    code: "8202",
    labelAr: "صعوبات المقاولة",
    labelFr: "Difficultés de l'entreprise",
    category: "commercial",
    specialty: "commercial",
    appealDeadlineDays: 10,
    legalBasisFr: "Art. 762 Code de commerce (Appel : 10 jours)",
    legalBasisAr: "المادة 762 من مدونة التجارة (أجل الاستئناف: 10 أيام)",
  },
  {
    code: "7101",
    labelAr: "إداري (إلغاء وتعويض)",
    labelFr: "Administratif (Annulation & Plein contentieux)",
    category: "administrative",
    specialty: "administrative",
    appealDeadlineDays: 30,
    legalBasisFr: "Art. 9 Loi 80-03 (Appel administratif : 30 jours)",
    legalBasisAr: "المادة 9 من القانون 80.03 (أجل الاستئناف الإداري: 30 يوما)",
  },
  {
    code: "2101",
    labelAr: "جنحي تلبسي / عادي",
    labelFr: "Correctionnel / Pénal",
    category: "penal",
    specialty: "normal",
    appealDeadlineDays: 10,
    legalBasisFr: "Art. 400 CPP (Appel correctionnel : 10 jours)",
    legalBasisAr: "المادة 400 من ق.م.ج (أجل الاستئناف الجنحي: 10 أيام)",
  },
  {
    code: "1205",
    labelAr: "ملف التبليغ",
    labelFr: "Dossier de notification (Tabligh)",
    category: "notification",
    specialty: "normal",
    appealDeadlineDays: 30,
    legalBasisFr: "Art. 37-39 CPC (Suivi de notification)",
    legalBasisAr: "الفصول 37-39 من ق.م.م (تتبع التبليغ القضائي)",
  },
  {
    code: "6101",
    labelAr: "ملف التنفيذ المدني / التجاري",
    labelFr: "Dossier d'exécution (Tanfid)",
    category: "execution",
    specialty: "normal",
    appealDeadlineDays: 15,
    legalBasisFr: "Art. 433+ CPC (Procédure d'exécution)",
    legalBasisAr: "الفصل 433 وما يليه من ق.م.م (مسطرة التنفيذ)",
  },
];

/**
 * Exhaustive Moroccan Judicial Map (Carte Judiciaire du Royaume du Maroc — Décret 2.23.665 & modifications):
 * - 23 Cours d'Appel ordinaires (محاكم الاستئناف)
 * - 5 Cours d'Appel de Commerce (محاكم الاستئناف التجارية)
 * - 5 Cours d'Appel Administratives (محاكم الاستئناف الإدارية)
 * - All 89 Tribunaux de Première Instance (المحاكم الابتدائية) across all 23 districts
 * - All 11 Tribunaux de Commerce (المحاكم التجارية)
 * - All 11 Tribunaux Administratifs (المحاكم الإدارية)
 */
export const MOROCCAN_COURTS: MoroccanCourt[] = [
  // =========================================================================
  // 1. COURS D'APPEL ORDINAIRES (23)
  // =========================================================================
  { id: "ca-casablanca", mahakimId: 101, nameAr: "محكمة الاستئناف بالدار البيضاء", nameFr: "Cour d'Appel de Casablanca", city: "Casablanca", aliases: ["casa", "dar el beida"], level: "appeal", specialty: "normal" },
  { id: "ca-rabat", mahakimId: 102, nameAr: "محكمة الاستئناف بالرباط", nameFr: "Cour d'Appel de Rabat", city: "Rabat", level: "appeal", specialty: "normal" },
  { id: "ca-marrakech", mahakimId: 103, nameAr: "محكمة الاستئناف بمراكش", nameFr: "Cour d'Appel de Marrakech", city: "Marrakech", level: "appeal", specialty: "normal" },
  { id: "ca-fes", mahakimId: 104, nameAr: "محكمة الاستئناف بفاس", nameFr: "Cour d'Appel de Fès", city: "Fès", aliases: ["fez"], level: "appeal", specialty: "normal" },
  { id: "ca-tanger", mahakimId: 105, nameAr: "محكمة الاستئناف بطنجة", nameFr: "Cour d'Appel de Tanger", city: "Tanger", aliases: ["tangier"], level: "appeal", specialty: "normal" },
  { id: "ca-agadir", mahakimId: 106, nameAr: "محكمة الاستئناف بأكادير", nameFr: "Cour d'Appel d'Agadir", city: "Agadir", level: "appeal", specialty: "normal" },
  { id: "ca-oujda", mahakimId: 107, nameAr: "محكمة الاستئناف بوجدة", nameFr: "Cour d'Appel d'Oujda", city: "Oujda", level: "appeal", specialty: "normal" },
  { id: "ca-meknes", mahakimId: 108, nameAr: "محكمة الاستئناف بمكناس", nameFr: "Cour d'Appel de Meknès", city: "Meknès", level: "appeal", specialty: "normal" },
  { id: "ca-kenitra", mahakimId: 109, nameAr: "محكمة الاستئناف بالقنيطرة", nameFr: "Cour d'Appel de Kénitra", city: "Kénitra", level: "appeal", specialty: "normal" },
  { id: "ca-tetouan", mahakimId: 110, nameAr: "محكمة الاستئناف بتطوان", nameFr: "Cour d'Appel de Tétouan", city: "Tétouan", level: "appeal", specialty: "normal" },
  { id: "ca-settat", mahakimId: 111, nameAr: "محكمة الاستئناف بسطات", nameFr: "Cour d'Appel de Settat", city: "Settat", level: "appeal", specialty: "normal" },
  { id: "ca-eljadida", mahakimId: 112, nameAr: "محكمة الاستئناف بالجديدة", nameFr: "Cour d'Appel d'El Jadida", city: "El Jadida", aliases: ["ljadida"], level: "appeal", specialty: "normal" },
  { id: "ca-safi", mahakimId: 113, nameAr: "محكمة الاستئناف بآسفي", nameFr: "Cour d'Appel de Safi", city: "Safi", level: "appeal", specialty: "normal" },
  { id: "ca-benimellal", mahakimId: 114, nameAr: "محكمة الاستئناف ببني ملال", nameFr: "Cour d'Appel de Béni Mellal", city: "Béni Mellal", level: "appeal", specialty: "normal" },
  { id: "ca-khouribga", mahakimId: 115, nameAr: "محكمة الاستئناف بخريبكة", nameFr: "Cour d'Appel de Khouribga", city: "Khouribga", level: "appeal", specialty: "normal" },
  { id: "ca-nador", mahakimId: 116, nameAr: "محكمة الاستئناف بالناظور", nameFr: "Cour d'Appel de Nador", city: "Nador", level: "appeal", specialty: "normal" },
  { id: "ca-alhoceima", mahakimId: 117, nameAr: "محكمة الاستئناف بالحسيمة", nameFr: "Cour d'Appel d'Al Hoceima", city: "Al Hoceima", aliases: ["hoceima"], level: "appeal", specialty: "normal" },
  { id: "ca-taza", mahakimId: 118, nameAr: "محكمة الاستئناف بتازة", nameFr: "Cour d'Appel de Taza", city: "Taza", level: "appeal", specialty: "normal" },
  { id: "ca-errachidia", mahakimId: 119, nameAr: "محكمة الاستئناف بالرشيدية", nameFr: "Cour d'Appel d'Errachidia", city: "Errachidia", aliases: ["rachidia"], level: "appeal", specialty: "normal" },
  { id: "ca-ouarzazate", mahakimId: 120, nameAr: "محكمة الاستئناف بورزازات", nameFr: "Cour d'Appel d'Ouarzazate", city: "Ouarzazate", level: "appeal", specialty: "normal" },
  { id: "ca-laayoune", mahakimId: 121, nameAr: "محكمة الاستئناف بالعيون", nameFr: "Cour d'Appel de Laâyoune", city: "Laâyoune", aliases: ["laayoune"], level: "appeal", specialty: "normal" },
  { id: "ca-guelmim", mahakimId: 122, nameAr: "محكمة الاستئناف بكلميم", nameFr: "Cour d'Appel de Guelmim", city: "Guelmim", level: "appeal", specialty: "normal" },
  { id: "ca-dakhla", mahakimId: 123, nameAr: "محكمة الاستئناف بالداخلة", nameFr: "Cour d'Appel de Dakhla", city: "Dakhla", level: "appeal", specialty: "normal" },

  // =========================================================================
  // 2. COURS D'APPEL DE COMMERCE (5)
  // =========================================================================
  { id: "cac-casablanca", mahakimId: 201, nameAr: "محكمة الاستئناف التجارية بالدار البيضاء", nameFr: "Cour d'Appel de Commerce de Casablanca", city: "Casablanca", level: "appeal", specialty: "commercial" },
  { id: "cac-fes", mahakimId: 202, nameAr: "محكمة الاستئناف التجارية بفاس", nameFr: "Cour d'Appel de Commerce de Fès", city: "Fès", level: "appeal", specialty: "commercial" },
  { id: "cac-marrakech", mahakimId: 203, nameAr: "محكمة الاستئناف التجارية بمراكش", nameFr: "Cour d'Appel de Commerce de Marrakech", city: "Marrakech", level: "appeal", specialty: "commercial" },
  { id: "cac-tanger", mahakimId: 204, nameAr: "محكمة الاستئناف التجارية بطنجة", nameFr: "Cour d'Appel de Commerce de Tanger", city: "Tanger", level: "appeal", specialty: "commercial" },
  { id: "cac-agadir", mahakimId: 205, nameAr: "محكمة الاستئناف التجارية بأكادير", nameFr: "Cour d'Appel de Commerce d'Agadir", city: "Agadir", level: "appeal", specialty: "commercial" },

  // =========================================================================
  // 3. COURS D'APPEL ADMINISTRATIVES (5)
  // =========================================================================
  { id: "caa-rabat", mahakimId: 301, nameAr: "محكمة الاستئناف الإدارية بالرباط", nameFr: "Cour d'Appel Administrative de Rabat", city: "Rabat", level: "appeal", specialty: "administrative" },
  { id: "caa-marrakech", mahakimId: 302, nameAr: "محكمة الاستئناف الإدارية بمراكش", nameFr: "Cour d'Appel Administrative de Marrakech", city: "Marrakech", level: "appeal", specialty: "administrative" },
  { id: "caa-fes", mahakimId: 303, nameAr: "محكمة الاستئناف الإدارية بفاس", nameFr: "Cour d'Appel Administrative de Fès", city: "Fès", level: "appeal", specialty: "administrative" },
  { id: "caa-tanger", mahakimId: 304, nameAr: "محكمة الاستئناف الإدارية بطنجة", nameFr: "Cour d'Appel Administrative de Tanger", city: "Tanger", level: "appeal", specialty: "administrative" },
  { id: "caa-agadir", mahakimId: 305, nameAr: "محكمة الاستئناف الإدارية بأكادير", nameFr: "Cour d'Appel Administrative d'Agadir", city: "Agadir", level: "appeal", specialty: "administrative" },

  // =========================================================================
  // 4. TRIBUNAUX DE PREMIÈRE INSTANCE (TPI - ALL 23 JUDICIAL DISTRICTS)
  // =========================================================================

  // --- Ressort CA Casablanca ---
  { id: "tpi-casa-civil", mahakimId: 401, nameAr: "المحكمة الابتدائية المدنية بالدار البيضاء", nameFr: "TPI Civile de Casablanca", city: "Casablanca", aliases: ["casa civil"], level: "first_instance", specialty: "normal", parentAppealId: "ca-casablanca" },
  { id: "tpi-casa-social", mahakimId: 402, nameAr: "المحكمة الابتدائية الاجتماعية بالدار البيضاء", nameFr: "TPI Sociale de Casablanca", city: "Casablanca", aliases: ["casa social"], level: "first_instance", specialty: "normal", parentAppealId: "ca-casablanca" },
  { id: "tpi-casa-penal", mahakimId: 403, nameAr: "المحكمة الابتدائية الزجرية بالدار البيضاء", nameFr: "TPI Correctionnelle de Casablanca", city: "Casablanca", aliases: ["casa penal", "zاجري"], level: "first_instance", specialty: "normal", parentAppealId: "ca-casablanca" },
  { id: "tpi-mohammedia", mahakimId: 404, nameAr: "المحكمة الابتدائية بالمحمدية", nameFr: "TPI de Mohammédia", city: "Mohammédia", level: "first_instance", specialty: "normal", parentAppealId: "ca-casablanca" },
  { id: "tpi-benslimane", mahakimId: 405, nameAr: "المحكمة الابتدائية ببنسليمان", nameFr: "TPI de Benslimane", city: "Benslimane", aliases: ["ben slimane"], level: "first_instance", specialty: "normal", parentAppealId: "ca-casablanca" },

  // --- Ressort CA Rabat ---
  { id: "tpi-rabat", mahakimId: 406, nameAr: "المحكمة الابتدائية بالرباط", nameFr: "TPI de Rabat", city: "Rabat", level: "first_instance", specialty: "normal", parentAppealId: "ca-rabat" },
  { id: "tpi-sale", mahakimId: 407, nameAr: "المحكمة الابتدائية بسلا", nameFr: "TPI de Salé", city: "Salé", aliases: ["sale"], level: "first_instance", specialty: "normal", parentAppealId: "ca-rabat" },
  { id: "tpi-temara", mahakimId: 408, nameAr: "المحكمة الابتدائية بتمارة", nameFr: "TPI de Témara", city: "Témara", aliases: ["temara"], level: "first_instance", specialty: "normal", parentAppealId: "ca-rabat" },
  { id: "tpi-khemisset", mahakimId: 409, nameAr: "المحكمة الابتدائية بالخميسات", nameFr: "TPI de Khémisset", city: "Khémisset", aliases: ["khemisset"], level: "first_instance", specialty: "normal", parentAppealId: "ca-rabat" },
  { id: "tpi-rommani", mahakimId: 410, nameAr: "المحكمة الابتدائية برماني", nameFr: "TPI de Rommani", city: "Rommani", level: "first_instance", specialty: "normal", parentAppealId: "ca-rabat" },
  { id: "tpi-tiflet", mahakimId: 411, nameAr: "المحكمة الابتدائية بتيفلت", nameFr: "TPI de Tiflet", city: "Tiflet", level: "first_instance", specialty: "normal", parentAppealId: "ca-rabat" },

  // --- Ressort CA Meknès (includes TPI El Hajeb!) ---
  { id: "tpi-meknes", mahakimId: 412, nameAr: "المحكمة الابتدائية بمكناس", nameFr: "TPI de Meknès", city: "Meknès", aliases: ["meknes"], level: "first_instance", specialty: "normal", parentAppealId: "ca-meknes" },
  { id: "tpi-elhajeb", mahakimId: 413, nameAr: "المحكمة الابتدائية بالحاجب", nameFr: "TPI d'El Hajeb", city: "El Hajeb", aliases: ["lhajeb", "el hajeb", "hajeb", "الحاجب"], level: "first_instance", specialty: "normal", parentAppealId: "ca-meknes" },
  { id: "tpi-azrou", mahakimId: 414, nameAr: "المحكمة الابتدائية بأزرو", nameFr: "TPI d'Azrou", city: "Azrou", level: "first_instance", specialty: "normal", parentAppealId: "ca-meknes" },
  { id: "tpi-ifrane", mahakimId: 415, nameAr: "المحكمة الابتدائية بإفران", nameFr: "TPI d'Ifrane", city: "Ifrane", level: "first_instance", specialty: "normal", parentAppealId: "ca-meknes" },
  { id: "tpi-khenifra", mahakimId: 416, nameAr: "المحكمة الابتدائية بخنيفرة", nameFr: "TPI de Khénifra", city: "Khénifra", aliases: ["khenifra"], level: "first_instance", specialty: "normal", parentAppealId: "ca-meknes" },
  { id: "tpi-midelt", mahakimId: 417, nameAr: "المحكمة الابتدائية بميدلت", nameFr: "TPI de Midelt", city: "Midelt", level: "first_instance", specialty: "normal", parentAppealId: "ca-meknes" },

  // --- Ressort CA Fès ---
  { id: "tpi-fes", mahakimId: 418, nameAr: "المحكمة الابتدائية بفاس", nameFr: "TPI de Fès", city: "Fès", aliases: ["fes", "fez"], level: "first_instance", specialty: "normal", parentAppealId: "ca-fes" },
  { id: "tpi-sefrou", mahakimId: 419, nameAr: "المحكمة الابتدائية بصفرو", nameFr: "TPI de Sefrou", city: "Sefrou", level: "first_instance", specialty: "normal", parentAppealId: "ca-fes" },
  { id: "tpi-taounate", mahakimId: 420, nameAr: "المحكمة الابتدائية بتاونات", nameFr: "TPI de Taounate", city: "Taounate", level: "first_instance", specialty: "normal", parentAppealId: "ca-fes" },
  { id: "tpi-missour", mahakimId: 421, nameAr: "المحكمة الابتدائية بميسور (بولمان)", nameFr: "TPI de Missour (Boulemane)", city: "Missour", aliases: ["boulemane", "بولمان"], level: "first_instance", specialty: "normal", parentAppealId: "ca-fes" },

  // --- Ressort CA Marrakech ---
  { id: "tpi-marrakech", mahakimId: 422, nameAr: "المحكمة الابتدائية بمراكش", nameFr: "TPI de Marrakech", city: "Marrakech", level: "first_instance", specialty: "normal", parentAppealId: "ca-marrakech" },
  { id: "tpi-benguerir", mahakimId: 423, nameAr: "المحكمة الابتدائية بابن جرير", nameFr: "TPI de Ben Guerir", city: "Ben Guerir", aliases: ["benguerir", "rehamna", "الرحامنة"], level: "first_instance", specialty: "normal", parentAppealId: "ca-marrakech" },
  { id: "tpi-kelaa-sraghna", mahakimId: 424, nameAr: "المحكمة الابتدائية بقلعة السراغنة", nameFr: "TPI d'El Kelaâ des Sraghna", city: "El Kelaâ des Sraghna", aliases: ["kelaa", "sraghna"], level: "first_instance", specialty: "normal", parentAppealId: "ca-marrakech" },
  { id: "tpi-imintanoute", mahakimId: 425, nameAr: "المحكمة الابتدائية بإمنتانوت (شيشاوة)", nameFr: "TPI d'Imintanoute (Chichaoua)", city: "Imintanoute", aliases: ["chichaoua", "شيشاوة"], level: "first_instance", specialty: "normal", parentAppealId: "ca-marrakech" },
  { id: "tpi-tahannaout", mahakimId: 426, nameAr: "المحكمة الابتدائية بتحناوت (الحوز)", nameFr: "TPI de Tahannaout (Al Haouz)", city: "Tahannaout", aliases: ["al haouz", "الحوز"], level: "first_instance", specialty: "normal", parentAppealId: "ca-marrakech" },
  { id: "tpi-demnate", mahakimId: 427, nameAr: "المحكمة الابتدائية بدمنات", nameFr: "TPI de Demnate", city: "Demnate", level: "first_instance", specialty: "normal", parentAppealId: "ca-marrakech" },

  // --- Ressort CA Agadir ---
  { id: "tpi-agadir", mahakimId: 428, nameAr: "المحكمة الابتدائية بأكادير", nameFr: "TPI d'Agadir", city: "Agadir", level: "first_instance", specialty: "normal", parentAppealId: "ca-agadir" },
  { id: "tpi-inezgane", mahakimId: 429, nameAr: "المحكمة الابتدائية بإنزكان", nameFr: "TPI d'Inezgane", city: "Inezgane", level: "first_instance", specialty: "normal", parentAppealId: "ca-agadir" },
  { id: "tpi-taroudant", mahakimId: 430, nameAr: "المحكمة الابتدائية بتارودانت", nameFr: "TPI de Taroudant", city: "Taroudant", level: "first_instance", specialty: "normal", parentAppealId: "ca-agadir" },
  { id: "tpi-ouled-teima", mahakimId: 431, nameAr: "المحكمة الابتدائية بأولاد تايمة", nameFr: "TPI d'Ouled Teima", city: "Ouled Teima", aliases: ["oulad teima"], level: "first_instance", specialty: "normal", parentAppealId: "ca-agadir" },
  { id: "tpi-tiznit", mahakimId: 432, nameAr: "المحكمة الابتدائية بتيزنيت", nameFr: "TPI de Tiznit", city: "Tiznit", level: "first_instance", specialty: "normal", parentAppealId: "ca-agadir" },
  { id: "tpi-biougra", mahakimId: 433, nameAr: "المحكمة الابتدائية ببيوكرى (شتوكة آيت باها)", nameFr: "TPI de Biougra (Chtouka Aït Baha)", city: "Biougra", aliases: ["chtouka", "شتوكة"], level: "first_instance", specialty: "normal", parentAppealId: "ca-agadir" },
  { id: "tpi-tata", mahakimId: 434, nameAr: "المحكمة الابتدائية بطاطا", nameFr: "TPI de Tata", city: "Tata", level: "first_instance", specialty: "normal", parentAppealId: "ca-agadir" },

  // --- Ressort CA Guelmim ---
  { id: "tpi-guelmim", mahakimId: 435, nameAr: "المحكمة الابتدائية بكلميم", nameFr: "TPI de Guelmim", city: "Guelmim", level: "first_instance", specialty: "normal", parentAppealId: "ca-guelmim" },
  { id: "tpi-tantan", mahakimId: 436, nameAr: "المحكمة الابتدائية بطانطان", nameFr: "TPI de Tan-Tan", city: "Tan-Tan", aliases: ["tantan"], level: "first_instance", specialty: "normal", parentAppealId: "ca-guelmim" },
  { id: "tpi-sidi-ifni", mahakimId: 437, nameAr: "المحكمة الابتدائية بسيدي إفني", nameFr: "TPI de Sidi Ifni", city: "Sidi Ifni", aliases: ["ifni"], level: "first_instance", specialty: "normal", parentAppealId: "ca-guelmim" },
  { id: "tpi-assa-zag", mahakimId: 438, nameAr: "المحكمة الابتدائية بأسا الزاك", nameFr: "TPI d'Assa-Zag", city: "Assa-Zag", level: "first_instance", specialty: "normal", parentAppealId: "ca-guelmim" },

  // --- Ressort CA Tanger ---
  { id: "tpi-tanger", mahakimId: 439, nameAr: "المحكمة الابتدائية بطنجة", nameFr: "TPI de Tanger", city: "Tanger", level: "first_instance", specialty: "normal", parentAppealId: "ca-tanger" },
  { id: "tpi-assilah", mahakimId: 440, nameAr: "المحكمة الابتدائية بأصيلة", nameFr: "TPI d'Assilah", city: "Assilah", aliases: ["asilah"], level: "first_instance", specialty: "normal", parentAppealId: "ca-tanger" },
  { id: "tpi-larache", mahakimId: 441, nameAr: "المحكمة الابتدائية بالعرائش", nameFr: "TPI de Larache", city: "Larache", level: "first_instance", specialty: "normal", parentAppealId: "ca-tanger" },
  { id: "tpi-ksar-el-kebir", mahakimId: 442, nameAr: "المحكمة الابتدائية بالقصر الكبير", nameFr: "TPI de Ksar El Kébir", city: "Ksar El Kébir", aliases: ["ksar kebir"], level: "first_instance", specialty: "normal", parentAppealId: "ca-tanger" },

  // --- Ressort CA Tétouan ---
  { id: "tpi-tetouan", mahakimId: 443, nameAr: "المحكمة الابتدائية بتطوان", nameFr: "TPI de Tétouan", city: "Tétouan", aliases: ["tetouan"], level: "first_instance", specialty: "normal", parentAppealId: "ca-tetouan" },
  { id: "tpi-chefchaouen", mahakimId: 444, nameAr: "المحكمة الابتدائية بشفشاون", nameFr: "TPI de Chefchaouen", city: "Chefchaouen", aliases: ["chaouen"], level: "first_instance", specialty: "normal", parentAppealId: "ca-tetouan" },
  { id: "tpi-ouazzane", mahakimId: 445, nameAr: "المحكمة الابتدائية بوزان", nameFr: "TPI d'Ouazzane", city: "Ouazzane", aliases: ["wazzan"], level: "first_instance", specialty: "normal", parentAppealId: "ca-tetouan" },
  { id: "tpi-mdiq-fnideq", mahakimId: 446, nameAr: "المحكمة الابتدائية بالمضيق الفنيدق", nameFr: "TPI de M'diq-Fnideq", city: "M'diq", aliases: ["fnideq", "mdiq", "المضيق", "الفنيدق"], level: "first_instance", specialty: "normal", parentAppealId: "ca-tetouan" },

  // --- Ressort CA Oujda ---
  { id: "tpi-oujda", mahakimId: 447, nameAr: "المحكمة الابتدائية بوجدة", nameFr: "TPI d'Oujda", city: "Oujda", level: "first_instance", specialty: "normal", parentAppealId: "ca-oujda" },
  { id: "tpi-berkane", mahakimId: 448, nameAr: "المحكمة الابتدائية ببركان", nameFr: "TPI de Berkane", city: "Berkane", level: "first_instance", specialty: "normal", parentAppealId: "ca-oujda" },
  { id: "tpi-taourirt", mahakimId: 449, nameAr: "المحكمة الابتدائية بتاوريرت", nameFr: "TPI de Taourirt", city: "Taourirt", level: "first_instance", specialty: "normal", parentAppealId: "ca-oujda" },
  { id: "tpi-jerada", mahakimId: 450, nameAr: "المحكمة الابتدائية بجرادة", nameFr: "TPI de Jerada", city: "Jerada", level: "first_instance", specialty: "normal", parentAppealId: "ca-oujda" },
  { id: "tpi-bouarfa", mahakimId: 451, nameAr: "المحكمة الابتدائية بفكيك (بوعرفة)", nameFr: "TPI de Figuig (Bouarfa)", city: "Bouarfa", aliases: ["figuig", "فكيك"], level: "first_instance", specialty: "normal", parentAppealId: "ca-oujda" },

  // --- Ressort CA Nador ---
  { id: "tpi-nador", mahakimId: 452, nameAr: "المحكمة الابتدائية بالناظور", nameFr: "TPI de Nador", city: "Nador", level: "first_instance", specialty: "normal", parentAppealId: "ca-nador" },
  { id: "tpi-driouch", mahakimId: 453, nameAr: "المحكمة الابتدائية بالدريوش", nameFr: "TPI de Driouch", city: "Driouch", level: "first_instance", specialty: "normal", parentAppealId: "ca-nador" },

  // --- Ressort CA Al Hoceima ---
  { id: "tpi-alhoceima", mahakimId: 454, nameAr: "المحكمة الابتدائية بالحسيمة", nameFr: "TPI d'Al Hoceima", city: "Al Hoceima", aliases: ["hoceima"], level: "first_instance", specialty: "normal", parentAppealId: "ca-alhoceima" },
  { id: "tpi-targuist", mahakimId: 455, nameAr: "المحكمة الابتدائية بتارجيست", nameFr: "TPI de Targuist", city: "Targuist", level: "first_instance", specialty: "normal", parentAppealId: "ca-alhoceima" },

  // --- Ressort CA Taza ---
  { id: "tpi-taza", mahakimId: 456, nameAr: "المحكمة الابتدائية بتازة", nameFr: "TPI de Taza", city: "Taza", level: "first_instance", specialty: "normal", parentAppealId: "ca-taza" },
  { id: "tpi-guercif", mahakimId: 457, nameAr: "المحكمة الابتدائية بجرسيف", nameFr: "TPI de Guercif", city: "Guercif", level: "first_instance", specialty: "normal", parentAppealId: "ca-taza" },

  // --- Ressort CA Kénitra ---
  { id: "tpi-kenitra", mahakimId: 458, nameAr: "المحكمة الابتدائية بالقنيطرة", nameFr: "TPI de Kénitra", city: "Kénitra", aliases: ["kenitra"], level: "first_instance", specialty: "normal", parentAppealId: "ca-kenitra" },
  { id: "tpi-sidi-kacem", mahakimId: 459, nameAr: "المحكمة الابتدائية بسيدي قاسم", nameFr: "TPI de Sidi Kacem", city: "Sidi Kacem", level: "first_instance", specialty: "normal", parentAppealId: "ca-kenitra" },
  { id: "tpi-sidi-slimane", mahakimId: 460, nameAr: "المحكمة الابتدائية بسيدي سليمان", nameFr: "TPI de Sidi Slimane", city: "Sidi Slimane", level: "first_instance", specialty: "normal", parentAppealId: "ca-kenitra" },
  { id: "tpi-souk-el-arbaa", mahakimId: 461, nameAr: "المحكمة الابتدائية بسوق الأربعاء الغرب", nameFr: "TPI de Souk El Arbaa du Gharb", city: "Souk El Arbaa", level: "first_instance", specialty: "normal", parentAppealId: "ca-kenitra" },
  { id: "tpi-mechraa-bel-ksiri", mahakimId: 462, nameAr: "المحكمة الابتدائية بمشرع بلقصيري", nameFr: "TPI de Mechraâ Bel Ksiri", city: "Mechraâ Bel Ksiri", aliases: ["bel ksiri", "ksiri"], level: "first_instance", specialty: "normal", parentAppealId: "ca-kenitra" },

  // --- Ressort CA Settat ---
  { id: "tpi-settat", mahakimId: 463, nameAr: "المحكمة الابتدائية بسطات", nameFr: "TPI de Settat", city: "Settat", level: "first_instance", specialty: "normal", parentAppealId: "ca-settat" },
  { id: "tpi-berrechid", mahakimId: 464, nameAr: "المحكمة الابتدائية ببرشيد", nameFr: "TPI de Berrechid", city: "Berrechid", level: "first_instance", specialty: "normal", parentAppealId: "ca-settat" },
  { id: "tpi-ben-ahmed", mahakimId: 465, nameAr: "المحكمة الابتدائية بابن أحمد", nameFr: "TPI de Ben Ahmed", city: "Ben Ahmed", aliases: ["benahmed"], level: "first_instance", specialty: "normal", parentAppealId: "ca-settat" },
  { id: "tpi-el-brouj", mahakimId: 466, nameAr: "المحكمة الابتدائية بالبروج", nameFr: "TPI d'El Brouj", city: "El Brouj", aliases: ["brouj"], level: "first_instance", specialty: "normal", parentAppealId: "ca-settat" },

  // --- Ressort CA El Jadida ---
  { id: "tpi-eljadida", mahakimId: 467, nameAr: "المحكمة الابتدائية بالجديدة", nameFr: "TPI d'El Jadida", city: "El Jadida", aliases: ["jadida", "ljadida"], level: "first_instance", specialty: "normal", parentAppealId: "ca-eljadida" },
  { id: "tpi-sidi-bennour", mahakimId: 468, nameAr: "المحكمة الابتدائية بسيدي بنور", nameFr: "TPI de Sidi Bennour", city: "Sidi Bennour", level: "first_instance", specialty: "normal", parentAppealId: "ca-eljadida" },
  { id: "tpi-azemmour", mahakimId: 469, nameAr: "المحكمة الابتدائية بأزمور", nameFr: "TPI d'Azemmour", city: "Azemmour", level: "first_instance", specialty: "normal", parentAppealId: "ca-eljadida" },

  // --- Ressort CA Safi ---
  { id: "tpi-safi", mahakimId: 470, nameAr: "المحكمة الابتدائية بآسفي", nameFr: "TPI de Safi", city: "Safi", level: "first_instance", specialty: "normal", parentAppealId: "ca-safi" },
  { id: "tpi-essaouira", mahakimId: 471, nameAr: "المحكمة الابتدائية بالصويرة", nameFr: "TPI d'Essaouira", city: "Essaouira", level: "first_instance", specialty: "normal", parentAppealId: "ca-safi" },
  { id: "tpi-youssoufia", mahakimId: 472, nameAr: "المحكمة الابتدائية باليوسفية", nameFr: "TPI de Youssoufia", city: "Youssoufia", level: "first_instance", specialty: "normal", parentAppealId: "ca-safi" },

  // --- Ressort CA Béni Mellal ---
  { id: "tpi-benimellal", mahakimId: 473, nameAr: "المحكمة الابتدائية ببني ملال", nameFr: "TPI de Béni Mellal", city: "Béni Mellal", aliases: ["beni mellal"], level: "first_instance", specialty: "normal", parentAppealId: "ca-benimellal" },
  { id: "tpi-kasba-tadla", mahakimId: 474, nameAr: "المحكمة الابتدائية بقصبة تادلة", nameFr: "TPI de Kasba Tadla", city: "Kasba Tadla", aliases: ["tadla"], level: "first_instance", specialty: "normal", parentAppealId: "ca-benimellal" },
  { id: "tpi-fkih-ben-salah", mahakimId: 475, nameAr: "المحكمة الابتدائية بالفقيه بن صالح", nameFr: "TPI de Fkih Ben Salah", city: "Fkih Ben Salah", aliases: ["fquih", "bensalah"], level: "first_instance", specialty: "normal", parentAppealId: "ca-benimellal" },
  { id: "tpi-souk-sebt", mahakimId: 476, nameAr: "المحكمة الابتدائية بسوق السبت أولاد النمة", nameFr: "TPI de Souk Sebt Ouled Nemma", city: "Souk Sebt", level: "first_instance", specialty: "normal", parentAppealId: "ca-benimellal" },
  { id: "tpi-azilal", mahakimId: 477, nameAr: "المحكمة الابتدائية بأزيلال", nameFr: "TPI d'Azilal", city: "Azilal", level: "first_instance", specialty: "normal", parentAppealId: "ca-benimellal" },

  // --- Ressort CA Khouribga ---
  { id: "tpi-khouribga", mahakimId: 478, nameAr: "المحكمة الابتدائية بخريبكة", nameFr: "TPI de Khouribga", city: "Khouribga", level: "first_instance", specialty: "normal", parentAppealId: "ca-khouribga" },
  { id: "tpi-oued-zem", mahakimId: 479, nameAr: "المحكمة الابتدائية بوادي زم", nameFr: "TPI d'Oued Zem", city: "Oued Zem", aliases: ["ouedzem"], level: "first_instance", specialty: "normal", parentAppealId: "ca-khouribga" },
  { id: "tpi-bejaad", mahakimId: 480, nameAr: "المحكمة الابتدائية بأبي الجعد", nameFr: "TPI de Bejaâd", city: "Bejaâd", aliases: ["bejaad", "boujad"], level: "first_instance", specialty: "normal", parentAppealId: "ca-khouribga" },

  // --- Ressort CA Errachidia ---
  { id: "tpi-errachidia", mahakimId: 481, nameAr: "المحكمة الابتدائية بالرشيدية", nameFr: "TPI d'Errachidia", city: "Errachidia", aliases: ["rachidia"], level: "first_instance", specialty: "normal", parentAppealId: "ca-errachidia" },
  { id: "tpi-erfoud", mahakimId: 482, nameAr: "المحكمة الابتدائية بأرفود", nameFr: "TPI d'Erfoud", city: "Erfoud", level: "first_instance", specialty: "normal", parentAppealId: "ca-errachidia" },
  { id: "tpi-rich", mahakimId: 483, nameAr: "المحكمة الابتدائية بالريش", nameFr: "TPI de Rich", city: "Rich", level: "first_instance", specialty: "normal", parentAppealId: "ca-errachidia" },
  { id: "tpi-goulmima", mahakimId: 484, nameAr: "المحكمة الابتدائية بكلميمة", nameFr: "TPI de Goulmima", city: "Goulmima", level: "first_instance", specialty: "normal", parentAppealId: "ca-errachidia" },

  // --- Ressort CA Ouarzazate ---
  { id: "tpi-ouarzazate", mahakimId: 485, nameAr: "المحكمة الابتدائية بورزازات", nameFr: "TPI d'Ouarzazate", city: "Ouarzazate", level: "first_instance", specialty: "normal", parentAppealId: "ca-ouarzazate" },
  { id: "tpi-zagora", mahakimId: 486, nameAr: "المحكمة الابتدائية بزاكورة", nameFr: "TPI de Zagora", city: "Zagora", level: "first_instance", specialty: "normal", parentAppealId: "ca-ouarzazate" },
  { id: "tpi-tinghir", mahakimId: 487, nameAr: "المحكمة الابتدائية بتنغير", nameFr: "TPI de Tinghir", city: "Tinghir", level: "first_instance", specialty: "normal", parentAppealId: "ca-ouarzazate" },

  // --- Ressort CA Laâyoune ---
  { id: "tpi-laayoune", mahakimId: 488, nameAr: "المحكمة الابتدائية بالعيون", nameFr: "TPI de Laâyoune", city: "Laâyoune", aliases: ["laayoune"], level: "first_instance", specialty: "normal", parentAppealId: "ca-laayoune" },
  { id: "tpi-smara", mahakimId: 489, nameAr: "المحكمة الابتدائية بالسمارة", nameFr: "TPI d'Es-Smara", city: "Es-Smara", aliases: ["smara"], level: "first_instance", specialty: "normal", parentAppealId: "ca-laayoune" },
  { id: "tpi-boujdour", mahakimId: 490, nameAr: "المحكمة الابتدائية ببوجدور", nameFr: "TPI de Boujdour", city: "Boujdour", level: "first_instance", specialty: "normal", parentAppealId: "ca-laayoune" },
  { id: "tpi-tarfaya", mahakimId: 491, nameAr: "المحكمة الابتدائية بطرفاية", nameFr: "TPI de Tarfaya", city: "Tarfaya", level: "first_instance", specialty: "normal", parentAppealId: "ca-laayoune" },

  // --- Ressort CA Dakhla ---
  { id: "tpi-dakhla", mahakimId: 492, nameAr: "المحكمة الابتدائية بالداخلة", nameFr: "TPI de Dakhla", city: "Dakhla", level: "first_instance", specialty: "normal", parentAppealId: "ca-dakhla" },

  // =========================================================================
  // 5. TRIBUNAUX DE COMMERCE (11)
  // =========================================================================
  { id: "tc-casablanca", mahakimId: 501, nameAr: "المحكمة التجارية بالدار البيضاء", nameFr: "Tribunal de Commerce de Casablanca", city: "Casablanca", level: "first_instance", specialty: "commercial", parentAppealId: "cac-casablanca" },
  { id: "tc-rabat", mahakimId: 502, nameAr: "المحكمة التجارية بالرباط", nameFr: "Tribunal de Commerce de Rabat", city: "Rabat", level: "first_instance", specialty: "commercial", parentAppealId: "cac-casablanca" },
  { id: "tc-marrakech", mahakimId: 503, nameAr: "المحكمة التجارية بمراكش", nameFr: "Tribunal de Commerce de Marrakech", city: "Marrakech", level: "first_instance", specialty: "commercial", parentAppealId: "cac-marrakech" },
  { id: "tc-fes", mahakimId: 504, nameAr: "المحكمة التجارية بفاس", nameFr: "Tribunal de Commerce de Fès", city: "Fès", level: "first_instance", specialty: "commercial", parentAppealId: "cac-fes" },
  { id: "tc-tanger", mahakimId: 505, nameAr: "المحكمة التجارية بطنجة", nameFr: "Tribunal de Commerce de Tanger", city: "Tanger", level: "first_instance", specialty: "commercial", parentAppealId: "cac-tanger" },
  { id: "tc-agadir", mahakimId: 506, nameAr: "المحكمة التجارية بأكادير", nameFr: "Tribunal de Commerce d'Agadir", city: "Agadir", level: "first_instance", specialty: "commercial", parentAppealId: "cac-agadir" },
  { id: "tc-oujda", mahakimId: 507, nameAr: "المحكمة التجارية بوجدة", nameFr: "Tribunal de Commerce d'Oujda", city: "Oujda", level: "first_instance", specialty: "commercial", parentAppealId: "cac-fes" },
  { id: "tc-meknes", mahakimId: 508, nameAr: "المحكمة التجارية بمكناس", nameFr: "Tribunal de Commerce de Meknès", city: "Meknès", level: "first_instance", specialty: "commercial", parentAppealId: "cac-fes" },
  { id: "tc-benimellal", mahakimId: 509, nameAr: "المحكمة التجارية ببني ملال", nameFr: "Tribunal de Commerce de Béni Mellal", city: "Béni Mellal", level: "first_instance", specialty: "commercial", parentAppealId: "cac-casablanca" },
  { id: "tc-laayoune", mahakimId: 510, nameAr: "المحكمة التجارية بالعيون", nameFr: "Tribunal de Commerce de Laâyoune", city: "Laâyoune", level: "first_instance", specialty: "commercial", parentAppealId: "cac-agadir" },
  { id: "tc-dakhla", mahakimId: 511, nameAr: "المحكمة التجارية بالداخلة", nameFr: "Tribunal de Commerce de Dakhla", city: "Dakhla", level: "first_instance", specialty: "commercial", parentAppealId: "cac-agadir" },

  // =========================================================================
  // 6. TRIBUNAUX ADMINISTRATIFS (11)
  // =========================================================================
  { id: "ta-rabat", mahakimId: 601, nameAr: "المحكمة الإدارية بالرباط", nameFr: "Tribunal Administratif de Rabat", city: "Rabat", level: "first_instance", specialty: "administrative", parentAppealId: "caa-rabat" },
  { id: "ta-casablanca", mahakimId: 602, nameAr: "المحكمة الإدارية بالدار البيضاء", nameFr: "Tribunal Administratif de Casablanca", city: "Casablanca", level: "first_instance", specialty: "administrative", parentAppealId: "caa-rabat" },
  { id: "ta-marrakech", mahakimId: 603, nameAr: "المحكمة الإدارية بمراكش", nameFr: "Tribunal Administratif de Marrakech", city: "Marrakech", level: "first_instance", specialty: "administrative", parentAppealId: "caa-marrakech" },
  { id: "ta-fes", mahakimId: 604, nameAr: "المحكمة الإدارية بفاس", nameFr: "Tribunal Administratif de Fès", city: "Fès", level: "first_instance", specialty: "administrative", parentAppealId: "caa-fes" },
  { id: "ta-tanger", mahakimId: 605, nameAr: "المحكمة الإدارية بطنجة", nameFr: "Tribunal Administratif de Tanger", city: "Tanger", level: "first_instance", specialty: "administrative", parentAppealId: "caa-tanger" },
  { id: "ta-agadir", mahakimId: 606, nameAr: "المحكمة الإدارية بأكادير", nameFr: "Tribunal Administratif d'Agadir", city: "Agadir", level: "first_instance", specialty: "administrative", parentAppealId: "caa-agadir" },
  { id: "ta-oujda", mahakimId: 607, nameAr: "المحكمة الإدارية بوجدة", nameFr: "Tribunal Administratif d'Oujda", city: "Oujda", level: "first_instance", specialty: "administrative", parentAppealId: "caa-fes" },
  { id: "ta-meknes", mahakimId: 608, nameAr: "المحكمة الإدارية بمكناس", nameFr: "Tribunal Administratif de Meknès", city: "Meknès", level: "first_instance", specialty: "administrative", parentAppealId: "caa-fes" },
  { id: "ta-benimellal", mahakimId: 609, nameAr: "المحكمة الإدارية ببني ملال", nameFr: "Tribunal Administratif de Béni Mellal", city: "Béni Mellal", level: "first_instance", specialty: "administrative", parentAppealId: "caa-rabat" },
  { id: "ta-laayoune", mahakimId: 610, nameAr: "المحكمة الإدارية بالعيون", nameFr: "Tribunal Administratif de Laâyoune", city: "Laâyoune", level: "first_instance", specialty: "administrative", parentAppealId: "caa-agadir" },
  { id: "ta-dakhla", mahakimId: 611, nameAr: "المحكمة الإدارية بالداخلة", nameFr: "Tribunal Administratif de Dakhla", city: "Dakhla", level: "first_instance", specialty: "administrative", parentAppealId: "caa-agadir" },
];

export function resolveSpecialtyFromCode(caseCode: string): CourtSpecialty {
  const clean = caseCode.trim();
  const known = MOROCCAN_CASE_CODES.find((c) => c.code === clean);
  if (known) return known.specialty;
  if (clean.startsWith("8")) return "commercial";
  if (clean.startsWith("7")) return "administrative";
  return "normal";
}

export function getCaseCodeInfo(caseCode: string): MoroccanCaseCode {
  const clean = caseCode.trim();
  const found = MOROCCAN_CASE_CODES.find((c) => c.code === clean);
  if (found) return found;
  const specialty = resolveSpecialtyFromCode(clean);
  if (specialty === "commercial") {
    return {
      code: clean,
      labelAr: `ملف تجاري (${clean})`,
      labelFr: `Affaire commerciale (${clean})`,
      category: "commercial",
      specialty: "commercial",
      appealDeadlineDays: 15,
      legalBasisFr: "Art. 18 Loi 53-95 (Appel commercial : 15 jours)",
      legalBasisAr: "المادة 18 من القانون 53.95 (أجل الاستئناف التجاري: 15 يوما)",
    };
  }
  if (specialty === "administrative") {
    return {
      code: clean,
      labelAr: `ملف إداري (${clean})`,
      labelFr: `Affaire administrative (${clean})`,
      category: "administrative",
      specialty: "administrative",
      appealDeadlineDays: 30,
      legalBasisFr: "Art. 9 Loi 80-03 (Appel administratif : 30 jours)",
      legalBasisAr: "المادة 9 من القانون 80.03 (أجل الاستئناف الإداري: 30 يوما)",
    };
  }
  return {
    code: clean,
    labelAr: `ملف مدني / عادي (${clean})`,
    labelFr: `Affaire civile / ordinaire (${clean})`,
    category: "civil",
    specialty: "normal",
    appealDeadlineDays: 30,
    legalBasisFr: "Art. 134 CPC (Délai d'appel civil : 30 jours)",
    legalBasisAr: "الفصل 134 من ق.م.م (أجل الاستئناف المدني: 30 يوما)",
  };
}

export function filterCourtsForLookup(
  caseCode: string,
  searchFirstInstance: boolean
): MoroccanCourt[] {
  const level: CourtLevel = searchFirstInstance ? "first_instance" : "appeal";
  const specialty = resolveSpecialtyFromCode(caseCode);
  const exact = MOROCCAN_COURTS.filter(
    (c) => c.level === level && c.specialty === specialty
  );
  if (exact.length > 0) return exact;
  return MOROCCAN_COURTS.filter((c) => c.level === level);
}
