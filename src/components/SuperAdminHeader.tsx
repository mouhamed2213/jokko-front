import { LogOut, Mail } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { matchPath, useLocation, useNavigate } from "react-router-dom";
import { useSuperAdmin } from "../hooks/useSuperAdmin";
import {
  getSuperAdminEmailStatus,
  resendSuperAdminVerification,
  type AccountEmailStatus,
} from "../services";
import { logoutSuperAdmin } from "../utils/superAdminAuth";
import { getApiErrorMessage } from "../utils/apiError";

type PageInfo = { title: string; description: string };

const pages: { path: string; end?: boolean; info: PageInfo }[] = [
  {
    path: "/admin/subscriptions",
    end: true,
    info: {
      title: "Abonnements",
      description: "Suivi des abonnements des boutiques principales",
    },
  },
  {
    path: "/admin/help-videos",
    end: true,
    info: {
      title: "Vidéos d'aide",
      description: "Tutoriels vidéo Français & Wolof du Centre d'aide",
    },
  },
  {
    path: "/admin/settings",
    end: true,
    info: {
      title: "Paramètres",
      description: "Configuration de la plateforme Jokko Business",
    },
  },
  {
    path: "/admin/settings/maintenance",
    info: {
      title: "Mode maintenance",
      description: "Rendre la plateforme temporairement inaccessible",
    },
  },
  {
    path: "/admin/settings/subscription-grace-period",
    info: {
      title: "Période de grâce",
      description: "Délai de conservation du forfait après expiration",
    },
  },
  {
    path: "/admin/settings/users",
    info: {
      title: "Utilisateurs",
      description: "Accès à l'administration de la plateforme",
    },
  },
  {
    path: "/admin/security",
    info: {
      title: "Sécurité du compte",
      description: "Mot de passe et vérification de votre compte",
    },
  },
  {
    path: "/admin/dash",
    info: {
      title: "Tableau de bord",
      description: "Vue d'ensemble de la plateforme",
    },
  },
  {
    path: "/admin/shops",
    end: true,
    info: {
      title: "Boutiques",
      description: "Gestion des boutiques enregistrées",
    },
  },
  {
    path: "/admin/owners",
    end: true,
    info: {
      title: "Propriétaires",
      description: "Propriétaires et réseaux multi-boutiques",
    },
  },
  {
    path: "/admin/owners/:id",
    info: {
      title: "Réseau du propriétaire",
      description: "Boutique principale et boutiques secondaires",
    },
  },
  {
    path: "/admin/shops/:id",
    info: {
      title: "Détail boutique",
      description: "Informations, abonnement et gestion de la boutique",
    },
  },
];

export default function SuperAdminHeader() {
  const location = useLocation();
  const navigate = useNavigate();
  const user = useSuperAdmin();
  const [emailStatus, setEmailStatus] = useState<AccountEmailStatus | null>(
    null,
  );
  const [resendingVerification, setResendingVerification] = useState(false);

  useEffect(() => {
    getSuperAdminEmailStatus()
      .then(setEmailStatus)
      .catch(() => undefined);
  }, []);

  const handleResendVerification = async () => {
    setResendingVerification(true);
    try {
      const result = await resendSuperAdminVerification();
      toast.success(result.message);
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(
          error,
          "Impossible d'envoyer le lien pour le moment.",
        ),
      );
    } finally {
      setResendingVerification(false);
    }
  };

  const currentPage: PageInfo = pages.find((p) =>
    matchPath({ path: p.path, end: p.end ?? true }, location.pathname),
  )?.info || {
    title: "Super Admin",
    description: "Administration de la plateforme",
  };

  const logout = () => logoutSuperAdmin(navigate);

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
              Super Admin · Jokko
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="hidden text-right lg:block">
              <p className="text-sm font-medium leading-tight text-slate-900">
                {user?.name}
              </p>
              <p className="text-xs text-slate-600">Super Admin · Plateforme</p>
            </div>

            <div
              title={user?.name || "Super Admin"}
              className="hidden h-9 w-9 items-center justify-center rounded-lg bg-jokko text-xs font-semibold text-white sm:flex"
            >
              {user?.name?.charAt(0).toUpperCase() || "A"}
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

      {emailStatus && !emailStatus.emailVerifiedAt && (
        <div className="mx-auto max-w-7xl px-4 pt-4 md:px-6">
          <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <Mail
                size={18}
                strokeWidth={1.75}
                className="mt-0.5 shrink-0 text-amber-700"
              />
              <div>
                <p className="font-semibold">
                  L'adresse e-mail du Super Admin n'est pas vérifiée.
                </p>
                <p className="mt-0.5 text-xs text-amber-900">
                  Confirmez {emailStatus.email} pour sécuriser ce compte.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={resendingVerification}
              className="shrink-0 rounded-lg bg-amber-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-amber-800 disabled:opacity-60"
            >
              {resendingVerification ? "Envoi..." : "Renvoyer le lien"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
