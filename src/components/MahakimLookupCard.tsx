"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Scale,
  Search,
  Sparkles,
  Wifi,
  X,
} from "lucide-react";
import { Dictionary, Lang } from "@/lib/i18n";
import { MOROCCAN_CASE_CODES, MoroccanCaseCode } from "@/lib/moroccan-courts";
import {
  LiveJurisdiction,
  LookupResult,
  MahakimDossier,
  SyncSourceMode,
} from "@/lib/mahakim-adapter";

interface MahakimLookupCardProps {
  lang: Lang;
  t: Dictionary;
  onDossierFetched: (dossier: MahakimDossier) => void;
}

function normalizeSearch(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[إأآ]/g, "ا")
    .replace(/['’-]/g, " ")
    .trim();
}

interface SearchableCourtSelectProps {
  lang: Lang;
  label: string;
  placeholder: string;
  loadingLabel: string;
  courtsLoadedBadge: string;
  courts: LiveJurisdiction[];
  selectedId: number | null;
  disabled: boolean;
  loading: boolean;
  sourceMode?: SyncSourceMode;
  onChange: (court: LiveJurisdiction) => void;
}

function SearchableCourtSelect({
  lang,
  label,
  placeholder,
  loadingLabel,
  courtsLoadedBadge,
  courts,
  selectedId,
  disabled,
  loading,
  sourceMode,
  onChange,
}: SearchableCourtSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const filtered = useMemo(() => {
    const q = normalizeSearch(query);
    if (!q) return courts;
    return courts.filter((c) => {
      const hay = normalizeSearch(`${c.nameAr} ${c.nameFr || ""} ${c.id}`);
      return hay.includes(q);
    });
  }, [courts, query]);

  const selected = courts.find((c) => c.id === selectedId) || null;

  return (
    <div ref={ref} className="relative">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label className="text-xs font-bold text-[#141c2b]">{label}</label>
        {courts.length > 0 && !loading && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1f5e4e]">
            {sourceMode === "live_mahakim" && <Wifi className="h-3 w-3" />}
            {courts.length} {courtsLoadedBadge}
          </span>
        )}
      </div>

      <button
        type="button"
        disabled={disabled || loading}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between rounded-lg border border-[#141c2b]/20 bg-white py-2.5 pe-3 ps-3 text-start text-sm font-medium text-[#141c2b] transition focus:border-[#141c2b] focus:outline-none focus:ring-2 focus:ring-[#c9a24b]/35 disabled:cursor-not-allowed disabled:bg-[#eef1f5] disabled:text-[#8a93a3]"
      >
        <span className="truncate">
          {loading
            ? loadingLabel
            : selected
            ? lang === "ar"
              ? selected.nameAr
              : selected.nameFr || selected.nameAr
            : placeholder}
        </span>
        {loading ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#c9a24b]" />
        ) : (
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#5b6577] transition ${
              open ? "rotate-180" : ""
            }`}
          />
        )}
      </button>

      {open && !disabled && !loading && (
        <div className="absolute start-0 end-0 top-full z-40 mt-1.5 overflow-hidden rounded-xl border border-[#141c2b]/15 bg-white shadow-xl">
          <div className="flex items-center gap-2 border-b border-[#141c2b]/10 bg-[#f5f7fa] px-3 py-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-[#5b6577]" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                lang === "ar"
                  ? "تصفية المحاكم (مثلا: مكناس، الحاجب...)"
                  : "Filtrer les juridictions (ex: Meknès, El Hajeb...)"
              }
              className="w-full bg-transparent text-xs font-medium text-[#141c2b] placeholder:text-[#8a93a3] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="text-[#5b6577] hover:text-[#141c2b]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="max-h-64 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-[#5b6577]">
                {lang === "ar" ? "لا توجد محكمة مطابقة" : "Aucune juridiction trouvée"}
              </div>
            ) : (
              filtered.map((court) => {
                const active = court.id === selectedId;
                return (
                  <button
                    key={court.id}
                    type="button"
                    onClick={() => {
                      onChange(court);
                      setOpen(false);
                      setQuery("");
                    }}
                    className={`flex w-full items-center justify-between px-3 py-2 text-start text-xs font-medium transition ${
                      active
                        ? "bg-[#141c2b] text-white"
                        : "text-[#141c2b] hover:bg-[#c9a24b]/15"
                    }`}
                  >
                    <span>
                      {lang === "ar" ? court.nameAr : court.nameFr || court.nameAr}
                    </span>
                    {active && (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#d4ae5c]" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function MahakimLookupCard({
  lang,
  t,
  onDossierFetched,
}: MahakimLookupCardProps) {
  const [caseNumber, setCaseNumber] = useState("");
  const [caseCode, setCaseCode] = useState("");
  const [year, setYear] = useState("2024");

  // Step 1: Courts of Appeal (محاكم الاستئناف) — loaded live from mahakim.ma
  const [appealCourts, setAppealCourts] = useState<LiveJurisdiction[]>([]);
  const [appealSourceMode, setAppealSourceMode] = useState<SyncSourceMode | undefined>();
  const [selectedAppeal, setSelectedAppeal] = useState<LiveJurisdiction | null>(null);
  const [loadingAppeals, setLoadingAppeals] = useState(false);

  // Step 2: Optional checkbox + First Instance courts (المحاكم الابتدائية) under selected Appeal court
  const [searchFirstInstance, setSearchFirstInstance] = useState(false);
  const [firstInstanceCourts, setFirstInstanceCourts] = useState<LiveJurisdiction[]>([]);
  const [tpiSourceMode, setTpiSourceMode] = useState<SyncSourceMode | undefined>();
  const [selectedFirstInstance, setSelectedFirstInstance] =
    useState<LiveJurisdiction | null>(null);
  const [loadingFirstInstance, setLoadingFirstInstance] = useState(false);

  const [detectedCaseInfo, setDetectedCaseInfo] = useState<MoroccanCaseCode | null>(null);
  const [searching, setSearching] = useState(false);
  const [notFoundMsg, setNotFoundMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const trimmedCode = caseCode.trim();
  const isCodeReady = trimmedCode.length >= 4;
  const isCompositeReady =
    caseNumber.trim().length > 0 &&
    trimmedCode.length >= 3 &&
    year.trim().length === 4;

  // Step 1 effect: Load Courts of Appeal (محاكم الاستئناف) LIVE from mahakim.ma strictly when caseCode (4 digits) changes!
  // Editing caseNumber or year will NOT clear or re-fetch courts (prevents rate-limits and preserves user selection).
  useEffect(() => {
    if (!isCodeReady) {
      setAppealCourts([]);
      setSelectedAppeal(null);
      setSearchFirstInstance(false);
      setFirstInstanceCourts([]);
      setSelectedFirstInstance(null);
      setDetectedCaseInfo(null);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoadingAppeals(true);
      setErrorMsg(null);
      setNotFoundMsg(null);
      try {
        const res = await fetch(
          `/api/mahakim/jurisdictions?caseCode=${encodeURIComponent(trimmedCode)}`
        );
        const data = (await res.json()) as {
          courts: LiveJurisdiction[];
          sourceMode?: SyncSourceMode;
          caseInfo: MoroccanCaseCode | null;
        };
        if (cancelled) return;
        const list = data.courts || [];
        setAppealCourts(list);
        setAppealSourceMode(data.sourceMode);
        setDetectedCaseInfo(data.caseInfo || null);

        // Keep selected appeal only if still valid for this caseCode
        setSelectedAppeal((prev) => {
          if (prev && list.some((c) => c.id === prev.id)) return prev;
          return null;
        });
        setFirstInstanceCourts([]);
        setSelectedFirstInstance(null);
      } catch {
        if (!cancelled) {
          setErrorMsg(
            lang === "ar"
              ? "تعذر تحميل لائحة محاكم الاستئناف من محاكم.ما."
              : "Impossible de charger les Cours d'Appel depuis Mahakim.ma."
          );
        }
      } finally {
        if (!cancelled) setLoadingAppeals(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [trimmedCode, isCodeReady, lang]);

  // Step 2 effect: When checkbox is checked AND an Appeal Court is selected, load its First Instance courts LIVE
  useEffect(() => {
    if (!searchFirstInstance || !selectedAppeal || !isCodeReady) {
      setFirstInstanceCourts([]);
      setSelectedFirstInstance(null);
      return;
    }

    let cancelled = false;
    async function loadTpis() {
      setLoadingFirstInstance(true);
      setErrorMsg(null);
      try {
        const res = await fetch(
          `/api/mahakim/jurisdictions?caseCode=${encodeURIComponent(
            trimmedCode
          )}&appealCourtId=${selectedAppeal!.id}`
        );
        const data = (await res.json()) as {
          courts: LiveJurisdiction[];
          sourceMode?: SyncSourceMode;
        };
        if (cancelled) return;
        const list = data.courts || [];
        setFirstInstanceCourts(list);
        setTpiSourceMode(data.sourceMode);
        setSelectedFirstInstance((prev) => {
          if (prev && list.some((c) => c.id === prev.id)) return prev;
          return null;
        });
      } catch {
        if (!cancelled) {
          setErrorMsg(
            lang === "ar"
              ? "تعذر تحميل لائحة المحاكم الابتدائية التابعة لمحكمة الاستئناف."
              : "Impossible de charger les TPI rattachés à cette Cour d'Appel."
          );
        }
      } finally {
        if (!cancelled) setLoadingFirstInstance(false);
      }
    }

    void loadTpis();
    return () => {
      cancelled = true;
    };
  }, [searchFirstInstance, selectedAppeal, trimmedCode, isCodeReady, lang]);

  const targetCourt = searchFirstInstance ? selectedFirstInstance : selectedAppeal;
  const canSearch = Boolean(isCompositeReady && targetCourt && !searching);

  async function runLookup(override?: {
    year: string;
    caseCode: string;
    caseNumber: string;
    courtId: number;
    courtNameAr: string;
    courtNameFr?: string;
    courtLevel: "appeal" | "first_instance";
    appealCourtId?: number;
  }) {
    const payload = override ?? {
      year: year.trim(),
      caseCode: caseCode.trim(),
      caseNumber: caseNumber.trim(),
      courtId: targetCourt?.id ?? 0,
      courtNameAr: targetCourt?.nameAr ?? "",
      courtNameFr: targetCourt?.nameFr,
      courtLevel: searchFirstInstance ? ("first_instance" as const) : ("appeal" as const),
      appealCourtId: selectedAppeal?.id,
    };

    if (!payload.year || !payload.caseCode || !payload.caseNumber || !payload.courtId) {
      setErrorMsg(t.mahakimCard.enterFullNumberFirst);
      return;
    }

    setSearching(true);
    setErrorMsg(null);
    setNotFoundMsg(null);
    try {
      const res = await fetch("/api/mahakim/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as LookupResult & { error?: string };

      if (!res.ok) {
        throw new Error(json.error || "Lookup failed");
      }

      if (!json.found || !json.dossier) {
        setNotFoundMsg(
          lang === "ar"
            ? json.notFoundAr || "لم يتم العثور على هذا الملف في بوابة محاكم.ما."
            : json.notFoundFr || "Dossier introuvable sur le portail Mahakim.ma."
        );
        return;
      }

      onDossierFetched(json.dossier);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Lookup error");
    } finally {
      setSearching(false);
    }
  }

  function handleLiveRealExample() {
    setCaseNumber("1");
    setCaseCode("1201");
    setYear("2024");
    setSelectedAppeal({
      id: 160,
      nameAr: "محكمة الاستئناف بمكناس",
      nameFr: "Cour d'Appel de Meknès",
    });
    setSearchFirstInstance(true);
    setSelectedFirstInstance({
      id: 161,
      nameAr: "المحكمة الابتدائية بمكناس",
      nameFr: "TPI de Meknès",
    });
    void runLookup({
      year: "2024",
      caseCode: "1201",
      caseNumber: "1",
      courtId: 161,
      courtNameAr: "المحكمة الابتدائية بمكناس",
      courtNameFr: "TPI de Meknès",
      courtLevel: "first_instance",
      appealCourtId: 160,
    });
  }

  return (
    <section className="rounded-2xl border border-[#141c2b]/12 bg-white shadow-sm">
      {/* Top AvocatPro gold ruler accent strip */}
      <div className="gold-ruler-bar h-2 w-full overflow-hidden rounded-t-2xl">
        <div className="gold-ruler-ticks h-full w-full" />
      </div>

      <div className="p-5 sm:p-7">
        {/* Official Mahakim explanatory header mirroring user screenshot */}
        <div className="mb-5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#141c2b]/6 px-3 py-1 text-xs font-semibold text-[#141c2b]">
              <Scale className="h-3.5 w-3.5 text-[#c9a24b]" />
              {lang === "ar"
                ? "بوابة تتبع الملفات القضائية · محاكم.ما (ربط مباشر)"
                : "Portail de suivi judiciaire · Mahakim.ma (Direct Live)"}
            </span>
            {detectedCaseInfo && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1f5e4e]/10 px-3 py-1 text-xs font-medium text-[#1f5e4e]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {lang === "ar" ? detectedCaseInfo.labelAr : detectedCaseInfo.labelFr}
              </span>
            )}
          </div>

          <p className="text-sm leading-relaxed font-medium text-[#1f2a3d] sm:text-[15px]">
            {t.mahakimCard.introText}
          </p>

          <p className="text-sm font-medium text-[#c81e1e]">
            {t.mahakimCard.redWarningPrefix}
            <span className="font-bold underline decoration-2 underline-offset-4">
              {t.mahakimCard.redWarningHighlight}
            </span>
            {t.mahakimCard.redWarningSuffix}
          </p>
        </div>

        {/* Exact Mahakim 2-step lookup form: (1) Full Case Number -> (2) Appeal Court -> (3) Checkbox -> (4) First Instance Court -> Search */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runLookup();
          }}
          className="rounded-xl border border-[#141c2b]/10 bg-[#f5f7fa] p-4 space-y-4"
        >
          {/* Row 1: Composite Case Number + Courts of Appeal + Checkbox */}
          <div className="grid grid-cols-1 items-end gap-4 lg:grid-cols-12">
            {/* Composite Full Case Number (الرقم الكامل للملف) */}
            <div className="lg:col-span-5">
              <label className="mb-1.5 block text-xs font-bold text-[#141c2b]">
                {t.mahakimCard.fullCaseNumberLabel}
              </label>
              <div className="flex items-center overflow-hidden rounded-lg border border-[#141c2b]/20 bg-white focus-within:border-[#141c2b] focus-within:ring-2 focus-within:ring-[#c9a24b]/35">
                <input
                  type="text"
                  inputMode="numeric"
                  value={caseNumber}
                  onChange={(e) => setCaseNumber(e.target.value)}
                  placeholder={t.mahakimCard.caseNumberPlaceholder}
                  className="w-1/3 border-0 bg-transparent px-3 py-2.5 text-center text-sm font-medium text-[#141c2b] placeholder:text-[#8a93a3] focus:outline-none"
                />
                <span className="text-[#8a93a3]/60">/</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={caseCode}
                  onChange={(e) => setCaseCode(e.target.value)}
                  placeholder={t.mahakimCard.caseCodePlaceholder}
                  className="w-1/3 border-0 bg-transparent px-3 py-2.5 text-center text-sm font-medium text-[#141c2b] placeholder:text-[#8a93a3] focus:outline-none"
                />
                <span className="text-[#8a93a3]/60">/</span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  placeholder={t.mahakimCard.yearPlaceholder}
                  className="w-1/3 border-0 bg-transparent px-3 py-2.5 text-center text-sm font-medium text-[#141c2b] placeholder:text-[#8a93a3] focus:outline-none"
                />
              </div>
            </div>

            {/* Step 1: محاكم الإستئناف (ALWAYS chosen FIRST, just like mahakim.ma!) */}
            <div className="lg:col-span-4">
              <SearchableCourtSelect
                lang={lang}
                label={t.mahakimCard.appealCourtsLabel}
                placeholder={t.mahakimCard.selectAppealPlaceholder}
                loadingLabel={t.mahakimCard.loadingCourts}
                courtsLoadedBadge={t.mahakimCard.courtsLoadedBadge}
                courts={appealCourts}
                selectedId={selectedAppeal?.id ?? null}
                disabled={!isCodeReady}
                loading={loadingAppeals}
                sourceMode={appealSourceMode}
                onChange={(court) => {
                  setSelectedAppeal(court);
                  setSelectedFirstInstance(null);
                  setNotFoundMsg(null);
                }}
              />
            </div>

            {/* Checkbox: هل تريد البحث بالمحاكم الابتدائية + Search button (when Appeal-only) */}
            <div className="flex flex-wrap items-center justify-between gap-3 lg:col-span-3">
              <label
                className={`flex items-center gap-2 text-xs font-semibold select-none ${
                  selectedAppeal
                    ? "cursor-pointer text-[#1f2a3d]"
                    : "cursor-not-allowed text-[#8a93a3]"
                }`}
              >
                <input
                  type="checkbox"
                  disabled={!selectedAppeal}
                  checked={searchFirstInstance}
                  onChange={(e) => {
                    setSearchFirstInstance(e.target.checked);
                    setNotFoundMsg(null);
                  }}
                  className="h-4 w-4 rounded border-[#141c2b]/30 accent-[#141c2b]"
                />
                <span className="leading-snug">{t.mahakimCard.firstInstanceCheckbox}</span>
              </label>

              {!searchFirstInstance && (
                <button
                  type="submit"
                  disabled={!canSearch}
                  className="inline-flex min-w-[104px] items-center justify-center gap-2 rounded-lg bg-[#0d3566] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#141c2b] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {searching ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {t.mahakimCard.searchingButton}
                    </>
                  ) : (
                    <>
                      <Search className="h-4 w-4" />
                      {t.mahakimCard.searchButton}
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Row 2 (Appears ONLY when checkbox is checked — EXACTLY like mahakim.ma!): First Instance courts under selected Appeal Court */}
          {searchFirstInstance && selectedAppeal && (
            <div className="grid grid-cols-1 items-end gap-4 border-t border-[#141c2b]/10 pt-4 lg:grid-cols-12">
              <div className="lg:col-span-9">
                <SearchableCourtSelect
                  lang={lang}
                  label={`${t.mahakimCard.firstInstanceCourtsLabel} (${
                    lang === "ar"
                      ? selectedAppeal.nameAr
                      : selectedAppeal.nameFr || selectedAppeal.nameAr
                  })`}
                  placeholder={t.mahakimCard.selectFirstInstancePlaceholder}
                  loadingLabel={t.mahakimCard.loadingCourts}
                  courtsLoadedBadge={t.mahakimCard.courtsLoadedBadge}
                  courts={firstInstanceCourts}
                  selectedId={selectedFirstInstance?.id ?? null}
                  disabled={!selectedAppeal}
                  loading={loadingFirstInstance}
                  sourceMode={tpiSourceMode}
                  onChange={(court) => {
                    setSelectedFirstInstance(court);
                    setNotFoundMsg(null);
                  }}
                />
              </div>

              <div className="flex justify-end lg:col-span-3">
                <button
                  type="submit"
                  disabled={!canSearch}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0d3566] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#141c2b] disabled:cursor-not-allowed disabled:opacity-50 lg:w-auto lg:min-w-[120px]"
                >
                  {searching ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {t.mahakimCard.searchingButton}
                    </>
                  ) : (
                    <>
                      <Search className="h-4 w-4" />
                      {t.mahakimCard.searchButton}
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-[#9f2a2a]/25 bg-[#9f2a2a]/8 px-3 py-2 text-xs font-semibold text-[#9f2a2a]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {notFoundMsg && (
            <div className="flex items-start gap-2.5 rounded-lg border border-[#c9a24b]/50 bg-[#c9a24b]/12 px-3.5 py-3 text-xs font-semibold text-[#6e5314]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#9a7a2e]" />
              <span>{notFoundMsg}</span>
            </div>
          )}
        </form>

        {/* Quick Moroccan 4-digit codes & 1-click LIVE test case */}
        <div className="mt-4 flex flex-col gap-3 border-t border-[#141c2b]/8 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-[#5b6577]">
              {t.mahakimCard.quickCodesLabel}
            </span>
            {MOROCCAN_CASE_CODES.slice(0, 7).map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => {
                  setCaseCode(item.code);
                  if (!caseNumber) setCaseNumber("1");
                }}
                className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition ${
                  caseCode === item.code
                    ? "border-[#c9a24b] bg-[#141c2b] text-white"
                    : "border-[#141c2b]/12 bg-[#f5f7fa] text-[#3a4456] hover:border-[#c9a24b]"
                }`}
              >
                <span className="font-mono font-bold">{item.code}</span>{" "}
                {lang === "ar" ? item.labelAr.split(" ")[0] : item.labelFr.split(" ")[0]}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1f5e4e]">
              <Sparkles className="h-3.5 w-3.5" />
              {lang === "ar" ? "تجربة ملف حقيقي من محاكم.ما:" : "Tester un vrai dossier Mahakim.ma :"}
            </span>
            <button
              type="button"
              onClick={handleLiveRealExample}
              className="rounded-md border border-[#1f5e4e]/35 bg-[#1f5e4e]/10 px-2.5 py-1 text-[11px] font-semibold text-[#1f5e4e] transition hover:bg-[#1f5e4e]/20"
            >
              {lang === "ar"
                ? "ابتدائية مكناس (2024/1201/1 · مباشر)"
                : "TPI Meknès (2024/1201/1 · Live)"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
