import { AlertTriangle, Clock, LogOut, Mail } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useLocation, useNavigate } from "react-router-dom";
import {
  getAccountEmailStatus,
  resendAccountVerification,
  type AccountEmailStatus,
} from "../services";
import { useAuth } from "../contexts/AuthContext";
import { useSubscription } from "../hooks/useSubscription";
import type { SubscriptionInfo } from "../types";
import NotificationBell from "./NotificationBell";

const pageConfig: Record<string, { title: string; description: string }> = {
  "/dashboard": {
    title: "Tableau de bord",
    description: "Vue d'ensemble de votre activité",
  },
  "/analytics": {
    title: "Statistiques",
    description: "Chiffre d'affaires, marges et tendances",
  },
  "/products": {
    title: "Produits",
    description: "Catalogue, tarifs et alertes de stock",
  },
  "/clients": {
    title: "Clients",
    description: "Fiches clients, achats et créances",
  },
  "/suppliers": {
    title: "Fournisseurs",
    description: "Approvisionnements et dettes fournisseurs",
  },
  "/stock": {
    title: "Mouvements de stock",
    description: "Historique des entrées, sorties et ventes",
  },
  "/sales": {
    title: "Nouvelle vente",
    description: "Enregistrez et encaissez au comptoir",
  },
  "/sales/history": {
    title: "Historique des ventes",
    description: "Suivi et filtrage des ventes enregistrées",
  },
  "/invoices": {
    title: "Factures",
    description: "Consultez, imprimez et encaissez vos factures",
  },
  "/cash": {
    title: "Caisse",
    description: "Ouverture, mouvements et clôture journalière",
  },
  "/users": {
    title: "Utilisateurs",
    description: "Comptes et permissions de votre boutique",
  },
  "/settings": {
    title: "Paramètres",
    description: "Boutique, factures et confidentialité",
  },
  "/account/security": {
    title: "Sécurité du compte",
    description: "Mot de passe et adresse email de connexion",
  },
};

interface SubscriptionAlert {
  text: string;
  type: "warning" | "danger";
  title: string;
}

function getSubscriptionAlert(
  subscription?: SubscriptionInfo,
): SubscriptionAlert | null {
  if (!subscription) return null;

  if (subscription.status === "GRACE_PERIOD") {
    const days = subscription.gracePeriodDaysRemaining ?? 0;
    return {
      title: "Abonnement en période de grâce :",
      text: `Votre formule ${subscription.plan.name} a expiré. Vous conservez ses fonctionnalités pendant encore ${days} jour${days > 1 ? "s" : ""}. Renouvelez avant la fin de ce délai pour éviter le passage au forfait gratuit.`,
      type: "warning",
    };
  }

  if (subscription.status === "TRIAL_EXPIRED") {
    return {
      title: "Période d'essai terminée :",
      text: "Votre boutique fonctionne désormais avec le forfait gratuit. Choisissez un forfait payant pour retrouver les fonctionnalités avancées.",
      type: "danger",
    };
  }

  if (subscription.status === "EXPIRED") {
    return {
      title: "Abonnement expiré :",
      text: "Votre boutique fonctionne désormais avec le forfait gratuit. Renouvelez votre offre pour retrouver vos fonctionnalités.",
      type: "danger",
    };
  }

  if (!subscription.endDate) return null;

  const now = new Date();
  const diff = new Date(subscription.endDate).getTime() - now.getTime();
  if (Number.isNaN(diff)) return null;
  const daysRemaining = Math.ceil(diff / (1000 * 60 * 60 * 24));

  if (daysRemaining <= 0) {
    return {
      title: "Abonnement arrivé à échéance :",
      text: "La période de grâce est terminée. Votre boutique utilise maintenant le forfait gratuit.",
      type: "danger",
    };
  }

  if (daysRemaining <= 7) {
    return {
      title: "Renouvellement à prévoir :",
      text: `Il vous reste ${daysRemaining} ${daysRemaining === 1 ? "jour" : "jours"} d'abonnement. Renouvelez votre offre pour éviter une interruption.`,
      type: "warning",
    };
  }
  return null;
}

