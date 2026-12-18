"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { AppShell } from "@/components/app/AppShell";
import { PublicLanding } from "@/components/public/PublicLanding";
import { PlatformConfig, SaasPlan } from "@/lib/saas-db";

export default function HomePage() {
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [plans, setPlans] = useState<SaasPlan[]>([]);
  const [platformConfig, setPlatformConfig] = useState<PlatformConfig | null>(
    null
  );

  const checkSession = useCallback(async () => {
    setChecking(true);
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as {
          authenticated: boolean;
          plans?: SaasPlan[];
          platformConfig?: PlatformConfig;
        };
        setAuthenticated(Boolean(json.authenticated));
        setPlans(json.plans || []);
        setPlatformConfig(json.platformConfig || null);
      }
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  if (checking) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#f5f7fa] text-[#141c2b]">
        <Loader2 className="h-8 w-8 animate-spin text-[#b48a3a]" />
        <p className="mt-3 text-sm font-semibold">AvocatPro…</p>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <PublicLanding
        plans={plans}
        platformConfig={platformConfig}
        onAuthenticated={() => void checkSession()}
      />
    );
  }

  return <AppShell onSignedOut={() => void checkSession()} />;
}
