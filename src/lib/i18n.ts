export type Lang = "ar" | "fr";

export interface Dictionary {
  brandAr: string;
  brandFr: string;
  phaseBadge: string;
  subtitle: string;
  toggleLang: string;
  syncAll: string;
  syncing: string;
  lastGlobalSync: string;
  connectionStatus: {
    live: string;
    proxy: string;
    sandbox: string;
    checking: string;
  };
  tabs: {
    lookup: string;
    tracked: string;
  };
  mahakimCard: {
    introText: string;
    redWarningPrefix: string;
    redWarningHighlight: string;
    redWarningSuffix: string;
    fullCaseNumberLabel: string;
    caseNumberPlaceholder: string;
    caseCodePlaceholder: string;
    yearPlaceholder: string;
    appealCourtsLabel: string;
    firstInstanceCourtsLabel: string;
    selectAppealPlaceholder: string;
    selectFirstInstancePlaceholder: string;
    firstInstanceCheckbox: string;
    searchButton: string;
    searchingButton: string;
    loadingCourts: string;
    enterFullNumberFirst: string;
    quickCodesLabel: string;
    sampleDossiersLabel: string;
    courtsLoadedBadge: string;
  };
  detail: {
    caseCardTitle: string;
    importToCabinet: string;
    alreadyTracked: string;
    forceSync: string;
    syncingCase: string;
    court: string;
    chamber: string;
    judge: string;
    registrationDate: string;
    nature: string;
    status: string;
    nextHearing: string;
    noneScheduled: string;
    clientLabel: string;
    clientPlaceholder: string;
    saveClient: string;
    tabs: {
      hearings: string;
      parties: string;
      notifications: string;
      diagnostics: string;
    };
    table: {
      date: string;
      chamber: string;
      decision: string;
      nextDate: string;
      role: string;
      name: string;
      lawyer: string;
      notifRef: string;
      type: string;
      target: string;
      result: string;
    };
    deadlineAlertTitle: string;
    daysLeft: string;
    expired: string;
    emptyStateTitle: string;
    emptyStateDesc: string;
  };
  roleDuJour: {
    title: string;
    subtitle: string;
    upcomingHearings: string;
    activeDeadlines: string;
    noHearings: string;
    stampSub: string;
    trackedCount: string;
    updatesDetected: string;
  };
  tracked: {
    title: string;
    subtitle: string;
    empty: string;
    viewDetails: string;
    syncOne: string;
    remove: string;
    newUpdateBadge: string;
    lastSynced: string;
    simulateMahakimChange: string;
  };
}

