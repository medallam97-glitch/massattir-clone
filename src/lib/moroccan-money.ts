const UNITS_FR = [
  "zéro",
  "un",
  "deux",
  "trois",
  "quatre",
  "cinq",
  "six",
  "sept",
  "huit",
  "neuf",
  "dix",
  "onze",
  "douze",
  "treize",
  "quatorze",
  "quinze",
  "seize",
  "dix-sept",
  "dix-huit",
  "dix-neuf",
];

const TENS_FR = [
  "",
  "dix",
  "vingt",
  "trente",
  "quarante",
  "cinquante",
  "soixante",
  "soixante",
  "quatre-vingt",
  "quatre-vingt",
];

function belowHundredFr(n: number): string {
  if (n < 20) return UNITS_FR[n];
  const ten = Math.floor(n / 10);
  const unit = n % 10;
  if (ten === 7 || ten === 9) {
    const base = TENS_FR[ten];
    const rem = 10 + unit;
    if (ten === 7 && unit === 1) return `${base} et onze`;
    return `${base}-${UNITS_FR[rem]}`;
  }
  if (unit === 0) {
    return ten === 8 ? "quatre-vingts" : TENS_FR[ten];
  }
  if (unit === 1 && ten !== 8) {
    return `${TENS_FR[ten]} et un`;
  }
  return `${TENS_FR[ten]}-${UNITS_FR[unit]}`;
}

function belowThousandFr(n: number): string {
  const hundreds = Math.floor(n / 100);
  const rem = n % 100;
  if (hundreds === 0) return belowHundredFr(rem);
  const prefix = hundreds === 1 ? "cent" : `${UNITS_FR[hundreds]} cent`;
  if (rem === 0) return hundreds > 1 ? `${prefix}s` : prefix;
  return `${prefix} ${belowHundredFr(rem)}`;
}

export function numberToFrenchWords(num: number): string {
  const n = Math.floor(Math.abs(num));
  if (n === 0) return "zéro";

  const millions = Math.floor(n / 1_000_000);
  const thousands = Math.floor((n % 1_000_000) / 1_000);
  const rest = n % 1_000;

  const parts: string[] = [];
  if (millions > 0) {
    parts.push(
      millions === 1
        ? "un million"
        : `${belowThousandFr(millions)} millions`
    );
  }
  if (thousands > 0) {
    parts.push(
      thousands === 1
        ? "mille"
        : `${belowThousandFr(thousands)} mille`
    );
  }
  if (rest > 0) {
    parts.push(belowThousandFr(rest));
  }

  const phrase = parts.join(" ");
  return phrase.charAt(0).toUpperCase() + phrase.slice(1);
}

export function formatMadAmountInWordsFr(ttc: number): string {
  const dirhams = Math.floor(ttc);
  const centimes = Math.round((ttc - dirhams) * 100);
  const dhWords = numberToFrenchWords(dirhams);
  if (centimes > 0) {
    return `Arrêtée la présente note à la somme de : ${dhWords} dirhams et ${numberToFrenchWords(
      centimes
    ).toLowerCase()} centimes TTC.`;
  }
  return `Arrêtée la présente note à la somme de : ${dhWords} dirhams TTC.`;
}

export function formatMadAmountInWordsAr(ttc: number): string {
  const formatted = ttc.toLocaleString("fr-MA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `حُدِّد مبلغ هذه المذكرة في مجموع: ${formatted} درهم مغربي شامل للضريبة على القيمة المضافة.`;
}

export function formatMAD(amount: number): string {
  return `${amount.toLocaleString("fr-MA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} DH`;
}
