import {
  AlertTriangle,
  ClipboardList,
  Lock,
  MessageCircle,
  PackageCheck,
  Plus,
  Printer,
  Search,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useSearchParams } from "react-router-dom";
import { showModal } from "../components/upgradeModal";
import { FeatureTip } from "../components/FeatureTip";
import { useAuth } from "../contexts/AuthContext";
import { LowStockRestockTab } from "../features/purchase-orders/components/LowStockRestockTab";
import { PurchaseOrderDetailModal } from "../features/purchase-orders/components/PurchaseOrderDetailModal";
import { PurchaseOrderFormModal } from "../features/purchase-orders/components/PurchaseOrderFormModal";
import { PurchaseOrderReceiveModal } from "../features/purchase-orders/components/PurchaseOrderReceiveModal";
import {
  getLowStockSuggestions,
  getPurchaseOrders,
  markPurchaseOrderOrdered,
} from "../features/purchase-orders/api";
import type {
  LowStockSuggestionItem,
  PurchaseOrder,
  PurchaseOrderStatus,
} from "../features/purchase-orders/types";
import {
  buildPurchaseOrderWhatsAppUrl,
  openPrintWindow,
  renderPurchaseOrderPrintHtml,
} from "../features/purchase-orders/utils/purchaseOrderPrint";
import { useSubscription } from "../hooks/useSubscription";
import { getCurrentCash, getProducts, getSuppliers } from "../services";
import type { Product, Supplier } from "../types";
import { formatMoney } from "../utils/format";

const STATUS_BADGE: Record<
  PurchaseOrderStatus,
  { label: string; cls: string }
> = {
  DRAFT: { label: "Brouillon", cls: "bg-slate-100 text-slate-700" },
  ORDERED: { label: "Commandé", cls: "bg-blue-50 text-blue-700" },
  RECEIVED: { label: "Reçu", cls: "bg-emerald-50 text-jokko-deep" },
  CANCELLED: { label: "Annulé", cls: "bg-red-50 text-red-700" },
};

type RestockTab = "low-stock" | "orders";