export const DICTIONARIES: Record<Lang, Dictionary> = {
  ar: {
    brandAr: "مساطير",
    brandFr: "AvocatPro",
    phaseBadge: "معاينة حية · محاكم.ما",
    subtitle: "نظام تتبع الملفات القضائية والربط المباشر مع بوابة محاكم.ما للمحامين",
    toggleLang: "Français",
    syncAll: "تحديث جميع الملفات (محاكم.ما)",
    syncing: "جاري التحديث...",
    lastGlobalSync: "آخر مزامنة",
    connectionStatus: {
      live: "اتصال مباشر بـ mahakim.ma",
      proxy: "اتصال عبر خادم المغرب (Proxy)",
      sandbox: "وضع المحاكاة القضائية (mahakim.ma غير متاح من هذه الشبكة)",
      checking: "جاري فحص الاتصال ببوابة محاكم.ما...",
    },
    tabs: {
      lookup: "البحث في بوابة محاكم.ما",
      tracked: "ملفات المكتب المتتبعة",
    },
    mahakimCard: {
      introText:
        "تمكنكم هذه الواجهة من الإطلاع على مآل ملفاتكم المدنية، الإدارية، التجارية بما فيها التبليغ والتنفيذ وكذلك الملفات الزجرية والشكايات والمحاضر على مستوى المحاكم الإبتدائية والإستئنافية العادية والمختصة",
      redWarningPrefix: "المرجو منكم إدخال الرقم الكامل للملف/المحضر/الشكاية ",
      redWarningHighlight: "أولا،",
      redWarningSuffix: " ليتم تحميل لائحة المحاكم أوتوماتيكيا وبعد ذلك يمكنكم اختيار المحكمة",
      fullCaseNumberLabel: "الرقم الكامل للملف",
      caseNumberPlaceholder: "رقم الملف *",
      caseCodePlaceholder: "رمز الملف *",
      yearPlaceholder: "السنة *",
      appealCourtsLabel: "محاكم الإستئناف",
      firstInstanceCourtsLabel: "المحاكم الإبتدائية",
      selectAppealPlaceholder: "اختيار محكمة الاستئناف",
      selectFirstInstancePlaceholder: "اختيار المحكمة الابتدائية",
      firstInstanceCheckbox: "هل تريد البحث بالمحاكم الابتدائية",
      searchButton: "بحث",
      searchingButton: "جاري البحث...",
      loadingCourts: "جاري تحميل لائحة المحاكم...",
      enterFullNumberFirst: "أدخل رقم الملف والرمز والسنة أولا لتفعيل لائحة المحاكم",
      quickCodesLabel: "رموز الملفات الشائعة:",
      sampleDossiersLabel: "تجربة سريعة بملفات نموذجية:",
      courtsLoadedBadge: "محكمة جاهزة",
    },
    detail: {
      caseCardTitle: "بطاقة تتبع الملف القضائي",
      importToCabinet: "إضافة وتتبع في المكتب",
      alreadyTracked: "متتبع في المكتب",
      forceSync: "تحديث من محاكم.ما",
      syncingCase: "جاري التحديث...",
      court: "المحكمة",
      chamber: "الغرفة / القاعة",
      judge: "القاضي / المستشار المقرر",
      registrationDate: "تاريخ التسجيل",
      nature: "نوع القضية",
      status: "مآل الملف الحالي",
      nextHearing: "الجلسة القادمة",
      noneScheduled: "غير محددة / في المداولة",
      clientLabel: "الموكل المرتبط بالملف",
      clientPlaceholder: "أدخل اسم الموكل (مثلا: شركة الأطلس للاستثمار)",
      saveClient: "حفظ",
      tabs: {
        hearings: "الجلسات والقرارات",
        parties: "الأطراف والمحامون",
        notifications: "التبليغ والتنفيذ",
        diagnostics: "مصدر البيانات (API)",
      },
      table: {
        date: "تاريخ الجلسة",
        chamber: "الغرفة",
        decision: "الإجراء / القرار",
        nextDate: "الجلسة الموالية",
        role: "الصفة",
        name: "الاسم الكامل",
        lawyer: "الدفاع / المحامي",
        notifRef: "رقم الملف / الإجراء",
        type: "النوع",
        target: "المعني بالإجراء",
        result: "المآل",
      },
      deadlineAlertTitle: "احتساب تلقائي للأجل القانوني",
      daysLeft: "أيام متبقية",
      expired: "انتهى الأجل",
      emptyStateTitle: "ابحث عن أي ملف في بوابة محاكم.ما",
      emptyStateDesc:
        "أدخل الرقم الكامل للملف (الرقم، الرمز، السنة) أعلاه ليتم تحميل المحاكم المختصة وجلب الجلسات والأطراف والتبليغ والآجال القانونية تلقائيا.",
    },
    roleDuJour: {
      title: "جدول جلسات اليوم والمكتب",
      subtitle: "مزامنة تلقائية مع بوابة محاكم.ما",
      upcomingHearings: "الجلسات القادمة",
      activeDeadlines: "آجال قانونية حرجة",
      noHearings: "لا توجد جلسات مبرمجة حاليا",
      stampSub: "avocat.2lamarketing.com",
      trackedCount: "ملفات متتبعة",
      updatesDetected: "تحديثات جديدة",
    },
    tracked: {
      title: "ملفات المكتب المتتبعة عبر محاكم.ما",
      subtitle: "يتم فحص التغييرات في الجلسات والأحكام واحتساب آجال الطعن تلقائيا",
      empty: "لم تضف أي ملف بعد. ابحث عن ملف من واجهة محاكم.ما ثم اضغط على «إضافة وتتبع في المكتب».",
      viewDetails: "فتح البطاقة",
      syncOne: "تحديث",
      remove: "حذف",
      newUpdateBadge: "تحديث جديد من محاكم.ما",
      lastSynced: "آخر تحديث",
      simulateMahakimChange: "محاكاة تحديث جديد من المحكمة",
    },
  },
  fr: {
    brandAr: "مساطير",
    brandFr: "AvocatPro",
    phaseBadge: "Aperçu Live · Mahakim.ma",
    subtitle: "Suivi automatisé des dossiers judiciaires et synchronisation Mahakim.ma pour avocats",
    toggleLang: "العربية",
    syncAll: "Synchroniser tout (Mahakim.ma)",
    syncing: "Synchronisation...",
    lastGlobalSync: "Dernière synchro",
    connectionStatus: {
      live: "Connecté en direct à mahakim.ma",
      proxy: "Connecté via Proxy Maroc",
      sandbox: "Mode Bac à Sable Judiciaire (mahakim.ma inaccessible depuis ce réseau)",
      checking: "Vérification de la connexion mahakim.ma...",
    },
    tabs: {
      lookup: "Recherche Mahakim.ma",
      tracked: "Dossiers suivis du cabinet",
    },
    mahakimCard: {
      introText:
        "Cette interface vous permet de consulter le sort de vos dossiers civils, administratifs et commerciaux — y compris la notification et l'exécution — ainsi que les dossiers pénaux, plaintes et PV auprès des juridictions de première instance et d'appel.",
      redWarningPrefix: "Veuillez saisir le numéro complet du dossier / PV / plainte ",
      redWarningHighlight: "en premier,",
      redWarningSuffix: " afin de charger automatiquement la liste des juridictions puis sélectionner le tribunal.",
      fullCaseNumberLabel: "Numéro complet du dossier",
      caseNumberPlaceholder: "N° Dossier *",
      caseCodePlaceholder: "Code *",
      yearPlaceholder: "Année *",
      appealCourtsLabel: "Cours d'Appel",
      firstInstanceCourtsLabel: "Tribunaux de 1ère Instance",
      selectAppealPlaceholder: "Choisir la Cour d'Appel",
      selectFirstInstancePlaceholder: "Choisir le Tribunal de 1ère Instance",
      firstInstanceCheckbox: "Rechercher dans les Tribunaux de Première Instance",
      searchButton: "Rechercher",
      searchingButton: "Recherche...",
      loadingCourts: "Chargement des juridictions...",
      enterFullNumberFirst: "Saisissez le numéro, le code et l'année pour charger les juridictions",
      quickCodesLabel: "Codes de dossiers fréquents :",
      sampleDossiersLabel: "Tester avec un dossier exemple :",
      courtsLoadedBadge: "juridictions prêtes",
    },
    detail: {
      caseCardTitle: "Fiche de suivi judiciaire (Carte Dossier)",
      importToCabinet: "Importer & Suivre au cabinet",
      alreadyTracked: "Suivi au cabinet",
      forceSync: "Actualiser depuis Mahakim",
      syncingCase: "Actualisation...",
      court: "Juridiction",
      chamber: "Chambre / Salle",
      judge: "Juge / Conseiller rapporteur",
      registrationDate: "Date d'enregistrement",
      nature: "Nature de l'affaire",
      status: "État / Sort actuel",
      nextHearing: "Prochaine audience",
      noneScheduled: "Non fixée / En délibéré",
      clientLabel: "Client rattaché au dossier",
      clientPlaceholder: "Nom du client (ex: Sté Atlas Invest SARL)",
      saveClient: "Enregistrer",
      tabs: {
        hearings: "Audiences & Décisions",
        parties: "Parties & Avocats",
        notifications: "Notification & Exécution",
        diagnostics: "Source API & Synchro",
      },
      table: {
        date: "Date d'audience",
        chamber: "Chambre",
        decision: "Décision / Étape",
        nextDate: "Renvoi au",
        role: "Qualité",
        name: "Identité",
        lawyer: "Avocat constitué",
        notifRef: "Réf. dossier / acte",
        type: "Type",
        target: "Destinataire",
        result: "Statut / Sort",
      },
      deadlineAlertTitle: "Calcul automatique du délai légal",
      daysLeft: "jours restants",
      expired: "Délai expiré",
      emptyStateTitle: "Recherchez un dossier sur Mahakim.ma",
      emptyStateDesc:
        "Saisissez le numéro complet (N°, code à 4 chiffres, année) ci-dessus pour charger automatiquement les juridictions compétentes et récupérer audiences, parties, notifications et délais légaux.",
    },
    roleDuJour: {
      title: "Rôle du jour & Cabinet",
      subtitle: "Synchronisé avec le portail Mahakim.ma",
      upcomingHearings: "Prochaines audiences",
      activeDeadlines: "Délais légaux critiques",
      noHearings: "Aucune audience programmée",
      stampSub: "avocat.2lamarketing.com",
      trackedCount: "Dossiers suivis",
      updatesDetected: "Mises à jour",
    },
    tracked: {
      title: "Dossiers du cabinet synchronisés avec Mahakim.ma",
      subtitle: "Détection automatique des nouvelles audiences, jugements et délais de recours",
      empty: "Aucun dossier suivi pour le moment. Recherchez un dossier ci-dessus puis cliquez sur « Importer & Suivre ».",
      viewDetails: "Ouvrir la fiche",
      syncOne: "Synchro",
      remove: "Retirer",
      newUpdateBadge: "Mise à jour Mahakim",
      lastSynced: "Dernière synchro",
      simulateMahakimChange: "Simuler une nouvelle audience / décision Mahakim",
    },
  },
};
