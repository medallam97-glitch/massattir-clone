import { Lang } from "@/lib/i18n";
import { FullCabinetData } from "@/lib/cabinet-db";
import type { AccessEvaluation, PublicSaasUser, SaasPlan, UserAsset } from "@/lib/saas-types";

export type NavKey =
  | "dashboard"
  | "mahakim"
  | "clients"
  | "dossiers"
  | "consultations"
  | "audiences"
  | "redaction"
  | "procedures"
  | "rendezvous"
  | "facturation"
  | "documents"
  | "modeles"
  | "professionnels"
  | "rapports"
  | "bibliotheque"
  | "assistant"
  | "equipe"
  | "informations"
  | "parametres"
  | "abonnement"
  | "support";

export interface ModuleProps {
  lang: Lang;
  db: FullCabinetData;
  userAssets?: UserAsset[];
  authUser?: PublicSaasUser | null;
  authAccess?: AccessEvaluation | null;
  plans?: SaasPlan[];
  onAssetsUpdated?: (assets: UserAsset[]) => void;
  onRefreshSession?: () => Promise<void>;
  darkMode: boolean;
  onAction: (action: string, payload?: Record<string, unknown>) => Promise<boolean>;
  onNavigate: (nav: NavKey, focusId?: string) => void;
  focusId?: string | null;
  clearFocusId?: () => void;
  showToast: (msg: string) => void;
}

export function tr(lang: Lang, fr: string, ar: string): string {
  return lang === "ar" ? ar : fr;
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (v: string | number) => {
    const s = String(v ?? "").replace(/"/g, '""');
    return `"${s}"`;
  };
  const csv = [headers.map(escapeCell).join(","), ...rows.map((r) => r.map(escapeCell).join(","))].join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
