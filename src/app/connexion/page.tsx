"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Lock, Mail, Scale } from "lucide-react";

export default function ConnexionPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      {/* Left Dark Navy Brand Panel (Exact Massattir 50/50 split) */}
      <div className="ruled-paper-dark flex flex-col justify-between p-10 text-white">
        <div className="flex items-center gap-3">
          <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-[#1e293b] ring-1 ring-[#c9a24b]/50">
            <span className="text-2xl font-bold leading-none text-white" style={{ marginTop: "-3px" }}>
              م
            </span>
            <span className="absolute bottom-1.5 left-2 right-2 h-[3px] rounded-full bg-[#d4ae5c]" />
          </div>
          <div>
            <div className="text-xl font-bold">
              مساطير <span className="text-[#d4ae5c]">Massattir</span>
            </div>
            <div className="text-xs text-white/60">Gestion de cabinet d&apos;avocats au Maroc</div>
          </div>
        </div>

        <div className="my-12 max-w-md space-y-6">
          <h1 className="font-editorial text-4xl font-semibold leading-tight text-white">
            Votre cabinet, tiré au cordeau.
          </h1>
          <p className="text-sm leading-relaxed text-white/75">
            Suivi automatique en direct avec <strong className="text-[#d4ae5c]">mahakim.ma</strong>, rôle
            des audiences, délais légaux marocains, facturation TVA conforme et assistant IA juridique.
          </p>
          <ul className="space-y-3 text-sm text-white/90">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#d4ae5c]" />
              Synchronisation live des 23 Cours d&apos;Appel &amp; TPI (dont TPI El Hajeb)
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

        <div className="flex items-center gap-2 text-xs text-white/50">
          <Scale className="h-4 w-4 text-[#c9a24b]" />
          Conçu au Maroc, pour les avocats du Maroc
        </div>
      </div>

      {/* Right White Auth Form Panel */}
      <div className="flex items-center justify-center bg-white p-8">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            router.push("/");
          }}
          className="w-full max-w-md space-y-5"
        >
          <div>
            <h2 className="font-editorial text-3xl font-semibold text-[#141c2b]">
              Connexion au cabinet
            </h2>
            <p className="mt-1 text-xs text-[#5b6577]">
              Accédez à vos dossiers synchronisés Mahakim.ma et votre espace de travail.
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#141c2b]">E-mail</label>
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
              <label className="mb-1 block text-xs font-bold text-[#141c2b]">Mot de passe</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-[#8a93a3]" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#141c2b]/15 py-2.5 pe-3 ps-9 text-sm focus:border-[#c9a24b] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-[#141c2b] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#1f2a3d]"
          >
            Se connecter au tableau de bord
          </button>
        </form>
      </div>
    </div>
  );
}