export default function Restock() {
  const { user } = useAuth();
  const { subscription } = useSubscription();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab: RestockTab =
    searchParams.get("tab") === "orders" ? "orders" : "low-stock";
  const setActiveTab = (tab: RestockTab) => {
    setSearchParams(tab === "orders" ? { tab: "orders" } : {}, {
      replace: true,
    });
  };

  const canUsePurchaseOrders =
    subscription?.plan.code === "PRO" ||
    subscription?.plan.code === "PREMIUM" ||
    (subscription?.features.includes("PURCHASE_ORDERS") ?? false);

  const shopName =
    user?.shopName || localStorage.getItem("shopName") || "Ma Boutique";

  const [suggestions, setSuggestions] = useState<LowStockSuggestionItem[]>([]);
  const [outOfStockCount, setOutOfStockCount] = useState(0);
  const [loadingSuggestions, setLoadingSuggestions] = useState(true);

  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");

  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [cashOpen, setCashOpen] = useState(false);

  const initialSupplierParam = Number(searchParams.get("supplierId"));
  const hasValidInitialSupplier =
    Number.isInteger(initialSupplierParam) && initialSupplierParam > 0;

  const [showCreateModal, setShowCreateModal] = useState(
    () => hasValidInitialSupplier,
  );
  const [prefillSuggestions, setPrefillSuggestions] = useState<
    LowStockSuggestionItem[]
  >([]);
  const [prefillSupplierId, setPrefillSupplierId] = useState<number | null>(
    () => (hasValidInitialSupplier ? initialSupplierParam : null),
  );
  const [detailOrder, setDetailOrder] = useState<PurchaseOrder | null>(null);
  const [receiveOrder, setReceiveOrder] = useState<PurchaseOrder | null>(null);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);

  const fetchSuggestions = useCallback(async () => {
    setLoadingSuggestions(true);
    try {
      const res = await getLowStockSuggestions();
      setSuggestions(res.items);
      setOutOfStockCount(res.outOfStockCount);
    } catch {
      toast.error("Erreur lors du chargement des produits à réapprovisionner");
    } finally {
      setLoadingSuggestions(false);
    }
  }, []);

  const fetchOrders = useCallback(async () => {
    if (!canUsePurchaseOrders) return;
    setLoadingOrders(true);
    try {
      const data = await getPurchaseOrders({
        status: statusFilter || undefined,
        q: search.trim() || undefined,
      });
      setOrders(data);
    } catch {
      toast.error("Erreur lors du chargement des commandes");
    } finally {
      setLoadingOrders(false);
    }
  }, [canUsePurchaseOrders, statusFilter, search]);

  useEffect(() => {
    let active = true;
    getLowStockSuggestions()
      .then((res) => {
        if (!active) return;
        setSuggestions(res.items);
        setOutOfStockCount(res.outOfStockCount);
      })
      .catch(() => {
        if (active) {
          toast.error("Erreur lors du chargement des produits à réapprovisionner");
        }
      })
      .finally(() => {
        if (active) setLoadingSuggestions(false);
      });

    getProducts()
      .then((res) => {
        if (!active) return;
        setProducts(Array.isArray(res) ? res : res?.data ?? []);
      })
      .catch(() => {});
    getSuppliers()
      .then((res) => {
        if (active) setSuppliers(Array.isArray(res) ? res : []);
      })
      .catch(() => {});
    getCurrentCash()
      .then((c) => {
        if (active) setCashOpen(Boolean(c && c.status === "OPEN"));
      })
      .catch(() => {
        if (active) setCashOpen(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!canUsePurchaseOrders) return;
    let active = true;
    getPurchaseOrders({
      status: statusFilter || undefined,
      q: search.trim() || undefined,
    })
      .then((data) => {
        if (active) setOrders(data);
      })
      .catch(() => {
        if (active) toast.error("Erreur lors du chargement des commandes");
      })
      .finally(() => {
        if (active) setLoadingOrders(false);
      });
    return () => {
      active = false;
    };
  }, [canUsePurchaseOrders, statusFilter, search]);

  const handleOpenNewOrder = (
    selectedSuggestions: LowStockSuggestionItem[] = [],
  ) => {
    if (!canUsePurchaseOrders) {
      setUpgradeModalOpen(true);
      return;
    }
    setPrefillSuggestions(selectedSuggestions);
    setPrefillSupplierId(null);
    setShowCreateModal(true);
  };

  const handleOrderCreated = () => {
    fetchSuggestions();
    fetchOrders();
    setActiveTab("orders");
  };

  const handleOrderUpdated = (updated: PurchaseOrder) => {
    setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    setDetailOrder((prev) => (prev?.id === updated.id ? updated : prev));
    if (updated.status === "RECEIVED") {
      fetchSuggestions();
    }
  };

  const handleQuickWhatsApp = async (order: PurchaseOrder) => {
    const url = buildPurchaseOrderWhatsAppUrl({ shopName, order });
    window.open(url, "_blank", "noopener,noreferrer");
    if (order.status === "DRAFT") {
      try {
        const updated = await markPurchaseOrderOrdered(order.id);
        handleOrderUpdated(updated);
      } catch {
        // Non bloquant
      }
    }
  };

  return (
    <section className="mx-auto max-w-6xl space-y-5">
      {/* En-tête */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Réapprovisionnements
          </h1>
          <p className="text-sm text-slate-600">
            Imprimez votre liste de courses A4 à cocher, envoyez vos commandes
            sur WhatsApp et réceptionnez vos livraisons en 1 clic.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleOpenNewOrder([])}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-jokko px-4 text-sm font-semibold text-white shadow-xs transition hover:bg-jokko-deep"
        >
          <Plus size={16} />
          Nouveau réapprovisionnement
        </button>
      </div>

      <FeatureTip
        storageKey="restock_a4_whatsapp"
        title="Astuce réapprovisionnement"
        description="Imprimez votre liste A4 avec cases à cocher pour vos achats chez le grossiste, ou préparez une commande multi-produits envoyée en 1 clic sur WhatsApp."
      />

      {/* Onglets */}
      <div className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs">
        <button
          type="button"
          onClick={() => setActiveTab("low-stock")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === "low-stock"
              ? "bg-jokko text-white"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}
        >
          <AlertTriangle size={15} />
          À réapprovisionner
          {suggestions.length > 0 && (
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
                activeTab === "low-stock"
                  ? "bg-white/20 text-white"
                  : outOfStockCount > 0
                    ? "bg-red-100 text-red-700"
                    : "bg-amber-100 text-amber-800"
              }`}
            >
              {suggestions.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("orders")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === "orders"
              ? "bg-jokko text-white"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}
        >
          <ClipboardList size={15} />
          Commandes & Livraisons
          {!canUsePurchaseOrders && <Lock size={13} className="opacity-70" />}
        </button>
      </div>

      {/* Contenu Onglet 1 : Produits sous seuil + impression A4 */}
      {activeTab === "low-stock" && (
        <LowStockRestockTab
          shopName={shopName}
          items={suggestions}
          loading={loadingSuggestions}
          canCreateOrder={canUsePurchaseOrders}
          onRequestUpgrade={() => setUpgradeModalOpen(true)}
          onOrderSelected={(selected) => handleOpenNewOrder(selected)}
        />
      )}

      {/* Contenu Onglet 2 : Commandes & Livraisons */}
      {activeTab === "orders" &&
        (!canUsePurchaseOrders ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-8 text-center">
            <Lock size={28} className="mx-auto text-amber-700" />
            <h2 className="mt-3 text-base font-bold text-slate-900">
              Commandes fournisseurs & Réapprovisionnement groupé
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
              Passez au plan Pro ou Signature pour créer des bons de commande
              multi-produits, les envoyer sur WhatsApp et réceptionner une
              livraison entière en 1 clic.
            </p>
            <button
              type="button"
              onClick={() => setUpgradeModalOpen(true)}
              className="mt-4 rounded-xl bg-jokko px-5 py-2.5 text-sm font-semibold text-white hover:bg-jokko-deep"
            >
              Découvrir le plan Pro
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Filtres commandes */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher par numéro (CMD-...), fournisseur ou note..."
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none focus:border-jokko"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 outline-none focus:border-jokko sm:w-44"
              >
                <option value="">Tous les statuts</option>
                <option value="DRAFT">Brouillon</option>
                <option value="ORDERED">Commandé</option>
                <option value="RECEIVED">Reçu en stock</option>
                <option value="CANCELLED">Annulé</option>
              </select>
            </div>

            {loadingOrders ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
                Chargement des commandes...
              </div>
            ) : orders.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
                Aucun bon de réapprovisionnement pour le moment.
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <th className="py-3 pl-4 pr-3">Numéro</th>
                        <th className="px-3 py-3">Fournisseur</th>
                        <th className="px-3 py-3">Articles</th>
                        <th className="px-3 py-3">Statut</th>
                        <th className="px-3 py-3 text-right">Total</th>
                        <th className="py-3 pl-3 pr-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {orders.map((order) => {
                        const badge = STATUS_BADGE[order.status];
                        const canReceive =
                          order.status === "DRAFT" ||
                          order.status === "ORDERED";
                        return (
                          <tr
                            key={order.id}
                            onClick={() => setDetailOrder(order)}
                            className="cursor-pointer hover:bg-slate-50/70"
                          >
                            <td className="py-3 pl-4 pr-3 font-semibold text-slate-900">
                              <p>{order.orderNumber}</p>
                              <p className="text-xs font-normal text-slate-500">
                                {new Date(order.createdAt).toLocaleDateString(
                                  "fr-FR",
                                )}
                              </p>
                            </td>
                            <td className="px-3 py-3 text-slate-700">
                              {order.supplier?.name ?? "—"}
                            </td>
                            <td className="px-3 py-3 text-xs tabular-nums text-slate-600">
                              {order.items.length} produit(s)
                            </td>
                            <td className="px-3 py-3">
                              <span
                                className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${badge.cls}`}
                              >
                                {badge.label}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums text-slate-900">
                              {formatMoney(order.totalAmount)}
                            </td>
                            <td
                              className="whitespace-nowrap py-3 pl-3 pr-4 text-right"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  title="Imprimer A4 (cases à cocher)"
                                  onClick={() =>
                                    openPrintWindow(
                                      renderPurchaseOrderPrintHtml({
                                        shopName,
                                        order,
                                      }),
                                    )
                                  }
                                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                                >
                                  <Printer size={14} />
                                </button>
                                {order.status !== "CANCELLED" && (
                                  <button
                                    type="button"
                                    title="Envoyer sur WhatsApp"
                                    onClick={() => handleQuickWhatsApp(order)}
                                    className="rounded-lg border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                                  >
                                    <MessageCircle size={14} />
                                  </button>
                                )}
                                {canReceive && (
                                  <button
                                    type="button"
                                    onClick={() => setReceiveOrder(order)}
                                    className="inline-flex items-center gap-1 rounded-lg bg-jokko px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-jokko-deep"
                                  >
                                    <PackageCheck size={13} />
                                    Réceptionner
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        ))}

      {/* Modals */}
      {showCreateModal && canUsePurchaseOrders && (
        <PurchaseOrderFormModal
          products={products}
          suppliers={suppliers}
          initialSuggestions={prefillSuggestions}
          initialSupplierId={prefillSupplierId}
          cashOpen={cashOpen}
          onClose={() => setShowCreateModal(false)}
          onCreated={handleOrderCreated}
        />
      )}

      {detailOrder && (
        <PurchaseOrderDetailModal
          shopName={shopName}
          order={detailOrder}
          onClose={() => setDetailOrder(null)}
          onUpdated={handleOrderUpdated}
          onOpenReceive={(ord) => {
            setDetailOrder(null);
            setReceiveOrder(ord);
          }}
        />
      )}

      {receiveOrder && (
        <PurchaseOrderReceiveModal
          order={receiveOrder}
          cashOpen={cashOpen}
          onClose={() => setReceiveOrder(null)}
          onReceived={(updated) => {
            handleOrderUpdated(updated);
            setReceiveOrder(null);
          }}
        />
      )}

      {(upgradeModalOpen || (showCreateModal && !canUsePurchaseOrders && subscription !== null)) &&
        showModal(
          true,
          () => {
            setUpgradeModalOpen(false);
            setShowCreateModal(false);
          },
          "purchaseOrders",
        )}
    </section>
  );
}
