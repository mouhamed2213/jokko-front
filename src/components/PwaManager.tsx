import {
  Download,
  RefreshCw,
  Share,
  Smartphone,
  WifiOff,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useLocation } from "react-router-dom";
import { usePwa } from "../hooks/usePwa";

const PUBLIC_ONLY_PATHS = new Set([
  "/",
  "/tarifs",
  "/contact",
  "/cgu",
  "/confidentialite",
  "/mentions-legales",
]);

export function PwaManager() {
  const { pathname } = useLocation();
  const {
    isOnline,
    canInstall,
    canPromptNativeInstall,
    canShowIosInstallGuide,
    bannerDismissed,
    updateAvailable,
    install,
    dismissBanner,
    applyUpdate,
  } = usePwa();

  const [showIosGuide, setShowIosGuide] = useState(false);
  const [installing, setInstalling] = useState(false);
  const wasOfflineRef = useRef(false);

  useEffect(() => {
    if (!isOnline) {
      wasOfflineRef.current = true;
    } else if (wasOfflineRef.current) {
      wasOfflineRef.current = false;
      toast.success("Connexion internet rétablie");
    }
  }, [isOnline]);

  const isAppRoute =
    !PUBLIC_ONLY_PATHS.has(pathname) &&
    !pathname.startsWith("/aide") &&
    !pathname.startsWith("/help");

  const handleInstallClick = async () => {
    if (canPromptNativeInstall) {
      setInstalling(true);
      try {
        const outcome = await install();
        if (outcome === "accepted") {
          toast.success("Jokko Business installé sur votre appareil");
        }
      } finally {
        setInstalling(false);
      }
      return;
    }
    if (canShowIosInstallGuide) {
      setShowIosGuide(true);
    }
  };

  return (
    <>
      {/* 1. Bandeau hors-ligne en temps réel */}
      {!isOnline && (
        <div
          role="status"
          className="fixed inset-x-0 top-0 z-70 flex items-center justify-center gap-2 bg-amber-600 px-4 py-2 text-center text-xs font-semibold text-white shadow-md"
        >
          <WifiOff size={14} className="shrink-0" />
          <span>
            Connexion internet interrompue — vérifiez votre réseau avant
            d'enregistrer une vente ou une opération.
          </span>
        </div>
      )}

      {/* 2. Bannière de nouvelle version disponible */}
      {updateAvailable && (
        <div className="fixed bottom-4 right-4 left-4 z-60 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-ink px-4 py-3 text-white shadow-2xl sm:left-auto">
          <div className="min-w-0">
            <p className="text-sm font-semibold">
              Nouvelle version disponible
            </p>
            <p className="text-xs text-white/75">
              Actualisez pour profiter des dernières améliorations.
            </p>
          </div>
          <button
            type="button"
            onClick={applyUpdate}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-jokko px-3.5 py-2 text-xs font-semibold text-white hover:bg-jokko-deep"
          >
            <RefreshCw size={13} />
            Mettre à jour
          </button>
        </div>
      )}

      {/* 3. Bannière d'installation discrète (uniquement dans l'app, pas sur la landing) */}
      {!updateAvailable &&
        isAppRoute &&
        canInstall &&
        !bannerDismissed && (
          <div className="fixed bottom-4 right-4 left-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl sm:left-auto">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-jokko">
                <Smartphone size={20} />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">
                  Installer Jokko Business
                </p>
                <p className="truncate text-xs text-slate-600">
                  Accès rapide plein écran depuis votre écran d'accueil
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                disabled={installing}
                onClick={handleInstallClick}
                className="inline-flex items-center gap-1.5 rounded-xl bg-jokko px-3.5 py-2 text-xs font-semibold text-white hover:bg-jokko-deep disabled:opacity-60"
              >
                <Download size={13} />
                {installing ? "..." : "Installer"}
              </button>
              <button
                type="button"
                onClick={dismissBanner}
                aria-label="Fermer"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        )}

      {/* 4. Guide rapide iOS Safari (iPhone / iPad) */}
      {showIosGuide && (
        <div
          className="fixed inset-0 z-70 flex items-end justify-center bg-slate-900/50 p-4 backdrop-blur-xs sm:items-center"
          onClick={() => setShowIosGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Installer sur iPhone / iPad
              </h3>
              <button
                type="button"
                onClick={() => setShowIosGuide(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <ol className="mt-4 space-y-3 text-sm text-slate-700">
              <li className="flex items-start gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-bold text-jokko-deep">
                  1
                </span>
                <span>
                  Appuyez sur le bouton{" "}
                  <strong className="inline-flex items-center gap-1 text-slate-900">
                    Partager <Share size={13} />
                  </strong>{" "}
                  en bas de Safari.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-bold text-jokko-deep">
                  2
                </span>
                <span>
                  Faites défiler et appuyez sur{" "}
                  <strong className="text-slate-900">
                    « Sur l'écran d'accueil »
                  </strong>
                  , puis <strong className="text-slate-900">Ajouter</strong>.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => {
                setShowIosGuide(false);
                dismissBanner();
              }}
              className="mt-5 w-full rounded-xl bg-jokko py-2.5 text-sm font-semibold text-white hover:bg-jokko-deep"
            >
              Compris
            </button>
          </div>
        </div>
      )}
    </>
  );
}
