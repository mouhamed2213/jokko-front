import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Calendar,
  Crown,
  ExternalLink,
  FileText,
  History,
  Loader2,
  Mail,
  MapPin,
  Package,
  Phone,
  ShoppingCart,
  Store,
  Trash2,
  Truck,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useNavigate, useParams } from "react-router-dom";
import {
  archiveShop,
  cancelShopDeletion,
  cancelSubscriptionPayment,
  changeSubscriptionPlan,
  confirmSubscriptionPayment,
  getShopDetail,
  purgeShopPermanently,
  restoreShop,
} from "../../services";
import { getApiErrorMessage } from "../../utils/apiError";
import { getBusinessTypeLabel } from "../../utils/businessTypes";
import { getCountryConfig } from "../../utils/uemoaCountries";

type ShopDetail = {
  id: number;
  name: string;
  ownerId: number | null;
  ownerName: string;
  countryCode?: string;
  businessType?: string;
  email: string;
  phone: string;
  address: string | null;
  logoUrl: string | null;
  status: string;
  deletionRequestedAt?: string | null;
  deletionScheduledAt?: string | null;
  deletionReason?: string | null;
  currentShop: "PRIMARY" | "SECONDARY";
  createdAt: string;
  primaryShop: { id: number; name: string; status?: string } | null;
  secondaryShops: { id: number; name: string; status: string }[];
  subscriptionInherited: boolean;
  billingShopId: number;
  subscription: {
    id: number;
    status: string;
    billingCycle?: "MONTHLY" | "ANNUAL";
    startDate: string;
    endDate: string | null;
    gracePeriodEndsAt?: string | null;
    gracePeriodDaysRemaining?: number;
    plan: {
      code: string;
      name: string;
      price: number;
      limits: {
        sales: number | null;
        products: number | null;
        customers: number | null;
        users: number | null;
        stores: number | null;
      };
    };
  } | null;
  users: {
    id: number;
    name: string;
    email: string;
    role: string;
    isActive: boolean;
    createdAt: string;
  }[];
  counts: {
    users: number;
    products: number;
    clients: number;
    suppliers: number;
    sales: number;
    salesRevenue: number;
  };
  payments: {
    id: number;
    amount: number;
    currency: string;
    provider: string;
    status: string;
    billingCycle?: "MONTHLY" | "ANNUAL";
    planCode: string | null;
    planName: string | null;
    paymentType: string;
    transactionReference: string | null;
    createdAt: string;
    paidAt: string | null;
  }[];
  auditLogs: {
    id: number;
    actorName: string;
    action: string;
    targetType: string;
    createdAt: string;
  }[];
};

const planBadge: Record<string, string> = {
  FREE: "bg-ink/5 text-slate-700",
  BASIC: "bg-jokko/10 text-jokko-deep",
  PRO: "bg-jokko/10 text-jokko",
  PREMIUM: "bg-sun/20 text-ink",
};

const subStatusBadge: Record<string, string> = {
  ACTIVE: "bg-jokko/10 text-jokko",
  TRIAL: "bg-ink/5 text-ink",
  GRACE_PERIOD: "bg-sun/20 text-ink",
  EXPIRED: "bg-red-50 text-red-600",
  TRIAL_EXPIRED: "bg-red-50 text-red-600",
  SUSPENDED: "bg-ink/5 text-slate-600",
};

const paymentStatusBadge: Record<string, string> = {
  SUCCESS: "bg-jokko/10 text-jokko",
  PENDING: "bg-sun/20 text-ink",
  FAILED: "bg-red-50 text-red-600",
  CANCELLED: "bg-ink/5 text-slate-600",
};

const plans = ["FREE", "BASIC", "PRO", "PREMIUM"];

const paymentStatusLabel: Record<string, string> = { SUCCESS: "Réussi", PENDING: "En attente", FAILED: "Échoué", CANCELLED: "Annulé" };
const providerLabel: Record<string, string> = { WAVE: "Wave", ORANGE_MONEY: "Orange Money", OTHER: "Autre", IN_APP: "Dans l'app" };

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <Icon size={14} className="text-slate-600 shrink-0" />
      <span className="text-slate-600 w-24 shrink-0">{label}</span>
      <span className="font-medium text-slate-700 truncate">{value}</span>
    </div>
  );
}

