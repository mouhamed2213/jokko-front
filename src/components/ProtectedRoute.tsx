import { useEffect, useState } from "react";
import type { ReactElement } from "react";

import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { getShopSession } from "../features/auth/api";
import {
  SuperAdminContext,
  type SuperAdminProfile,
} from "../hooks/useSuperAdmin";
import { getSuperAdminMe } from "../services";
type Props = {
  children: React.ReactNode;
};

type SessionState = "checking" | "valid" | "invalid" | "error";

const SESSION_CHECK_TTL_MS = 60_000;
let lastShopSessionCheckAt = 0;

export default function ProtectedRoute({
  children,
}: {
  children: ReactElement;
}) {
  const { user, setAuthUser } = useAuth();
  const [state, setState] = useState<SessionState>(user ? "valid" : "checking");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Évite de rappeler GET /auth/session à chaque changement de page si validé récemment
    if (
      user &&
      attempt === 0 &&
      Date.now() - lastShopSessionCheckAt < SESSION_CHECK_TTL_MS
    ) {
      setState("valid");
      return;
    }

    let cancelled = false;

    getShopSession()
      .then((sessionUser) => {
        if (cancelled) return;
        lastShopSessionCheckAt = Date.now();
        setAuthUser(sessionUser);
        setState("valid");
      })
      .catch((error) => {
        if (cancelled) return;
        const status = error?.response?.status;
        if (status === 401 || status === 403) {
          lastShopSessionCheckAt = 0;
          setAuthUser(null);
          setState("invalid");
        } else if (!user) {
          setState("error");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [attempt, setAuthUser]);

  if (state === "invalid") {
    return <Navigate to="/login" replace />;
  }

  if (state === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Vérification de la session...
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 text-sm text-slate-600">
        <p>Impossible de vérifier la session. Vérifiez votre connexion.</p>
        <button
          type="button"
          onClick={() => {
            setState("checking");
            setAttempt((n) => n + 1);
          }}
          className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          Réessayer
        </button>
      </div>
    );
  }

  return children;
}

export function SuperAdminGuard({ children }: Props) {
  const [state, setState] = useState<SessionState>("checking");
  const [attempt, setAttempt] = useState(0);
  const [admin, setAdmin] = useState<SuperAdminProfile | null>(null);

  useEffect(() => {
    let cancelled = false;

    getSuperAdminMe()
      .then((profile) => {
        if (cancelled) return;
        localStorage.removeItem("sa_user");
        setAdmin(profile);
        setState("valid");
      })
      .catch((error) => {
        if (cancelled) return;
        const status = error?.response?.status;
        if (status === 401 || status === 403) {
          localStorage.removeItem("sa_user");
          setState("invalid");
        } else {
          // Réseau / serveur indisponible : on ne déconnecte pas
          setState("error");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  if (state === "invalid") {
    return <Navigate to="/super-admin/login" replace />;
  }

  if (state === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Vérification de la session...
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 text-sm text-gray-500">
        <p>Impossible de vérifier la session. Vérifiez votre connexion.</p>
        <button
          type="button"
          onClick={() => {
            setState("checking");
            setAttempt((n) => n + 1);
          }}
          className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          Réessayer
        </button>
      </div>
    );
  }

  return (
    <SuperAdminContext.Provider value={admin}>{children}</SuperAdminContext.Provider>
  );
}

export function SubscriptionGuard({ children }: Props) {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
