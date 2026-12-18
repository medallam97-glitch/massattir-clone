"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileSignature,
  Gavel,
  Globe,
  KeyRound,
  Lock,
  Mail,
  Scale,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { AvocatProLogo } from "@/components/AvocatProLogo";
import { Lang } from "@/lib/i18n";
import type { PlatformConfig, SaasPlan } from "@/lib/saas-types";

const BARREAUX_MAROC = [
  "Barreau de Casablanca",
  "Barreau de Rabat",
  "Barreau de Marrakech",
  "Barreau de Meknès",
  "Barreau de Fès",
  "Barreau de Tanger",
  "Barreau d'Agadir",
  "Barreau d'Oujda",
  "Barreau de Kénitra",
  "Barreau de Tétouan",
  "Barreau de Béni Mellal",
  "Barreau d'El Jadida",
  "Barreau de Settat",
  "Barreau de Safi",
  "Barreau de Khouribga",
  "Barreau de Nador",
  "Barreau de Taza",
];

export function PublicLanding({
  plans = [],
  platformConfig,
  initialMode = "login",
  initialResetToken = "",
  onAuthenticated,
}: {
  plans?: SaasPlan[];
  platformConfig?: PlatformConfig | null;
  initialMode?: "login" | "register" | "forgot" | "reset";
  initialResetToken?: string;
  onAuthenticated?: () => void;
}) {
  const [lang, setLang] = useState<Lang>("fr");
  const [mode, setMode] = useState<"login" | "register" | "forgot" | "reset">(
    initialResetToken ? "reset" : initialMode
  );
  const [annualBilling, setAnnualBilling] = useState(true);
  const [selectedPlanId, setSelectedPlanId] = useState("avance");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [signupForm, setSignupForm] = useState({
    fullName: "",
    email: "",
    password: "",
    cabinetName: "",
    barreau: "Barreau de Casablanca",
    city: "Casablanca",
    phone: "",
  });
  const [forgotEmail, setForgotEmail] = useState("");
  const [resetForm, setResetForm] = useState({
    token: initialResetToken,
    newPassword: "",
    confirmPassword: "",
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  useEffect(() => {
    if (initialResetToken) {
      setMode("reset");
      setResetForm((prev) => ({ ...prev, token: initialResetToken }));
    }
  }, [initialResetToken]);

  function finishAuth() {
    if (onAuthenticated) {
      onAuthenticated();
    } else {
      window.location.href = "/";
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginForm),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Connexion refusée.");
        return;
      }
      finishAuth();
    } finally {
      setLoading(false);
    }
  }

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...signupForm, planId: selectedPlanId }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Inscription impossible.");
        return;
      }
      finishAuth();
    } finally {
      setLoading(false);
    }
  }

  async function handleForgot(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setError(json.error || "Demande impossible.");
        return;
      }
      setInfoMsg(
        json.message ||
          "Si un compte correspond à cet e-mail, les instructions ont été enregistrées."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    if (resetForm.newPassword !== resetForm.confirmPassword) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: resetForm.token,
          newPassword: resetForm.newPassword,
        }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setError(json.error || "Réinitialisation échouée.");
        return;
      }
      setInfoMsg(json.message || "Mot de passe réinitialisé.");
      setMode("login");
    } finally {
      setLoading(false);
    }
  }

  const trialDays = platformConfig?.defaultTrialDays || 15;
  const displayedPlans = plans.filter((p) => p.active);

  return (
    <div
      dir={lang === "ar" ? "rtl" : "ltr"}
      className="min-h-screen bg-[#f5f7fa] text-[#141c2b]"
    >
      {/* Top Navbar (Public Client Only — Zero Admin Exposure) */}
      <header className="sticky top-0 z-30 border-b border-[#141c2b]/10 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <AvocatProLogo lang={lang} />

          <nav className="hidden items-center gap-6 text-xs font-semibold text-[#3a4456] md:flex">
            <a href="#benefits" className="hover:text-[#0e1a2d]">
              {lang === "ar" ? "المزايا" : "Fonctionnalités"}
            </a>
            <a href="#ai-legal" className="hover:text-[#0e1a2d]">
              {lang === "ar" ? "الذكاء القانوني" : "IA Juridique"}
            </a>
            <a href="#pricing" className="hover:text-[#0e1a2d]">
              {lang === "ar" ? "الباقات والأسعار" : "Tarifs & Essai 15j"}
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang(lang === "fr" ? "ar" : "fr")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#141c2b]/15 px-3 py-1.5 text-xs font-bold text-[#141c2b] hover:bg-[#f5f7fa]"
            >
              <Globe className="h-3.5 w-3.5 text-[#b48a3a]" />
              {lang === "fr" ? "العربية" : "Français"}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                document.getElementById("auth-card")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="hidden rounded-lg bg-[#0e1a2d] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1a2c44] sm:inline-flex"
            >
              {lang === "ar"
                ? `تجربة مجانية ${trialDays} يوماً`
                : `Essai gratuit ${trialDays}j`}
            </button>
          </div>
        </div>
      </header>

      {/* Hero + Auth Panel */}
      <section className="relative overflow-hidden bg-[#0e1a2d] text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
          {/* Left Hero Value Proposition */}
          <div className="flex flex-col justify-center space-y-6 lg:col-span-7">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#d4ae5c]/40 bg-white/5 px-3.5 py-1 text-xs font-semibold text-[#d4ae5c]">
              <ShieldCheck className="h-4 w-4" />
              {lang === "ar"
                ? "منصة الذكاء القانوني وتدبير مكاتب المحاماة بالمغرب"
                : "Moroccan Legal Intelligence & Management SaaS"}
            </div>

            <h1 className="font-editorial text-3xl font-bold leading-tight sm:text-5xl">
              {lang === "ar" ? (
                <>
                  أدر مكتبك بذكاء مع{" "}
                  <span className="text-[#d4ae5c]">AvocatPro</span>
                </>
              ) : (
                <>
                  L&apos;intelligence juridique marocaine au service de votre{" "}
                  <span className="text-[#d4ae5c]">Cabinet d&apos;Avocat</span>
                </>
              )}
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">
              {lang === "ar"
                ? "تتبع فوري للملفات عبر محاكم.ما، مكتبة قانونية مغربية محدّثة يومياً من الجريدة الرسمية وبوابة عدالة، مساعد ذكي مهيكل بالفرنسية والعربية، وتخصيص كامل لوثائق مكتبك بالشعار والتوقيع والخاتم."
                : "AvocatPro centralise la synchronisation temps réel Mahakim.ma (1ère Instance & Appel), une Bibliothèque juridique marocaine mise à jour chaque jour depuis SGG et Adala, un Assistant IA expert en droit marocain et la gestion complète de vos dossiers, clients et notes d'honoraires."}
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                {
                  icon: Gavel,
                  fr: "Synchro Mahakim.ma (Appel & TPI)",
                  ar: "ربط مباشر مع محاكم.ما (استئناف وابتدائي)",
                },
                {
                  icon: BookOpen,
                  fr: "Bibliothèque officielle (SGG, Adala, CSPJ)",
                  ar: "مكتبة قانونية محدّثة يومياً (SGG، عدالة، النقض)",
                },
                {
                  icon: Sparkles,
                  fr: "IA Juridique Marocaine FR / AR / EN",
                  ar: "مساعد ذكي بالفرنسية والعربية مع المراجع",
                },
                {
                  icon: FileSignature,
                  fr: "Actes & Factures PDF avec Logo & Cachet",
                  ar: "وثائق وفواتير بشعار المكتب والتوقيع والخاتم",
                },
              ].map((b, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-white/90"
                >
                  <b.icon className="h-4 w-4 shrink-0 text-[#d4ae5c]" />
                  <span>{lang === "ar" ? b.ar : b.fr}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-white/70">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                {lang === "ar"
                  ? `تجربة مجانية لمدة ${trialDays} يوماً بدون التزام`
                  : `Essai gratuit ${trialDays} jours · Activation immédiate`}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-[#d4ae5c]" />
                {lang === "ar"
                  ? "عزل كامل لبيانات كل مكتب"
                  : "Données isolées par cabinet · SSL HTTPS"}
              </span>
            </div>
          </div>

          {/* Right Auth & 15-Day Trial Card */}
          <div id="auth-card" className="lg:col-span-5">
            <div className="rounded-2xl bg-white p-6 text-[#141c2b] shadow-2xl">
              {mode !== "reset" && (
                <div className="mb-5 grid grid-cols-2 rounded-xl bg-[#f1f4f9] p-1 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setError(null);
                      setInfoMsg(null);
                    }}
                    className={`rounded-lg py-2 transition ${
                      mode === "login"
                        ? "bg-[#0e1a2d] text-white shadow-xs"
                        : "text-[#5b6577]"
                    }`}
                  >
                    {lang === "ar" ? "تسجيل الدخول" : "Connexion"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("register");
                      setError(null);
                      setInfoMsg(null);
                    }}
                    className={`rounded-lg py-2 transition ${
                      mode === "register"
                        ? "bg-[#0e1a2d] text-[#d4ae5c] shadow-xs"
                        : "text-[#5b6577]"
                    }`}
                  >
                    {lang === "ar"
                      ? `تجربة مجانية (${trialDays} يوم)`
                      : `Essai gratuit ${trialDays} jours`}
                  </button>
                </div>
              )}

              {error && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                  {error}
                </div>
              )}
              {infoMsg && (
                <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
                  {infoMsg}
                </div>
              )}

              {mode === "login" && (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#141c2b]">
                      {lang === "ar" ? "البريد الإلكتروني المهني" : "Adresse e-mail"}
                    </label>
                    <input
                      required
                      type="email"
                      value={loginForm.email}
                      onChange={(e) =>
                        setLoginForm({ ...loginForm, email: e.target.value })
                      }
                      placeholder="avocat@cabinet.ma"
                      className="w-full rounded-xl border border-[#141c2b]/15 px-3.5 py-2.5 text-sm focus:border-[#b48a3a] focus:outline-none"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-xs font-bold text-[#141c2b]">
                        {lang === "ar" ? "كلمة المرور" : "Mot de passe"}
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setMode("forgot");
                          setError(null);
                        }}
                        className="text-[11px] font-semibold text-[#9a7a2e] hover:underline"
                      >
                        {lang === "ar" ? "نسيت كلمة المرور؟" : "Mot de passe oublié ?"}
                      </button>
                    </div>
                    <input
                      required
                      type="password"
                      value={loginForm.password}
                      onChange={(e) =>
                        setLoginForm({ ...loginForm, password: e.target.value })
                      }
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-[#141c2b]/15 px-3.5 py-2.5 text-sm focus:border-[#b48a3a] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0e1a2d] py-3 text-sm font-bold text-white transition hover:bg-[#1a2c44] disabled:opacity-60"
                  >
                    {loading
                      ? lang === "ar"
                        ? "جاري الدخول..."
                        : "Connexion..."
                      : lang === "ar"
                      ? "دخول إلى المكتب"
                      : "Accéder à mon cabinet"}
                    <ArrowRight className="h-4 w-4 text-[#d4ae5c]" />
                  </button>
                </form>
              )}

              {mode === "register" && (
                <form onSubmit={handleSignup} className="space-y-3">
                  <div className="rounded-lg bg-[#c9a24b]/10 px-3 py-2 text-[11px] font-semibold text-[#8a6a1f]">
                    {lang === "ar"
                      ? `يتفعل فوراً حساب تجريبي لمدة ${trialDays} يوماً بالباقة المختارة.`
                      : `Activation immédiate de votre essai gratuit de ${trialDays} jours (Plan : ${selectedPlanId}).`}
                  </div>
                  <input
                    required
                    placeholder={lang === "ar" ? "الاسم الكامل (الأستاذ) *" : "Nom complet (Me ...) *"}
                    value={signupForm.fullName}
                    onChange={(e) =>
                      setSignupForm({ ...signupForm, fullName: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#141c2b]/15 px-3.5 py-2 text-xs"
                  />
                  <input
                    required
                    type="email"
                    placeholder={lang === "ar" ? "البريد الإلكتروني المهني *" : "E-mail professionnel *"}
                    value={signupForm.email}
                    onChange={(e) =>
                      setSignupForm({ ...signupForm, email: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#141c2b]/15 px-3.5 py-2 text-xs"
                  />
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      required
                      type="password"
                      minLength={8}
                      placeholder={lang === "ar" ? "كلمة المرور (8 أحرف+) *" : "Mot de passe (8+ car.) *"}
                      value={signupForm.password}
                      onChange={(e) =>
                        setSignupForm({ ...signupForm, password: e.target.value })
                      }
                      className="rounded-xl border border-[#141c2b]/15 px-3 py-2 text-xs"
                    />
                    <input
                      required
                      placeholder={lang === "ar" ? "رقم الهاتف *" : "Téléphone (+212...) *"}
                      value={signupForm.phone}
                      onChange={(e) =>
                        setSignupForm({ ...signupForm, phone: e.target.value })
                      }
                      className="rounded-xl border border-[#141c2b]/15 px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      placeholder={lang === "ar" ? "اسم المكتب" : "Nom du cabinet"}
                      value={signupForm.cabinetName}
                      onChange={(e) =>
                        setSignupForm({ ...signupForm, cabinetName: e.target.value })
                      }
                      className="rounded-xl border border-[#141c2b]/15 px-3 py-2 text-xs"
                    />
                    <select
                      value={signupForm.barreau}
                      onChange={(e) =>
                        setSignupForm({ ...signupForm, barreau: e.target.value })
                      }
                      className="rounded-xl border border-[#141c2b]/15 px-3 py-2 text-xs"
                    >
                      {BARREAUX_MAROC.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0e1a2d] py-3 text-sm font-bold text-white hover:bg-[#1a2c44] disabled:opacity-60"
                  >
                    {loading
                      ? "Création..."
                      : lang === "ar"
                      ? `بدء التجربة المجانية (${trialDays} يوماً)`
                      : `Démarrer l'essai gratuit (${trialDays} jours)`}
                  </button>
                </form>
              )}

              {mode === "forgot" && (
                <form onSubmit={handleForgot} className="space-y-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#0e1a2d]">
                    <Mail className="h-4 w-4 text-[#b48a3a]" />
                    {lang === "ar"
                      ? "استرجاع كلمة المرور"
                      : "Récupération de mot de passe"}
                  </div>
                  <p className="text-xs text-[#5b6577]">
                    {lang === "ar"
                      ? "أدخل بريدك الإلكتروني المسجل لتلقي تعليمات استعادة الحساب."
                      : "Saisissez l'adresse e-mail de votre compte AvocatPro pour initier la réinitialisation."}
                  </p>
                  <input
                    required
                    type="email"
                    placeholder="avocat@cabinet.ma"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    className="w-full rounded-xl border border-[#141c2b]/15 px-3.5 py-2.5 text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setMode("login")}
                      className="rounded-xl border px-4 py-2.5 text-xs font-bold text-[#5b6577]"
                    >
                      Retour
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex-1 rounded-xl bg-[#0e1a2d] py-2.5 text-xs font-bold text-white"
                    >
                      {loading ? "Envoi..." : "Demander la réinitialisation"}
                    </button>
                  </div>
                </form>
              )}

              {mode === "reset" && (
                <form onSubmit={handleReset} className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#0e1a2d]">
                    <KeyRound className="h-4 w-4 text-[#b48a3a]" />
                    Nouveau mot de passe
                  </div>
                  <input
                    required
                    placeholder="Jeton de réinitialisation"
                    value={resetForm.token}
                    onChange={(e) =>
                      setResetForm({ ...resetForm, token: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#141c2b]/15 px-3 py-2 font-mono text-xs"
                  />
                  <input
                    required
                    type="password"
                    minLength={8}
                    placeholder="Nouveau mot de passe (min. 8 car.)"
                    value={resetForm.newPassword}
                    onChange={(e) =>
                      setResetForm({ ...resetForm, newPassword: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#141c2b]/15 px-3 py-2 text-xs"
                  />
                  <input
                    required
                    type="password"
                    minLength={8}
                    placeholder="Confirmer le mot de passe"
                    value={resetForm.confirmPassword}
                    onChange={(e) =>
                      setResetForm({
                        ...resetForm,
                        confirmPassword: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-[#141c2b]/15 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-xl bg-[#0e1a2d] py-2.5 text-xs font-bold text-white"
                  >
                    Valider le nouveau mot de passe
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Platform Benefits & Legal Intelligence Showcase */}
      <section id="benefits" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="text-center">
          <h2 className="font-editorial text-2xl font-bold text-[#0e1a2d] sm:text-3xl">
            {lang === "ar"
              ? "منصة متكاملة صُممت خصيصاً للمحامي المغربي"
              : "Conçu pour l'excellence des cabinets d'avocats au Maroc"}
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-xs text-[#5b6577] sm:text-sm">
            {lang === "ar"
              ? "من التتبع التلقائي لملفات المحاكم إلى البحث القانوني بالذكاء الاصطناعي وتوليد المحررات الممهورة بشعار وخاتم مكتبكم."
              : "De la surveillance automatique Mahakim.ma à la recherche jurisprudentielle structurée et à la facturation marocaine conforme."}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          {[
            {
              icon: Scale,
              title:
                lang === "ar"
                  ? "ربط مباشر مع Mahakim.ma"
                  : "Synchronisation Mahakim.ma en direct",
              desc:
                lang === "ar"
                  ? "البحث والاستيراد التلقائي للجلسات والأحكام والأطراف عبر محاكم الاستئناف والمحاكم الابتدائية."
                  : "Importez vos affaires civiles, commerciales, immobilières et pénales depuis les Cours d'Appel et TPI du Royaume.",
            },
            {
              icon: BookOpen,
              title:
                lang === "ar"
                  ? "المكتبة القانونية المغربية"
                  : "Bibliothèque Juridique Synchronisée",
              desc:
                lang === "ar"
                  ? "مراقبة يومية للجريدة الرسمية (SGG)، بوابة عدالة، المحكمة الدستورية، واجتهادات محكمة النقض عبر 17 فئة قانونية."
                  : "Collecte quotidienne automatisée sur SGG (Bulletins Officiels), Adala Justice et Cour Constitutionnelle avec historique des versions.",
            },
            {
              icon: Sparkles,
              title:
                lang === "ar"
                  ? "المساعد الذكي في 7 محاور"
                  : "Assistant IA Juridique Marocain",
              desc:
                lang === "ar"
                  ? "تحليل قانوني صارم (التحليل، الأساس القانوني، الاجتهاد، المسطرة، المخاطر والمصادر الرسمية) بدون اختلاق أي فصول."
                  : "Analyse structurée en 7 points, examen de contrats et mémoires, bilingue FR/AR/EN, traçable sur les textes marocains en vigueur.",
            },
          ].map((card, idx) => (
            <div
              key={idx}
              id={idx === 2 ? "ai-legal" : undefined}
              className="rounded-2xl border border-[#141c2b]/10 bg-white p-6 shadow-xs"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0e1a2d] text-[#d4ae5c]">
                <card.icon className="h-5 w-5" />
              </div>
              <h3 className="font-editorial mt-4 text-lg font-bold text-[#0e1a2d]">
                {card.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#5b6577]">
                {card.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Dynamic Pricing & 15-Day Free Trial Section */}
      <section id="pricing" className="border-t border-[#141c2b]/10 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-editorial text-2xl font-bold text-[#0e1a2d] sm:text-3xl">
                {lang === "ar"
                  ? "الباقات والأسعار — 15 يوماً تجربة مجانية"
                  : "Plans & Tarifs transparents"}
              </h2>
              <p className="mt-1 text-xs text-[#5b6577] sm:text-sm">
                {lang === "ar"
                  ? "ابدأ فوراً بتجربة مجانية كاملة لمدة 15 يوماً دون التزام."
                  : `Toutes les formules incluent un essai gratuit de ${trialDays} jours. Évolution ou changement de formule à tout moment.`}
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-[#141c2b]/15 bg-[#f5f7fa] p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setAnnualBilling(true)}
                className={`rounded-lg px-4 py-2 ${
                  annualBilling ? "bg-[#0e1a2d] text-white" : "text-[#5b6577]"
                }`}
              >
                {lang === "ar" ? "اشتراك سنوي" : "Facturation annuelle"}
              </button>
              <button
                type="button"
                onClick={() => setAnnualBilling(false)}
                className={`rounded-lg px-4 py-2 ${
                  !annualBilling ? "bg-[#0e1a2d] text-white" : "text-[#5b6577]"
                }`}
              >
                {lang === "ar" ? "اشتراك شهري" : "Facturation mensuelle"}
              </button>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {displayedPlans.map((plan) => (
              <div
                key={plan.id}
                className={`flex flex-col justify-between rounded-2xl p-6 ${
                  plan.highlighted
                    ? "border-2 border-[#b48a3a] bg-[#fdfbf7] shadow-lg"
                    : "border border-[#141c2b]/12 bg-white shadow-xs"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-editorial text-xl font-bold text-[#0e1a2d]">
                      {lang === "ar" ? plan.nameAr : plan.nameFr}
                    </h3>
                    {plan.highlighted && (
                      <span className="rounded-full bg-[#b48a3a] px-2.5 py-0.5 text-[10px] font-bold text-white">
                        {lang === "ar" ? "الأكثر طلباً" : "Recommandé"}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#5b6577]">
                    {lang === "ar" ? plan.taglineAr : plan.taglineFr}
                  </p>

                  <div className="mt-4 flex items-baseline gap-1.5">
                    <span className="font-mono text-3xl font-bold text-[#0e1a2d]">
                      {annualBilling
                        ? plan.annualMad.toLocaleString("fr-FR")
                        : plan.monthlyMad.toLocaleString("fr-FR")}{" "}
                      DH
                    </span>
                    <span className="text-xs text-[#5b6577]">
                      / {annualBilling ? (lang === "ar" ? "سنة" : "an HT") : (lang === "ar" ? "شهر" : "mois HT")}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-semibold text-[#3a4456]">
                    <span className="rounded bg-[#0e1a2d]/6 px-2 py-0.5">
                      {plan.aiQuotaLimit < 0
                        ? "IA Illimitée"
                        : `${plan.aiQuotaLimit} req. IA / mois`}
                    </span>
                    <span className="rounded bg-[#0e1a2d]/6 px-2 py-0.5">
                      {Math.round(plan.storageQuotaMb / 1024)} Go stockage
                    </span>
                    <span className="rounded bg-[#0e1a2d]/6 px-2 py-0.5">
                      {plan.maxUsers} utilisateur(s)
                    </span>
                  </div>

                  <ul className="mt-5 space-y-2.5 text-xs text-[#3a4456]">
                    {(lang === "ar" ? plan.featuresAr : plan.featuresFr).map(
                      (f) => (
                        <li key={f} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1f5e4e]" />
                          <span>{f}</span>
                        </li>
                      )
                    )}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedPlanId(plan.id);
                    setMode("register");
                    document
                      .getElementById("auth-card")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className={`mt-6 w-full rounded-xl py-2.5 text-xs font-bold transition ${
                    plan.highlighted
                      ? "bg-[#0e1a2d] text-[#d4ae5c] hover:bg-[#1a2c44]"
                      : "border border-[#0e1a2d]/20 bg-white text-[#0e1a2d] hover:bg-[#f5f7fa]"
                  }`}
                >
                  {lang === "ar"
                    ? `ابدأ تجربة ${plan.trialDays || trialDays} يوماً مجاناً`
                    : `Essayer gratuitement ${plan.trialDays || trialDays} jours`}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-[#141c2b]/10 bg-[#0e1a2d] py-8 text-center text-xs text-white/70">
        <div className="mx-auto max-w-7xl px-4">
          <div className="font-semibold text-white">
            AvocatPro — Moroccan Legal Intelligence & Management SaaS
          </div>
          <div className="mt-1 text-[11px] text-white/55">
            https://avocat.2lamarketing.com · Propulsé pour les Barreaux du Royaume du Maroc
          </div>
        </div>
      </footer>
    </div>
  );
}