function StatBlock({
  label,
  value,
}: {
  icon?: LucideIcon;
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-2xl bg-app-bg p-4">
      <p className="text-2xl font-semibold tabular-nums tracking-[-0.03em] text-ink">{value}</p>
      <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-600">{label}</p>
    </div>
  );
}

export default function SuperAdminShopDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [shop, setShop] = useState<ShopDetail | null>(null);
  const [loadedId, setLoadedId] = useState<string | undefined>(undefined);
  const [error, setError] = useState(false);
  const loading = Boolean(id) && loadedId !== id;

  // Plan change modal state
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState("");
  const [changingPlan, setChangingPlan] = useState(false);
  const [paymentProvider, setPaymentProvider] = useState<
    "WAVE" | "ORANGE_MONEY" | "OTHER"
  >("WAVE");
  const [paymentBillingCycle, setPaymentBillingCycle] = useState<
    "MONTHLY" | "ANNUAL"
  >("MONTHLY");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentReference, setPaymentReference] = useState("");
  const [confirmingPaymentId, setConfirmingPaymentId] = useState<number | null>(
    null,
  );
  const [cancellingPaymentId, setCancellingPaymentId] = useState<number | null>(
    null,
  );

  // Archive / restore modal state
  const [archiveModalOpen, setArchiveModalOpen] = useState(false);
  const [confirmName, setConfirmName] = useState("");
  const [archiving, setArchiving] = useState(false);

  // Permanent deletion modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmName, setDeleteConfirmName] = useState("");

  const loadShop = () => {
    if (!id) return;
    return getShopDetail(Number(id))
      .then(setShop)
      .catch(() => setError(true));
  };

  useEffect(() => {
    if (!id) return;
    let active = true;
    getShopDetail(Number(id))
      .then((data) => {
        if (!active) return;
        setError(false);
        setShop(data);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoadedId(id);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleChangePlan = async () => {
    if (!selectedPlan || !shop) return;
    setChangingPlan(true);
    try {
      const result = await changeSubscriptionPlan({
        shopId: shop.id,
        planType: selectedPlan,
        ...(selectedPlan !== "FREE"
          ? {
              provider: paymentProvider,
              billingCycle: paymentBillingCycle,
              ...(paymentAmount.trim()
                ? { amount: Number(paymentAmount) }
                : {}),
              ...(paymentReference.trim()
                ? { transactionReference: paymentReference.trim() }
                : {}),
            }
          : {}),
      });
      if (result.payment) {
        toast.success(
          "Demande de paiement enregistrée. Le forfait sera activé après vérification.",
        );
      } else {
        toast.success("Passage au forfait gratuit effectué");
      }
      setPlanModalOpen(false);
      setPaymentAmount("");
      setPaymentReference("");
      await loadShop();
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(error, "Erreur lors du changement de plan"),
      );
    } finally {
      setChangingPlan(false);
    }
  };

  const handleConfirmPayment = async (paymentId: number) => {
    if (
      !window.confirm(
        "Confirmez-vous avoir vérifié la réception réelle de ce paiement sur le compte de l'entreprise ? Cette action activera le forfait.",
      )
    )
      return;
    setConfirmingPaymentId(paymentId);
    try {
      await confirmSubscriptionPayment(paymentId);
      toast.success("Paiement confirmé. Le forfait est maintenant activé.");
      await loadShop();
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(error, "Impossible de confirmer ce paiement"),
      );
    } finally {
      setConfirmingPaymentId(null);
    }
  };

  const handleCancelPayment = async (paymentId: number) => {
    if (
      !window.confirm(
        "Annuler cette demande de paiement ? Le forfait actuel sera conservé.",
      )
    )
      return;
    setCancellingPaymentId(paymentId);
    try {
      await cancelSubscriptionPayment(paymentId);
      toast.success("Demande de paiement annulée");
      await loadShop();
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(error, "Impossible d'annuler ce paiement"),
      );
    } finally {
      setCancellingPaymentId(null);
    }
  };

  const isArchived = shop?.status === "ARCHIVED";
  const isPendingDeletion = shop?.status === "PENDING_DELETION";
  const canRenewCurrentPlan = shop?.subscription?.status === "GRACE_PERIOD";

  const [cancellingDeletion, setCancellingDeletion] = useState(false);
  const [purging, setPurging] = useState(false);

  const handleCancelDeletion = async () => {
    if (!shop) return;
    if (
      !window.confirm(
        `Annuler la demande de suppression et réactiver « ${shop.name} » ?`,
      )
    ) {
      return;
    }
    setCancellingDeletion(true);
    try {
      await cancelShopDeletion(shop.id);
      toast.success("Suppression annulée — boutique réactivée");
      await loadShop();
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(error, "Impossible d'annuler la suppression"),
      );
    } finally {
      setCancellingDeletion(false);
    }
  };

  const openDeleteModal = () => {
    setDeleteConfirmName("");
    setDeleteModalOpen(true);
  };

  const handlePurgeNow = async () => {
    if (!shop) return;
    if (deleteConfirmName.trim() !== shop.name) {
      toast.error("Le nom saisi ne correspond pas.");
      return;
    }
    setPurging(true);
    try {
      await purgeShopPermanently(shop.id, deleteConfirmName.trim());
      toast.success(
        "Boutique supprimée définitivement (paiements d'abonnement conservés)",
      );
      setDeleteModalOpen(false);
      navigate("/admin/shops", { replace: true });
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(error, "Erreur lors de la suppression définitive"),
      );
    } finally {
      setPurging(false);
    }
  };

  const handleArchiveToggle = async () => {
    if (!shop) return;
    setArchiving(true);
    try {
      if (isArchived) {
        await restoreShop(shop.id);
        toast.success("Boutique restaurée");
      } else {
        await archiveShop(shop.id);
        toast.success("Boutique archivée");
      }
      setArchiveModalOpen(false);
      setConfirmName("");
      await loadShop();
    } catch (error: unknown) {
      toast.error(
        getApiErrorMessage(error, "Erreur lors de l'opération"),
      );
    } finally {
      setArchiving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-600">
        Chargement...
      </div>
    );
  }

  if (error || !shop) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 text-sm text-slate-600">
        <p>Boutique introuvable.</p>
        <button
          onClick={() => navigate("/admin/shops")}
          className="rounded-lg bg-jokko px-4 py-2 text-sm font-medium text-white hover:bg-jokko-deep"
        >
          Retour à la liste
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Back button + header */}
      <div className="flex flex-wrap items-start gap-3 sm:items-center">
        <button
          type="button"
          onClick={() => navigate("/admin/shops")}
          aria-label="Retour à la liste des boutiques"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-slate-600 shadow-sm hover:bg-ink/5"
        >
          <ArrowLeft size={16} />
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-xl font-semibold tracking-[-0.03em] text-ink sm:text-2xl">{shop.name}</h2>
          <p className="text-xs text-slate-600 sm:text-sm">
            {shop.currentShop === "PRIMARY"
              ? "Boutique principale"
              : "Boutique secondaire"}
            {" · "}
            {getCountryConfig(shop.countryCode).flag}{" "}
            {getCountryConfig(shop.countryCode).name}
            {" · "}
            {getBusinessTypeLabel(shop.businessType)}
            {shop.primaryShop && ` · rattachée à ${shop.primaryShop.name}`}
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:ml-auto sm:w-auto">
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              shop.status === "ACTIVE"
                ? "bg-jokko/10 text-jokko"
                : isPendingDeletion
                  ? "bg-amber-100 text-amber-800"
                  : isArchived
                    ? "bg-red-50 text-red-600"
                    : "bg-ink/5 text-slate-600"
            }`}
          >
            {isArchived
              ? "ARCHIVÉE"
              : isPendingDeletion
                ? "SUPPRESSION PRÉVUE"
                : shop.status}
          </span>
          {!isPendingDeletion && (
            <button
              type="button"
              onClick={() => {
                setConfirmName("");
                setArchiveModalOpen(true);
              }}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                isArchived
                  ? "border-jokko/25 text-jokko-deep hover:bg-jokko/10"
                  : "border-red-200 text-red-600 hover:bg-red-50"
              }`}
            >
              {isArchived ? <ArchiveRestore size={14} /> : <Archive size={14} />}
              {isArchived ? "Restaurer" : "Archiver"}
            </button>
          )}
          <button
            type="button"
            onClick={openDeleteModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700"
          >
            <Trash2 size={14} />
            Supprimer
          </button>
        </div>
      </div>

      {isPendingDeletion && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="font-bold">
              Demande de suppression en cours (délai de grâce 30 jours)
            </p>
            <p className="text-xs text-amber-900/80">
              Demandée le{" "}
              <strong>
                {shop.deletionRequestedAt
                  ? new Date(shop.deletionRequestedAt).toLocaleDateString("fr-FR")
                  : "—"}
              </strong>{" "}
              · Purge définitive automatique prévue le{" "}
              <strong>
                {shop.deletionScheduledAt
                  ? new Date(shop.deletionScheduledAt).toLocaleDateString("fr-FR")
                  : "—"}
              </strong>
              . L'accès utilisateurs est bloqué.
            </p>
            {shop.deletionReason && (
              <p className="text-xs text-amber-900">
                <strong>Motif :</strong> {shop.deletionReason}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCancelDeletion}
              disabled={cancellingDeletion || purging}
              className="rounded-lg border border-jokko/30 bg-white px-3.5 py-1.5 text-xs font-semibold text-jokko-deep transition hover:bg-jokko/10 disabled:opacity-50"
            >
              {cancellingDeletion ? "Annulation..." : "Annuler la suppression"}
            </button>
            <button
              type="button"
              onClick={openDeleteModal}
              disabled={purging || cancellingDeletion}
              className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
            >
              {purging ? "Suppression..." : "Supprimer maintenant"}
            </button>
          </div>
        </div>
      )}

      {isArchived && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3 text-sm text-red-800">
          Cette boutique est archivée : ses utilisateurs ne peuvent plus se
          connecter. Aucune donnée n'a été supprimée, vous pouvez la restaurer à
          tout moment.
        </div>
      )}

      {shop.primaryShop?.status === "ARCHIVED" && (
        <div className="rounded-2xl border border-sun/50 bg-sun/20 px-5 py-3 text-sm text-ink">
          Cette boutique secondaire est inaccessible car sa boutique principale
          « {shop.primaryShop.name} » est archivée. Son statut individuel est
          conservé.
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Left column: info + subscription */}
        <div className="flex flex-col gap-5 lg:col-span-1">
          {/* Shop info card */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="mb-4 flex items-center gap-2 text-base font-semibold tracking-tight">
              <Store size={15} /> Informations
            </h3>
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <InfoRow
                  icon={Users}
                  label="Propriétaire"
                  value={shop.ownerName}
                />
                {shop.ownerId !== null && (
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/owners/${shop.ownerId}`)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-jokko/25 px-3 py-1.5 text-xs font-medium text-jokko-deep transition hover:bg-jokko/10"
                    title="Consulter la fiche du propriétaire"
                  >
                    Voir le propriétaire
                    <ExternalLink size={13} />
                  </button>
                )}
              </div>
              <InfoRow
                icon={MapPin}
                label="Pays"
                value={`${getCountryConfig(shop.countryCode).flag} ${getCountryConfig(shop.countryCode).name}`}
              />
              <InfoRow
                icon={Store}
                label="Secteur"
                value={getBusinessTypeLabel(shop.businessType)}
              />
              <InfoRow icon={Mail} label="Email" value={shop.email} />
              <InfoRow icon={Phone} label="Téléphone" value={shop.phone} />
              <InfoRow
                icon={MapPin}
                label="Adresse"
                value={shop.address || "—"}
              />
              <InfoRow
                icon={Calendar}
                label="Créée le"
                value={new Date(shop.createdAt).toLocaleDateString("fr-FR")}
              />
            </div>

            {shop.secondaryShops.length > 0 && (
              <div className="mt-4 border-t border-slate-200 pt-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Boutiques secondaires ({shop.secondaryShops.length})
                </p>
                <div className="flex flex-col gap-1.5">
                  {shop.secondaryShops.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => navigate(`/admin/shops/${s.id}`)}
                      className="flex items-center justify-between rounded-full bg-app-bg px-3 py-2 text-left text-sm hover:bg-ink/5"
                    >
                      <span className="text-slate-700">{s.name}</span>
                      <span className="text-xs text-slate-600">{s.status}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Subscription card */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
              <h3 className="flex items-center gap-2 text-base font-semibold tracking-tight">
                <Crown size={15} /> Abonnement
              </h3>
              <div className="flex flex-wrap gap-2">
                <button
                  disabled
                  title="Fonctionnalité en cours de développement côté backend"
                  className="rounded-full bg-ink/5 px-3 py-1.5 text-xs font-medium text-slate-600 cursor-not-allowed"
                >
                  Changer le statut
                </button>
                <button
                  disabled={shop.subscriptionInherited}
                  title={
                    shop.subscriptionInherited
                      ? "Le forfait est hérité de la boutique principale"
                      : "Changer le plan"
                  }
                  onClick={() => {
                    setSelectedPlan(shop.subscription?.plan.code ?? "");
                    setPlanModalOpen(true);
                  }}
                  className="rounded-lg bg-jokko px-4 py-2 text-xs font-bold text-white transition hover:bg-jokko-deep disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Changer le plan
                </button>
              </div>
            </div>

            {shop.subscriptionInherited && shop.primaryShop && (
              <p className="mb-3 rounded-lg bg-jokko/10 px-3 py-2 text-xs text-jokko-deep">
                Cet abonnement est hérité de la boutique principale «{" "}
                {shop.primaryShop.name} ». Les changements de forfait doivent
                être effectués depuis cette boutique.
              </p>
            )}

            {shop.subscription ? (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      planBadge[shop.subscription.plan.code] ??
                      "bg-ink/5 text-slate-700"
                    }`}
                  >
                    {shop.subscription.plan.name}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      subStatusBadge[shop.subscription.status] ??
                      "bg-ink/5 text-slate-600"
                    }`}
                  >
                    {shop.subscription.status === "GRACE_PERIOD"
                      ? "Période de grâce"
                      : shop.subscription.status}
                  </span>
                  {shop.subscription.plan.code !== "FREE" && (
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        shop.subscription.billingCycle === "ANNUAL"
                          ? "bg-sun/30 text-ink"
                          : "bg-ink/5 text-slate-600"
                      }`}
                    >
                      {shop.subscription.billingCycle === "ANNUAL"
                        ? "Annuel"
                        : "Mensuel"}
                    </span>
                  )}
                </div>
                {shop.subscription.status === "GRACE_PERIOD" && (
                  <p className="rounded-lg bg-sun/20 px-3 py-2 text-xs text-ink">
                    La boutique conserve toutes les fonctionnalités de ce
                    forfait pendant encore{" "}
                    {shop.subscription.gracePeriodDaysRemaining ?? 0} jour(s).
                    Fin de grâce :{" "}
                    {shop.subscription.gracePeriodEndsAt
                      ? new Date(
                          shop.subscription.gracePeriodEndsAt,
                        ).toLocaleString("fr-FR").replace(/\u202f/g, " ")
                      : "—"}
                    .
                  </p>
                )}
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                  <div>
                    <p className="text-slate-600">Prix</p>
                    <p className="font-medium text-slate-700">
                      {shop.subscription.plan.price.toLocaleString("fr-FR").replace(/\u202f/g, " ")}{" "}
                      FCFA
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-600">Fin</p>
                    <p className="font-medium text-slate-700">
                      {shop.subscription.endDate
                        ? new Date(
                            shop.subscription.endDate,
                          ).toLocaleDateString("fr-FR")
                        : "—"}
                    </p>
                  </div>
                </div>
                <div className="border-t border-slate-200 pt-3">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Limites du plan
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <p className="text-slate-600">
                      Ventes/mois:{" "}
                      <span className="font-medium text-slate-700">
                        {shop.subscription.plan.limits.sales ?? "∞"}
                      </span>
                    </p>
                    <p className="text-slate-600">
                      Produits:{" "}
                      <span className="font-medium text-slate-700">
                        {shop.subscription.plan.limits.products ?? "∞"}
                      </span>
                    </p>
                    <p className="text-slate-600">
                      Clients:{" "}
                      <span className="font-medium text-slate-700">
                        {shop.subscription.plan.limits.customers ?? "∞"}
                      </span>
                    </p>
                    <p className="text-slate-600">
                      Utilisateurs:{" "}
                      <span className="font-medium text-slate-700">
                        {shop.subscription.plan.limits.users ?? "∞"}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-600">Aucun abonnement.</p>
            )}
          </div>
        </div>

        {/* Right column: stats, users, payments, audit log */}
        <div className="flex flex-col gap-5 lg:col-span-2">
          {/* Stats */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="mb-4 text-base font-semibold tracking-tight">
              Activité
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
              <StatBlock icon={Users} label="Équipe" value={shop.counts.users} />
              <StatBlock
                icon={Package}
                label="Produits"
                value={shop.counts.products}
              />
              <StatBlock
                icon={Users}
                label="Clients"
                value={shop.counts.clients}
              />
              <StatBlock
                icon={Truck}
                label="Fournisseurs"
                value={shop.counts.suppliers}
              />
              <StatBlock
                icon={ShoppingCart}
                label="Ventes"
                value={shop.counts.sales}
              />
              <StatBlock
                icon={Wallet}
                label="CA total"
                value={`${(shop.counts.salesRevenue / 1000).toFixed(0)}k`}
              />
            </div>
          </div>

          {/* Users list */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="mb-4 flex items-center gap-2 text-base font-semibold tracking-tight">
              <Users size={15} /> Utilisateurs ({shop.users.length})
            </h3>
            <div className="flex flex-col gap-2">
              {shop.users.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-app-bg px-4 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-700">
                      {u.name}
                    </p>
                    <p className="truncate text-xs text-slate-600">{u.email}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xs text-slate-600">{u.role}</span>
                    <span
                      className={`h-2 w-2 rounded-full ${u.isActive ? "bg-jokko/100" : "bg-gray-300"}`}
                      title={u.isActive ? "Actif" : "Inactif"}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Payment history */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="mb-4 flex items-center gap-2 text-base font-semibold tracking-tight">
              <FileText size={15} /> Historique des paiements
            </h3>
            {shop.subscriptionInherited && shop.primaryShop && (
              <p className="mb-3 text-xs text-jokko-deep">
                Les paiements de cet abonnement sont gérés depuis la boutique
                principale « {shop.primaryShop.name} ».
              </p>
            )}
            {shop.payments.length === 0 ? (
              <p className="text-sm text-slate-600">
                Aucun paiement enregistré.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="text-xs uppercase tracking-wider text-slate-600">
                      <th className="pb-2">Plan</th>
                      <th className="pb-2">Montant</th>
                      <th className="pb-2">Provider</th>
                      <th className="pb-2">Statut</th>
                      <th className="pb-2">Référence</th>
                      <th className="pb-2">Date</th>
                      <th className="pb-2">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shop.payments.map((p) => (
                      <tr key={p.id} className="border-t border-slate-200">
                        <td className="py-2 font-medium text-slate-700">
                          {p.planName ?? p.planCode ?? "—"}
                          {p.billingCycle === "ANNUAL" && (
                            <span className="ml-1.5 rounded-lg bg-jokko/15 px-2 py-0.5 text-[10px] font-bold text-jokko-deep">
                              Annuel
                            </span>
                          )}
                        </td>
                        <td className="py-2 text-slate-700">
                          {p.amount.toLocaleString("fr-FR").replace(/\u202f/g, " ")} {p.currency}
                        </td>
                        <td className="py-2 text-slate-600">{providerLabel[p.provider] ?? p.provider}</td>
                        <td className="py-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                              paymentStatusBadge[p.status] ??
                              "bg-ink/5 text-slate-600"
                            }`}
                          >
                            {paymentStatusLabel[p.status] ?? p.status}
                          </span>
                        </td>
                        <td className="py-2 text-slate-600">
                          {p.transactionReference || "—"}
                        </td>
                        <td className="py-2 text-slate-600">
                          {new Date(p.createdAt).toLocaleDateString("fr-FR")}
                        </td>
                        <td className="py-2">
                          {p.status === "PENDING" &&
                            p.paymentType === "SUBSCRIPTION" &&
                            !shop.subscriptionInherited && (
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleConfirmPayment(p.id)}
                                  disabled={
                                    confirmingPaymentId === p.id ||
                                    cancellingPaymentId === p.id
                                  }
                                  className="rounded-lg bg-jokko/10 px-2.5 py-1.5 text-xs font-medium text-jokko-deep hover:bg-jokko/15 disabled:opacity-50"
                                >
                                  {confirmingPaymentId === p.id
                                    ? "Confirmation..."
                                    : "Vérifier et activer"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCancelPayment(p.id)}
                                  disabled={
                                    confirmingPaymentId === p.id ||
                                    cancellingPaymentId === p.id
                                  }
                                  className="rounded-full bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                                >
                                  {cancellingPaymentId === p.id
                                    ? "Annulation..."
                                    : "Annuler"}
                                </button>
                              </div>
                            )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Audit log */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="mb-4 flex items-center gap-2 text-base font-semibold tracking-tight">
              <History size={15} /> Journal d'audit
            </h3>
            {shop.auditLogs.length === 0 ? (
              <p className="text-sm text-slate-600">
                Aucune action enregistrée.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {shop.auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm"
                  >
                    <span className="min-w-0 text-slate-700">
                      <span className="font-medium">{log.actorName}</span> —{" "}
                      {log.action}
                    </span>
                    <span className="shrink-0 text-xs tabular-nums text-slate-600">
                      {new Date(log.createdAt).toLocaleDateString("fr-FR")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Archive / restore modal */}
      {archiveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 backdrop-blur-sm p-4">
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 shadow-xl sm:p-6">
            <h3 className="mb-2 text-lg font-bold text-ink">
              {isArchived ? "Restaurer la boutique" : "Archiver la boutique"}
            </h3>
            {isArchived ? (
              <p className="mb-5 text-sm text-slate-600">
                <span className="font-medium text-slate-700">{shop.name}</span>{" "}
                sera de nouveau accessible : ses utilisateurs pourront se
                reconnecter.
              </p>
            ) : (
              <>
                <p className="mb-3 text-sm text-slate-600">
                  Les utilisateurs de{" "}
                  <span className="font-medium text-slate-700">
                    {shop.name}
                  </span>{" "}
                  ne pourront plus se connecter et leurs sessions ouvertes
                  seront coupées en moins de 30 secondes. Aucune donnée n'est
                  supprimée et la boutique peut être restaurée.
                </p>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Pour confirmer, saisissez le nom de la boutique :
                </label>
                <input
                  value={confirmName}
                  onChange={(e) => setConfirmName(e.target.value)}
                  placeholder={shop.name}
                  className="mb-5 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-red-400"
                />
              </>
            )}
            <div className="flex gap-2">
              <button
                onClick={() => setArchiveModalOpen(false)}
                className="flex-1 rounded-lg border border-slate-200 px-4 py-2.5 text-sm text-slate-700 hover:bg-ink/5"
              >
                Annuler
              </button>
              <button
                onClick={handleArchiveToggle}
                disabled={
                  archiving ||
                  (!isArchived && confirmName.trim() !== shop.name.trim())
                }
                className={`flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 ${
                  isArchived
                    ? "bg-jokko hover:bg-jokko-deep"
                    : "bg-red-600 hover:bg-red-700"
                }`}
              >
                {archiving && <Loader2 size={14} className="animate-spin" />}
                {isArchived ? "Restaurer" : "Archiver"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Plan change modal */}
      {planModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 backdrop-blur-sm p-4">
          <div className="max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-3xl bg-white p-5 shadow-xl sm:p-6">
            <h3 className="mb-1 text-lg font-bold text-ink">
              Changer le plan
            </h3>
            <p className="mb-4 text-sm text-slate-600">
              Boutique :{" "}
              <span className="font-medium text-slate-700">{shop.name}</span>
            </p>

            <div className="flex flex-col gap-2 mb-5">
              {plans.map((code) => (
                <button
                  key={code}
                  onClick={() => setSelectedPlan(code)}
                  className={`flex items-center justify-between rounded-lg border px-4 py-3 text-sm font-medium transition ${
                    selectedPlan === code
                      ? "border-jokko/100 bg-jokko/10 text-jokko-deep"
                      : "border-slate-200 text-slate-700 hover:bg-ink/5"
                  }`}
                >
                  {code}
                  {shop.subscription?.plan.code === code && (
                    <span className="text-xs text-slate-600">actuel</span>
                  )}
                </button>
              ))}
            </div>
            {selectedPlan && selectedPlan !== "FREE" && (
              <div className="mb-5 flex flex-col gap-3 border-t border-slate-200 pt-4">
                <p className="text-xs text-slate-600">
                  Le paiement sera enregistré en attente. Le forfait actuel ne
                  changera qu'après vérification de la réception.
                </p>
                <div className="flex flex-col gap-1 text-xs font-medium text-slate-700">
                  <span>Périodicité</span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentBillingCycle("MONTHLY")}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        paymentBillingCycle === "MONTHLY"
                          ? "border-jokko bg-jokko/10 text-jokko-deep"
                          : "border-ink/15 text-slate-600 hover:bg-ink/5"
                      }`}
                    >
                      Mensuel (1 mois)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentBillingCycle("ANNUAL")}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        paymentBillingCycle === "ANNUAL"
                          ? "border-jokko bg-jokko/10 text-jokko-deep"
                          : "border-ink/15 text-slate-600 hover:bg-ink/5"
                      }`}
                    >
                      Annuel (12 mois · -2 mois)
                    </button>
                  </div>
                </div>
                <label className="flex flex-col gap-1 text-xs font-medium text-slate-700">
                  Moyen de paiement
                  <select
                    value={paymentProvider}
                    onChange={(e) =>
                      setPaymentProvider(
                        e.target.value as "WAVE" | "ORANGE_MONEY" | "OTHER",
                      )
                    }
                    className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-normal text-slate-700"
                  >
                    <option value="WAVE">Wave</option>
                    <option value="ORANGE_MONEY">Orange Money</option>
                    <option value="OTHER">Autre</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-xs font-medium text-slate-700">
                  Montant déclaré (FCFA)
                  <input
                    type="number" inputMode="numeric"
                    min="1"
                    step="1"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    placeholder={(() => {
                      const base: Record<string, number> = {
                        BASIC: 6500,
                        PRO: 14000,
                        PREMIUM: 22000,
                      };
                      const monthly = base[selectedPlan];
                      if (!monthly) return "Prix du forfait si non renseigné";
                      const expected =
                        paymentBillingCycle === "ANNUAL"
                          ? monthly * 10
                          : monthly;
                      return `Par défaut : ${expected.toLocaleString("fr-FR")} FCFA`;
                    })()}
                    className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-normal text-slate-700"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-medium text-slate-700">
                  Référence de transaction (facultatif)
                  <input
                    type="text"
                    maxLength={120}
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder="Ex. référence Wave ou Orange Money"
                    className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-normal text-slate-700"
                  />
                </label>
              </div>
            )}

            <div className="flex gap-2">
              <button
                onClick={() => setPlanModalOpen(false)}
                className="flex-1 rounded-lg border border-slate-200 px-4 py-2.5 text-sm text-slate-700 hover:bg-ink/5"
              >
                Annuler
              </button>
                <button
                onClick={handleChangePlan}
                disabled={
                  changingPlan ||
                  !selectedPlan ||
                  (selectedPlan === shop.subscription?.plan.code &&
                    !canRenewCurrentPlan &&
                    (selectedPlan === "FREE" ||
                      paymentBillingCycle ===
                        (shop.subscription?.billingCycle ?? "MONTHLY")))
                }
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-jokko px-4 py-2.5 text-sm font-semibold text-white hover:bg-jokko-deep disabled:opacity-50"
              >
                {changingPlan && <Loader2 size={14} className="animate-spin" />}
                {selectedPlan === shop.subscription?.plan.code &&
                canRenewCurrentPlan
                  ? "Enregistrer le renouvellement"
                  : "Confirmer"}
              </button>
            </div>
          </div>
        </div>
      )}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[1px]">
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-red-200 bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-700">
                <Trash2 size={18} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Supprimer définitivement « {shop.name} » ?
                </h3>
                <p className="mt-1 text-xs leading-5 text-slate-600">
                  Cette action est <strong>irréversible</strong>.
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2 rounded-xl border border-red-100 bg-red-50/70 p-3.5 text-xs leading-5 text-red-900">
              <p>
                <strong>Sera supprimé définitivement :</strong> la boutique
                {shop.currentShop === "PRIMARY"
                  ? " (ainsi que toutes ses boutiques secondaires)"
                  : ""}
                , ses utilisateurs, produits, stocks, ventes, factures, clients,
                fournisseurs, sessions de caisse et fichiers Storage (logos,
                cachet, photos produits).
              </p>
              <p className="text-red-800">
                <strong>Conservé en comptabilité (OHADA) :</strong> les
                paiements d'abonnement déjà enregistrés restent préservés et
                détachés.
              </p>
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Tapez <strong className="text-slate-900">{shop.name}</strong>{" "}
                pour confirmer :
              </label>
              <input
                type="text"
                value={deleteConfirmName}
                onChange={(e) => setDeleteConfirmName(e.target.value)}
                placeholder={shop.name}
                autoFocus
                className="h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm text-slate-900 outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/20"
              />
            </div>

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                disabled={purging}
                className="h-11 flex-1 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handlePurgeNow}
                disabled={purging || deleteConfirmName.trim() !== shop.name}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-red-600 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {purging && <Loader2 size={14} className="animate-spin" />}
                Supprimer définitivement
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