export default function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { subscription } = useSubscription();
  const [emailStatus, setEmailStatus] = useState<AccountEmailStatus | null>(
    null,
  );
  const [resendingVerification, setResendingVerification] = useState(false);

  useEffect(() => {
    getAccountEmailStatus()
      .then(setEmailStatus)
      .catch(() => undefined);
  }, []);

  const emailVerifiedAt = emailStatus
    ? emailStatus.emailVerifiedAt
    : (user?.emailVerifiedAt ?? null);

  const handleResendVerification = async () => {
    setResendingVerification(true);
    try {
      const result = await resendAccountVerification();
      toast.success(result.message);
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ||
          "Impossible d'envoyer le lien pour le moment.",
      );
    } finally {
      setResendingVerification(false);
    }
  };

  const currentPage = pageConfig[location.pathname] || {
    title: "Jokko Business",
    description: "Gestion commerciale",
  };

  const alertConfig = getSubscriptionAlert(subscription);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 md:h-16 md:px-6">
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold text-slate-900 md:text-lg">
              {currentPage.title}
            </h1>
            <p className="hidden truncate text-xs text-slate-600 sm:block">
              {currentPage.description}
            </p>
            <p className="truncate text-[11px] font-medium text-slate-600 sm:hidden">
              {user?.shopName || "Jokko Business"}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="hidden text-right lg:block">
              <p className="text-sm font-medium leading-tight text-slate-900">
                {user?.name}
              </p>
              <p className="text-xs text-slate-600">
                {user?.role === "ADMIN" ? "Administrateur" : "Employé"} ·{" "}
                <span className="font-medium text-slate-800">
                  {user?.shopName}
                </span>
              </p>
            </div>

            <NotificationBell />

            <div
              title={user?.name || "Utilisateur"}
              className="hidden h-9 w-9 items-center justify-center rounded-lg bg-jokko text-xs font-semibold text-white sm:flex"
            >
              {user?.name?.charAt(0).toUpperCase() || "U"}
            </div>

            <button
              type="button"
              onClick={logout}
              aria-label="Se déconnecter"
              title="Se déconnecter"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-sm font-medium text-slate-700 transition-colors duration-150 hover:border-red-200 hover:bg-red-50 hover:text-red-700 sm:px-3"
            >
              <LogOut size={16} strokeWidth={1.75} />
              <span className="hidden sm:inline">Déconnexion</span>
            </button>
          </div>
        </div>
      </header>

      {(!emailVerifiedAt || alertConfig) && (
        <div className="mx-auto max-w-7xl space-y-3 px-4 pt-4 md:px-6">
          {!emailVerifiedAt && (
            <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <Mail
                  size={18}
                  strokeWidth={1.75}
                  className="mt-0.5 shrink-0 text-amber-700"
                />
                <div>
                  <p className="font-semibold">
                    Votre adresse email n'est pas encore vérifiée.
                  </p>
                  <p className="mt-0.5 text-xs text-amber-900">
                    Confirmez{" "}
                    {emailStatus?.email || user?.email || "votre adresse"} pour
                    sécuriser votre compte.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={resendingVerification}
                className="shrink-0 rounded-lg bg-amber-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {resendingVerification ? "Envoi..." : "Renvoyer le lien"}
              </button>
            </div>
          )}

          {alertConfig && (
            <div
              className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${
                alertConfig.type === "danger"
                  ? "border-red-200 bg-red-50 text-red-900"
                  : "border-amber-200 bg-amber-50 text-amber-950"
              }`}
            >
              {alertConfig.type === "danger" ? (
                <AlertTriangle
                  size={18}
                  strokeWidth={1.75}
                  className="mt-0.5 shrink-0 text-red-600"
                />
              ) : (
                <Clock
                  size={18}
                  strokeWidth={1.75}
                  className="mt-0.5 shrink-0 text-amber-700"
                />
              )}

              <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs leading-5 sm:text-sm">
                  <strong className="font-semibold">{alertConfig.title}</strong>{" "}
                  {alertConfig.text}
                </p>
                <button
                  type="button"
                  onClick={() => navigate("/settings")}
                  className={`shrink-0 self-end whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors sm:self-center ${
                    alertConfig.type === "danger"
                      ? "bg-red-700 text-white hover:bg-red-800"
                      : "bg-amber-900 text-white hover:bg-amber-800"
                  }`}
                >
                  Renouveler mon offre
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
