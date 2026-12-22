import {
  AlertTriangle,
  Download,
  Lock,
  Shield,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../contexts/AuthContext";
import { api } from "../../../services/api";
import { getApiErrorMessage } from "../../../utils/apiError";

type DataPrivacyCardProps = {
  shopName: string;
};

export function DataPrivacyCard({ shopName }: DataPrivacyCardProps) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [exporting, setExporting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [reason, setReason] = useState("");
  const [deleting, setDeleting] = useState(false);

  const handleExportAll = async () => {
    setExporting(true);
    try {
      const res = await api.get("/shop/export");
      const json = JSON.stringify(res.data, null, 2);
      const blob = new Blob([json], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);

      const safeSlug =
        shopName
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "") || "boutique";
      const dateStr = new Date().toISOString().slice(0, 10);

      const link = document.createElement("a");
      link.href = url;
      link.download = `jokko-export-${safeSlug}-${dateStr}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success("Export complet téléchargé");
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(error, "Erreur lors de l'export des données"),
      );
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      toast.error("Veuillez saisir votre mot de passe actuel.");
      return;
    }
    if (confirmation.trim().toUpperCase() !== "SUPPRIMER") {
      toast.error('Veuillez saisir "SUPPRIMER" pour confirmer.');
      return;
    }

    setDeleting(true);
    try {
      await api.post("/shop/delete-account", {
        password,
        confirmation: confirmation.trim(),
        reason: reason.trim() || undefined,
      });
      toast.success(
        "Suppression programmée : votre accès est suspendu et vos données seront purgées dans 30 jours.",
      );
      logout();
      navigate("/", { replace: true });
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(
          error,
          "Impossible de supprimer le compte pour le moment.",
        ),
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-6">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <Shield size={20} />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            Données &amp; Confidentialité
          </h2>
          <p className="text-xs text-gray-500">
            Vos données commerciales vous appartiennent à 100 %. Vous pouvez les
            exporter gratuitement à tout moment ou supprimer définitivement votre
            boutique.
          </p>
        </div>
      </div>

      {/* Export complet JSON */}
      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-gray-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-gray-900">
            Télécharger une copie complète de vos données (JSON)
          </p>
          <p className="mt-0.5 text-xs text-gray-500">
            Inclut boutique, utilisateurs (sans mots de passe), produits,
            clients, fournisseurs, dettes, ventes, mouvements de stock et
            sessions de caisse. Disponible sur tous les forfaits.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportAll}
          disabled={exporting}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-emerald-600 bg-white px-4 py-2.5 text-sm font-medium text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-60"
        >
          <Download size={15} />
          {exporting ? "Préparation..." : "Télécharger (JSON)"}
        </button>
      </div>

      {/* Zone dangereuse — Suppression de compte (délai de grâce 30j) */}
      <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50/50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-red-800">
            Supprimer ma boutique et mes données
          </p>
          <p className="mt-0.5 text-xs text-red-700/80">
            Votre accès est coupé immédiatement et la purge définitive (données
            commerciales, employés, logos et images) intervient après un délai
            de rétractation de <strong>30 jours</strong>.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setPassword("");
            setConfirmation("");
            setReason("");
            setShowDeleteModal(true);
          }}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-700"
        >
          <Trash2 size={15} />
          Supprimer la boutique
        </button>
      </div>

      {/* Modal de confirmation */}
      {showDeleteModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-shop-title"
        >
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-red-200 bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h3
                    id="delete-shop-title"
                    className="text-base font-bold text-gray-900"
                  >
                    Confirmer la suppression définitive
                  </h3>
                  <p className="text-xs text-gray-500">
                    Boutique : <strong>{shopName}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="rounded-lg p-1 text-slate-600 hover:bg-gray-100 hover:text-gray-600"
                aria-label="Fermer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 rounded-xl bg-red-50 p-3 text-xs leading-5 text-red-800 space-y-1.5">
              <p>
                <strong>Comment fonctionne la suppression :</strong> votre accès
                (et celui de vos boutiques secondaires éventuelles) sera coupé
                immédiatement. Vous disposez d'un{" "}
                <strong>délai de rétractation de 30 jours</strong> pour contacter
                le support si vous changez d'avis. Passé ce délai, toutes vos
                données commerciales et fichiers stockés seront purgés
                définitivement.
              </p>
              <p className="text-red-700/90">
                Nous vous recommandons d'exporter vos données (JSON) avant de
                confirmer. Les justificatifs de paiements d'abonnement sont
                conservés de manière anonymisée conformément aux obligations
                comptables.
              </p>
            </div>

            <form onSubmit={handleDeleteAccount} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Motif (facultatif)
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  maxLength={500}
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-red-500"
                  placeholder="Ex: Fermeture de la boutique, changement d'outil..."
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  <Lock size={12} className="mr-1 inline text-slate-600" />
                  Votre mot de passe actuel
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-red-500"
                  placeholder="••••••••"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Tapez <strong>SUPPRIMER</strong> pour confirmer
                </label>
                <input
                  type="text"
                  value={confirmation}
                  onChange={(e) => setConfirmation(e.target.value)}
                  required
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-red-500"
                  placeholder="SUPPRIMER"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  disabled={deleting}
                  className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={
                    deleting ||
                    !password ||
                    confirmation.trim().toUpperCase() !== "SUPPRIMER"
                  }
                  className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {deleting ? "Suppression..." : "Supprimer définitivement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
