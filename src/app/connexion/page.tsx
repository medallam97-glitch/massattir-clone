"use client";

import React, { useEffect, useState } from "react";
import { PublicLanding } from "@/components/public/PublicLanding";
import { PlatformConfig, SaasPlan } from "@/lib/saas-db";

export default function ConnexionPage() {
  const [plans, setPlans] = useState<SaasPlan[]>([]);
  const [platformConfig, setPlatformConfig] = useState<PlatformConfig | null>(
    null
  );
  const [resetToken, setResetToken] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tok = params.get("resetToken");
      if (tok) setResetToken(tok);
    }
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((json: { plans?: SaasPlan[]; platformConfig?: PlatformConfig }) => {
        setPlans(json.plans || []);
        setPlatformConfig(json.platformConfig || null);
      })
      .catch(() => {});
  }, []);

  return (
    <PublicLanding
      plans={plans}
      platformConfig={platformConfig}
      initialResetToken={resetToken}
    />
  );
}
