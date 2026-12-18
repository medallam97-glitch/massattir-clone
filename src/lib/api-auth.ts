import { NextResponse } from "next/server";
import { getSessionFromCookies, SessionPayload } from "./saas-auth";
import {
  AccessEvaluation,
  SaasDb,
  SaasUser,
  evaluateUserAccess,
  readSaasStateAsync,
} from "./saas-db";

export type AuthCheckSuccess = {
  ok: true;
  session: SessionPayload;
  user: SaasUser;
  access: AccessEvaluation;
  saasDb: SaasDb;
};

export type AuthCheckFailure = {
  ok: false;
  response: NextResponse;
};

export async function requireAuthenticatedUserAsync(): Promise<
  AuthCheckSuccess | AuthCheckFailure
> {
  const session = await getSessionFromCookies();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentification requise." },
        { status: 401 }
      ),
    };
  }

  const saasDb = await readSaasStateAsync();
  const user = saasDb.users.find((u) => u.id === session.uid);
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Session invalide ou compte introuvable." },
        { status: 401 }
      ),
    };
  }

  if (user.status === "suspended") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Ce compte est suspendu par l'administration AvocatPro." },
        { status: 403 }
      ),
    };
  }

  const access = evaluateUserAccess(user);
  return { ok: true, session, user, access, saasDb };
}

export async function requireActiveAccessUserAsync(): Promise<
  AuthCheckSuccess | AuthCheckFailure
> {
  const auth = await requireAuthenticatedUserAsync();
  if (!auth.ok) return auth;

  if (!auth.access.allowed) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            auth.access.reason === "trial_expired"
              ? "Votre essai gratuit de 15 jours est arrivé à expiration. Choisissez un plan pour continuer."
              : "Votre abonnement a expiré. Veuillez renouveler votre accès ou contacter l'administration.",
          code: auth.access.reason || "subscription_expired",
        },
        { status: 402 }
      ),
    };
  }

  return auth;
}

export async function requireSuperAdminAsync(): Promise<
  AuthCheckSuccess | AuthCheckFailure
> {
  const auth = await requireAuthenticatedUserAsync();
  if (!auth.ok) return auth;

  if (auth.user.role !== "super_admin") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Accès réservé exclusivement au Super Admin AvocatPro." },
        { status: 403 }
      ),
    };
  }

  return auth;
}
