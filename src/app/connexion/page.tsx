"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  CheckCircle2,
  Lock,
  Mail,
  Scale,
  Shield,
  User,
} from "lucide-react";

export default function ConnexionPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [allowSelfSignup, setAllowSelfSignup] = useState(true);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [cabinetName, setCabinetName] = useState("");
  const [barreau, setBarreau] = useState("Barreau de Casablanca");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d: { platformConfig?: { allowSelfSignup?: boolean } }) => {
        if (typeof d.platformConfig?.allowSelfSignup === "boolean") {
          setAllowSelfSignup(d.platformConfig.allowSelfSignup);
        }
      })
      .catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      if (mode === "login") {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const json = (await res.json()) as {
          user?: { role: string };
          error?: string;
        };
        if (!res.ok || !json.user) {
          setErrorMsg(json.error || "Identifiants invalides.");
          return;
        }
        if (json.user.role === "super_admin") {
          router.push("/admin");
        } else {
          router.push("/");
        }
      } else {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName,
            email,
            password,
            cabinetName,
            barreau,
          }),
        });
        const json = (await res.json()) as {
          user?: { role: string };
          error?: string;
        };
        if (!res.ok || !json.user) {
          setErrorMsg(json.error || "Impossible de créer le compte.");
          return;
        }
        router.push("/");
      }
    } catch {
      setErrorMsg("Erreur de connexion au serveur.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      {/* Left Dark Navy Brand Panel (Exact Massattir 50/50 split) */}
      <div className="ruled-paper-dark flex flex-col justify-between p-10 text-white">
        <div className="flex items-center gap-3">
          <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-[#1e293b] ring-1 ring-[#c9a24b]/50">
            <span
              className="text-2xl font-bold leading-none text-white"
              style={{ marginTop: "-3px" }}
            >
              م
            </span>
            <span className="absolute bottom-1.5 left-2 right-2 h-[3px] rounded-full bg-[#d4ae5c]" />
          </div>
          <div>
            <div className="text-xl font-bold">
              مساطير <span className="text-[#d4ae5c]">Massattir</span>
            </div>
            <div className="text-xs text-white/60">
              Gestion de cabinet d&apos;avocats au Maroc
            </div>
          </div>
        </div>

        <div className="my-12 max-w-md space-y-6">
          <h1 className="font-editorial text-4xl font-semibold leading-tight text-white">
            Votre cabinet, tiré au cordeau.
          </h1>
          <p className="text-sm leading-relaxed text-white/75">
            Suivi automatique en direct avec{" "}
            <strong className="text-[#d4ae5c]">mahakim.ma</strong>, rôle des
            audiences, délais légaux marocains, facturation TVA conforme et
            assistant IA juridique.
          </p>
          <ul className="space-y-3 text-sm text-white/90">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#d4ae5c]" />
              Synchronisation live des 23 Cours d&apos;Appel &amp; TPI (dont TPI
              El Hajeb)
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#d4ae5c]" />
              Interface bilingue Français (LTR) &amp; العربية (RTL)
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#d4ae5c]" />
              Notes d&apos;honoraires marocaines, portail client &amp; WhatsApp
            </li>
          </ul>
        </div>

        <div className="flex items-center justify-between text-xs text-white/50">
          <span className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-[#c9a24b]" />
            Conçu au Maroc, pour les avocats du Maroc
          </span>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1 font-semibold text-[#d4ae5c] hover:underline"
          >
            <Shield className="h-3.5 w-3.5" />
            Super Admin →
          </Link>
        </div>
      </div>

      {/* Right White Auth Form Panel */}
      <div className="flex items-center justify-center bg-white p-8">
        <form onSubmit={handleSubmit} className="w-full max-w-md space-y-5">
          {/* Login / Inscription Toggle */}
          <div className="inline-flex rounded-xl border border-[#141c2b]/12 bg-[#f5f7fa] p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setErrorMsg(null);
              }}
              className={`rounded-lg px-4 py-2 transition ${
                mode === "login"
                  ? "bg-[#141c2b] text-white"
                  : "text-[#5b6577] hover:text-[#141c2b]"
              }`}
            >
              Se connecter
            </button>
            {allowSelfSignup && (
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setErrorMsg(null);
                }}
                className={`rounded-lg px-4 py-2 transition ${
                  mode === "register"
                    ? "bg-[#141c2b] text-white"
                    : "text-[#5b6577] hover:text-[#141c2b]"
                }`}
              >
                Essai gratuit 14 jours
              </button>
            )}
          </div>

          <div>
            <h2 className="font-editorial text-3xl font-semibold text-[#141c2b]">
              {mode === "login"
                ? "Connexion au cabinet"
                : "Ouvrir votre cabinet"}
            </h2>
            <p className="mt-1 text-xs text-[#5b6577]">
              {mode === "login"
                ? "Accédez à vos dossiers synchronisés Mahakim.ma et votre espace de travail."
                : "Créez votre espace cabinet (14 jours d'essai sans carte bancaire)."}
            </p>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-[#9f2a2a]/25 bg-[#9f2a2a]/8 px-3.5 py-2.5 text-xs font-semibold text-[#9f2a2a]">
              {errorMsg}
            </div>
          )}

          <div className="space-y-3">
            {mode === "register" && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#141c2b]">
                    Nom complet
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-[#8a93a3]" />
                    <input
                      required
                      placeholder="Me Karim Alaoui"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full rounded-xl border border-[#141c2b]/15 py-2.5 pe-3 ps-9 text-sm focus:border-[#c9a24b] focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#141c2b]">
                      Nom du cabinet
                    </label>
                    <div className="relative">
                      <Building2 className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-[#8a93a3]" />
                      <input
                        placeholder="Cabinet Alaoui"
                        value={cabinetName}
                        onChange={(e) => setCabinetName(e.target.value)}
                        className="w-full rounded-xl border border-[#141c2b]/15 py-2.5 pe-3 ps-9 text-xs focus:border-[#c9a24b] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#141c2b]">
                      Barreau
                    </label>
                    <input
                      value={barreau}
                      onChange={(e) => setBarreau(e.target.value)}
                      className="w-full rounded-xl border border-[#141c2b]/15 px-3 py-2.5 text-xs focus:border-[#c9a24b] focus:outline-none"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold text-[#141c2b]">
                E-mail
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-[#8a93a3]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#141c2b]/15 py-2.5 pe-3 ps-9 text-sm focus:border-[#c9a24b] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#141c2b]">
                Mot de passe
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-[#8a93a3]" />
                <input
                  type="password"
                  required
                  minLength={mode === "register" ? 6 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#141c2b]/15 py-2.5 pe-3 ps-9 text-sm focus:border-[#c9a24b] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#141c2b] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#1f2a3d] disabled:opacity-60"
          >
            {submitting
              ? "Chargement…"
              : mode === "login"
              ? "Se connecter au tableau de bord"
              : "Créer mon espace cabinet"}
          </button>
        </form>
      </div>
    </div>
  );
}
